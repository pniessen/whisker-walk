// =============================================================================
// SNOWVILLE'S SKI TRAILS: EVERY HOP-OFF SPOT (slices 3 and 4; ?skihill=1). "Take the skis off" sets her down on the nearest of these, so she is never stuck: beside each trail every 2.4 m, a metre
// and a half outside its lane on both sides, the start and the foot; only the free ones (no solid of the village or the hill within a metre and a bit, inside the walk's bounds). A test floods each.
// Pure (the colliders and the snow's height are the plans'); read when she first skis, never at start-up.
// =============================================================================
import { hillAreaColliders, HILL_BOUNDS, hillY } from './snowvillehillplan.js';
import { TRAILS } from './snowvilletrailsplan.js';

const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** @type {Map<string, readonly { x: number, z: number, y: number }[]>} */
const cache = new Map();

/** The free spots of one trail (cached). @param {(typeof TRAILS)[number]} t */
export function trailHops(t) {
  const hit = cache.get(t.id);
  if (hit) return hit;
  const solids = hillAreaColliders();
  const side = t.spec.laneHalf + 1.5;
  /** @type {number[][]} */ const cand = [];
  for (let s = 0; s <= t.len + 1e-6; s += 2.4) for (const k of [-1, 1]) { const p = t.at(s, k * side); cand.push([p.x, p.z]); }
  const a = t.at(0), b = t.at(t.len);
  cand.push([a.x + 1.6, a.z - 1.0], [a.x - 1.6, a.z - 1.0], [b.x + 0.3, b.z + 1.8], [b.x - 2.2, b.z + 0.8], [b.x + 2.4, b.z + 0.6]);
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => x > HILL_BOUNDS.minX + 2 && x < HILL_BOUNDS.maxX - 2 && z > HILL_BOUNDS.minZ + 2 && z < HILL_BOUNDS.maxZ - 2 && solids.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + 1.1);
  const out = Object.freeze(cand.filter(([x, z]) => ok(x, z)).map(([x, z]) => Object.freeze({ x: r2(x), z: r2(z), y: r2(hillY(x, z)) })));
  cache.set(t.id, out);
  return out;
}
