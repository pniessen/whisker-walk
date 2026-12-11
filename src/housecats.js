// Kittypet rules: pure functions, no THREE, nothing written to the save.
// A kittypet is a stray whose name is in KITTYPET_NAMES; everything here is
// derived from the stored name and the edition.

import { isKittypetName, KITTYPET_NAMES, CAT_NAMES } from './straynames.js';
import { seedFromCode, mulberry32 } from './rng.js';
import { TERRITORY_AREAS } from './colony.js';
import { words } from './wordset.js';
import { phrase } from './clanphrases.js';

// The wander roll is per UTC day and territory (spec section 3 builder note):
// the same day boundary as the daily race's date and the streak in
// game/walk.js (both a UTC toISOString day). It never draws from walkRng or
// the strays' stream, and adds nothing on the wire.

export const KITTYPET_COLLAR = 'bell';
export const KITTYPET_COLLARS = Object.freeze({ Duchess: 'heart' });

/** @param {{ colony?: { cats?: unknown } } | null | undefined} state @param {string} name */
function inColony(state, name) {
  const cats = /** @type {{ name?: string }[] | undefined} */ (state?.colony?.cats);
  return Array.isArray(cats) && cats.some((c) => c?.name === name);
}

// collarFor(state, name) → a shop collar id, or null. The collar comes off once the cat is in the colony (tamed or not).
/** @param {{ colony?: { cats?: unknown } } | null | undefined} state @param {string} name @returns {string | null} */
export function collarFor(state, name) {
  if (!isKittypetName(name) || inColony(state, name)) return null;
  return Object.prototype.hasOwnProperty.call(KITTYPET_COLLARS, name) ? KITTYPET_COLLARS[/** @type {'Duchess'} */ (name)] : KITTYPET_COLLAR;
}

export const WANDER_AREAS = Object.freeze(['woods', 'river', 'moor']);
export const WANDER_ODDS = 1 / 5;
// The twelve kittypets that are ordinary stray names (Duchess is legendary).
export const WANDER_NAMES = Object.freeze(KITTYPET_NAMES.filter((n) => CAT_NAMES.includes(n)));

// wandererFor(areaId, ymd, colonyNames) -> a name or null. One visitor per
// territory per UTC day; if that cat is already in the colony the day is
// empty (no re-pick, so partners agree).
/** @param {string} areaId @param {string} ymd @param {string[]} [colonyNames] */
export function wandererFor(areaId, ymd, colonyNames = []) {
  if (typeof areaId !== 'string' || !WANDER_AREAS.includes(areaId)) return null;
  if (typeof ymd !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const r = mulberry32(seedFromCode(`${ymd}-wander-${areaId}`));
  const u = r();
  const pick = r();
  if (u >= WANDER_ODDS) return null;
  const name = WANDER_NAMES[Math.floor(pick * WANDER_NAMES.length)];
  return Array.isArray(colonyNames) && colonyNames.includes(name) ? null : name;
}

// A colony walk is partner-only, so the colony is shared; off one the roll
// reads only the date and the area, so every co-walker agrees.
/** @param {{ colony?: { cats?: unknown } } | null | undefined} state @param {string} areaId @param {{ ymd: string, colonyWalk?: boolean, isDen?: boolean }} [opts] */
export function walkWanderer(state, areaId, { ymd, colonyWalk, isDen } = /** @type {any} */ ({})) {
  if (isDen) return null;
  const cats = state?.colony?.cats;
  const names = colonyWalk && Array.isArray(cats) ? cats.map((c) => c?.name) : [];
  return wandererFor(areaId, ymd, names);
}

// Kittypets stay out of a territory's ordinary cast.
/** @param {unknown} areaId */
export function territoryCastExcludes(areaId) {
  return typeof areaId === 'string' && TERRITORY_AREAS.includes(areaId) ? KITTYPET_NAMES : [];
}

// How many cats walk.js hands createStrayCats. createStrayCats counts the fed
// colony cats inside that number, so the wanderer takes an ordinary loner's
// slot, never a colony cat's: the count drops by one only while there is an
// ordinary loner to drop (loners > fedHere); otherwise the wanderer is extra.
/** @param {number} loners @param {number} fedHere @param {boolean} hasWanderer */
export function wanderStrayCount(loners, fedHere, hasWanderer) {
  return hasWanderer && loners > fedHere ? loners - 1 : loners;
}

export const WANDER_STEP = 6;
export const WANDER_CAMP_GAP = 6;

// A point WANDER_STEP m from spawn toward the middle (0, 0), stopping at the
// middle when spawn is nearer it than that; the caller passes it through
// clearSpot.
/** @param {{ x: number, z: number }} spawn */
export function wanderStart(spawn) {
  const d = Math.hypot(spawn.x, spawn.z);
  if (d === 0) return { x: spawn.x - WANDER_STEP, z: spawn.z };
  const step = Math.min(WANDER_STEP, d);
  return { x: spawn.x - (spawn.x / d) * step, z: spawn.z - (spawn.z / d) * step };
}

// wanderSpotFor(start, isWalkable, camp) -> {x, z} or null. start if it is
// walkable and at least camp.r + WANDER_CAMP_GAP from the camp centre; else the
// first passing point on rings 0.5..6 m (16 angles each); else null.
/** @param {{ x: number, z: number }} start @param {(x: number, z: number) => boolean} isWalkable @param {{ cx: number, cz: number, r: number } | null | undefined} camp */
export function wanderSpotFor(start, isWalkable, camp) {
  /** @param {number} x @param {number} z */
  const ok = (x, z) => isWalkable(x, z)
    && (!camp || Math.hypot(x - camp.cx, z - camp.cz) >= camp.r + WANDER_CAMP_GAP);
  if (ok(start.x, start.z)) return { x: start.x, z: start.z };
  for (let ring = 1; ring <= 12; ring++) {
    const rad = ring * 0.5;
    for (let k = 0; k < 16; k++) {
      const a = (k * 2 * Math.PI) / 16;
      const x = start.x + Math.cos(a) * rad, z = start.z + Math.sin(a) * rad;
      if (ok(x, z)) return { x, z };
    }
  }
  return null;
}

// The toast when the day's wanderer is in this walk. Clan Edition only (the
// caller checks), so there is no Legacy wording.
/** @param {string | null} name */
export function wanderArrivalLine(name) {
  return phrase('house.arrival', name, words().OUTSIDE_WORDS.house, words().PLACE_WORDS.town);
}

// The arrival line waits on the session (walk.js sets session.arrivalLine)
// until the walk starts: under the Ready? card a toast would never be seen.
// main.js takes it on the first engage; it is given once, then cleared.
/** @param {{ arrivalLine?: string | null } | null | undefined} session */
export function takeArrivalLine(session) {
  const line = session?.arrivalLine;
  if (session) session.arrivalLine = null;
  return typeof line === 'string' && line ? line : null;
}

// Once fed, a kittypet's collar comes off for the rest of the walk (owner
// decision 3); collarFor leaves it off from the next walk on. Only a
// non-colony kittypet: a colony cat's own wear is never on a non-colony stray,
// so any collar on one is the kittypet collar. It is only unhooked: its
// geometry and materials may be shared, so nothing is disposed.
/** @param {{ colony?: unknown, name?: string, group?: { getObjectByName?: (n: string) => import('three').Object3D | undefined } } | null | undefined} stray */
export function shedKittypetCollar(stray) {
  if (!stray || stray.colony || !isKittypetName(stray.name)) return false;
  const collar = stray.group?.getObjectByName?.('collar');
  if (!collar) return false;
  // the head forgets it too, so the animator never carries it on the neck again
  const head = collar.parent;
  collar.removeFromParent();
  if (head?.userData?.collar === collar) delete head.userData.collar;
  return true;
}

// Said once, on the first feed of a wanderer: she stays where she was found,
// so tell the kid where to come back to. Clan Edition only (the caller checks).
/** @param {string} name @param {string} placeLabel */
export function wanderStayLine(name, placeLabel) {
  return `${name} will wait for you here in ${placeLabel} 🐾`;
}

// The tamed-now toast for a kittypet in Clan Edition.
/** @param {string} name */
export function kittypetTamedLine(name) {
  return phrase('house.joined', name, words().PLACE_WORDS.town);
}
