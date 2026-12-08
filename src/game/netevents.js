// Co-walk network event handling, lifted out of main.js's init() closure.
//
// Every function here already took the live session `s` as its first
// argument before the extraction, so the move is a straight lift: the
// factory only makes the surrounding dependencies (log/hud/audio/samples,
// the lazy cloud handles, catVoice, applyGoalResult) explicit instead of
// closed-over.

import * as THREE from 'three';
import { tagState } from '../verbs.js';
import { callVoice } from '../catvoice.js';
import { nowSec, meowVolumeForDistance } from './util.js';
import { phrase } from '../clanphrases.js';
import { isStrayName } from '../straynames.js';
import { shedKittypetCollar } from '../housecats.js';
import { FLAT_GROUND } from '../ground.js';
import { safeRemoteName } from '../net.js';
import { deviceMetPlayers } from '../metplayers.js';
import { note } from '../diagnostics.js';
import { JOB_ID_RE } from '../jobs/jobid.js';
import { HANDOFF_GRACE_S } from './yarnshare.js';
import { sharing } from './together.js';
import { knockNoun } from '../propsets.js';

// Gorge part 1 (R13): the receiver's own ground under a streamed [x, z].
const groundY = (/** @type {import('../types/gamenet.js').NetSession} */ s, /** @type {number} */ x, /** @type {number} */ z) => (s.ground ?? FLAT_GROUND).y(x, z);

// v21 3b Task 8 — a co-walker who disappears takes what she was carrying with
// her. takeHeldItemsWithRemotes(remotes, items, localCat) wraps the walk's
// remote cats (remotecats.js) so that after anything that can remove one — a
// roster drop (remove), a silent despawn (update, after DESPAWN_AFTER) — every
// item held by a cat that is neither mine nor a remote still in the walk is
// taken: off the ground, held by nobody, hidden, and flagged `gone`. So
// carryables.update never follows a disposed group. It stays hidden until a
// co-walker's later carry-pick or carry-drop for it says where it is (she may
// only have gone quiet for a few seconds, and on her screen she still has it).
// The local cat's item is never touched. A rebuild for a new look (upsert
// with the same player, pet name and breed, and changed accessories: a find
// put on mid-walk) is not a leaving: what the old cat held is handed to the
// new one first. A rejoin with a different pet (a new name or breed) still is.
// The same rebuild re-points every clan cat walking beside the old cat (her
// patrol escort, clancats.js buddy.target) to the new one, so the escort
// carries on beside her instead of letting go because its target left the
// scene. `getClanCats` -> the walk's clan cats ({ list }), read at the
// rebuild (they may be made after this is called); null or omitted: none.
// Call once per walk, right after both exist.
// What an area's life is given as ctx.sendEvent: the step goes to the room as an 'area-life' event, and the partner's applyRemoteEvent hands it to
// their areaLife.credit. Solo (no net) it does nothing.
export function areaLifeSender(/** @type {() => { net?: { sendEvent(ev: object): void } | null, playerId?: string } | null | undefined} */ getSession, /** @type {string} */ areaId) {
  return (/** @type {object} */ ev) => {
    const s = getSession();
    if (s?.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'area-life', area: areaId, ev });
  };
}

export function takeHeldItemsWithRemotes(/** @type {import('../types/gamenet.js').HeldRemotes} */ remotes, /** @type {import('../types/gamenet.js').HeldItems} */ items, /** @type {unknown} */ localCat, { getClanCats = () => null } = /** @type {any} */ ({})) {
  function release() {
    let live = /** @type {Set<unknown> | null} */ (null);
    for (const it of items.list) {
      const h = it.holder;
      if (!h || h === localCat) continue;
      live ??= new Set(remotes.list.map((r) => r.group));
      if (!live.has(h)) {
        items.take(it.id);
        it.gone = true;
      }
    }
  }
  // Found outfits step 1: a co-walker who puts on a find mid-walk is rebuilt
  // (upsert with new accessories: a new group for the same pet). What the old
  // cat held is handed to the new one before release() runs, so it stays in
  // her mouth and is never taken as gone.
  function handOver(/** @type {import('three').Object3D} */ oldGroup, /** @type {import('three').Object3D} */ newGroup) {
    for (const it of items.list) if (it.holder === oldGroup) items.hold(it.id, newGroup);
    const clan = getClanCats();
    const list = Array.isArray(clan?.list) ? clan.list : [];
    for (const c of list) {
      const b = c?.buddy;
      if (b && b.target === oldGroup) {
        b.target = newGroup;
        b.attached = !!newGroup.parent;
      }
    }
  }
  for (const name of /** @type {const} */ (['upsert', 'remove', 'update'])) {
    const inner = remotes[name];
    remotes[name] = name === 'upsert'
      ? (/** @type {{ playerId?: string } | null | undefined} */ profile, /** @type {unknown[]} */ ...rest) => {
        const id = profile?.playerId;
        const was = remotes.list.find((r) => r.playerId === id) ?? null;
        const before = was?.group ?? null;
        const out = /** @type {import('../types/gamenet.js').HeldRemote | null | undefined} */ (inner(profile, ...rest));
        if (before && out && out.playerId === id && out.group && out.group !== before
            && out.petName === /** @type {import('../types/gamenet.js').HeldRemote} */ (was).petName && out.breed === /** @type {import('../types/gamenet.js').HeldRemote} */ (was).breed) handOver(before, out.group);
        release();
        return out;
      }
      : (/** @type {unknown[]} */ ...args) => {
        const out = inner(...args);
        release();
        return out;
      };
  }
}

// Events a hidden visitor's device may still change my world with: each only
// mirrors something she did to the shared world (a tipped pot, a dug treat, a
// picked-up collectible), with nothing of hers drawn, heard or named.
const BLOCKED_WORLD_EVENTS = new Set(['tip', 'knock', 'tip-gnome', 'dig', 'collect']);
// Events a hidden visitor's device may still send unchanged: protocol only,
// drawing and naming nothing. Her answer to a room's walk-on ask (ruling
// R17) counts, or a room with a hidden member could never walk on together
// (crossing.js names her "A friend" if it ever has to name her).
const BLOCKED_PROTOCOL_EVENTS = new Set(['walk-on-have']);
// How long after her own boop window an answer is still taken (seconds).
const BOOP_CONFIRM_GRACE = 4;

// getPartner() → my colony partner ({ playerId, petName, wardrobe }) or null
// (v21 Stream 2). Optional: without it no colony-feed is ever shown.
// metPlayers (src/metplayers.js): a completed boop marks the other player as
// met on this device, which is what lets her show in Player pets and as a ghost.
export function createNetEvents(/** @type {import('../types/gamenet.js').NetEventsDeps} */ { MP, getCloud, getPsecret, log, hud, audio, samples, catVoice, applyGoalResult, getPartner, onBorderCross = /** @type {any} */ (() => {}),
  // World map step 3 (Task 9): the room's walk-on (the host's lead), the
  // host's ask before it, and each friend's answer (src/game/crossing.js).
  onWalkOn = /** @type {any} */ (() => {}), onWalkOnAsk = /** @type {any} */ (() => {}), onWalkOnHave = /** @type {any} */ (() => {}),
  metPlayers = null }) {
  function petNameFor(/** @type {import('../types/session.js').WalkSession} */ s, /** @type {string} */ playerId) {
    return s.remotes.list.find((r) => r.playerId === playerId)?.petName ?? 'A friend';
  }

  // turn the local cat to face a remote pet — reuses the same
  // "atan2(target - self) + PI" formula strayCats.greet/reactToMeow use to
  // turn a stray toward the player, just applied to our own cat instead.
  function turnToFace(/** @type {import('../types/session.js').WalkSession} */ s, /** @type {string} */ otherId) {
    const remote = s.remotes.list.find((r) => r.playerId === otherId);
    if (!remote) return;
    const p = remote.group.position;
    s.cat.rotation.y = Math.atan2(p.x - s.cat.position.x, p.z - s.cat.position.z) + Math.PI;
  }

  // Boop handshake convergence point. Reachable from three places: a local E
  // press that matches an incoming request, a remote 'boop-request' that
  // matches our own outstanding pendingBoop, or a remote 'boop-confirm'
  // addressed to us. awardOnce naturally dedupes per pair-per-walk, and its
  // return value (0 once already paid) gates the outbound boop-confirm send
  // — so however many of the three paths fire, on however many clients, this
  // converges to exactly one award and one (redundant-but-harmless) confirm
  // per side without an infinite reply loop.
  function completeBoop(/** @type {import('../types/session.js').WalkSession} */ s, /** @type {string} */ otherId) {
    const points = log.awardOnce('boop', `boop-${otherId}`, `a nose boop with ${petNameFor(s, otherId)} 💕`);
    if (points > 0) {
      audio.purr();
      turnToFace(s, otherId);
      hud.toast(`💕 boop with ${petNameFor(s, otherId)}!`);
      if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'boop-confirm', withId: otherId });
      (metPlayers ?? deviceMetPlayers()).add(otherId);
      // cross-walk friendship persistence (Task 3): fire-and-forget,
      // gated on the same `points > 0` branch as the local award so a
      // redundant completeBoop reached via more than one of the three
      // convergence paths never sends a second greet for this walk — the
      // server also dedupes per pair-per-walk via walkStamp, this just
      // avoids a wasted round trip on the obviously-redundant paths.
      if (MP) {
        const cloud = getCloud();
        if (cloud) {
          const name = petNameFor(s, otherId);
          cloud.recordGreet(s.playerId, getPsecret(), otherId, s.walkStamp)
            .then((/** @type {number} */ greets) => {
              if (greets === 1) hud.toast(`You've met ${name} before! ♡`);
              else if (greets === 3) hud.toast(`${name} is now your friend! ♥`);
              else if (greets === 6) hud.toast(`${name} is now your BEST friend! 💕`);
            })
            .catch((/** @type {unknown} */ err) => { console.warn('Whisker Walk: recordGreet failed', err); note('cloud', err); });
        }
      }
    }
    // only clear state that belongs to THIS pair — an unrelated player's
    // boop-confirm shouldn't wipe an in-flight request to a third player
    if (s.pendingBoop?.withId === otherId) s.pendingBoop = null;
    if (s.incomingBoop?.fromId === otherId) s.incomingBoop = null;
  }

  const isRemote = (/** @type {import('../types/session.js').WalkSession} */ s, /** @type {string} */ id) => !!s.remotes?.list.some((r) => r.playerId === id);

  // Did this device ask `otherId` for a boop (interactions.js sets
  // pendingBoop on the child's E press beside that cat) recently enough for
  // this to be the answer? Her side has 4 s to press back, plus the trip.
  function boopAskedOf(/** @type {import('../types/session.js').WalkSession} */ s, /** @type {string} */ otherId) {
    const p = s.pendingBoop;
    return !!p && p.withId === otherId && nowSec() <= p.until + BOOP_CONFIRM_GRACE && isRemote(s, otherId);
  }

  // Pounce-tag chain convergence point (Task 6.2). Reachable from two
  // places: our own landing-detection in updateAvatar, when tagState
  // reports the chain we just touched completed locally; and a remote
  // 'tag-back' confirm addressed to us. awardOnce dedupes per pair per
  // walk exactly like completeBoop, and the outbound 'tag-back' it sends
  // is gated on points > 0 so the redundant paths stay harmless.
  function completeTag(/** @type {import('../types/session.js').WalkSession} */ s, /** @type {string} */ otherId) {
    const points = log.awardOnce('tag', `tag-${otherId}`, `tag with ${petNameFor(s, otherId)}! 🏃`);
    if (points > 0) {
      hud.toast(`tag with ${petNameFor(s, otherId)}! 🏃`);
      s.fx.burst(s.cat.position, 0xffd166, 10);
      if (s.net) s.net.sendEvent({ v: 1, id: s.playerId, type: 'tag-back', toId: otherId });
    }
  }

  // Yarn-rally counter: every 'bat' event we observe — our own outgoing
  // request AND every incoming one — either extends the rally (a different
  // batter than last time, within the 10s window) or starts a fresh one
  // (same batter twice in a row, or the rally went stale). Deliberately
  // tolerant of out-of-order network delivery: a wrong-order event just
  // resets the count rather than corrupting it.
  function noteBat(/** @type {import('../types/session.js').WalkSession} */ s, /** @type {string} */ batterId) {
    const now = nowSec();
    if (!s.rally || now - s.rally.at > 10 || s.rally.lastId === batterId) {
      s.rally = { count: 1, lastId: batterId, at: now };
    } else {
      s.rally = { count: s.rally.count + 1, lastId: batterId, at: now };
    }
    if (s.rally.count === 3 || s.rally.count === 6 || s.rally.count === 10) {
      const points = log.awardOnce('rally', `rally-${s.rally.count}`, `yarn rally x${s.rally.count}! 🧶`);
      if (points > 0) hud.toast(`yarn rally x${s.rally.count}! 🧶`);
    }
  }

  // A canon find (tip/knock/dig/collect) a co-walker made: in a room that all agrees on game/together.js it pays this cat too (`pay`, the
  // same once-a-walk key, so never twice) and her own award toast says so; otherwise it is first-come, and within 6 m we say who got there first.
  function maybeSnipeToast(/** @type {import('../types/gamenet.js').NetSession} */ s, /** @type {import('../types/net.js').EventMsg} */ ev, /** @type {THREE.Vector3 | null | undefined} */ pos, /** @type {(() => unknown) | undefined} */ pay) {
    if (pay && sharing(s, ev)) { pay(); return; }
    if (ev.quiet) return;
    if (pos && s.cat.position.distanceTo(pos) <= 6) {
      hud.toast(`${petNameFor(s, ev.id)} got there first!`);
    }
  }

  // Applies a remote player's canon-event broadcast locally, WITHOUT
  // awarding any points — points are earned only by the player who actually
  // performed the action; this just mirrors the resulting world state
  // (topple/mound-open/mesh-removal/sound) so both clients see the same walk.
  //
  // A sender on this device's block list ("Hide this visitor", walk.js puts
  // s.isBlocked on the session) is not drawn (walk.js never upserts her), so
  // nothing she sends may show: no sound, no toast, no boop, no hold. Only the
  // silent mirror of the shared world (BLOCKED_WORLD_EVENTS) still runs, with
  // no toast, because my sister's device, which has not hidden her, applies
  // it too, and our two worlds must stay the same.
  // Place jobs: a co-walker finished step `step` of job `job`. Sanitised here (a recipe id of at most 24 letters, digits and dashes; a step 0..4);
  // the running job ignores another job's id, an earlier step and a repeat. Nothing is sent back.
  function onJobStep(/** @type {import('../types/gamenet.js').NetSession} */ s, /** @type {import('../types/net.js').EventMsg} */ ev) {
    if (typeof ev.job !== 'string' || ev.job.length > 24 || !JOB_ID_RE.test(ev.job)) return;
    if (!Number.isInteger(ev.step) || ev.step < 0 || ev.step > 4) return;
    if (!s.remotes?.list.some((r) => r.playerId === ev.id)) return; // only a co-walker in this walk
    s.job?.credit?.({ job: ev.job, step: ev.step, ...(ev.type === 'job-two' ? { two: ev.done === true } : {}) }); // job-two: a "needs two" moment (jobs/needstwolive.js)
  }

  function applyRemoteEvent(/** @type {import('../types/gamenet.js').NetSession | null | undefined} */ s, /** @type {import('../types/net.js').EventMsg | null | undefined} */ ev) {
    if (!s || !ev || typeof ev.type !== 'string') return;
    if (s.isBlocked?.(ev.id) && !BLOCKED_PROTOCOL_EVENTS.has(ev.type)) {
      if (!BLOCKED_WORLD_EVENTS.has(ev.type)) return;
      ev = { ...ev, quiet: true };
    }
    if (ev.type === 'tip') {
      const e = s.tippables.list.find((x) => x.id === ev.tipId);
      if (e && s.tippables.tipById(ev.tipId)) maybeSnipeToast(s, ev, e.group.position, () => log.awardOnce('mischief', `tip-${e.id}`, 'a gravity check 🐾'));
    } else if (ev.type === 'knock') {
      // v21 3b Task 10 — a co-walker knocked something off a ledge. It comes
      // down here too, at the same fallTo, and stays down; no points (they
      // went to her). The id must be a string naming one of this walk's
      // knockables (found with list.find, never an own-property lookup); an
      // unknown id or one already down is a no-op.
      if (typeof ev.knockId !== 'string' || !s.knockables) return;
      const k = s.knockables.list.find((x) => x.id === ev.knockId);
      if (k && s.knockables.knockById(ev.knockId)) maybeSnipeToast(s, ev, k.group.position, () => log.awardOnce('mischief', 'knock-' + k.id, `the ${knockNoun(k.kind)} go over the edge 😼`));
    } else if (ev.type === 'tip-gnome') {
      const gnome = s.secrets.list.find((x) => x.key === 'gnome');
      if (gnome && !gnome.group.userData.tipped) {
        gnome.group.rotation.z = -1.4;
        gnome.group.userData.tipped = true;
        maybeSnipeToast(s, ev, gnome.group.position, () => log.awardOnce('mischief', 'tip-gnome', 'a gnome bowled over 🧙'));
      }
    } else if (ev.type === 'dig') {
      const treat = s.scent.digById(ev.treatId);
      if (treat) maybeSnipeToast(s, ev, new THREE.Vector3(treat.x, groundY(s, treat.x, treat.z), treat.z), () => log.awardOnce('treasure', treat.id, 'a buried treasure!'));
    } else if (ev.type === 'collect') {
      if (s.collectibleMeshes.has(ev.collectibleId)) {
        const c = s.areaData.collectibles.find((x) => x.id === ev.collectibleId);
        s.scene.remove(/** @type {THREE.Object3D} */ (s.collectibleMeshes.get(ev.collectibleId)));
        s.collectibleMeshes.delete(ev.collectibleId);
        if (c) maybeSnipeToast(s, ev, new THREE.Vector3(c.x, groundY(s, c.x, c.z), c.z), () => log.awardOnce('collectible', `col-${c.id}`, c.label));
      }
    } else if (ev.type === 'meow') {
      const pos = Array.isArray(ev.pos) && ev.pos.length === 2
        ? new THREE.Vector3(ev.pos[0], groundY(s, ev.pos[0], ev.pos[1]), ev.pos[1])
        : s.cat.position;
      const dist = s.cat.position.distanceTo(pos);
      const vol = meowVolumeForDistance(dist);
      if (samples.has(ev.breed)) {
        samples.play(ev.breed, { rate: 0.95 + Math.random() * 0.1, volume: vol });
      } else callVoice(audio, ev.breed, { volume: vol });
      s.critters.reactToMeow(pos);
      s.farm?.reactToMeow(pos);
      // duet: a reply meow (V) within the next 3s, from us, harmonizes with this one
      if (dist <= 8) s.duetWindow = { withId: ev.id, until: nowSec() + 3 };
    } else if (ev.type === 'boop-request') {
      if (ev.toId !== s.playerId || !isRemote(s, ev.id)) return;
      const now = nowSec();
      if (s.pendingBoop && s.pendingBoop.withId === ev.id && now <= s.pendingBoop.until) {
        // we'd already sent our own request to them — request + counter-request = mutual
        completeBoop(s, ev.id);
      } else {
        s.incomingBoop = { fromId: ev.id, until: now + 4 };
      }
    } else if (ev.type === 'boop-confirm') {
      // Only the answer to a boop this child asked for (her own E press near
      // that cat): a confirm on its own is not a boop, or anyone in the room
      // could make this device record a friendship with them.
      if (ev.withId === s.playerId && boopAskedOf(s, ev.id)) completeBoop(s, ev.id);
    } else if (ev.type === 'duet') {
      if (ev.withId === s.playerId) {
        log.awardOnce('duet', `duet-${ev.id}`, `a harmonized duet with ${petNameFor(s, ev.id)} 🎶`);
        catVoice(1.26);
      }
    } else if (ev.type === 'bat') {
      noteBat(s, ev.id);
      // we currently own the yarn ball — hand authority to whoever just
      // batted our ghost. Not one still lying where it was found (that is
      // nobody's, and never shown as a ghost), and never one in our mouth: no
      // snatching from a mouth (game/yarnshare.js).
      if (s.toy.active && s.toy.claimed !== false && !s.toy.held) {
        if (s.net) {
          s.net.sendEvent({
            v: 1,
            id: s.playerId,
            type: 'yarn-authority',
            toId: ev.id,
            pos: [s.toy.mesh.position.x, s.toy.mesh.position.z],
          });
        }
        s.toy.retrieve(); // silently: she has it now
      }
    } else if (ev.type === 'yarn-authority') {
      if (ev.toId === s.playerId && Array.isArray(ev.pos) && ev.pos.length === 2) {
        s.toy.setPosition(new THREE.Vector3(ev.pos[0], groundY(s, ev.pos[0], ev.pos[1]) + 0.13, ev.pos[1]));
        s.batReady = true; // freshly acquired — ready to bat right away
        // her last report of it may still be on its way: it is mine now
        s.remoteToy = /** @type {never} */ (null);
        s.yarnGrace = nowSec() + HANDOFF_GRACE_S;
      }
    } else if (ev.type === 'pounce-tag') {
      if (ev.toId !== s.playerId) return;
      s.tagChain = tagState(s.tagChain, { type: 'pounce-tag', fromId: ev.id }, nowSec());
      if (s.tagChain.completed) completeTag(s, ev.id);
    } else if (ev.type === 'tag-back') {
      if (ev.toId === s.playerId) completeTag(s, ev.id);
    } else if (ev.type === 'goal-progress') {
      if (s.goals) applyGoalResult(s, s.goals.noteDuoRemote(ev.goalId));
    } else if (ev.type === 'colony-feed') {
      showPartnerFeed(s, ev);
    } else if (ev.type === 'carry-pick' || ev.type === 'carry-drop') {
      applyRemoteCarry(s, ev);
    } else if (ev.type === 'clan-buddy') {
      applyRemoteBuddy(s, ev);
    } else if (ev.type === 'intruder-fight' || ev.type === 'intruder-done') {
      applyRemoteIntruder(s, ev);
    } else if (ev.type === 'patrol-fight' || ev.type === 'patrol-done') {
      applyRemotePatrol(s, ev);
    } else if (ev.type === 'border-cross') onBorderCross(s, ev);
    else if (ev.type === 'area-life') { if (ev.area === s.areaId && ev.ev && typeof ev.ev === 'object') s.areaLife?.credit?.(ev.ev); } // a story step done by a partner (the Reef's fuse, lab show and hunt; the cave's show)
    else if (ev.type === 'job-step' || ev.type === 'job-two') onJobStep(s, ev);
    else if (ev.type === 'walk-on') onWalkOn(s, ev);
    else if (ev.type === 'walk-on-ask') onWalkOnAsk(s, ev);
    else if (ev.type === 'walk-on-have') onWalkOnHave(s, ev);
  }

  // Clan Life Part 2, Task 5 — a co-walker's fight with the visiting clan cat.
  // Two events are enough because the intruder's walk is the shared clock
  // (a pure function of the area and the wall clock): only "she is holding
  // it" and "how it ended" need the wire; the rounds stay on the fighter's
  // screen. WORLD STATE ONLY, on every device and edition, like tip and
  // carry-drop. The sender must be a remote in this walk, the area this one,
  // the visit the integer visit now on the map (a past or future one is
  // stale), and `fled` exactly a boolean.
  //   fight: a counted, non-local hold, so it faces her cat; if my pill is up
  //     for it, it goes away with a toast. My own fight carries on.
  //   done, fled false: her hold is released; my own fight is still a holder,
  //     so her loss never lets it walk on while I am fighting it.
  //   done, fled true: it flees (a later release is a no-op, so a win beats
  //     a loss in either order). If I am mid-fight on it, I am paid too.
  function applyRemoteIntruder(/** @type {import('../types/gamenet.js').NetSession} */ s, /** @type {import('../types/net.js').EventMsg} */ ev) {
    const intruders = s.intruders;
    if (!intruders || typeof intruders.current !== 'function') return;
    const remote = s.remotes?.list.find((r) => r.playerId === ev.id);
    if (!remote || ev.area !== s.areaId) return;
    if (!Number.isInteger(ev.visit)) return;
    const cur = intruders.current();
    if (!cur || cur.visit !== ev.visit) return;
    if (ev.type === 'intruder-fight') {
      const p = remote.group.position;
      intruders.hold(ev.visit, ev.id, { x: p.x, z: p.z });
      if (s.clanFight?.hideChallengeFor?.(ev.visit)) {
        hud.toast(phrase('fight.alreadyFacing', petNameFor(s, ev.id), cur.member.name));
      }
      return;
    }
    if (typeof ev.fled !== 'boolean') return;
    if (!ev.fled) { intruders.release(ev.visit, ev.id); return; }
    intruders.flee(ev.visit);
    s.clanFight?.chasedOffTogether?.(ev.visit, petNameFor(s, ev.id));
  }

  // The border patrol fight (2026-11-04, ruling B9) — a co-walker's fight
  // with another clan's border patrol warrior (game/borderfight.js sends
  // these). The patrol's walk is the shared clock, so as with intruders only
  // "she is facing it" and "her fight is over" need the wire. WORLD STATE
  // ONLY: no award, no save, and no "together" pay (each kid's outcome is her
  // own; her win doesn't let me pass). The sender must be a remote in this
  // walk, the area this one, the visit the patrol's one id ('patrol'), and
  // `fled` exactly a boolean. fight: a counted, non-local hold, facing her
  // cat; my pill for it goes, with a toast. done: her hold is released (my
  // own fight, if any, still holds it).
  function applyRemotePatrol(/** @type {import('../types/gamenet.js').NetSession} */ s, /** @type {import('../types/net.js').EventMsg} */ ev) {
    const foe = s.rival?.foe;
    if (!foe || typeof foe.current !== 'function') return;
    const remote = s.remotes?.list.find((r) => r.playerId === ev.id);
    if (!remote || ev.area !== s.areaId || ev.visit !== 'patrol') return;
    const cur = foe.current();
    if (!cur || cur.visit !== ev.visit) return;
    if (ev.type === 'patrol-fight') {
      const p = remote.group.position;
      foe.hold(ev.visit, ev.id, { x: p.x, z: p.z });
      if (s.clanFight?.hideChallengeFor?.(ev.visit)) {
        hud.toast(phrase('fight.alreadyFacing', petNameFor(s, ev.id), cur.member.name));
      }
      return;
    }
    if (typeof ev.fled !== 'boolean') return;
    foe.release(ev.visit, ev.id);
  }

  // Clan Life Part 1, Task 6 — a co-walker started or ended a patrol with a
  // clanmate (sent by game/interactions.js). WORLD STATE ONLY: the cat walks
  // beside her cat on my screen; no prompt, no award, no toast, no save. The
  // sender must be a remote in this walk; catId a string naming one of this
  // walk's clan cats (found with list.find, so '__proto__' is just unknown);
  // `on` exactly true or false. A cat already following my cat ignores her
  // `on: true` (startBuddy refuses a cat with a buddy: first one wins on each
  // screen), and her `on: false` lets go only of a cat following her.
  function applyRemoteBuddy(/** @type {import('../types/gamenet.js').NetSession} */ s, /** @type {import('../types/net.js').EventMsg} */ ev) {
    const cats = s.clanCats;
    if (!cats || !Array.isArray(cats.list) || typeof ev.catId !== 'string') return;
    if (ev.on !== true && ev.on !== false) return;
    const remote = s.remotes?.list.find((r) => r.playerId === ev.id);
    if (!remote) return;
    const cat = cats.list.find((c) => c.id === ev.catId);
    if (!cat) return;
    if (ev.on) cats.startBuddy(cat, remote.group, { remote: true });
    else if (cat.buddy?.target === remote.group) cats.endBuddy(cat);
  }

  // v21 3b Task 8 — a co-walker picked something up ('carry-pick') or put it
  // down ('carry-drop', from her E or from rain). Sent by game/interactions.js's
  // pickUpCarryable and putDownCarried. WORLD STATE ONLY: no toast, no points,
  // no feat, no mark, no save — and her drop never becomes a mark of mine.
  // The one touch on my mouth's bookkeeping is a forgetting: when she picks
  // up a thing I had set down, my pending walk-end 'drop' for it is cleared,
  // so I am not left a ghost of a stick she carried away.
  //
  // The item must be one of this walk's carryables (found with list.find, so a
  // '__proto__' id is just an unknown id) and the sender a remote in this walk.
  // If I am holding it, nothing changes for me: a simultaneous grab has no
  // loser between two sisters — both cats hold one. A thing hidden because its
  // holder vanished (`gone`, takeHeldItemsWithRemotes) comes back with the
  // next valid pick or drop for it. A drop's pos must be two finite numbers
  // inside this area's bounds (inclusive: the sender clamps to them), and not
  // on a raised deck (ruling R42: a thing there would land under the boards;
  // a current build never sends one), or it is ignored and the item stays
  // where it was.
  function applyRemoteCarry(/** @type {import('../types/gamenet.js').NetSession} */ s, /** @type {import('../types/net.js').EventMsg} */ ev) {
    const items = s.carry?.items;
    if (!items || typeof ev.itemId !== 'string') return;
    const remote = s.remotes?.list.find((r) => r.playerId === ev.id);
    if (!remote) return;
    // The Market's treats (M7): a partner's grab comes as this same pick with
    // the id 'market-treat-<stall>', for the Market's life (marketlive.js
    // remotePick); a walk without it (NO_MARKET, none) goes on as before.
    if (ev.type === 'carry-pick' && s.market?.remotePick(remote, ev.itemId)) return;
    const item = items.list.find((it) => it.id === ev.itemId);
    if (!item || s.carry.mouth?.held?.id === item.id) return;
    if (ev.type === 'carry-pick') {
      items.hold(item.id, remote.group);
      item.gone = false;
      s.carry.mouth?.dropped?.delete(item.id);
      return;
    }
    const b = s.areaData?.bounds;
    if (!b || !Array.isArray(ev.pos) || ev.pos.length !== 2) return;
    const [x, z] = ev.pos;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return;
    if (typeof s.carry.onDeck === 'function' && s.carry.onDeck(x, z)) return;
    items.placeAt(item.id, x, z);
    item.gone = false;
  }

  // v21 Stream 2 — my partner fed a colony cat on this walk (sent by
  // game/interactions.js's feedStray). DISPLAY ONLY: a toast and a burst at
  // that stray. It never writes the save — the durable feed reaches me
  // through colonysync's next pull, sanitized there like every cloud value.
  // Only on a colony walk (everyone else is my partner), only from my
  // partner's id, and only for a known cat name (isStrayName: CAT_NAMES,
  // KIT_NAMES — a fed kit is fed on a walk too — or LEGENDARY_NAMES), so nothing else can put
  // words on my screen. The toast is textContent (hud.toast), so the
  // partner's pet name is never markup.
  function showPartnerFeed(/** @type {import('../types/gamenet.js').NetSession} */ s, /** @type {import('../types/net.js').EventMsg} */ ev) {
    if (!s.colonyWalk) return;
    const partner = getPartner?.();
    if (!partner || typeof partner.playerId !== 'string' || ev.id !== partner.playerId) return;
    if (!isStrayName(ev.cat)) return;
    const who = safeRemoteName(partner.petName, 'Your partner');
    hud.toast(`${who} fed ${ev.cat} 🐟`);
    const stray = s.strayCats?.strays?.find((c) => c.name === ev.cat);
    if (stray) s.fx?.burst(stray.group.position, 0xf2c14e, 12);
    // Kittypets: fed, so the kittypet collar comes off on my screen too (a
    // colony cat's own wear is left alone; a no-op in Legacy, which has none).
    if (stray) shedKittypetCollar(stray);
  }

  return { petNameFor, turnToFace, completeBoop, completeTag, noteBat, maybeSnipeToast, applyRemoteEvent };
}
