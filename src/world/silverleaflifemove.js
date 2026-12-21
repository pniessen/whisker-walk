// =============================================================================
// GREECE / SILVERLEAF (slice 2: life). WHERE EACH CREATURE IS, as pure functions of one clock T and (for the gentle reactions) the cat's spot. The places and strolls are greecelifeplan.js (animals only,
// no people); this file only walks them: a goat paces its spot and its short route to and fro, slowing to a stop at each end. Nothing here reads a clock or draws a random number; no THREE; the
// drawing is silverleaflife.js. Nothing chases, startles or blocks the cat; the goats, the owl, the gulls and the tortoise are scenery with a head turn, never hunted, never harmed.
// North is -z; a creature faces +z at yaw 0.
// =============================================================================

import * as L from './greecelifeplan.js';

/** The life's clock when motion is reduced: a seeded still frame (the goats at rest on their spots). */
export const STILL_T = 0;
/** How near the cat must be (metres) before each kind notices her; they turn or lift a head, and never flee. */
export const NOTICE = Object.freeze({ goat: 6, owl: 5, gull: 5, tortoise: 3 });
/** Pace along the route, metres a second. */
export const SPEED = Object.freeze({ goat: 0.22 });
/** The owl's short hop (a scenery flutter): how high it rises, and how long one hop lasts, seconds. */
export const HOP = Object.freeze({ height: 0.55, secs: 1.6 });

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

/** Goat `i`'s full path: its spot, then its route's points. */
export function goatPath(/** @type {number} */ i) { const g = L.GOATS[i]; return [g.spot, ...g.route]; }

/** Where goat `i` is at T: paced to and fro along its path (spot first), slowing to a stop at each end; each starts at its own point of the pace. Writes into `out`. */
export function goatPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {Pose} */ out) {
  const pts = goatPath(i), n = pts.length;
  let total = 0;
  for (let k = 1; k < n; k++) total += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z);
  const tri = mod(T * SPEED.goat + i * total * 0.37, total * 2), back = tri >= total, lin = back ? total * 2 - tri : tri;
  let left = total * (0.5 - 0.5 * Math.cos(Math.PI * (lin / total))), seg = 1;
  for (; seg < n - 1; seg++) { const sl = Math.hypot(pts[seg].x - pts[seg - 1].x, pts[seg].z - pts[seg - 1].z); if (left <= sl) break; left -= sl; }
  const a = pts[seg - 1], b = pts[seg], sl = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = Math.min(1, left / sl);
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z) + (back ? Math.PI : 0);
  return out;
}

/** The live owl's lift (metres above its perch) at T with the cat at `cat`: on the perch until she comes near, then a short hop (a flutter up and down in place) now and then while she stays; never leaves its perch. */
export function owlLift(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat) {
  const w = notice(L.OWL.x, L.OWL.z, cat, NOTICE.owl);
  if (w < 0.5) return 0;
  const u = mod(T, HOP.secs * 3) / HOP.secs; // one hop, then two rests
  return u < 1 ? Math.sin(u * Math.PI) * HOP.height * w : 0;
}

/** The ambient sound spots within `reach` metres of the cat, as { weight } in plan order. */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat, reach = 10) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s, index) => ({ index, weight: smooth((reach - Math.hypot(cat.x - s.x, cat.z - s.z)) / (reach * 0.5)) })).filter((s) => s.weight > 0);
}
