// The Long Hill, slice 2: where the three animals are and which way they look, and when a sound spot speaks. PURE: functions of the life's one clock T (seconds) and the cat's spot; no THREE, no random
// number, no clock. Each animal loops its spot and its short route (hillpathlifeplan.js): it stands a while at each stop, then pads to the next at a slow pace. It only ever TURNS ITS HEAD to the cat
// within a few metres (the fox first stops and watches, shy and still); nothing chases, flees, blocks or is solid. Under reduced motion the caller holds T at STILL_T, so all of it stands still.
import { TEAHOUSE_CAT, OLD_CAT, FOX, SOUND_SPOTS } from './hillpathlifeplan.js';
import { terrainY } from './hillpathground.js';

export const STILL_T = 37.5; // the held moment under reduced motion: every animal stands at a stop
const TAU = Math.PI * 2;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return a + d * k; };

/** Per animal: how fast it walks (m/s), how long it stands at each stop (s), how far away it notices the cat (m), a phase so the three are never in step. */
export const BEHAVIOUR = Object.freeze({
  teahouseCat: Object.freeze({ pace: 0.45, dwell: 7, notice: 6, phase: 3 }),
  oldCat: Object.freeze({ pace: 0.3, dwell: 11, notice: 5, phase: 9 }),
  fox: Object.freeze({ pace: 0.7, dwell: 6, notice: 7, phase: 5 }),
});
/** The fox sits and watches (still, no step) when the cat is within this many metres: shy, and never in the way. */
export const FOX_WATCH = 3.5;

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ x: number, y: number, z: number, yaw: number, head: number, walking: boolean, watching: boolean, step: number }} Pose */
/** @typedef {{ stops: XZ[], legs: number[], cycle: number, b: { pace: number, dwell: number, notice: number, phase: number } }} Loop */

/** @returns {Loop} */
function loopOf(/** @type {{ spot: XZ, route: readonly XZ[] }} */ def, /** @type {{ pace: number, dwell: number, notice: number, phase: number }} */ b) {
  const stops = [def.spot, ...def.route];
  const legs = stops.map((s, i) => { const n = stops[(i + 1) % stops.length]; return Math.hypot(n.x - s.x, n.z - s.z); });
  return { stops, legs, cycle: legs.reduce((t, l) => t + b.dwell + l / b.pace, 0), b };
}
export const LOOPS = Object.freeze({ teahouseCat: loopOf(TEAHOUSE_CAT, BEHAVIOUR.teahouseCat), oldCat: loopOf(OLD_CAT, BEHAVIOUR.oldCat), fox: loopOf(FOX, BEHAVIOUR.fox) });

/** Where the animal of `loop` is at T with the cat at `cat`: fills and returns `out`. `head` is the head's turn from the body (radians, at most about 1); `step` is a walking phase for the legs. */
export function poseAt(/** @type {Loop} */ loop, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose} */ out) {
  const { stops, legs, cycle, b } = loop;
  let t = (((T + b.phase) % cycle) + cycle) % cycle, i = 0;
  while (true) { // find the stop-and-leg we are in (at most three)
    const walk = legs[i] / b.pace;
    if (t < b.dwell + walk) break;
    t -= b.dwell + walk; i = (i + 1) % stops.length;
  }
  const a = stops[i], n = stops[(i + 1) % stops.length], walk = legs[i] / b.pace;
  const walking = t >= b.dwell, k = walking ? clamp01((t - b.dwell) / walk) : 0, s = k * k * (3 - 2 * k);
  out.x = a.x + (n.x - a.x) * s; out.z = a.z + (n.z - a.z) * s;
  out.y = terrainY(out.x, out.z);
  const way = Math.atan2(n.x - a.x, n.z - a.z);
  out.yaw = way;
  out.walking = walking; out.watching = false;
  out.step = walking ? T * 5 : 0;
  out.head = 0;
  if (cat) {
    const d = Math.hypot(cat.x - out.x, cat.z - out.z);
    const care = 1 - ease(b.notice - 1.5, b.notice + 0.5, d); // 0 far away, 1 near
    if (care > 0) {
      const at = Math.atan2(cat.x - out.x, cat.z - out.z);
      if (!walking) out.yaw = turn(way, at, 0.85 * care); // standing: the body turns most of the way to her
      let rel = turn(out.yaw, at, 1) - out.yaw;
      while (rel > Math.PI) rel -= TAU; while (rel < -Math.PI) rel += TAU;
      out.head = Math.max(-1, Math.min(1, rel)) * care; // the head does the rest
    }
  }
  return out;
}
/** The fox: as poseAt, but when the cat is close it stops where it is and sits to watch (it keeps its spot: nothing in the pose goes toward or away from her). */
export function foxPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose} */ out) {
  poseAt(LOOPS.fox, T, cat, out);
  if (cat && Math.hypot(cat.x - out.x, cat.z - out.z) < FOX_WATCH) { out.walking = false; out.watching = true; out.step = 0; }
  return out;
}

// ---- the sound spots: existing sounds only (the game's own audio: peep, step, creak, tick), quiet, and only when the cat is within earshot of the spot ----
export const HEARING = 7; // metres
/** Which game sound each of SOUND_SPOTS plays, in order: the wind in the bamboo (creak), the leaves (step), the footsteps (step), the birds (peep), the work bell's one plain knock (tick). */
export const SPOT_SOUNDS = Object.freeze(['creak', 'step', 'step', 'peep', 'tick']);
export const SPOT_VOLUME = Object.freeze([0.35, 0.5, 0.5, 0.45, 0.6]);
const EVERY = Object.freeze([23, 17, 13, 19, 29]); // seconds between calls at each spot (a different beat each, so they never sound together)
/** The index of the call spot `i` is on at T (changes when a new one is due). */
export const callIndex = (/** @type {number} */ i, /** @type {number} */ T) => Math.floor((T + i * 5.3) / EVERY[i]);
/** Whether the cat is within earshot of spot `i`. */
export const inEarshot = (/** @type {number} */ i, /** @type {XZ | undefined} */ cat) => !!cat && Math.hypot(cat.x - SOUND_SPOTS[i].x, cat.z - SOUND_SPOTS[i].z) <= HEARING;
