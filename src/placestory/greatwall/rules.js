// MOMO AND THE COLD BEACONS: the beats and the small rules, as pure functions (no THREE, no clock, no saved field: the arc lives for one walk). Nobody chases anyone, nothing hurts, and every beat waits for ever.
//   0 MEET    Momo, the wall-keeper's cat, sits by the Gate: say hello (E, or just stand by her a moment)
//   1 LIGHT   the three beacons (the life's own job: any order, the stairs always open); Momo cannot climb that many stairs
//   2 FOLLOW  the third beacon burns: Momo trots along the shoulder to the end of the ridge, and a magpie hops on ahead, waiting for the cat
//   3 WATCH   the cat and Momo watch the whole wall glow from the end of the ridge
import { MAGPIE_SPOTS, RIDGE_END } from './spots.js';

export const BEAT = Object.freeze({ MEET: 0, LIGHT: 1, FOLLOW: 2, WATCH: 3 });
export const AUTO_R = 3; // standing this near Momo for AUTO_S says hello without a press (nobody is stuck)
export const AUTO_S = 1.2;
export const PAT_R = 2.6; // how near to press E for Momo (generous)
export const TROT = 3; // m/s: Momo's trot east
export const HOP_R = 4.5; // the magpie hops on when the cat is this near its perch
export const HOP_S = 0.9; // a hop takes this long
export const REST_S = 0.7; // and the magpie waits this long before the next
export const NUDGE_S = 75; // this long with no progress and the story helps
export const BEACONS = 3;

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Which beat comes next, given the facts: pure, so a test can step the whole story. `lit` is how many beacons burn. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ met: boolean, lit: number, magpieThere: boolean, momoThere: boolean }} */ f) {
  if (beat === BEAT.MEET && (f.met || f.lit >= 1)) return BEAT.LIGHT; // (lighting a beacon before saying hello is a hello enough)
  if (beat === BEAT.LIGHT && f.lit >= BEACONS) return BEAT.FOLLOW;
  if (beat === BEAT.FOLLOW && f.magpieThere && f.momoThere) return BEAT.WATCH;
  return beat;
}

/** Momo's trot: a straight glide from `at` toward `to` at `speed`, never past it. @param {{ x: number, z: number }} at @param {{ x: number, z: number }} to @param {number} dt @param {number} [speed] */
export function trotStep(at, to, dt, speed = TROT) {
  const d = dist(at, to), most = Math.max(0, speed * dt);
  if (d <= most || d < 1e-6) return { x: to.x, z: to.z, done: true };
  return { x: at.x + ((to.x - at.x) / d) * most, z: at.z + ((to.z - at.z) / d) * most, done: false };
}

/**
 * One step of the magpie's lead. `s` is { i: the perch it is on, hopT: seconds into a hop (-1 = none), rest: seconds still to wait }; the cat's spot is { x, z }. It hops to the next perch when the cat comes near and
 * has rested; it never leaves the cat behind and never goes faster than a hop. `last` is the final perch's index.
 * @param {{ i: number, hopT: number, rest: number }} s @param {{ x: number, z: number }} cat @param {number} dt @param {readonly { x: number, z: number }[]} [spots]
 */
export function magpieStep(s, cat, dt, spots = MAGPIE_SPOTS) {
  const n = { ...s }, last = spots.length - 1;
  if (s.hopT >= 0) {
    n.hopT = s.hopT + dt;
    if (n.hopT >= HOP_S) { n.i = Math.min(last, s.i + 1); n.hopT = -1; n.rest = REST_S; }
    return n;
  }
  n.rest = Math.max(0, s.rest - dt);
  if (n.i < last && n.rest === 0 && dist(cat, spots[n.i]) <= HOP_R) n.hopT = 0;
  return n;
}

/** The magpie is on its last perch, at rest. */
export const magpieThere = (/** @type {{ i: number, hopT: number }} */ s, spots = MAGPIE_SPOTS) => s.i >= spots.length - 1 && s.hopT < 0;
/** Momo is at the end of the ridge. */
export const momoThere = (/** @type {{ x: number, z: number }} */ at) => dist(at, RIDGE_END) < 0.05;
export const nudgeDue = (/** @type {number} */ idle) => idle >= NUDGE_S;
