// TUMBLEFORD: WHERE EACH LIVING THING IS (slice 2). Pure functions of the life's one clock T (and, only for the gentle reactions, of where the cat is): no THREE, no DOM, no random number, no
// clock of their own. The numbers are tumblefordlifeplan.js's; tumblefordlife.js draws what these answer, and the contract test reads them. Under reduced motion T stays at STILL_T.
import * as L from './tumblefordlifeplan.js';
import { hash01 } from './hashmath.js';

/** The held moment under reduced motion: the herd standing in the middle of Main Street. */
export const STILL_T = L.HERD_WALK.startS + 32 / L.HERD_WALK.speed;

/** @typedef {{ x: number, z: number }} XZ */

export const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much something `reach` metres sharp notices her. */
export function notice(/** @type {number} */ x, /** @type {number} */ z, /** @type {XZ | undefined} */ cat, /** @type {number} */ reach) {
  return cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / 2) : 0;
}
/** The angle from `from` part of the way (k) to `to`, the short way round, never more than `limit` from `from`. */
export function turnToward(/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ k, limit = Math.PI) {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-limit, Math.min(limit, d)) * k;
}

const lengthOf = (/** @type {readonly XZ[]} */ pts) => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);
/** The point `s` metres along a polyline (clamped to its ends) and the way it heads there (yaw: 0 faces +z). */
export function along(/** @type {readonly XZ[]} */ pts, /** @type {number} */ s) {
  let left = Math.max(0, s);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= len || i === pts.length - 1) {
      const k = len ? Math.min(1, left / len) : 0;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    left -= len;
  }
  return { x: pts[0].x, z: pts[0].z, yaw: 0 };
}

// ---- the pony: stands at the corral gate, now and then steps back and comes forward again ------------------------------------------------
const PONY_BEAT = 26, PONY_STEP_S = 2.4;
export function ponyPose(/** @type {number} */ T) {
  const route = L.PONY_ROUTE, leg = lengthOf(route) / 2, t = T % PONY_BEAT;
  const back = smooth((t - 14) / PONY_STEP_S), forth = smooth((t - 14 - PONY_STEP_S - 6) / PONY_STEP_S);
  const s = leg * back + leg * forth, at = along(route, s);
  const walking = (t > 14 && t < 14 + PONY_STEP_S) || (t > 14 + PONY_STEP_S + 6 && t < 14 + PONY_STEP_S * 2 + 6);
  return { x: at.x, z: at.z, yaw: Math.atan2(route[0].x - route[1].x, route[0].z - route[1].z), walking, step: s * 4.5 }; // it faces one way and backs up
}

// ---- the herd: once a walk, a slow line down Main Street --------------------------------------------------------------------------------
export const HERD_LENGTH = lengthOf(L.HERD_CROSSING);
/** Cow i at T: its place on the line, `k` how much of it is there (0 before it sets off and after it has gone: it grows in and out over 2 m). */
export function cowPose(/** @type {number} */ i, /** @type {number} */ T) {
  const s = (T - L.HERD_WALK.startS) * L.HERD_WALK.speed - i * L.HERD_WALK.spacing;
  const at = along(L.HERD_CROSSING, s);
  return { x: at.x, z: at.z, yaw: at.yaw, s, k: smooth(s / 2) * smooth((HERD_LENGTH - s) / 2) };
}
/** True from the first cow setting off until the last has gone. */
export const herdOnStreet = (/** @type {number} */ T, /** @type {number} */ count) => { const s = (T - L.HERD_WALK.startS) * L.HERD_WALK.speed; return s > 0 && s - (count - 1) * L.HERD_WALK.spacing < HERD_LENGTH; };
/**
 * How far (signed z) a cow at (x, z) steps aside for her, and which side it takes (`side` 0: it chooses; else it keeps the side it has, so it never crosses over her).
 * She is given room sideways only: the cow does not turn, stop or hurry. Its head end reaches further than its tail, so the window leans forward.
 */
export function asideFor(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {XZ | undefined} */ cat, /** @type {number} */ side) {
  const W = L.HERD_WALK;
  if (!cat || Math.abs(cat.z - z) >= W.aside) return { off: 0, side: 0 };
  const mid = x + Math.sin(yaw) * 0.35, near = smooth((3.6 - Math.abs(cat.x - mid)) / 1.4);
  if (near <= 0) return { off: 0, side: 0 };
  const way = side || (cat.z > z + 0.3 ? -1 : 1);
  const off = Math.max(0, way * (cat.z - z) + W.aside) * near * way;
  return { off: Math.max(W.northZ - z, off), side: way };
}

// ---- the prairie dogs: up to look about, down again; down while she is close ------------------------------------------------------------
/** 0 (in its burrow) to 1 (standing up): its own slow turn of the clock, and it ducks while she is near. */
export function dogUp(/** @type {number} */ i, /** @type {number} */ T, /** @type {XZ | undefined} */ cat) {
  const p = L.PRAIRIE_DOG_SPOTS[i], beat = 9 + i * 1.3, t = (T + i * 2.7) % beat;
  const up = smooth(t / 0.5) * smooth((beat * 0.72 - t) / 0.5);
  const d = cat ? Math.hypot(cat.x - p.x, cat.z - p.z) : Infinity;
  return up * smooth((d - L.NOTICE.duckTo) / (L.NOTICE.duckFrom - L.NOTICE.duckTo));
}

// ---- the jackrabbit: sits, hops across, sits, hops back ----------------------------------------------------------------------------------
const RABBIT_SIT = 11, RABBIT_SPEED = 3.6;
export function rabbitPose(/** @type {number} */ T) {
  const pts = L.JACKRABBIT_CROSSING, len = lengthOf(pts), run = len / RABBIT_SPEED, t = T % (2 * (RABBIT_SIT + run));
  const back = t >= RABBIT_SIT + run, u = (back ? t - RABBIT_SIT - run : t) - RABBIT_SIT, k = Math.min(1, Math.max(0, u / run));
  const route = back ? [pts[1], pts[0]] : pts, at = along(route, k * len);
  const hopping = u > 0 && u < run;
  return { x: at.x, z: at.z, yaw: at.yaw, hopping, y: hopping ? Math.abs(Math.sin(k * len * 1.9)) * 0.32 : 0 };
}

// ---- the hawk: round and round the windmill, high up -------------------------------------------------------------------------------------
const HAWK_HEIGHT = 11.5, HAWK_TURN_S = 16;
export function hawkPose(/** @type {number} */ T) {
  const ring = L.HAWK_RING, cx = ring.reduce((n, p) => n + p.x, 0) / ring.length, cz = ring.reduce((n, p) => n + p.z, 0) / ring.length;
  const r = Math.hypot(ring[0].x - cx, ring[0].z - cz), a = (T / HAWK_TURN_S) * Math.PI * 2;
  return { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, y: HAWK_HEIGHT + Math.sin(a * 0.5) * 0.5, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) };
}

// ---- the tumbleweeds: rolled west to east by this walk's wind ----------------------------------------------------------------------------
export const WEED_R = 0.42;
/** The wind of one walk, seeded by `seed` (the walk's count here): each weed's speed and where on its lane it starts. */
export function windFor(/** @type {number} */ seed) {
  return L.WEED_LANES.map((_, i) => ({ speed: 0.9 + hash01(seed, i, 911) * 1.1, start: hash01(seed, i, 912) }));
}
/** Weed i at T: `bonus` metres extra down its lane (her swipes). Always on its lane; it fades in and out at the two ends. */
export function weedPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {ReturnType<typeof windFor>} */ wind, bonus = 0) {
  const lane = L.WEED_LANES[i], len = lane.to.x - lane.from.x, w = wind[i];
  const s = (w.start * len + w.speed * T + bonus) % len;
  return { x: lane.from.x + s, z: lane.from.z, roll: (w.speed * T + bonus) / WEED_R, hop: Math.abs(Math.sin((w.speed * T + bonus) * 1.3 + i)) * 0.12, k: smooth(s / 1.5) * smooth((len - s) / 1.5) };
}
