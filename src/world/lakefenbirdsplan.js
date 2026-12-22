// =============================================================================
// LAKE AND FEN AT DUSK (beauty pass: birds and insects). THE PLAN: where the nature kit's birds and insects live. Pure data and pure functions (no THREE, no clock, no Math.random).
// True to the place: a mallard drake dabbling on the open lake off the camp shore; a grey heron stalking the fen's shallow pool beside the boardwalk (herons fish exactly such
// shallow, reedy pools at dusk); two dragonflies hovering over the reed tops (the reeds and pools are their nursery). Triangle budget of the pass: 790 + 856 + 2 x 360 = 2366.
// =============================================================================

import * as P from './lakefenplan.js';

export const WATER_Y = 0.03; // the lake's surface (lakefen.js: the rect water's y)
/** The mallard drake: his home, and the colours of a mallard (green head, grey back, chestnut breast, dark tail end). */
export const DRAKE = Object.freeze({ x: -0.8, z: 4.6, yaw: 1.5, scale: 2.4 });
export const DRAKE_LOOK = Object.freeze({ colours: Object.freeze([0x8a8478, 0x9a9a9e, 0x2f6b4a, 0x23272e]), beakColour: 0xd8c040, legColour: 0xd88a3a });
/** The heron: in the fen's pool west of the boardwalk's end (pool index 2, r 2.8), grey and white with a long yellow beak. */
export const HERON = Object.freeze({ x: -4.2, z: -32.8, yaw: 1.3, scale: 1.9 });
export const HERON_LOOK = Object.freeze({ colours: Object.freeze([0x7f8a9a, 0xd6d8de, 0xe8e8ec, 0x2c3038]), beakColour: 0xd9b348, legColour: 0x8a7a50 });
const HERON_POOL = P.POOLS[2];

const disc = (/** @type {{ x: number, z: number, r: number }} */ d) => d;
/** True where the drake may swim: open lake water, clear of the shore, the capes, Reed Island and the jetty and canoe. */
export function openWater(/** @type {number} */ x, /** @type {number} */ z) {
  const L = P.LAKE;
  if (x < L.minX + 1 || x > L.maxX - 1 || z < L.minZ + 1 || z > L.maxZ - 1.5) return false;
  if (L.islands.some((i) => Math.hypot(x - disc(i).x, z - disc(i).z) < disc(i).r + 1)) return false;
  if (x > P.JETTY.minX - 3 && x < P.JETTY.maxX + 1.5 && z > P.JETTY.minZ - 2) return false;
  return Math.hypot(x - P.CANOE.x, z - P.CANOE.z) > 3;
}
/** True where the heron may wade: inside its own shallow pool, a little off the rim. */
export const poolWater = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - HERON_POOL.x, z - HERON_POOL.z) < HERON_POOL.r - 0.4;

/** Dragonfly homes: over the reeds nearest these two targets (the camp shore by the jetty; the fen pool by the boardwalk). */
const DRAGON_TARGETS = Object.freeze([[-6, 9.5], [-3.6, -29.5]]);
export function dragonflyPlan() {
  const reeds = P.reedClumps();
  return DRAGON_TARGETS.map(([tx, tz]) => {
    const near = [...reeds].sort((a, b) => Math.hypot(a.x - tx, a.z - tz) - Math.hypot(b.x - tx, b.z - tz)).slice(0, 4);
    const c = near[0];
    return Object.freeze({
      x: c.x, z: c.z, y: 0.95 + 0.3 * c.s,
      sites: Object.freeze(near.map((r) => Object.freeze([r.x, 0.9 + 0.5 * r.s, r.z]))),
    });
  });
}
