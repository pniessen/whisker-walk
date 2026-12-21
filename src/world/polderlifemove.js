// =============================================================================
// TULIP POLDER (slice 2: life). WHERE EACH CREATURE IS, as pure functions of one clock T and (for the gentle reactions) the cat's spot. The routes are tulippolderlifeplan.js; this file only walks
// them: a closed route (first point = last) is a loop, an open one is paced to and fro with a pause at each end. The storks fly one long loop of their own (the route, a glide to a ring round the mill,
// a circle, a glide down to the nest, a perch, a lift-off back). Nothing here reads a clock or draws a random number; no THREE; the drawing is polderlife.js.
// =============================================================================

import * as L from './tulippolderlifeplan.js';
import { MILL } from './tulippolderplan.js';

/** The life's clock when motion is reduced: a seeded still frame (mid-pace, the storks perched). */
export const STILL_T = 47;
/** How near the cat must be (metres) before each kind notices her; they turn, lift a head or hop, and never run or flee. */
export const NOTICE = Object.freeze({ wiek: 7, lamb: 6, ewe: 5, duck: 4, stork: 14 });
/** Pace along the route, metres a second, per kind. */
export const SPEED = Object.freeze({ wiek: 0.5, lamb: 1.6, ewe: 0.25, duck: 0.3 });
/** The stork's flight: seconds in each leg, the ring round the mill, the heights. */
export const FLIGHT = Object.freeze({ route: 10, glide: 12, circle: 22, turns: 1.5, ring: 14, descend: 14, perch: 20, lift: 14, high: 9, nestY: 7, lag: 2 });
/** The clock a stork perched on the nest reads (the story keeps them there once they are home; the second reads `FLIGHT.lag` more). */
export const HOME_T = FLIGHT.route + FLIGHT.glide + FLIGHT.circle + FLIGHT.descend + 4;
const FLIGHT_TOTAL = FLIGHT.route + FLIGHT.glide + FLIGHT.circle + FLIGHT.descend + FLIGHT.perch + FLIGHT.lift;

/** @typedef {{ x: number, z: number, yaw: number }} Pose */
/** @typedef {{ x: number, y: number, z: number, yaw: number, perched: boolean, flap: number }} StorkPose */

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

/** A route cut short where it would touch a solid thing (a tree by the ditch): the longest start of it that keeps `margin` metres clear of every collider. */
export function trimRoute(/** @type {readonly (readonly { x: number, z: number }[])[]} */ route, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders, margin = 0.35) {
  const pts = route[0], keep = [pts[0]];
  const clear = (/** @type {number} */ x, /** @type {number} */ z) => colliders.every((c) => Math.hypot(x - c.x, z - c.z) - c.r >= margin);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    let k = 0;
    for (let s = 1; s <= 40; s++) { if (!clear(a.x + (b.x - a.x) * (s / 40), a.z + (b.z - a.z) * (s / 40))) break; k = s / 40; }
    if (k === 1) keep.push(b); else { if (k > 0) keep.push({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }); break; }
  }
  return [keep.length > 1 ? keep : [pts[0], pts[0]]];
}

/** Pose of a stork at T (`which` 0 or 1; the second flies FLIGHT.lag seconds behind). Fills `out`. */
export function storkPose(/** @type {number} */ which, /** @type {number} */ T, /** @type {StorkPose} */ out) {
  const F = FLIGHT, route = L.STORKS[which].route[0], t = mod(T - which * F.lag, FLIGHT_TOTAL);
  const start = route[0], end = route[route.length - 1], nest = { x: L.STORK_NEST.x, z: L.STORK_NEST.z + which * 0.7 }; // (the pair stands side by side on the nest)
  const a0 = Math.atan2(end.z - MILL.z, end.x - MILL.x), enter = { x: MILL.x + Math.cos(a0) * F.ring, z: MILL.z + Math.sin(a0) * F.ring };
  const a1 = a0 + F.turns * TAU, exit = { x: MILL.x + Math.cos(a1) * F.ring, z: MILL.z + Math.sin(a1) * F.ring };
  let x = start.x, z = start.z, y = /** @type {number} */ (F.high), yaw = 0, perched = false, leg = t;
  const lerpTo = (/** @type {{ x: number, z: number }} */ p, /** @type {{ x: number, z: number }} */ q, /** @type {number} */ k) => { x = p.x + (q.x - p.x) * k; z = p.z + (q.z - p.z) * k; yaw = Math.atan2(q.x - p.x, q.z - p.z); };
  if (leg < F.route) { // along the plan's circling line, field edge toward the mill
    let total = 0;
    for (let i = 1; i < route.length; i++) total += Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z);
    let d = total * (leg / F.route), i = 1;
    for (; i < route.length - 1; i++) { const sl = Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z); if (d <= sl) break; d -= sl; }
    const sl = Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z) || 1;
    lerpTo(route[i - 1], route[i], Math.min(1, d / sl));
  } else if ((leg -= F.route) < F.glide) lerpTo(end, enter, smooth(leg / F.glide));
  else if ((leg -= F.glide) < F.circle) { // the circle round the mill, counter-clockwise seen from above
    const a = a0 + (leg / F.circle) * F.turns * TAU;
    x = MILL.x + Math.cos(a) * F.ring; z = MILL.z + Math.sin(a) * F.ring; yaw = Math.atan2(-Math.sin(a), Math.cos(a));
    out.x = x; out.z = z; out.y = F.high + Math.sin(leg * 0.5) * 0.6; out.yaw = yaw; out.perched = false; out.flap = Math.sin(leg * 3) * 0.5 + 0.5;
    return out;
  } else if ((leg -= F.circle) < F.descend) { const k = smooth(leg / F.descend); lerpTo(exit, nest, k); y = F.high + (F.nestY - F.high) * k; }
  else if ((leg -= F.descend) < F.perch) { x = nest.x; z = nest.z; y = F.nestY; perched = true; yaw = Math.atan2(end.x - nest.x, end.z - nest.z); } // on the nest, facing the mill's side
  else { leg -= F.perch; const k = smooth(leg / F.lift); lerpTo(nest, start, k); y = F.nestY + (F.high - F.nestY) * k; }
  out.x = x; out.z = z; out.y = y; out.yaw = yaw; out.perched = perched; out.flap = perched ? 0 : Math.sin(T * 3 + which) * 0.5 + 0.5;
  return out;
}

/** The sound spots within `reach` metres of the cat, as { kind, weight } in plan order (a test and the life's sound reads this). */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat, reach = 10) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s) => ({ kind: s.kind, weight: smooth((reach - Math.hypot(cat.x - s.x, cat.z - s.z)) / (reach * 0.5)) })).filter((s) => s.weight > 0);
}
