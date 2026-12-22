// =============================================================================
// AURORA ICE BAY, beauty pass "big plants": what really grows on a snowy northern shore under the lights. The bay had no plant at all; the design's coast is the sub-arctic one (northern
// Norway, Iceland): where the land is sheltered from the sea wind, tall snow-laden spruce stand in loose groups behind the edge ridge. (Dwarf birch and willow scrub grow there too, but the kit's
// shrub is a heap of opaque leaf lumps and reads as a brown boulder on snow, so it is left out rather than faked.)
// One kit builder (natureplant.js makeTreeCrown 'conifer', docs/nature-kit/plants.md), one draw call, no collider, no light: a treeline behind the ridge on the west, east, south and the two
// north corners, outside the walk, so the trees stand on the skyline from every trail, in uneven groups and sizes (5 to 9.5 m).
// Seeded only (the anchors below, moved by hash01 of the place; no Math.random, no clock of its own: the walk's clock drives the wind). Reduced motion holds the kit's still frame. LOW draws about half, LITE none.
// The plan (bigPlantsPlan) is pure data; createBigPlants turns it into the mesh.
// =============================================================================

import { makeTreeCrown } from './natureplant.js';
import { hash01 } from './hashmath.js';

export const BP = Object.freeze({ maxTris: 2500, seed: 41 });
const SPRUCE_TRIS = 272; // per tree on the HIGH rung (docs/nature-kit/plants.md)

// snow-laden spruce: dark blue-green needles, with the frosted tiers where the snow lies (the kit colours its tiers in turn)
const SPRUCE = Object.freeze([0x2c4d4a, 0x35595a, 0x86a9ac, 0x2f5250, 0x4b7274]);

/** @typedef {{ x: number, z: number, scale: number, yaw: number, colour: number }} Spot */

// Where the treeline stands: [x, z, scale]. The kit's spruce is 5 m at scale 1; pairs, groups and loners, 3 to 6 m behind the ridge boulders.
const TREES = Object.freeze([
  [-36, 6, 1.75], [-34.5, -3, 1.3], [-35, 17, 1.45], // the west, behind the colony
  [36, 13, 1.8], [34.5, 3.5, 1.35], // the east, behind the slide's start
  [-8, 37, 1.5], [14, 38, 1.8], // the south, behind the arrival
  [-34, -23, 1.55], [35, -22, 1.45], // the two north corners, by the ice cave and the lookout (seen from the arrival trail, up the bay)
].map((t) => Object.freeze(t)));

/** The plan: where each tree stands. */
export function bigPlantsPlan() {
  /** @type {Spot[]} */ const trees = TREES.map(([x, z, s]) => {
    const jx = (hash01(x, z, BP.seed) - 0.5) * 1.6, jz = (hash01(z, x, BP.seed + 1) - 0.5) * 1.6;
    return { x: x + jx, z: z + jz, scale: s * (0.92 + hash01(x, z, BP.seed + 2) * 0.16), yaw: hash01(z, x, BP.seed + 3) * 6.28, colour: 0xffffff };
  });
  return { trees };
}

/** Triangles of a plan on the HIGH rung. */
export const planTris = (/** @type {ReturnType<typeof bigPlantsPlan>} */ plan) => plan.trees.length * SPRUCE_TRIS;

/** Adds the plant mesh to the scene (none on the bare rung). Returns { update(t, cat), dispose(), stats }. */
export function createBigPlants(/** @type {{ scene: import('three').Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} */ ctx) {
  const plan = bigPlantsPlan();
  const trees = makeTreeCrown({ seed: BP.seed, tier: ctx.tier ?? undefined, reducedMotion: !!ctx.reducedMotion, kind: 'conifer', placements: plan.trees, colours: [...SPRUCE], trunk: 0x4a3a2c });
  ctx.scene.add(trees.object);
  return {
    stats: { trees: trees.stats.count },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) { trees.update(t, cat ?? undefined); },
    dispose() { ctx.scene.remove(trees.object); trees.dispose(); },
  };
}
