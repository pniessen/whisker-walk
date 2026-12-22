// =============================================================================
// AURORA ICE BAY, beauty pass "big plants": what really grows on a snowy northern shore under the lights. The bay had no plant at all; the design's coast is the sub-arctic one (northern
// Norway, Iceland): where the land is sheltered from the sea wind, tall snow-laden spruce stand in loose groups. (Dwarf birch and willow scrub grow there too, but the kit's shrub is a heap of
// opaque leaf lumps and reads as a brown boulder on snow, and the kit's willow, shrub and fern are being redrawn, so they are left out.)
// Second round: no tree by the penguin colony or on the sea side. Two uneven groups (auroraplantplan.js: a stand of six and a smaller four, old and young together) stand on the inland side, flanking
// the arrival trail where the bay joins Snowville, so the first view up the trail shows them. One kit builder (natureplant.js makeTreeCrown 'conifer', docs/nature-kit/plants.md), one draw call, no light.
// Each trunk has a small collider (auroraplan.js), so a tree is never invisible: EVERY rung draws every tree (the kit's own LOW would drop half of them and leave bare colliders), at the kit's cheap
// HIGH spruce of 272 triangles; the whole stand is about 2,700. Seeded only (no Math.random, no clock of its own: the walk's clock drives the wind). Reduced motion holds the kit's still frame.
// The plan (bigPlantsPlan) is pure data; createBigPlants turns it into the mesh.
// =============================================================================

import { makeTreeCrown } from './natureplantwoody.js'; // the exact kit module, not the kit's door (which pulls every plant)
import { spruceSpots, PLANT_SEED } from './auroraplantplan.js';

export const BP = Object.freeze({ maxTris: 3000, seed: PLANT_SEED });
const SPRUCE_TRIS = 272; // per tree (docs/nature-kit/plants.md, HIGH)

// snow-laden spruce: dark blue-green needles, with the frosted tiers where the snow lies (the kit colours its tiers in turn)
const SPRUCE = Object.freeze([0x2c4d4a, 0x35595a, 0x86a9ac, 0x2f5250, 0x4b7274]);

/** The plan: where each tree stands. */
export function bigPlantsPlan() {
  return { trees: spruceSpots().map((t) => ({ ...t, colour: 0xffffff })) };
}

/** Triangles of a plan. */
export const planTris = (/** @type {ReturnType<typeof bigPlantsPlan>} */ plan) => plan.trees.length * SPRUCE_TRIS;

/** Adds the plant mesh to the scene. Returns { update(t, cat), dispose(), stats }. The tier does not thin it: every collider has its tree. */
export function createBigPlants(/** @type {{ scene: import('three').Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} */ ctx) {
  const plan = bigPlantsPlan();
  const trees = makeTreeCrown({ seed: BP.seed, tier: 'high', reducedMotion: !!ctx.reducedMotion, kind: 'conifer', placements: plan.trees, colours: [...SPRUCE], trunk: 0x4a3a2c });
  ctx.scene.add(trees.object);
  return {
    stats: { trees: trees.stats.count },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) { trees.update(t, cat ?? undefined); },
    dispose() { ctx.scene.remove(trees.object); trees.dispose(); },
  };
}
