// =============================================================================
// BAMBOO MIST (beauty pass: wild animals). WHERE THE POND TURTLES ARE and what they do. Two pond turtles bask on the mud at the water's edge (one on the pond's south-west bank, one on the stream's south bank
// above the bridge). They sit and slowly turn now and then; when the cat comes close one slides quietly into the water and sinks out of sight, and it climbs back out once she has gone well away. Nothing is chased,
// nothing is solid. Pure data and pure functions: no THREE, no clock, no Math.random. North is -z. Under reduced motion the dive never starts, so the still frame is two turtles basking.
// =============================================================================

import { POND, STREAM, pathGap, inWater, BAMBOOMIST_BOUNDS, bambooMistColliders } from './bamboomistplan.js';

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** How they answer the cat (metres) and how long they take (seconds). */
export const TURTLE = freeze({ near: 2.4, back: 6, diveSeconds: 1.8, riseSeconds: 4, slide: 1, sink: 0.16, size: 1.8, bank: 0.2 });
/** The stream's middle line at x (the stream runs west to east, bending a little). */
function streamZ(/** @type {number} */ x) {
  const P = STREAM.points;
  for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) return P[i][1] + ((P[i + 1][1] - P[i][1]) * (x - P[i][0])) / (P[i + 1][0] - P[i][0]);
  return P[P.length - 1][1];
}
/** The turtles: a spot on the dry bank just outside the water, the way the water lies (a unit vector, the way it dives) and the way it sits. */
export const TURTLES = freeze((() => {
  const a = Math.atan2(5.0, -2.8), pr = POND.r - 0.05; // the pond's south-west edge, the shell half in the shallows
  const bx = -11.5, bz = streamZ(bx) + STREAM.width / 2 + TURTLE.bank; // the stream's south bank, upstream of the bridge's east side
  return [
    freeze({ x: round2(POND.x + Math.cos(a) * pr), z: round2(POND.z + Math.sin(a) * pr), dx: -Math.cos(a), dz: -Math.sin(a), yaw: 1.3 }),
    freeze({ x: bx, z: round2(bz), dx: 0, dz: -1, yaw: -1.2 }),
  ];
})());
/** The clock the still frame holds at. */
export const STILL_TURTLE_T = 11.2;

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ k) => { const t = clamp01(k); return t * t * (3 - 2 * t); };
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number } | undefined} */ b) => (b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity);

/** How far the dive has got (0 basking .. 1 under) after `dt` seconds with the cat at `cat`: she comes within `near`, it dives; she is beyond `back`, it climbs out; between, it keeps what it is doing. */
export function diveStep(/** @type {number} */ k, /** @type {number} */ dt, /** @type {{ x: number, z: number }} */ home, /** @type {{ x: number, z: number } | undefined} */ cat) {
  const d = dist(home, cat);
  if (d < TURTLE.near) return clamp01(k + dt / TURTLE.diveSeconds);
  if (d > TURTLE.back) return clamp01(k - dt / TURTLE.riseSeconds);
  return k;
}
/** Turtle i at clock T with the dive at k: where it sits (slid into the water and sunk as k grows), which way it faces (the water, as it dives) and a slow turn of the head end while it basks. Writes into `out`. */
export function turtlePose(/** @type {number} */ i, /** @type {number} */ T, /** @type {number} */ k, /** @type {{ x: number, y: number, z: number, yaw: number }} */ out) {
  const t = TURTLES[i], e = ease(k);
  out.x = t.x + t.dx * TURTLE.slide * e; out.z = t.z + t.dz * TURTLE.slide * e;
  out.y = 0.02 - TURTLE.sink * e;
  const dive = Math.atan2(t.dx, t.dz);
  out.yaw = t.yaw + Math.sin(T * 0.11 + i * 2.1) * 0.16 * (1 - e) + (dive - t.yaw) * e;
  return out;
}
/** How many turtles a tier draws: both, one on the low rung, none on the bare one. */
export function turtleCount(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return 1;
  return TURTLES.length;
}
/** Self-check helpers a test reads: a turtle's spot is inside the world, at the water's edge (not deep in it), clear of the boards and of the hut. */
export const turtleSpotsOk = () => TURTLES.every((t) => t.x > BAMBOOMIST_BOUNDS.minX && t.x < BAMBOOMIST_BOUNDS.maxX && t.z > BAMBOOMIST_BOUNDS.minZ && t.z < BAMBOOMIST_BOUNDS.maxZ && (!inWater(t.x, t.z) || Math.hypot(t.x - POND.x, t.z - POND.z) >= POND.r - 0.2) && pathGap(t.x, t.z) > 1.5 && bambooMistColliders().every((c) => Math.hypot(t.x - c.x, t.z - c.z) > c.r + 2));
