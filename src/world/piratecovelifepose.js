// =============================================================================
// PIRATE COVE (slice 2: life). WHERE THE LIFE IS AT ANY MOMENT, as pure functions of one clock T and the cat's spot: the gulls turn their heads toward the cat, the crabs scuttle along their two-point
// routes and slip into their holes when the cat comes close, and the tide's water line rises and falls. Plain numbers: no THREE, no clock, no Math.random. piratecovelife.js draws from these;
// test/piratecove.contract.test.js reads them. The cultural-care rules (spec section 5) bind: gulls and crabs only, nothing swoops, takes, chases or hurts. North is -z; a creature faces +z at yaw 0.
// =============================================================================

import { GULLS, CRABS, TIDE } from './piratecovelifeplan.js';

/** The clock the life holds at under reduced motion (a seeded still frame). */
export const STILL_T = 37.7;
/** How far away each kind notices the cat (metres): the gulls look, the crabs hide (fully hidden inside `hide`, fully out beyond `out`). */
export const NOTICE = Object.freeze({ gull: 12, crab: Object.freeze({ hide: 2.2, out: 4.2 }) });
/** The ambient sound spots' calls, parallel to SOUND_SPOTS: existing sounds only (src/audiosounds.js peep, creak). */
export const SOUND_CALLS = Object.freeze([
  Object.freeze({ call: 'peep', volume: 0.35 }), // the gulls' cries over the beach
  Object.freeze({ call: 'creak', volume: 0.3 }), // the timbers on the deck
  Object.freeze({ call: 'creak', volume: 0.2 }), // the wind in the rope and the dock's planks
]);
export const SOUND_NEAR = 9;
export const SOUND_PERIOD = 12;
/** Seconds for the tide to rise and fall once. */
export const TIDE_PERIOD = 240;

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A triangle wave 0..1..0 of u. */
const tri = (/** @type {number} */ u) => { const f = u - Math.floor(u); return f < 0.5 ? f * 2 : 2 - f * 2; };

/** The tide's water-line offset in metres at T (+ is toward the beach); at rest (reduced motion) it is the middle. */
export function tideOffset(/** @type {number} */ T) {
  return Math.sin((T / TIDE_PERIOD) * Math.PI * 2) * (TIDE.riseM / 2);
}

/** Gull i: how strongly it has noticed the cat (0..1) and the yaw it faces. `cat` may be undefined (it then looks out to sea, north, with a slow idle glance). */
export function gullPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, z: number, yaw: number, look: number, glance: number }} */ out) {
  const g = GULLS[i], d = cat ? Math.hypot(cat.x - g.x, cat.z - g.z) : Infinity;
  out.x = g.x; out.z = g.z;
  out.look = 1 - smooth(NOTICE.gull - 3, NOTICE.gull, d);
  out.glance = Math.sin(T * 0.7 + i * 2.1) * 0.35; // an idle turn of the head, side to side
  const toCat = cat ? Math.atan2(cat.x - g.x, cat.z - g.z) : Math.PI;
  const seaward = Math.PI + out.glance; // facing north, the sea
  // blend the two headings the short way round
  let diff = toCat - seaward; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  out.yaw = seaward + diff * out.look;
  return out;
}

/** Crab i: where it is on its route at T, how far out of its hole it is (0 hidden, 1 out) and the way its body points (sideways to the route). */
export function crabPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, z: number, yaw: number, out: number }} */ out) {
  const c = CRABS[i], [a, b] = c.route;
  // a slow, seeded back and forth with a rest at each end (the triangle is clamped so the crab pauses, then scuttles)
  const u = Math.min(1, Math.max(0, (tri(T * 0.045 + i * 0.173) - 0.15) / 0.7));
  out.x = a.x + (b.x - a.x) * u; out.z = a.z + (b.z - a.z) * u;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2; // sideways to the way it travels
  const d = cat ? Math.hypot(cat.x - out.x, cat.z - out.z) : Infinity;
  out.out = smooth(NOTICE.crab.hide, NOTICE.crab.out, d);
  return out;
}
