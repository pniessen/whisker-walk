// The Woods: the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The wood's own ground mesh keeps its mesh and draw; its material is swapped for
// the kit's painted floor, read by world x and z: mossy turf under the canopy in three greens, a sunnier lawn in the clearing, dark leaf litter round every trunk, damp moss and a wet edge at the lake, the
// pond and the two rivers, a trodden earth strip along each path. Then one merged mesh of a few tufts, half-sunk stones and pebbles (thicker at the paths and the tree feet). Seeded, no light, no
// collider, nothing moves, nothing unseeded. The tier comes from the build's water.quality (the Woods has no life): LOW keeps the pattern with less grain and half the dressing, LITE the colours only.
import { withLocalUuids } from './localuuids.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {{ x: number, z: number, scale: number }} TreeSpot */
const FLOOR = Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 });
/** Signed distance to a rectangle (negative inside). */
const rectD = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1);
  return dx || dz ? Math.hypot(dx, dz) : -Math.min(x - x0, x1 - x, z - z0, z1 - z);
};
/** The wood's waters, as a distance: lake (west of -14, north of -34), the pond, the west river and the north river. */
export const woodsWaterGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(
  rectD(-120, -14, -120, -34, x, z), Math.hypot(x + 44, z + 6) - 6, rectD(-120, 23, -14, -9, x, z), rectD(18, 23, -120, -9, x, z));
const CLEARING = { x: 4, z: 12, r: 9 };

/** The recipe: the ground's whole 120 m square, edge to edge. `paths` and `trees` come from the build (the plan stays in woods.js). */
export function woodsGroundRecipe(/** @type {{ paths: readonly (readonly number[])[], trees: readonly TreeSpot[] }} */ o) {
  return {
    ground: /** @type {const} */ ('turf'),
    box: FLOOR,
    size: 512,
    seed: 53,
    colours: [0x457430, 0x3c692b, 0x4d8035, 0x437133],
    paths: [{ w: 3, segs: o.paths }],
    water: woodsWaterGap,
    trees: o.trees.map((t) => ({ x: t.x, z: t.z, r: Math.round(45 * t.scale) / 100 })),
    zones: /** @type {Zone[]} */ ([
      { near: 'noise', scale: 7, within: 0.62, ground: 'moss', amount: 0.28, modeAmount: 0, wobble: 5 }, // mossy hollows under the canopy
      { near: 'noise', scale: 4, within: 0.45, ground: 'litter', amount: 0.22, modeAmount: 0.2, wobble: 3 }, // drifts of old leaves between the trees
      { near: (x, z) => Math.hypot(x - CLEARING.x, z - CLEARING.z) - CLEARING.r, from: -2, within: 7, ground: 'meadow', amount: 0.4, modeAmount: 0, wobble: 3 }, // the sunny clearing
      { near: woodsWaterGap, from: 1, within: 4, ground: 'moss', amount: 0.5, wobble: 1.5 }, // damp moss round the water
    ]),
    key: 'woods',
  };
}

/** The painted floor on the build's ground mesh (the scene's ground that is not a trail), or null. */
export function paintWoodsGround(/** @type {import('three').Mesh} */ ground, /** @type {Parameters<typeof woodsGroundRecipe>[0]} */ plan, /** @type {unknown} */ tier) {
  return makePaintedGround({ ...woodsGroundRecipe(plan), onto: ground, grain: 0.5, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (tier) });
}

/** The dressing's places: never on a path, in the water, within a collider's edge, the spawn or the camp. Same every time. */
export function woodsDressingPlacements(/** @type {{ paths: readonly (readonly number[])[], trees: readonly TreeSpot[], colliders: readonly { x: number, z: number, r: number }[] }} */ o) {
  return dressingPlacements({
    box: { minX: -47, maxX: 47, minZ: -47, maxZ: 47 },
    seed: 61, tufts: 3, stones: 12, pebbles: 30, // 594 triangles on HIGH (the Woods' 70,000-triangle ceiling in test/budgetworlds leaves 621 free; the pass's cap is 2,500): the painted floor carries the change, these are the few solid things
    paths: [{ w: 3, segs: o.paths }], water: woodsWaterGap,
    trees: woodsGroundRecipe(o).trees,
    avoid: (x, z, r) => o.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) || Math.hypot(x - 44, z - 12) < 4,
  });
}

/** Adds the one merged dressing mesh to the scene; the handle comes back (tier from the build's quality option). */
export function addWoodsDressing(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof woodsDressingPlacements>[0]} */ plan, /** @type {unknown} */ tier, /** @type {boolean} */ reducedMotion) {
  const dress = makeGroundDressing({ placements: woodsDressingPlacements(plan), seed: 61, tier: /** @type {import('./naturegroundmat.js').TierLike} */ (tier), reducedMotion });
  scene.add(dress.object);
  return dress;
}

/** @type {WeakMap<import('three').Scene, { paint: ReturnType<typeof paintWoodsGround>, dress: ReturnType<typeof addWoodsDressing> }>} */
export const painted = new WeakMap();
/** The whole pass in one call, from build(): paints the ground mesh, adds the dressing, and remembers both (for the pictures and the tests). */
export function dressWoods(/** @type {import('three').Scene} */ scene, /** @type {import('three').Mesh} */ ground, /** @type {Parameters<typeof woodsDressingPlacements>[0]} */ plan, /** @type {{ quality?: unknown, reducedMotion?: boolean }} */ water) {
  const paint = withLocalUuids('woods-ground', () => paintWoodsGround(ground, plan, water.quality));
  const dress = withLocalUuids('woods-dressing', () => addWoodsDressing(scene, plan, water.quality, !!water.reducedMotion));
  painted.set(scene, { paint, dress });
}
