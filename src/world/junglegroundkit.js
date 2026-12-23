// The Jungle Lodge: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The green heightfield (jungleparts.js drawGround) keeps its mesh; its
// material is swapped for the kit's painted floor, read by world x and z, so there is no new draw: a rainforest floor in several greens, brown leaf litter and dark damp loam in soft drifts,
// muddy banks and a wet edge along the river, packed earth round the stone ring and the lodge's terrace, damp moss round the pool and the tree feet, and the worn path's own calm strip from the
// ring to the lodge steps and on to the bridge. Then one merged mesh of tufts, half-sunk stones and pebbles in the life (thicker at the path edges, the water and the tree feet).
// Seeded, no light, no collider, nothing moves. Lazy: only stage b and the story stage import it.
import * as P from './jungleplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const TREES = P.scatterTrees().filter((k) => !k.rim).map((k) => ({ x: k.x, z: k.z, r: Math.round(40 * k.s) / 100 }));
const waterGap = (/** @type {number} */ x, /** @type {number} */ z) => P.riverDist(x, z) - P.RIVER_W;
const rectGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(P.LODGE.x0 - x, 0, x - P.LODGE.x1), Math.max(P.LODGE.z0 - z, 0, z - P.LODGE.z1));
/** The worn path: the ring, the lodge steps, the bridge (the same three runs the old painted strip took). */
export const JUNGLE_PATHS = Object.freeze([{ w: 2.2, segs: [[0, 28, -6, 21], [-6, 21, 0, 4], [0, 4, 10, -2.5]] }]);

/** The recipe: the ground's whole 160 m square, edge to edge. */
export const JUNGLE_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -80, maxX: 80, minZ: -80, maxZ: 80 }),
  size: 512,
  seed: 53,
  colours: [0x5caa44, 0x429638, 0x70b048, 0x50a040], // the old floor's greens (grass 0x56a63e into shade 0x2f8434), so each view keeps its brightness
  paths: JUNGLE_PATHS,
  water: waterGap,
  trees: TREES,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 7, within: 0.6, ground: 'litter', amount: 0.5, modeAmount: 0.15, wobble: 2 }, // brown leaf litter in soft drifts
    { near: 'noise', scale: 5, within: 0.45, colour: 0x2c5a2c, amount: 0.35, modeAmount: 0.3 }, // dark damp loam under the canopy
    { near: 'noise', scale: 9, within: 0.5, colour: 0xa6c85a, amount: 0.3, modeAmount: 0 }, // sun-dapple, yellow-green
    ...[['ring', 0xe2dc86, 0.8], ['lodge', 0xc89a6a, 0.4], ['grove', 0xe0b45a, 0.35], ['canopy', 0x3a7a62, 0.3]].map(([id, colour, amount]) => { // each place's own faint wash (the old floor's, so the views keep their light)
      const k = /** @type {{ x: number, z: number, r: number }} */ (P.ZONES.find((z) => z.id === id));
      return /** @type {Zone} */ ({ near: (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - k.x, z - k.z) - k.r * 0.2, within: k.r * 1.4, colour, amount, modeAmount: 0 });
    }),
    { near: waterGap, within: 2.4, ground: 'mud', amount: 0.75, wobble: 1.1 }, // the muddy banks
    { near: (x, z) => waterGap(x, z) - 2, within: 3.5, ground: 'moss', amount: 0.4, wobble: 1.8 }, // damp moss beyond the mud
    { near: (x, z) => Math.hypot(x - P.RING.x, z - P.RING.z - 2) - 3.4, within: 2.6, ground: 'packedEarth', amount: 0.5, wobble: 1.2 }, // worn earth round the stones
    { near: rectGap, within: 3, ground: 'packedEarth', amount: 0.6, wobble: 1 }, // the lodge's packed terrace
    { near: (x, z) => Math.hypot(x - P.MOSS_POOL.x, z - P.MOSS_POOL.z) - P.MOSS_POOL.r, within: 2.2, ground: 'moss', amount: 0.6, wobble: 1 }, // the moss pool's cushion
  ]),
  key: 'jungle',
});

/** Paints the ground (the scene's ground mesh). Returns the kit's handle, or null when there is none. */
export function paintJungleGround(/** @type {import('three').Scene} */ scene) {
  const floor = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return floor ? makePaintedGround({ ...JUNGLE_GROUND_RECIPE, onto: floor, grain: 0.5 }) : null;
}

/** @type {WeakMap<import('three').Scene, NonNullable<ReturnType<typeof paintJungleGround>>>} */
export const painted = new WeakMap(); // each build's painted floor, made with the build, tiered and dressed by that scene's life

const SOLID = P.jungleColliders();
/** The dressing's places: never on a path, in the river, a collider, or any place the story and the finds keep clear (jungleplan KEEP_OUT). Same every time. */
export function jungleDressingPlacements() {
  const B = P.JUNGLE_BOUNDS;
  return dressingPlacements({
    box: { minX: B.minX + 1.5, maxX: B.maxX - 1.5, minZ: B.minZ + 1.2, maxZ: B.maxZ - 1.2 },
    seed: 59, tufts: 24, stones: 22, pebbles: 80, // 2,214 triangles on HIGH (the pass's 2,500 cap): the painted floor carries the change, these are the few solid things
    paths: JUNGLE_PATHS, trees: TREES, water: waterGap,
    avoid: (x, z, r) => !P.clearOf(x, z, r + 0.2) || SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || P.STEPPING.some((s) => Math.hypot(s.x - x, s.z - z) < 2),
  });
}

/** Adds the painted floor's tier and the dressing to the place's life (the tier is known only here); returns the dispose to chain. */
export function groundLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const paint = painted.get(ctx.scene) ?? null;
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  paint?.setTier(tier);
  const dress = makeGroundDressing({ placements: jungleDressingPlacements(), seed: 59, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  return { dress, dispose() { dress.dispose(); paint?.dispose(); painted.delete(ctx.scene); } };
}
