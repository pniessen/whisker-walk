// What a co-walker did to the shared world, applied on this screen (the fights, the clan cat beside her, what she carries, a job step, a colony feed).
// Lifted out of netevents.js, which routes each event here; nothing in this file sends anything back.
import { phrase } from '../clanphrases.js';
import { isStrayName } from '../straynames.js';
import { shedKittypetCollar } from '../housecats.js';
import { safeRemoteName } from '../net.js';
import { JOB_ID_RE } from '../jobs/jobid.js';
/** @typedef {import('../types/netevents.js').NetSession} NetSession */
/** @typedef {import('../types/netevents.js').NetEvent} NetEvent */
/** @typedef {import('../types/netevents.js').NetHud} NetHud */
/** @typedef {import('../types/netevents.js').ColonyPartner} ColonyPartner */

export function petNameFor(/** @type {NetSession} */ s, /** @type {string | undefined} */ playerId) {
  return s.remotes.list.find((r) => r.playerId === playerId)?.petName ?? 'A friend';
}

// Place jobs: a co-walker finished step `step` of job `job`. Sanitised here (a recipe id of at most 24 letters, digits and dashes; a step 0..4);
// the running job ignores another job's id, an earlier step and a repeat. Nothing is sent back.
export function onJobStep(/** @type {NetSession} */ s, /** @type {NetEvent} */ ev) {
  if (typeof ev.job !== 'string' || ev.job.length > 24 || !JOB_ID_RE.test(ev.job)) return;
  if (typeof ev.step !== 'number' || !Number.isInteger(ev.step) || ev.step < 0 || ev.step > 4) return;
  if (!s.remotes?.list.some((r) => r.playerId === ev.id)) return; // only a co-walker in this walk
  s.job?.credit?.({ job: ev.job, step: ev.step, ...(ev.type === 'job-two' ? { two: ev.done === true } : {}) }); // job-two: a "needs two" moment (jobs/needstwolive.js)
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
export function applyRemoteIntruder(/** @type {NetSession} */ s, /** @type {NetEvent} */ ev, /** @type {NetHud} */ hud) {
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
export function applyRemotePatrol(/** @type {NetSession} */ s, /** @type {NetEvent} */ ev, /** @type {NetHud} */ hud) {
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
export function applyRemoteBuddy(/** @type {NetSession} */ s, /** @type {NetEvent} */ ev) {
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
export function applyRemoteCarry(/** @type {NetSession} */ s, /** @type {NetEvent} */ ev) {
  const items = s.carry?.items;
  if (!items || typeof ev.itemId !== 'string') return;
  const carry = /** @type {NonNullable<NetSession['carry']>} */ (s.carry);
  const remote = s.remotes?.list.find((r) => r.playerId === ev.id);
  if (!remote) return;
  // The Market's treats (M7): a partner's grab comes as this same pick with
  // the id 'market-treat-<stall>', for the Market's life (marketlive.js
  // remotePick); a walk without it (NO_MARKET, none) goes on as before.
  if (ev.type === 'carry-pick' && s.market?.remotePick(remote, ev.itemId)) return;
  const item = items.list.find((it) => it.id === ev.itemId);
  if (!item || carry.mouth?.held?.id === item.id) return;
  if (ev.type === 'carry-pick') {
    items.hold(item.id, remote.group);
    item.gone = false;
    carry.mouth?.dropped?.delete(item.id);
    return;
  }
  const b = s.areaData?.bounds;
  if (!b || !Array.isArray(ev.pos) || ev.pos.length !== 2) return;
  const [x, z] = ev.pos;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return;
  if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return;
  if (typeof carry.onDeck === 'function' && carry.onDeck(x, z)) return;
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
export function showPartnerFeed(/** @type {NetSession} */ s, /** @type {NetEvent} */ ev, /** @type {NetHud} */ hud, /** @type {(() => ColonyPartner | null | undefined) | undefined} */ getPartner) {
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
