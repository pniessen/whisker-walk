// =============================================================================
// THE ZINC QUAYS (slice 2: life). THE LIFE'S MOVES: where each animal is at any moment, as a pure function of one clock T and the cat's spot. Plain data and numbers: no THREE, no clock, no
// Math.random. Every route is parislifeplan.js's (Zinc, the baker's cat, the pigeons and the sparrows; animals only, no people); each one walks its short route to the end, rests, and walks
// back. Within its own radius an animal turns to look at the cat, gently, and nothing ever flees, chases or blocks: the pigeons are friends and nobody hunts. Under reduced motion every
// animal holds still at its spot. The ambient sound spots (the plan's) pick EXISTING sounds only (src/audiosounds.js). North is -z; an animal faces +z at yaw 0.
// Part of the lazy stage (parisstageb.js); nothing here runs at start-up.
// =============================================================================

import * as L from './parislifeplan.js';

/** The clock the life holds at under reduced motion. */
export const STILL_T = 0;

/** @typedef {{ id: string, kind: 'cat' | 'pigeon' | 'sparrow', coat: string, route: readonly { x: number, z: number }[], speed: number, pause: number, near: number, offset: number }} Animal */

const path = (/** @type {{ route: readonly (readonly { x: number, z: number }[])[] }} */ a) => a.route[0];
/**
 * Every animal, in a fixed order: Zinc, the baker's cat, the three pigeons, the two sparrows. `speed` is metres a second along the route, `pause` the rest at each end (seconds),
 * `near` the metres within which it looks at the cat.
 */
export const ANIMALS = /** @type {readonly Animal[]} */ (Object.freeze([
  Object.freeze({ id: 'zinc', kind: 'cat', coat: 'zinc', route: path(L.ZINC), speed: 0.35, pause: 9, near: 8, offset: 0 }),
  Object.freeze({ id: 'baker', kind: 'cat', coat: 'baker', route: path(L.BAKER_CAT), speed: 0.25, pause: 12, near: 6, offset: 5 }),
  ...L.PIGEONS.map((p, i) => Object.freeze({ id: `pigeon${i}`, kind: 'pigeon', coat: 'pigeon', route: path(p), speed: 0.5, pause: 4 + i, near: 3.5, offset: 2 + i * 3.1 })),
  ...L.SPARROWS.map((p, i) => Object.freeze({ id: `sparrow${i}`, kind: 'sparrow', coat: 'sparrow', route: path(p), speed: 1.1, pause: 2.2, near: 3, offset: 1 + i * 1.7 })),
]));

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The angle a turned toward b by the fraction k (the short way round). */
export const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

/** The route's length and its point and heading at a distance along it (clamped to the ends). */
function along(/** @type {Animal['route']} */ r, /** @type {number} */ s, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  let left = Math.max(0, s);
  for (let i = 1; i < r.length; i++) {
    const dx = r[i].x - r[i - 1].x, dz = r[i].z - r[i - 1].z, len = Math.hypot(dx, dz);
    if (left <= len || i === r.length - 1) {
      const k = len > 0 ? Math.min(1, left / len) : 0;
      out.x = r[i - 1].x + dx * k; out.z = r[i - 1].z + dz * k; out.yaw = len > 0 ? Math.atan2(dx, dz) : 0;
      return out;
    }
    left -= len;
  }
  out.x = r[0].x; out.z = r[0].z; out.yaw = 0;
  return out;
}
const lengthOf = (/** @type {Animal['route']} */ r) => { let n = 0; for (let i = 1; i < r.length; i++) n += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); return n; };

/**
 * `a` at clock T with the cat at `cat` (or undefined). Writes into `out` and returns it: x, z, yaw (the way it faces), `walk` (0 resting, 1 walking), `look` (0 to 1: how far it has
 * turned to the cat) and `near` (the cat is within its radius). Reduced motion (`still`): at its spot, facing along its route, never turning.
 */
export function animalPose(/** @type {Animal} */ a, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, z: number, yaw: number, walk: number, look: number, near: boolean }} */ out, still = false) {
  const len = lengthOf(a.route), leg = len / a.speed, cycle = 2 * (leg + a.pause);
  const t = still || !Number.isFinite(T) || cycle <= 0 ? 0 : (((T + a.offset) % cycle) + cycle) % cycle;
  let s = 0, back = false;
  out.walk = 0;
  if (t < a.pause) s = 0;
  else if (t < a.pause + leg) { s = (t - a.pause) * a.speed; out.walk = 1; }
  else if (t < 2 * a.pause + leg) { s = len; back = true; }
  else { s = len - (t - 2 * a.pause - leg) * a.speed; back = true; out.walk = 1; }
  const here = along(a.route, s, out);
  if (back) here.yaw += Math.PI; // on the way back (or rested at the far end, turned round for it)
  const d = cat ? Math.hypot(cat.x - out.x, cat.z - out.z) : Infinity;
  out.near = d <= a.near;
  out.look = still ? 0 : (1 - ease(a.near - 1.5, a.near + 1.5, d)) * (1 - 0.8 * out.walk);
  if (out.look > 0 && cat) out.yaw = turn(out.yaw, Math.atan2(cat.x - out.x, cat.z - out.z), out.look);
  return out;
}

// ---- the ambient sound spots: existing sounds only ------------------------------------------------------------------------------------
/** How close (metres) the cat must be for a spot to sound, and the seconds between its sounds. */
export const SOUND_NEAR = 9;
export const SOUND_PERIOD = 14;
/**
 * What each spot of the plan plays, by its `kind`: [the sound's name in src/audiosounds.js, volume, pitch, how many periods between sounds]. Only sounds the game already has.
 * The bridge's wind has no existing sound, so it stays quiet.
 * @type {Readonly<Record<string, readonly [string, number, number, number] | null>>}
 */
export const SOUND_OF = Object.freeze({
  quay: /** @type {const} */ (['trill', 0.3, 1.25, 1]), // the quay's sparrows
  towpath: /** @type {const} */ (['creak', 0.35, 1, 1]), // the barge at its mooring
  bridge: null,
  garden: /** @type {const} */ (['rideBell', 0.3, 1, 2]), // the carousel's bell
  square: /** @type {const} */ (['bell', 0.5, 1, 3]), // a distant bell by the bakery
});
/** The indexes of L.SOUND_SPOTS the cat is close enough to hear (none without a cat). */
export function soundsNear(/** @type {{ x: number, z: number } | undefined} */ cat) {
  /** @type {number[]} */ const out = [];
  if (!cat) return out;
  L.SOUND_SPOTS.forEach((s, i) => { if (Math.hypot(cat.x - s.x, cat.z - s.z) <= SOUND_NEAR) out.push(i); });
  return out;
}
