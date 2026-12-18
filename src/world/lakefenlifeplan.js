// =============================================================================
// LAKE AND FEN AT DUSK (slice 2: life). THE PLAN OF THE LIFE: where the fireflies drift, where Glim rests, which lily pads hold frogs, where Marn sits, and the little pure functions
// of a clock T that move them (a firefly's place and glow, Glim's blink bubble, a frog's hop and ripple, Marn's turn). Pure data and pure functions: no THREE, no clock, no Math.random
// (the scatter uses a seeded stream; T is the life's own clock, lakefenlife.js owns it). Nothing here chases, startles or blocks: the life only answers the cat from a distance.
// =============================================================================

import { mulberry32 } from '../rng.js';
import * as P from './lakefenplan.js';

const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
export const STILL_T = 12; // the clock under reduced motion: it never runs, so everything holds a seeded still frame

// ---- the fireflies: one drift over the fen and the lake's edge ---------------------------------------------------------------------
export const FIREFLY_COUNT = 40;
export const FIREFLY_FLOOR = 0.55; // a firefly is never dimmer than this (of full glow): the fen never goes darker than a readable brightness floor
/** @typedef {{ x: number, z: number, y: number, ax: number, az: number, wx: number, wz: number, px: number, pz: number, blink: number, pb: number }} Firefly */
export const FIREFLIES = Object.freeze((() => {
  const rnd = mulberry32(0xf17e);
  /** @type {Firefly[]} */ const out = [];
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const fen = i < 28; // most over the fen, the rest along the north shore of the lake
    const x = fen ? (rnd() - 0.5) * 60 : -24 + rnd() * 44, z = fen ? -34 + rnd() * 13 : -19 + rnd() * 6;
    out.push(Object.freeze({
      x: r2(x), z: r2(z), y: r2(0.7 + rnd() * 1.7), ax: r2(0.8 + rnd() * 1.6), az: r2(0.8 + rnd() * 1.6),
      wx: r2(0.12 + rnd() * 0.2), wz: r2(0.12 + rnd() * 0.2), px: r2(rnd() * 6.28), pz: r2(rnd() * 6.28), blink: r2(0.5 + rnd() * 0.7), pb: r2(rnd() * 6.28),
    }));
  }
  return out;
})());
/** Where firefly `i` is at time T, written into `o` (metres). */
export function fireflyAt(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number }} */ o) {
  const f = FIREFLIES[i];
  o.x = f.x + Math.sin(T * f.wx + f.px) * f.ax + Math.sin(T * f.wx * 2.3 + f.pz) * f.ax * 0.3;
  o.z = f.z + Math.sin(T * f.wz + f.pz) * f.az + Math.cos(T * f.wz * 1.9 + f.px) * f.az * 0.3;
  o.y = f.y + Math.sin(T * 0.4 + f.pb) * 0.25;
  return o;
}
/** Firefly `i`'s glow at time T, from FIREFLY_FLOOR (never lower) up to 1: a slow soft pulse. */
export function fireflyGlow(/** @type {number} */ i, /** @type {number} */ T) {
  const f = FIREFLIES[i], s = 0.5 + 0.5 * Math.sin(T * f.blink * 2.2 + f.pb);
  return FIREFLY_FLOOR + (1 - FIREFLY_FLOOR) * s * s;
}

// ---- Glim: a small dim firefly resting on the dark lantern's foot (the lantern stays unlit: lighting it is the story's first stage) ----
export const GLIM = Object.freeze({ x: 0.55, y: 0.24, z: -33.75, near: 8, glow: 0.45 }); // blinks her bubble when the cat is within `near` metres
export const BUBBLE_STEP = 1.1; // seconds each frame of the bubble shows
/** What Glim's icon bubble shows at time T: 1 (one dot), 2 (two dots), 3 (a spark), 0 (a pause). */
export function bubbleAt(/** @type {number} */ T) { return [1, 2, 3, 0][Math.floor(T / BUBBLE_STEP) & 3]; }
/** Glim's own light: dim and small, with a tiny breath; never under the floor. */
export const glimGlow = (/** @type {number} */ T) => GLIM.glow + 0.1 * Math.sin(T * 1.3);

// ---- the frogs: on lily pads in the fen's pools (the cat can wade to them) ---------------------------------------------------------
/** @typedef {{ x: number, z: number, r: number, yaw: number }} Frog */
export const FROG_COUNT = 6;
export const FROG_NEAR = 2.6; // a frog hops (in place, back onto its pad) when the cat walks this close
export const FROG_COOLDOWN = 3;
export const HOP_TIME = 0.34, RIPPLE_TIME = 1.3, HOP_HEIGHT = 0.16;
export const FROGS = Object.freeze((() => {
  /** @type {Frog[]} */ const out = [];
  const pads = P.lilyPads().filter((p) => p.z < -21 && p.r >= 0.3 && P.pathGap(p.x, p.z) > 1 && Math.hypot(p.x - P.DARK_LANTERN.x, p.z - P.DARK_LANTERN.z) > 3);
  for (let i = 0; i < pads.length && out.length < FROG_COUNT; i += 3) out.push(Object.freeze({ x: pads[i].x, z: pads[i].z, r: pads[i].r, yaw: r2((i * 1.7) % 6.28) }));
  return out;
})());
/** A frog's height above its pad `age` seconds into a hop (0 outside it). */
export const hopHeight = (/** @type {number} */ age) => (age >= 0 && age < HOP_TIME ? HOP_HEIGHT * Math.sin((Math.PI * age) / HOP_TIME) : 0);
/** The ripple `age` seconds after the hop's landing: its radius and its strength (0 once gone). */
export function rippleAt(/** @type {number} */ age) {
  if (age < 0 || age >= RIPPLE_TIME) return { r: 0, o: 0 };
  const u = age / RIPPLE_TIME;
  return { r: 0.15 + u * 0.65, o: 0.55 * (1 - u) * (1 - u) };
}

// ---- Marn: an old grey camp cat in a scarf, sitting on the log east of the fire, looking at the flames ---------------------------------
export const MARN = Object.freeze({ x: 14, y: 0.54, z: 25, seatYaw: -Math.PI / 2, notice: 10, range: 1.3, turnRate: 1.6 }); // yaw 0 faces +z; -pi/2 faces west, to the fire
/** The yaw Marn's head wants when the cat is at (cx, cz): toward her, held within `range` of the seat's own yaw (an old cat does not wring her neck). */
export function marnWants(/** @type {number} */ cx, /** @type {number} */ cz) {
  if (Math.hypot(cx - MARN.x, cz - MARN.z) > MARN.notice) return MARN.seatYaw;
  const want = Math.atan2(cx - MARN.x, cz - MARN.z);
  let d = want - MARN.seatYaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return MARN.seatYaw + Math.max(-MARN.range, Math.min(MARN.range, d));
}
export const breath = (/** @type {number} */ T) => 1 + 0.025 * Math.sin(T * 1.7);
