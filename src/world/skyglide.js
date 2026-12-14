// =============================================================================
// SKYREACH: THE WIND GLIDE (slice 2 of the prototype, docs/superpowers/specs/2026-12-09-skyreach-design.md section 3). Pure rules: no THREE, no clock, no random number.
// Standing on an updraft pad and pressing Glide carries her along an AUTHORED ARC to a landing spot chosen at take-off. It is not physics and not free flight:
//   * there is no fall state and no vertical velocity: where she is, and how high she is drawn, is a function of the elapsed glide time alone (a closed form, never
//     summed from frame to frame), so no frame length can change where she ends up;
//   * LIFT (2.5 s): she rises a drawn 4 m on the pad's column and drifts a little toward the landing. GLIDE (3.5 s): a shallow arc over the gap, the stick bends the line
//     within +-2.5 m and never the end (the last 1.5 m are straightened onto the landing spot). LAND (0.4 s): the height eases down to 0 and she comes to rest on the spot;
//   * the LANDING is the nearest of the precomputed free hop-off spots on the far island (the plan's own, which a test floods), so it is never in a collider or the rim;
//   * a hitch, a hidden tab or a pause just RESUMES the glide: the walk clamps a frame to 0.05 s. The HARD CAP (GLIDE.maxSec) and the rule that a frame of
//     GLIDE.hitchSec or more PLACES her on the landing spot are guards for any other caller; the walk reaches neither.
//     A frame of NaN or a negative one counts as no time at all. Reduced motion simulates the same seconds and draws nothing: she stays on the pad, then is
//     placed (world/skyreachlife.js answers the press at once with a chime and a line).
// Her drawn height over the ground is `glideY(st)`. It is read ONLY by world/skyglidelive.js (the drawn lift and the camera): nothing that reads perchY (the finds, the mice,
// the perch chain) ever reads it, and the glide never writes perchY (test/skyglide.test.js greps the sources), exactly the Moon's pounce-height rule.
// =============================================================================

import { PADS, HOP_OFFS } from './skyreachplan.js';
import { hopOffSpot } from './pathride.js';

export const GLIDE = Object.freeze({
  liftSec: 2.5, // s: the rise on the column
  glideSec: 3.5, // s: the arc over the gap
  landSec: 0.4, // s: the ease-down
  liftH: 4, // m: the drawn height at the top of the lift
  endY: 0.25, // m: the height at the end of the arc, before the ease-down
  maxSec: 9, // s: no glide lasts longer than this, whatever else happens
  hitchSec: 0.5, // s: a frame this long (or longer) places her on the landing spot (a guard: the walk's own frame is at most 0.05 s)
  corridor: 2.5, // m: how far the stick can bend the line sideways
  straighten: 1.5, // m: the last stretch of the arc, straightened onto the landing
  latRate: 2.5, // m/s: how fast the sideways bend follows the stick
  maxAngle: 25, // degrees: no part of the arc is steeper than this
  pitchMax: 0.45, // rad: the camera's highest pitch (about 26 degrees down) in Skyreach; every other place keeps player.js PITCH_MAX
  camFollow: 0.6, // the camera rises this much of her height (the Moon bound's number)
});
export const GLIDE_TOTAL = GLIDE.liftSec + GLIDE.glideSec + GLIDE.landSec;

const T1 = GLIDE.liftSec;
const T2 = T1 + GLIDE.glideSec;
const T3 = T2 + GLIDE.landSec;
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? lo : v > hi ? hi : v);
const num = (/** @type {unknown} */ v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const smoother = (/** @type {number} */ u) => { const x = clamp(u, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };

// How far along the line she is (0 to 1) at time t: a cubic Hermite through (time, progress, slope per second) keys, monotone, so she never goes back and never stops dead.
const KEYS = Object.freeze([[0, 0, 0], [T1, 0.12, 0.09], [T2, 0.96, 0.1], [T3, 1, 0]]);
/** @param {number} t */
export function progressAt(t) {
  if (t <= 0) return 0;
  if (t >= T3) return 1;
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
  const [t0, s0, m0] = KEYS[i];
  const [t1, s1, m1] = KEYS[i + 1];
  const h = t1 - t0;
  const u = (t - t0) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * s0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * s1 + (u3 - u2) * h * m1;
}

// The height over the ground she is drawn at, time alone (metres): up 4 m on the column, down to 0.25 m over the gap, then eased to 0.
/** @param {number} t */
export function heightAt(t) {
  if (t <= 0) return 0;
  if (t < T1) return GLIDE.liftH * smoother(t / GLIDE.liftSec);
  if (t < T2) return GLIDE.liftH - (GLIDE.liftH - GLIDE.endY) * smoother((t - T1) / GLIDE.glideSec);
  if (t < T3) { const v = (t - T2) / GLIDE.landSec; return GLIDE.endY * (1 - v * v * (3 - 2 * v)); }
  return 0;
}

/** The pad whose disc she stands in, or null. @param {number} x @param {number} z @param {readonly { id: string, island: string, x: number, z: number, r: number }[]} [pads] */
export function padAt(x, z, pads = PADS) {
  for (const p of pads) if (Math.hypot(x - p.x, z - p.z) <= p.r) return p;
  return null;
}

/** The precomputed free spot a glide from this pad lands on: the nearest hop-off spot on the OTHER island to the partner pad. @param {{ island: string }} pad */
export function landingFor(pad, pads = PADS, spots = HOP_OFFS) {
  const far = pads.find((p) => p.island !== pad.island);
  return hopOffSpot(far ?? { x: 0, z: 0 }, spots.filter((s) => s.island !== pad.island));
}

/** @typedef {{ phase: 'lift' | 'glide' | 'land' | 'done', t: number, x: number, z: number, x0: number, z0: number, tx: number, tz: number, len: number, ux: number, uz: number, lat: number, reduced: boolean, placed: boolean }} GlideState */

// startGlide({ x, z, pad, reduced }) -> the glide's state: she stands at (x, z) on the pad, the landing is chosen now and never changes.
/** @param {{ x: number, z: number, pad: { island: string }, reduced?: boolean }} o @returns {GlideState} */
export function startGlide({ x, z, pad, reduced = false }) {
  const to = landingFor(pad);
  const len = Math.hypot(to.x - x, to.z - z);
  return { phase: 'lift', t: 0, x, z, x0: x, z0: z, tx: to.x, tz: to.z, len, ux: len > 1e-6 ? (to.x - x) / len : 1, uz: len > 1e-6 ? (to.z - z) / len : 0, lat: 0, reduced, placed: false };
}

/** Her drawn height over the ground now (metres); 0 when she is not in the air, in reduced motion, or once placed. Read only by world/skyglidelive.js. @param {GlideState | null | undefined} st */
export const glideY = (st) => (st && !st.reduced && st.phase !== 'done' ? heightAt(st.t) : 0);

/** @param {GlideState} st */
function place(st) {
  st.x = st.tx;
  st.z = st.tz;
  st.lat = 0;
  st.phase = 'done';
}

// stepGlide(st, dt, steer) -> st (mutated). `steer` is the stick's sideways push in [-1, 1] (positive to her right as she faces the landing), anything else counts as 0.
// Every frame leaves her either on the line (within the corridor) or, on the last frame, exactly on the landing spot.
/** @param {GlideState} st @param {number} dt @param {number} [steer] */
export function stepGlide(st, dt, steer = 0) {
  if (st.phase === 'done') return st;
  const d = Math.max(0, num(dt));
  if (d >= GLIDE.hitchSec) { place(st); st.placed = true; return st; } // a hitch, a hidden tab, a pause: no half-flown glide is left
  st.t += d;
  if (st.t >= T3 || st.t >= GLIDE.maxSec) { place(st); return st; }
  st.phase = st.t < T1 ? 'lift' : st.t < T2 ? 'glide' : 'land';
  if (st.reduced) return st; // simulated, not drawn: she stays on the pad until the same seconds are up, then is placed
  const s = progressAt(st.t);
  const target = st.phase === 'glide' ? clamp(num(steer), -1, 1) * GLIDE.corridor : 0;
  const rate = GLIDE.latRate * d;
  st.lat = clamp(st.lat + clamp(target - st.lat, -rate, rate), -GLIDE.corridor, GLIDE.corridor);
  const left = (1 - s) * st.len; // metres of the line still to go: the bend is straightened away over the last stretch
  const bend = st.lat * clamp(left / GLIDE.straighten, 0, 1);
  st.x = st.x0 + (st.tx - st.x0) * s - st.uz * bend; // right of her heading (ux, uz) is (-uz, ux)
  st.z = st.z0 + (st.tz - st.z0) * s + st.ux * bend;
  return st;
}

/** The sideways push of a stick direction (world x, z) relative to the glide's line: positive to her right. @param {GlideState} st @param {{ x: number, z: number } | null} aim */
export const steerOf = (st, aim) => (aim ? clamp(-st.uz * num(aim.x) + st.ux * num(aim.z), -1, 1) : 0);
