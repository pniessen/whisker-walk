// The cat's senses, gifts, scuffle and marks, lifted out of createInteractions: the always-on Twitchy Nose,
// quest trail and Whisker Sense (updateSenses), leaving and claiming gifts at scenic spots, the cross-cat
// scuffle, scratch and border scent marks, and the rest-spot lookup.
//
// One factory over what these read (the progression, hud, audio, log, the player, the live session). They
// assign no outer binding, so nothing needs to move with them. interactions.js calls them from its frame
// scan and E-press handler.

import { hasSkill } from '../skills.js';
import { questTrailStep } from '../questscent.js';
import { FLAT_GROUND } from '../ground.js';
import { GIFT_LEAVE_RANGE } from '../gifts.js';
import { PERSONALITIES } from '../cat/brain.js';
import { SCUFFLE_COST, SCUFFLE_FREEZE } from '../enemies.js';
import { propsFor } from '../propsets.js';
import { markKey, borderMarkId } from '../marks.js';
import { phrase } from '../clanphrases.js';
import { REST_REACH } from '../rests.js';
import { bus } from '../events.js';
import { nowSec } from './util.js';
import { lessonOpen } from './straycare.js';

// SCUFFLE_RANGE is where a cross cat swats. Deliberately well inside the 2.5 m stray greet reach: the swat is
// the price of CROWDING a cross cat, so the reconciliation prompt must be reachable from outside it.
const SCUFFLE_RANGE = 1.4;
// v21 3b Task 11: how close the cat must be to a post, trunk or bollard to
// scratch its mark into it (test/propsets.test.js places every markable's
// standing spot inside this).
const MARK_REACH = 1.2;
// v21 3b Task 12: how close the cat must be to one of a rival's border decals
// to scent over it.
const BORDER_MARK_REACH = 1.0;

export function createInteractSenses({ progression, hud, audio, log, player, getSession }) {
  // ---------------------------------------------------------------------
  // v18 Task 2.3 — Twitchy Nose and Whisker Sense.
  //
  // Both are always-on PERCEPTION abilities, so neither hangs off a keypress:
  // they run from updateSenses below, called once a frame out of
  // updateInteractions. Both are throttled on wall-clock seconds rather than
  // a dt accumulator because updateInteractions is not handed a dt — the
  // per-walk timestamps live on the session, so they reset with the walk.
  //
  // Neither sends anything over the wire, and neither reads anything a
  // co-walker sent: a skilled and an unskilled player in the same room walk
  // see different trails and hear different pings, and the protocol is
  // unchanged. That is the spec's "abilities are local", intact.
  // ---------------------------------------------------------------------

  // How far the nose reaches. Deliberately wider than updateInteractions'
  // 7m/14m collectible REVEAL radius: the point of the ability is to be
  // pulled toward something you cannot see yet.
  const NOSE_RANGE = 22;
  // ...but the trail itself is short. See scent.trailTo — a full-length trail
  // to a 20m target reads as a paved road, not a scent.
  const NOSE_TRAIL_DIST = 6;
  const NOSE_REFRESH = 3.5;   // seconds between relays; decals live 4s
  const NOSE_RETRY = 1;       // cheaper re-check when nothing is in range

  const WHISKER_RANGE = 12;   // spec: "within ~12m of an unfound golden mouse"
  const WHISKER_MIN_GAP = 0.6;  // ping interval right on top of a mouse
  const WHISKER_MAX_GAP = 2.6;  // ...and at the very edge of range

  // The nearest collectible still on the ground, within `range`. A collected
  // one has had its mesh pulled from s.collectibleMeshes (handleInteract's
  // 'collect' branch, and netevents' remote-collect path), so that Map is the
  // authority on "not picked up yet" — including a collectible a co-walker
  // grabbed, which correctly stops drawing a trail to nothing.
  function nearestUncollected(s, catP, range) {
    let best = null;
    let bestD = range;
    for (const c of s.areaData.collectibles) {
      if (!s.collectibleMeshes.has(c.id)) continue;
      const d = Math.hypot(c.x - catP.x, c.z - catP.z);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  function updateSenses(s, catP) {
    const state = progression.state;
    const now = nowSec();

    // --- Twitchy Nose -------------------------------------------------
    if (hasSkill(state, 'twitchy-nose') && s.scent) {
      if (now >= (s.noseNextAt ?? 0)) {
        const target = nearestUncollected(s, catP, NOSE_RANGE);
        // Relaid from wherever the cat is NOW, so the trail keeps turning to
        // follow the player rather than pointing along a stale heading.
        const laid = target ? s.scent.trailTo(catP, target, { maxDist: NOSE_TRAIL_DIST }) : null;
        s.noseNextAt = now + (laid ? NOSE_REFRESH : NOSE_RETRY);
      }
    }

    // --- Quest scent trail --------------------------------------------
    // Not skill-gated and not stalking-gated: it is how the objective is
    // findable at all. Reduced motion halves the prints, never removes them.
    // updateInteractions carries no dt, so `since` is read off the same
    // wall clock the other sense throttles use.
    const sinceLay = now - (s.questTrailAt ?? -Infinity);
    const qt = questTrailStep({
      quest: s.quest, scent: s.scent, catPos: catP,
      since: sinceLay, reducedMotion: !!getSession?.()?.reducedMotion,
    });
    if (qt.laid) s.questTrailAt = now;

    // --- Whisker Sense ------------------------------------------------
    if (hasSkill(state, 'whisker-sense') && s.goldMice) {
      if (now >= (s.whiskerNextAt ?? 0)) {
        // The LIVE found list, re-read per ping. state.golden is the player's
        // own record of which mice they have caught, so a mouse already found
        // — this walk, a previous walk, or a save restored mid-session —
        // cannot ping. (goldMice.list is unfound-only by construction too;
        // this is the belt to that pair of braces. See goldmice.js.)
        const found = new Set(Array.isArray(state.golden) ? state.golden : []);
        const near = s.goldMice.nearestUnfound(catP, WHISKER_RANGE, found);
        if (near) {
          const closeness = 1 - near.dist / WHISKER_RANGE;    // 0 at the edge, 1 on top
          s.whiskerNextAt = now + WHISKER_MAX_GAP - (WHISKER_MAX_GAP - WHISKER_MIN_GAP) * closeness;
          // A sparkle a step out from the cat's nose, ON the bearing to the
          // mouse: the ping says "something is near", the shimmer says which
          // way. Never at the mouse itself — that would hand the player the
          // location outright and make the hunt a walk.
          const dx = near.mouse.x - catP.x;
          const dz = near.mouse.z - catP.z;
          const len = Math.hypot(dx, dz) || 1;
          const at = catP.clone();
          at.x += (dx / len) * 1.1;
          at.z += (dz / len) * 1.1;
          at.y += 0.45;
          s.fx?.shimmer(at, 0xf2c14e, 10);
          audio.whiskerPing(closeness);
        } else {
          s.whiskerNextAt = now + 0.5;
        }
      }
    }
  }

  // -------------------------------------------------------------------
  // v18 Task 3.2 — Gift Paws.
  //
  // Two halves, both here because this module owns the prompt scan and the
  // proximity grants: leaving a gift at a scenic spot (the E prompt below)
  // and a visitor turning up with one they found (claimFoundGift).
  //
  // Neither half sends or reads a network event. Real-time discovery by a
  // LIVE co-walker is deliberately NOT built — it would need a new broadcast
  // kind, which the wave's non-goals forbid. See src/gifts.js's header for
  // the full ruling.
  // -------------------------------------------------------------------

  // The nearest scenic spot the cat could stash something at: in range, and
  // not already holding one of this player's gifts. s.gifts.list is the
  // authority on "already holding one" — it is built from the save at walk
  // start and gains anything left during this walk, so the prompt can never
  // offer a spot twice.
  function openScenicNear(s, catP) {
    const taken = new Set(s.gifts.list.map((g) => g.spot));
    const g = s.ground ?? FLAT_GROUND; // R10: only a spot on her own level
    let best = /** @type {{ id: string, x: number, z: number, label?: string } | null} */ (null);
    let bestD = GIFT_LEAVE_RANGE;
    for (const sc of s.areaData.scenics ?? []) {
      if (taken.has(sc.id)) continue;
      // The Pines' island finds are not gift spots: with no stash there, no
      // ghost can ever bring a gift from it.
      if (sc.gifts === false) continue;
      const d = Math.hypot(sc.x - catP.x, sc.z - catP.z);
      if (d < bestD && g.sameLevel(catP.x, catP.z, sc.x, sc.z)) {
        bestD = d;
        best = sc;
      }
    }
    return best;
  }

  // A visitor (stray or ghost) hands over a gift this player stashed on an
  // earlier walk. `holder` is whichever object carries it, `who` is the
  // display name already decorated by the caller.
  //
  // progression.claimGift is the SINGLE gate: it removes the gift from the
  // save and returns false if it was not there, so a second frame inside the
  // 3m radius, a stray and a ghost both somehow holding it, or a save
  // reloaded mid-walk can none of them pay twice.
  function claimFoundGift(s, holder, who) {
    const gift = holder.foundGift;
    holder.foundGift = null;
    if (!gift || !progression.claimGift?.(gift.area, gift.spot)) return;
    log.awardOnce('gift', `gift-found-${gift.area}-${gift.spot}`,
      `${who} found the gift you left at ${gift.label}! 🎁`);
    const entry = s.gifts?.list?.find((g) => g.spot === gift.spot);
    if (entry) s.gifts.remove(entry);
    s.fx?.burst(holder.group.position, 0xe05a7a, 14);
  }

  // -------------------------------------------------------------------
  // v20 Ruffled Fur — the scuffle. Crowd a cross cat and it swats you.
  //
  // D6: built from what was then the ONE hostile mechanic in the game, the
  // old critter dog's scare (retired in v21 3b Task 16 — today's yard dog
  // freezes nobody) — freezeTime = 1.5, player.halt(), the `scared` pose and
  // a toast. Note the pose is not played here: avatar.js derives it from
  // s.freezeTime (`if (s.freezeTime > 0) pose = 'scared'`), so setting the
  // timer IS playing the pose. There are no hit points, no health bar and no way
  // to lose a walk. Everything genuinely new is the point cost (D3) and the
  // rate limit, both of which are enemies.js's.
  //
  // Called once per stray per frame out of updateInteractions' existing
  // stray loop, so it adds no second pass over 22 cats.
  // -------------------------------------------------------------------
  function maybeScuffle(s, stray, catP) {
    if (!stray.cross) return;
    // The guided first walk (steps 1 to 5): nobody swats a new child.
    if (lessonOpen(s)) return;
    // Clan Life Part 2: never beside a fight, nor while its challenge is up,
    // so a cross stray can't cost points while the kid is reading a move.
    if (s.fight || s.clanFight?.uiShowing) return;
    // GUARD ONE, which enemies.js explicitly leaves to the call site because
    // it is a session read that module has no handle on: never fire while
    // the player is already frozen. Without it, a cross cat you happen to be
    // standing next to would swat again the instant each 1.5s freeze expired
    // — a freeze-lock, and a drain on a player who is merely walking past.
    if (s.freezeTime > 0) return;
    if (stray.group.position.distanceTo(catP) >= SCUFFLE_RANGE) return;
    // GUARD TWO, and the ONLY thing permitted to authorise a deduction:
    // at most once per cat and at most SCUFFLE_MAX_PER_WALK (3) times per
    // walk. allowScuffle mutates on success — enemies.js models it on
    // walk.js's sendGate.allow for exactly this reason — so the rate limit
    // cannot be forgotten by a later edit at this site. A session with no
    // enemy log (a stand-in in a test) never scuffles at all.
    if (!s.enemies?.allowScuffle(stray.name)) return;

    audio.hiss();
    bus.emit('tip', { id: 'hiss', name: stray.name });
    s.fx?.burst(stray.group.position, 0xd8cdb8, 10);   // a dust-puff scuffle
    // D3, and the one place this wave is allowed to subtract. deductPoints
    // touches state.points ONLY and floors at zero — state.lifetimePoints,
    // the sole input to the rank ladder, is never touched, so a bad walk can
    // never demote a hard-won title. It returns what was ACTUALLY taken, so
    // a player already at zero gets the hiss and the freeze but no phantom
    // "-5", and the HUD counter is refreshed off the live save (main.js only
    // repaints it on a 'discovery' event, and a deduction is not one).
    const lost = progression.deductPoints?.(SCUFFLE_COST) ?? 0;
    if (lost > 0) hud.setPoints?.(progression.state.points);
    // The old dog scare's breed rule, verbatim: 'fearless' and 'steady' cats are
    // not cowed, so they skip the freeze/halt/toast block. What sits OUTSIDE
    // that block is deliberately the same shape too — the bark plays for
    // everyone, and so do the hiss, the dust and the cost. The special
    // governs the player's NERVE, which is precisely what the freeze models;
    // it is not a discount on the swat, and letting two breeds walk through
    // the feature for free would delete the sting D3 exists to deliver.
    const special = PERSONALITIES[s.cat.userData.breed]?.special;
    const paid = lost > 0 ? ` −${lost} 🐾` : '';
    if (special !== 'fearless' && special !== 'steady') {
      s.freezeTime = SCUFFLE_FREEZE;
      player.halt();                 // frozen means frozen — no sliding
      hud.toast(`${stray.name} swats you! You freeze.${paid} 🙀`);
    } else {
      hud.toast(`${stray.name} takes a swipe — you hold your ground.${paid}`);
    }
  }

  // Each area's markables, read once: propsFor hands back a fresh deep copy,
  // too dear for every frame. Curated data that never changes while the game
  // runs, so one copy per area serves every walk.
  const markablesByArea = new Map();
  function markablesIn(areaId) {
    let list = markablesByArea.get(areaId);
    if (!list) {
      list = propsFor(areaId).markables;
      markablesByArea.set(areaId, list);
    }
    return list;
  }

  // The nearest markable within MARK_REACH that has no uncontested scratch of
  // mine on it, or null. "Mine" is read off the marks renderer's own list,
  // which sync() rebuilds from the save whenever a mark is added and which
  // setContested updates when a rival scents one over — so no save copy is
  // made per frame. (A scratch on a current markable is always drawn, so the
  // list holds every one there is.)
  function markableToScratch(s, catP) {
    const drawn = s.playerMarks.list;
    let best = null;
    let bestD = MARK_REACH;
    const g = s.ground ?? FLAT_GROUND; // R10: only a post on her own level
    for (const m of markablesIn(s.areaId)) {
      const d = Math.hypot(m.x - catP.x, m.z - catP.z);
      if (d >= bestD || !g.sameLevel(catP.x, catP.z, m.x, m.z)) continue;
      const key = markKey({ kind: 'scratch', id: m.id });
      if (drawn.some((e) => e.key === key && !e.contested)) continue;
      best = m;
      bestD = d;
    }
    return best;
  }

  // The nearest of the rival's rendered border decals within BORDER_MARK_REACH
  // whose ring has no border mark of mine, as { index, ring, x, z } (index is
  // the decal's place in borderMarks.list, ring its place in the full ring:
  // they differ on the low tier), or null. "Mine" is read off the marks
  // renderer's list, as markableToScratch does: nothing is copied per frame.
  function borderDecalToScent(s, catP) {
    const decals = s.rival.borderMarks.list;
    const drawn = s.playerMarks.list;
    let best = /** @type {{ index: number, ring: unknown, x: number, z: number } | null} */ (null);
    let bestD = BORDER_MARK_REACH;
    const g = s.ground ?? FLAT_GROUND; // R10: only a mark on her own level
    for (let i = 0; i < decals.length; i++) {
      const d = decals[i];
      const dist = Math.hypot(d.x - catP.x, d.z - catP.z);
      if (dist >= bestD || !g.sameLevel(catP.x, catP.z, d.x, d.z)) continue;
      const key = markKey({ kind: 'border', id: borderMarkId(s.areaId, d.ring) });
      if (drawn.some((e) => e.key === key)) continue;
      best = { index: i, ring: d.ring, x: d.x, z: d.z };
      bestD = dist;
    }
    return best;
  }

  // A mark's `at`: now, or one past the same-key mark already in the save if
  // that one is newer (the clock stepped back). marks.js keeps the newer of two
  // same-key marks, so a re-mark stamped earlier would be dropped silently.
  function markStamp(s, key) {
    const prior = progression.marksIn(s.areaId).find((m) => markKey(m) === key);
    const now = Date.now();
    return prior && Number.isFinite(prior.at) ? Math.max(now, prior.at + 1) : now;
  }

  // Write one private mark and redraw this area's marks. Marks pay nothing,
  // record no feat, and never go on any wire.
  function leaveMark(s, mark) {
    const full = { contested: false, item: null, ...mark, at: markStamp(s, markKey(mark)) };
    if (!progression.addMark(s.areaId, full)) return false;
    s.playerMarks?.sync(progression.marksIn(s.areaId));
    // Task 6: a clanmate on patrol with me marks it too. Display only.
    if (s.clanBuddy) { s.clanCats?.markBeside?.(s.clanBuddy); hud.toast(phrase('mark.buddyToo', s.clanBuddy.name)); }
    return true;
  }

  // The nearest drink / eat / nap spot within REST_REACH, or null: only from
  // the ground (never perched, never swimming), never while a rest is already
  // on (no "curl up for a nap" over a sleeping cat), and only with the walk's
  // rests (a stand-in test session without them never offers one).
  function restInReach(s, catP) {
    if (!s.rests || s.rest || s.perched || player.inWater) return null;
    return s.rests.nearest(catP, REST_REACH);
  }

  return { updateSenses, openScenicNear, claimFoundGift, maybeScuffle, markableToScratch, borderDecalToScent, leaveMark, restInReach };
}
