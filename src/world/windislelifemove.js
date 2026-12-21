// =============================================================================
// GULL CRATER ISLE (slice 2: life). WHERE EACH CREATURE IS, as pure functions of one clock T and (for the gentle reactions) the cat's spot. The routes are easterislandlifeplan.js; this file only walks them:
// a closed route (first point = last) is a loop, an open one is paced to and fro with a pause at each end. Nothing here reads a clock or draws a random number; no THREE; the drawing is windislelife.js.
// Nothing chases, startles or blocks the cat; the birds are never hunted or fed. North is -z; a creature faces +z at yaw 0.
// =============================================================================

import * as L from './easterislandlifeplan.js';

/** The life's clock when motion is reduced: a seeded still frame (mid-pace). */
export const STILL_T = 31;
/** How near the cat must be (metres) before each kind notices her; they turn, lift a head or sidestep, and never flee. */
export const NOTICE = Object.freeze({ pumice: 7, bird: 10, gull: 5, crab: 3.5 });
/** Pace along the route, metres a second, per kind. */
export const SPEED = Object.freeze({ pumice: 0.35, bird: 1.1, gull: 0.25 });
/** Pumice's pace: the plan's few steps down the jetty, then on to its end, where she watches the weather (an open route, so she stops at each end). */
export const PUMICE_ROUTE = Object.freeze([Object.freeze([L.PUMICE.route[0][2], L.PUMICE.route[0][0], L.PUMICE.watch])]);
/** The height a tropicbird circles at, and how far it comes down toward the cat when she is near (a glide; it never lands on her or leaves its line). */
export const BIRD_HEIGHT = Object.freeze({ high: 3.4, low: 1.9 });

const TAU = Math.PI * 2;
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
const smooth = (/** @type {number} */ t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** The shortest turn from yaw a toward yaw b, by fraction k. */
export function turnToward(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) {
  return a + (mod(b - a + Math.PI, TAU) - Math.PI) * k;
}

/** How strongly a creature at (x, z) notices the cat within `radius`: 0 out of reach, 1 close, smooth between. */
export function notice(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ radius) {
  if (!cat) return 0;
  return smooth((radius - Math.hypot(cat.x - x, cat.z - z)) / (radius * 0.5));
}

/** @typedef {{ x: number, z: number, yaw: number }} Pose */

/** Where a walker on `route` (the plan's list of one polyline) is at T, `lag` seconds behind its leader. A loop circles; an open route is paced to and fro, slowing to a stop at each end. */
export function routePose(/** @type {readonly (readonly { x: number, z: number }[])[]} */ route, /** @type {number} */ speed, /** @type {number} */ T, /** @type {Pose} */ out, lag = 0) {
  const pts = route[0], n = pts.length;
  const closed = pts[0].x === pts[n - 1].x && pts[0].z === pts[n - 1].z;
  let total = 0;
  for (let i = 1; i < n; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  const raw = (T - lag) * speed;
  let d = 0, back = false;
  if (closed) d = mod(raw, total);
  else {
    const tri = mod(raw, total * 2);
    back = tri >= total;
    const lin = back ? total * 2 - tri : tri;
    d = total * (0.5 - 0.5 * Math.cos(Math.PI * (lin / total))); // eased: she slows to a stop at each end
  }
  let seg = 1, left = d;
  for (; seg < n - 1; seg++) { const sl = Math.hypot(pts[seg].x - pts[seg - 1].x, pts[seg].z - pts[seg - 1].z); if (left <= sl) break; left -= sl; }
  const a = pts[seg - 1], b = pts[seg], sl = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = Math.min(1, left / sl);
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z) + (back ? Math.PI : 0);
  return out;
}

/** The crab with the cat at `cat`: it sits on its spot and sidesteps along its route to the far end as she comes near (`k` 0 to 1 along it), then edges back when she goes. Writes into `out`. */
export function crabPose(/** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, z: number, yaw: number, k: number }} */ out) {
  const r = L.CRAB.route[0], a = r[0], b = r[r.length - 1], k = notice(a.x, a.z, cat, NOTICE.crab);
  out.k = k;
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2; // side-on to its way: crabs go sideways
  return out;
}

/** A tropicbird `i` at T: round its circling line, high and slow, a little lower when the cat is near. Writes { x, y, z, yaw, flap, w } into `out`. */
export function birdPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, y: number, z: number, yaw: number, flap: number, w: number }} */ out) {
  const p = /** @type {Pose} */ ({ x: 0, z: 0, yaw: 0 });
  routePose(L.TROPICBIRDS[i].route, SPEED.bird, T, p, i * 1.5);
  out.w = notice(p.x, p.z, cat, NOTICE.bird);
  out.x = p.x; out.z = p.z; out.yaw = p.yaw;
  out.y = BIRD_HEIGHT.high - (BIRD_HEIGHT.high - BIRD_HEIGHT.low) * out.w + Math.sin(T * 0.7 + i * 2) * 0.25;
  out.flap = Math.sin(T * 3.2 + i);
  return out;
}

/** The ambient sound spots within `reach` metres of the cat, as { kind, weight } in plan order. */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat, reach = 10) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s) => ({ kind: s.kind, weight: smooth((reach - Math.hypot(cat.x - s.x, cat.z - s.z)) / (reach * 0.5)) })).filter((s) => s.weight > 0);
}
