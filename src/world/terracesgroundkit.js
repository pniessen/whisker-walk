// ANDEAN TERRACES: THE FLOOR, PAINTED WITH THE SHARED GROUND KIT (naturegroundmat.js). The terrace tops keep their puna-grass colours (the same four tones, tawny patches, bare earth, damp green by the pool,
// scree and moss at the foot of every wall, a worn rim along each edge), but they are now one colour map read by world x and z, so the trails are painted INTO the floor: pale stone (the walk's own stone),
// soft-edged, calm, the clearest strip, with no separate sheet to show a rim or a notch. The turf's grain is the kit's, turned down: a short fine blade texture, no tussock starbursts.
// No new draw (the kit swaps the turf mesh's material), no light, no collider, no random number, nothing moves.
import * as P from './terracesplan.js';
import { makePaintedGround } from './naturegroundmat.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const B = Object.freeze({ minX: -32, maxX: 32, minZ: -28, maxZ: 32 });
export const PATH_WIDTH = 1.8;
export const TRAIL_STONE = 0xc9ba96; // the walk's pale stone (terracesplan LOOK.stoneLight, a touch deeper), laid in the floor
const outsideRect = (/** @type {P.Slab} */ k, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));
/** The terrace top a point lies on (the lowest one whose rectangle holds it), or null. */
const slabAt = (/** @type {number} */ x, /** @type {number} */ z) => P.SLABS.find((k) => x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1) ?? null;
/** Metres from the foot of the next terrace wall up (0 at the wall, large away from one). */
export function wallFoot(/** @type {number} */ x, /** @type {number} */ z) {
  const k = slabAt(x, z);
  if (!k) return 30;
  let d = 30;
  for (const s of P.SLABS) if (s.y > k.y + 0.5) d = Math.min(d, outsideRect(s, x, z));
  return d;
}
/** Metres in from the nearest edge of the terrace top a point lies on. */
const inFromEdge = (/** @type {number} */ x, /** @type {number} */ z) => { const k = slabAt(x, z); return k ? Math.min(x - k.x0, k.x1 - x, z - k.z0, k.z1 - z) : 30; };
const poolGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot((x - P.POOL.x) / 1.25, z - P.POOL.z) - P.POOL.r;

/** The recipe for paths `paths` (the plan's trail lines as {x0, z0, x1, z1}). */
export function terracesRecipe(/** @type {readonly { x0: number, z0: number, x1: number, z1: number }[]} */ paths) {
  return {
    ground: /** @type {const} */ ('meadow'),
    box: B,
    size: 768, // 8 cm a texel over 64 m: the trail's soft edge is a few hand-widths
    seed: 41,
    colours: [0xaea95c, 0xaeb05c, 0xd8c370, 0xe8d082], // (the turf's own tones: puna grass, green, tawny, dry)
    defaults: false,
    paths: [{ w: PATH_WIDTH, segs: paths.map((p) => [p.x0, p.z0, p.x1, p.z1]) }],
    water: poolGap,
    walls: wallFoot,
    zones: /** @type {Zone[]} */ ([
      { near: () => -1, within: 1, amount: 0, mode: 0.26, modeAmount: 1 }, // the grain, turned down everywhere: short fine blades, no tussocks
      { near: 'noise', scale: 4.5, within: 0.66, colour: 0xa28559, amount: 0.5, mode: 0.36, modeAmount: 0.8, wobble: 1 }, // bare earth
      { near: inFromEdge, from: 0.02, within: 0.95, colour: 0x8c7552, amount: 0.55, mode: 0.34, wobble: 0.4 }, // the worn rim
      { near: 'water', within: 4.2, colour: 0x7d8a4c, amount: 0.6, wobble: 1.6 }, // damp green by the pool
      { near: 'water', within: 0.9, ground: 'moss', amount: 0.55, wobble: 0.5 },
      { near: 'wall', from: 0.05, within: 1.7, colour: 0xb6a88a, amount: 0.78, mode: 0.42, wobble: 0.9 }, // fallen scree at the foot of each wall
      { near: 'wall', from: 0.4, within: 2.3, colour: 0x7f9250, amount: 0.25, mode: 0.4, wobble: 1.4 }, // moss above it
      { near: 'path', from: 0.15, within: 1.9, colour: 0x9d8259, amount: 0.34, mode: 0.3, wobble: 0.8 }, // the worn earth beside the trail
      { near: 'path', from: 0.0, within: 0.4, colour: 0xb4a47c, amount: 0.5, mode: 0.16, wobble: 0.3 }, // a soft stone-and-earth shoulder
      { near: 'path', from: -0.3, within: 0.1, colour: TRAIL_STONE, amount: 0.95, mode: 0.1, wobble: 0.22 }, // the trail itself: pale stone, calm
    ]),
    key: 'terraces',
  };
}

/** Paints `mesh` (the turf) with the kit; returns the kit's handle. */
export function paintTerracesFloor(/** @type {import('three').Mesh} */ mesh, /** @type {readonly { x0: number, z0: number, x1: number, z1: number }[]} */ paths) {
  return makePaintedGround({ ...terracesRecipe(paths), onto: mesh, grain: 0.35 });
}
