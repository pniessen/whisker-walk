// =============================================================================
// MARRAKECH SOUK (slice 2: life). WHERE each living thing is, as pure functions of the life's one clock T (no THREE, no clock, no random number). The places are marrakechsouklifeplan.js's.
// Under reduced motion T stays at STILL_T, so Cumin sleeps where she lies, the roof cats rest and the doves hang where they were. Nothing here chases, hurts or blocks anyone.
// =============================================================================
import * as L from './marrakechsouklifeplan.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before a creature or a grown-up notices her, and how fast Cumin strolls (m/s). */
export const NOTICE = Object.freeze({ cumin: 5, roof: 5, folk: 5.5, doves: 7 });
export const CUMIN_SPEED = 0.35;
const SLEEP = 26, HOLD = 6; // seconds asleep in her stripe, and standing at the end of her stroll
/** Seconds between a sound spot's sounds while the cat is near it, and how near (metres). */
export const SOUND_PERIOD = 9;
export const SOUND_REACH = 9;
/** The sound each spot makes, by its place in SOUND_SPOTS: water, a hammer on brass, footsteps, doves. An EXISTING audio.js sound, its volume and (where it has one) pitch. No new file. */
export const SOUND_OF = Object.freeze(/** @type {readonly (readonly [string, number, number?])[]} */ ([['trill', 0.2, 0.7], ['bell', 1], ['step', 1], ['trill', 0.25, 0.45]]));

const clamp01 = (/** @type {number} */ k) => Math.min(1, Math.max(0, k));
export const smooth = (/** @type {number} */ k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0..1: how much a creature at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };

const CUMIN_PTS = Object.freeze([L.CUMIN.spot, ...L.CUMIN.route]);
const LEGS = CUMIN_PTS.slice(1).map((p, i) => Math.hypot(p.x - CUMIN_PTS[i].x, p.z - CUMIN_PTS[i].z));
const LEN = LEGS.reduce((a, b) => a + b, 0);
const WALK = LEN / CUMIN_SPEED;
const SETTLE = 2; // seconds to lie back down at the end, and to wake at the start of the stroll
/** The length of Cumin's whole day-cycle in seconds: asleep, waking, a stroll up the lane, a pause, the stroll back, lying down. */
export const CUMIN_CYCLE = SLEEP + 2 * WALK + HOLD + SETTLE;
/** Cumin: asleep in her stripe, then up and strolling the route, then back to sleep. Fills { x, z, yaw, awake (0 asleep .. 1 up), moving }. */
export function cuminPose(/** @type {number} */ T, /** @type {{ x: number, z: number, yaw: number, awake: number, moving: boolean }} */ out) {
  const t = ((T % CUMIN_CYCLE) + CUMIN_CYCLE) % CUMIN_CYCLE;
  const u = t - SLEEP; // seconds since she got up (negative while asleep)
  let d = 0, back = false;
  out.moving = false;
  if (u < -SETTLE) out.awake = 0;
  else if (u < 0) out.awake = smooth((u + SETTLE) / SETTLE);
  else if (u < WALK) { out.awake = 1; d = smooth(u / WALK) * LEN; out.moving = true; } else if (u < WALK + HOLD) { out.awake = 1; d = LEN; } else if (u < 2 * WALK + HOLD) { out.awake = 1; back = true; d = (1 - smooth((u - WALK - HOLD) / WALK)) * LEN; out.moving = true; } else out.awake = 1 - smooth((u - 2 * WALK - HOLD) / SETTLE);
  let run = d, i = 0;
  while (i < LEGS.length - 1 && run > LEGS[i]) { run -= LEGS[i]; i++; }
  const a = CUMIN_PTS[i], b = CUMIN_PTS[i + 1], f = LEGS[i] > 0 ? Math.min(1, run / LEGS[i]) : 0;
  out.x = a.x + (b.x - a.x) * f; out.z = a.z + (b.z - a.z) * f;
  const dx = (back ? -1 : 1) * (b.x - a.x), dz = (back ? -1 : 1) * (b.z - a.z);
  out.yaw = Math.atan2(dx, dz);
  return out;
}
/** A roof cat's rest: its cushion spot, the way it faces (varied by its number), and its slow breath (0 when time is still). */
export function roofCatPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number, yaw: number, breath: number }} */ out) {
  const s = L.ROOF_CATS[i];
  out.x = s.x; out.z = s.z; out.yaw = 2.2 + i * 1.9; out.breath = Math.sin(T * 1.6 + i * 2.1);
  return out;
}
/** The number of doves, and where dove `i` is over the courtyard's south-east corner: a slow wide circle, each a different way and height. Fills { x, y, z, yaw, flap }. */
export const DOVES = 4;
export function dovePose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number, flap: number }} */ out) {
  const c = L.SOUND_SPOTS[3], dir = i % 2 ? -1 : 1, r = 2.2 + (i % 3) * 0.6, a = T * 0.22 * dir + (i / DOVES) * Math.PI * 2;
  out.x = c.x + Math.cos(a) * r; out.z = c.z + Math.sin(a) * r * 0.8; out.y = 4.7 + (i % 3) * 0.45 + Math.sin(T * 0.7 + i) * 0.2;
  out.yaw = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir * 0.8);
  out.flap = Math.sin(T * 9 + i * 1.3);
  return out;
}
/** Which sound-beat spot `i` is on at sound-clock S (a new number means one sound). */
export const soundBeat = (/** @type {number} */ i, /** @type {number} */ S) => Math.floor(S / SOUND_PERIOD + i * 0.37);
