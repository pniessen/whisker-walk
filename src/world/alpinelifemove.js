// =============================================================================
// ALPINE VILLAGE (slice 2: life). WHERE each creature is at any moment: pure functions of one clock T (and the cat's spot), reading the spots and routes of alpinevillagelifeplan.js and nothing else.
// No THREE, no Math.random, no clock. North is -z; a creature faces +z at yaw 0. Nothing here chases, startles or blocks the cat: the animals only look up and turn to her, gently, and stay on their own routes.
// alpinelife.js draws from these; test/alpine.contract.test.js reads them.
// =============================================================================

import * as L from './alpinevillagelifeplan.js';

/** How near the cat must be (metres) before a creature notices her: the herd, the marmot, and a cheesemaker's greeting. */
export const NOTICE = Object.freeze({ herd: 6, marmot: 8, cheesemaker: 7 });
/** The eagle's wide, high circle round L.EAGLE: radius and height above the slope in metres, and the turn in radians per second. */
export const EAGLE_ORBIT = Object.freeze({ r: 30, high: 24, rate: 0.04 });
/** Swallows: speed along their loop in metres per second, and their height above the slope. */
export const SWALLOW = Object.freeze({ speed: 4.5, high: 5.5, bob: 0.8 });

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const yawTo = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z);

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ spot: XZ, route: readonly XZ[] }} Walker */
/** @typedef {{ x: number, z: number, yaw: number, moving: number, look: number, near: boolean }} Pose */

/** A fresh pose to write into. */
export const newPose = () => /** @type {Pose} */ ({ x: 0, z: 0, yaw: 0, moving: 0, look: 0, near: false });

/**
 * The walker on its closed round (its spot, then each route point, then back): it walks each leg at `speed`, then rests `pause` seconds at the end of it.
 * `moving` is 1 on a leg and 0 at rest. Writes into `out` and returns it.
 */
export function roundPose(/** @type {Walker} */ w, /** @type {number} */ T, /** @type {number} */ speed, /** @type {number} */ pause, /** @type {Pose} */ out) {
  const pts = [w.spot, ...w.route];
  const legs = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return { p, q, len: Math.hypot(q.x - p.x, q.z - p.z) }; });
  const times = legs.map((l) => l.len / speed + pause);
  const total = times.reduce((a, b) => a + b, 0);
  let t = ((T % total) + total) % total, i = 0;
  while (i < legs.length - 1 && t >= times[i]) { t -= times[i]; i++; }
  const l = legs[i], walkT = l.len / speed, k = walkT > 0 ? Math.min(1, t / walkT) : 1;
  out.x = l.p.x + (l.q.x - l.p.x) * k;
  out.z = l.p.z + (l.q.z - l.p.z) * k;
  out.yaw = l.len > 0 ? yawTo(l.p, l.q) : 0;
  out.moving = t < walkT ? 1 : 0;
  return out;
}

/** A cow or goat (def: one HERD row) at T: it grazes along its short route and, when the cat is within NOTICE.herd, looks up and turns its face to her. `look` is 0 (grazing) to 1 (looking at her). */
export function herdPose(/** @type {Walker} */ def, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose} */ out) {
  roundPose(def, T, 0.35, 9, out);
  const d = cat ? Math.hypot(cat.x - out.x, cat.z - out.z) : Infinity;
  out.near = d <= NOTICE.herd;
  out.look = 1 - ease(NOTICE.herd - 1.5, NOTICE.herd + 1.5, d);
  if (cat) out.yaw = turn(out.yaw, yawTo(out, cat), out.look * (out.moving ? 0.35 : 1));
  return out;
}

/** A swallow at T: round its short loop, fast, with a little rise and fall. `y` is the height above the slope, `bank` a lean into the turn. */
export function swallowPose(/** @type {Walker} */ def, /** @type {number} */ T, /** @type {Pose & { y: number, bank: number }} */ out) {
  roundPose(def, T, SWALLOW.speed, 0, out);
  out.y = SWALLOW.high + Math.sin(T * 0.9 + def.spot.x) * SWALLOW.bob;
  out.bank = Math.sin(T * 1.3 + def.spot.z) * 0.35;
  return out;
}

/** The eagle at T: round L.EAGLE on its wide, high circle, its head along the way it goes. */
export function eaglePose(/** @type {number} */ T, /** @type {Pose & { y: number, bank: number }} */ out) {
  const a = T * EAGLE_ORBIT.rate;
  out.x = L.EAGLE.x + Math.cos(a) * EAGLE_ORBIT.r;
  out.z = L.EAGLE.z + Math.sin(a) * EAGLE_ORBIT.r;
  out.y = EAGLE_ORBIT.high + Math.sin(T * 0.2) * 1.5;
  out.yaw = Math.atan2(-Math.sin(a), Math.cos(a));
  out.bank = 0.25;
  out.moving = 1; out.look = 0; out.near = false;
  return out;
}

/** The marmot at T: sitting up at its place; within NOTICE.marmot it turns to look at the cat, and its nose twitches a little. `look` is 0 (looking out over the meadow) to 1 (at her). */
export function marmotPose(/** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose & { twitch: number }} */ out) {
  const d = cat ? Math.hypot(cat.x - L.MARMOT.x, cat.z - L.MARMOT.z) : Infinity;
  out.x = L.MARMOT.x; out.z = L.MARMOT.z;
  out.near = d <= NOTICE.marmot;
  out.look = 1 - ease(NOTICE.marmot - 1.5, NOTICE.marmot + 1.5, d);
  out.yaw = cat ? turn(0, yawTo(L.MARMOT, cat), out.look) : 0; // looking south over the meadow, until she comes
  out.twitch = Math.max(0, Math.sin(T * 2.3)) * 0.06;
  out.moving = 0;
  return out;
}

/** A cheesemaker at T: turns about a little by their spot (slowly, along the short route); within NOTICE.cheesemaker they turn to the cat and wave (`look` 0 to 1, the arm's lift). */
export function cheesemakerPose(/** @type {Walker} */ def, /** @type {number} */ T, /** @type {XZ | undefined} */ cat, /** @type {Pose & { sway: number }} */ out) {
  roundPose(def, T, 0.3, 6, out);
  const d = cat ? Math.hypot(cat.x - out.x, cat.z - out.z) : Infinity;
  out.near = d <= NOTICE.cheesemaker;
  out.look = 1 - ease(NOTICE.cheesemaker - 1.5, NOTICE.cheesemaker + 1.5, d);
  if (cat) out.yaw = turn(out.yaw, yawTo(out, cat), out.look * (out.moving ? 0.5 : 1));
  out.sway = out.near ? Math.sin(T * 4) * 0.35 : Math.sin(T * 2.2) * 0.12; // the waving hand, or the turning of the cheese
  return out;
}
