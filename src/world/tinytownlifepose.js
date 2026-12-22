// Tiny Town (slice 2: life), WHERE and HOW each toy moves, as pure functions of the life's one clock T (no THREE, no DOM, no random number, no clock). Every spot is tinytownlifeplan.js's; this file
// adds only the motion: the wind-up mouse's loop, the peg passengers' wobble, Clack's gentle rock, the barrier's dip, the boat's bob. Under reduced motion T stays at STILL_T, so everything holds still.
// Toys only: nothing chases, nothing is hurt. The sound spots map to EXISTING sounds only (src/audiosounds.js).
import * as L from './tinytownlifeplan.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before each toy takes notice. The plan gives spots, not radii; these are this slice's. */
export const NOTICE = Object.freeze({ clack: 8, passenger: 6, mouse: 5 });
export const MOUSE_SPEED = 0.8; // metres per second along the felt loop
export const SOUND_PERIOD = 10; // seconds between one spot's sounds while the cat is near it
/** The existing sound each of the plan's SOUND_SPOTS rings, by index: [audio name, volume]. Four bells at the stops (the ride bell) and a soft creak at the tunnel mouth (no whoosh sound exists). */
export const SOUND_OF = Object.freeze(/** @type {readonly (readonly [string, number])[]} */ ([['rideBell', 0.35], ['rideBell', 0.35], ['rideBell', 0.35], ['rideBell', 0.35], ['creak', 0.3]]));

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much a toy at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };

/** @typedef {{ x: number, z: number, yaw: number, go: boolean }} Pose */
/** The wind-up mouse round its closed felt loop: it scuttles 3 s, then rests 3 s at each corner. Fills `out`. */
export function mousePose(/** @type {number} */ T, /** @type {Pose} */ out) {
  const pts = L.MOUSE_ROUTE, n = pts.length, seg = pts.map((p, i) => Math.hypot(pts[(i + 1) % n].x - p.x, pts[(i + 1) % n].z - p.z));
  const rest = 3, leg = seg.map((d) => d / MOUSE_SPEED), cycle = leg.reduce((a, d) => a + d + rest, 0);
  let t = ((Math.max(0, T) % cycle) + cycle) % cycle, i = 0;
  while (i < n - 1 && t >= leg[i] + rest) { t -= leg[i] + rest; i++; }
  const a = pts[i], b = pts[(i + 1) % n], f = Math.min(1, t / leg[i]);
  out.x = a.x + (b.x - a.x) * f; out.z = a.z + (b.z - a.z) * f;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z);
  out.go = t < leg[i];
  return out;
}
/** A peg passenger's wobble (radians of lean): a small sway, a little out of step with its neighbours. */
export const wobble = (/** @type {number} */ i, /** @type {number} */ T) => Math.sin(T * 1.7 + i * 2.1) * 0.08;
/** Clack's rock (radians): a slow, gentle rock on his wheels, like a toy wound up and waiting. */
export const clackRock = (/** @type {number} */ T) => Math.sin(T * 2.2) * 0.03;
/** How far a crossing barrier is dipped, 0 (up) to 1 (down): it dips for 6 s of each lap (the train's own run is a later slice), the two a half-lap apart. */
export function barrierDip(/** @type {number} */ i, /** @type {number} */ T) {
  const lap = L.TIMING.lapS, t = ((((T + i * lap / 2) % lap) + lap) % lap);
  return t < 1 ? smooth(t) : t < 5 ? 1 : t < 6 ? 1 - smooth(t - 5) : 0;
}
/** The pond boat's bob (metres) and roll (radians) on its sine. */
export const boatBob = (/** @type {number} */ T) => ({ y: Math.sin(T * 1.3) * 0.04, roll: Math.sin(T * 0.9) * 0.05 });
/** The plan's sound spots within `reach` metres of the cat (indexes). */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat, reach = 9) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s, i) => (Math.hypot(cat.x - s.x, cat.z - s.z) < reach ? i : -1)).filter((i) => i >= 0);
}
