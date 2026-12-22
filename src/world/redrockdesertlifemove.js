// Red Rock Desert, slice 2: where each animal is and which way it looks, and when a sound spot speaks. PURE: functions of the life's one clock T (seconds) and the cat's spot; no THREE, no random
// number, no clock. Mosey loops her shade, Skitter darts up and back along the road and stands a while, each jackrabbit makes one short bound out and back, and the ravens, the lizard and the wren
// stay at their spots. Every animal only ever TURNS ITS HEAD to the cat within its notice radius (the data's spots and routes are redrockdesertlifeplan.js); nothing chases, flees, blocks or is
// solid, nothing is fed or scared. Under reduced motion the caller holds T at STILL_T, so everything stands still. Animals only: no people.
import { MOSEY_SPOT, MOSEY_ROUTE, SKITTER_ROUTE, JACKRABBIT_SPOTS, RAVEN_SPOTS, LIZARD_SPOT, WREN_SPOT } from './redrockdesertlifeplan.js';

export const STILL_T = 31; // the held moment under reduced motion: every mover stands at a stop
const TAU = Math.PI * 2;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = (/** @type {number} */ a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ x: number, y: number, z: number, yaw: number, head: number, walking: boolean, watching: boolean, step: number }} Pose */
/** @typedef {{ stops: XZ[], legs: number[], cycle: number, b: Beh }} Loop */
/** @typedef {{ pace: number, dwell: number, notice: number, phase: number }} Beh */

/** Per animal: pace (m/s), the wait at each stop (s), how near the cat must be for it to turn its head (m), a phase so none are ever in step. */
export const BEHAVIOUR = Object.freeze({
  mosey: Object.freeze({ pace: 0.12, dwell: 16, notice: 5, phase: 4 }),
  skitter: Object.freeze({ pace: 2.4, dwell: 9, notice: 6, phase: 11 }),
  rabbit: Object.freeze({ pace: 1.6, dwell: 9, notice: 5, phase: 0 }),
  still: Object.freeze({ pace: 1, dwell: 1, notice: 7, phase: 0 }),
});

/** The jackrabbits' one short bound each, from their spot to a second spot on the open flats (metres east, south of the spot). */
export const RABBIT_BOUNDS = Object.freeze([{ x: 2.5, z: 1.5 }, { x: 2.5, z: 2.5 }, { x: -2.5, z: -1.5 }]);

/** @returns {Loop} */
function loopOf(/** @type {XZ[]} */ stops, /** @type {Beh} */ b) {
  const legs = stops.map((s, i) => { const n = stops[(i + 1) % stops.length]; return Math.hypot(n.x - s.x, n.z - s.z); });
  return { stops, legs, cycle: legs.reduce((t, l) => t + b.dwell + l / b.pace, 0), b };
}
const out = (/** @type {readonly XZ[]} */ r) => [...r, ...r.slice(1, -1).reverse()]; // up the road and back
export const MOSEY_LOOP = loopOf([...MOSEY_ROUTE], BEHAVIOUR.mosey);
export const SKITTER_LOOP = loopOf(out(SKITTER_ROUTE), BEHAVIOUR.skitter);
export const RABBIT_LOOPS = Object.freeze(JACKRABBIT_SPOTS.map((s, i) => loopOf([s, { x: s.x + RABBIT_BOUNDS[i].x, z: s.z + RABBIT_BOUNDS[i].z }], { ...BEHAVIOUR.rabbit, phase: 3 + i * 7, dwell: 8 + i * 3 })));
/** Every point any mover can stand on (the contract test checks them against the bounds, the colliders and the water). */
export const MOVER_POINTS = Object.freeze([MOSEY_LOOP, SKITTER_LOOP, ...RABBIT_LOOPS].flatMap((l) => l.stops));

/** Turns the head (and, standing, a little of the body) toward the cat within the notice radius. */
function notice(/** @type {Pose} */ o, /** @type {number} */ way, /** @type {number} */ n, /** @type {XZ | undefined} */ cat, /** @type {boolean} */ turnBody) {
  if (!cat) return;
  const d = Math.hypot(cat.x - o.x, cat.z - o.z), care = 1 - ease(n - 1.5, n + 0.5, d);
  if (care <= 0) return;
  const at = Math.atan2(cat.x - o.x, cat.z - o.z);
  if (turnBody) o.yaw = way + wrap(at - way) * 0.8 * care;
  o.head = Math.max(-1, Math.min(1, wrap(at - o.yaw))) * care;
}

/** Where the mover of `loop` is at T with the cat at `cat`: fills and returns `out`. */
export function poseAt(/** @type {Loop} */ loop, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose} */ o) {
  const { stops, legs, cycle, b } = loop;
  let t = (((T + b.phase) % cycle) + cycle) % cycle, i = 0;
  while (true) {
    const walk = legs[i] / b.pace;
    if (t < b.dwell + walk) break;
    t -= b.dwell + walk; i = (i + 1) % stops.length;
  }
  const a = stops[i], n = stops[(i + 1) % stops.length], walk = legs[i] / b.pace;
  const walking = t >= b.dwell, k = walking ? clamp01((t - b.dwell) / walk) : 0, s = k * k * (3 - 2 * k);
  o.x = a.x + (n.x - a.x) * s; o.z = a.z + (n.z - a.z) * s; o.y = 0;
  const way = Math.atan2(n.x - a.x, n.z - a.z);
  o.yaw = way; o.walking = walking; o.watching = false; o.step = walking ? T * 6 : 0; o.head = 0;
  if (!walking) notice(o, way, b.notice, cat, true);
  return o;
}

/** The animals that stay put (ravens, lizard, wren): a seeded facing, a slow idle look about, and the head turned to the cat within the radius. */
export function stayPose(/** @type {XZ} */ spot, /** @type {number} */ facing, /** @type {number} */ seed, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose} */ o) {
  o.x = spot.x; o.z = spot.z; o.y = 0; o.yaw = facing; o.walking = false; o.watching = false; o.step = 0;
  o.head = Math.sin(T * 0.35 + seed) * 0.45 * Math.sin(T * 0.11 + seed * 2.3);
  notice(o, facing, BEHAVIOUR.still.notice, cat, false);
  return o;
}

// ---- the sound spots: the game's own sounds only (creak, peep), quiet, and only when the cat is within earshot ----
export const HEARING = 7; // metres
/** Where each sound spot is and which game sound it plays: the wren's song (peep) and a raven's low croak on each side (creak). */
export const SOUND_SPOTS = Object.freeze([{ x: WREN_SPOT.x, z: WREN_SPOT.z, sound: 'peep', volume: 0.45, every: 14 }, { x: RAVEN_SPOTS[0].x, z: RAVEN_SPOTS[0].z, sound: 'creak', volume: 0.3, every: 31 }, { x: RAVEN_SPOTS[1].x, z: RAVEN_SPOTS[1].z, sound: 'creak', volume: 0.3, every: 37 }]);
/** The index of the call spot `i` is on at T (changes when a new one is due). */
export const callIndex = (/** @type {number} */ i, /** @type {number} */ T) => Math.floor((T + i * 5.3) / SOUND_SPOTS[i].every);
/** Whether the cat is within earshot of spot `i`. */
export const inEarshot = (/** @type {number} */ i, /** @type {XZ | undefined} */ cat) => !!cat && Math.hypot(cat.x - SOUND_SPOTS[i].x, cat.z - SOUND_SPOTS[i].z) <= HEARING;
export { LIZARD_SPOT, WREN_SPOT, RAVEN_SPOTS };
