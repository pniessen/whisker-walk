// =============================================================================
// SUNREED (slice 2: life). WHERE EACH CREATURE IS, as pure functions of one clock T and (for the gentle reactions) the cat's spot. The routes are pyramidslifeplan.js; this file only walks them: every
// route there is open, so a walker paces to and fro and slows to a stop at each end. Nothing here reads a clock or draws a random number; no THREE; the drawing is sunreedlife.js.
// =============================================================================

/** The life's clock when motion is reduced: a seeded still frame. */
export const STILL_T = 31;
/** How near the cat must be (metres) before each kind notices her: they turn to her, sit up or hop, and never run, flee or chase. */
export const NOTICE = Object.freeze({ mishmish: 8, mouse: 4, hoopoe: 6, duck: 5, village: 6 });
/** Pace along the route, metres a second, per kind. */
export const SPEED = Object.freeze({ mishmish: 0.35, mouse: 0.5, hoopoe: 0.45, duck: 0.3 });
/** Sound spots: each plays its own small sound at most once a PERIOD while she is within HEARD metres (existing sounds only; the river's and the wind's long beds are the area's ambience). */
export const HEARD = 9;
export const PERIOD = 12;
/** The existing sound each spot kind plays: [method of the audio object, volume, pitch]. The lookout's wind has no sound of its own, so it stays quiet. */
export const SOUND_OF = Object.freeze(/** @type {Record<string, readonly [string, number, number] | undefined>} */ ({
  river: ['peep', 0.25, 1], market: ['tick', 0.2, 1], yard: ['trill', 0.2, 0.9], well: ['tick', 0.15, 0.8],
}));

/** @typedef {{ x: number, z: number, yaw: number }} Pose */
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

/** Where a walker on `route` (the plan's list of one polyline) is at T, `lag` seconds behind its leader: paced to and fro, eased to a stop at each end. */
export function routePose(/** @type {readonly (readonly { x: number, z: number }[])[]} */ route, /** @type {number} */ speed, /** @type {number} */ T, /** @type {Pose} */ out, lag = 0) {
  const pts = route[0], n = pts.length;
  let total = 0;
  for (let i = 1; i < n; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  const tri = mod((T - lag) * speed, total * 2), back = tri >= total, lin = back ? total * 2 - tri : tri;
  let left = total * (0.5 - 0.5 * Math.cos(Math.PI * (lin / total))), seg = 1;
  for (; seg < n - 1; seg++) { const sl = Math.hypot(pts[seg].x - pts[seg - 1].x, pts[seg].z - pts[seg - 1].z); if (left <= sl) break; left -= sl; }
  const a = pts[seg - 1], b = pts[seg], sl = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = Math.min(1, left / sl);
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z) + (back ? Math.PI : 0);
  return out;
}

/** The sound beat a spot is on at clock S (its own offset by index): changes once a PERIOD. */
export const beatOf = (/** @type {number} */ S, /** @type {number} */ i) => Math.floor(S / PERIOD + i * 0.37);
/** Whether the cat is close enough to hear a spot. */
export const heard = (/** @type {{ x: number, z: number }} */ spot, /** @type {{ x: number, z: number } | null | undefined} */ cat) => !!cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) < HEARD;
