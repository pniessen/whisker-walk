// =============================================================================
// AURORA ICE BAY, big plants: WHERE the spruce stand (pure data, no THREE, no clock, no random number). Second round: the bay's sea side and the penguin colony have no tree at all;
// the spruce stand on the INLAND side, where the arrival trail comes in from Snowville (south): two natural groups of uneven size and age flanking the trail ahead of the cat as she arrives,
// the east one a stand of six (an old tall tree, its middle-aged neighbours, a young one and a sapling), the west one a smaller four. Spruce seed in clusters, so the old tree is the
// middle and the young ones lean in round it. Each trunk has a small collider (auroraplan.js adds them), so the cat walks round the stand and never through a trunk.
// [x, z, scale]: the kit's spruce is 5 m at scale 1.
// =============================================================================

import { hash01 } from './hashmath.js';

export const PLANT_SEED = 41;

/** The two groups: [x, z, scale]. */
const GROUPS = Object.freeze([
  Object.freeze({ name: 'east stand', trees: [[3.7, 17.2, 1.7], [7.3, 19.8, 1.45], [6.6, 14.9, 1.0], [9.8, 17.3, 1.2], [5.3, 22.4, 0.7], [11.9, 20.6, 0.55]] }),
  Object.freeze({ name: 'west stand', trees: [[-3.8, 14.8, 1.5], [-7.0, 17.6, 1.1], [-5.2, 21.0, 0.7], [-9.0, 14.4, 0.55]] }),
]);

/** @typedef {{ x: number, z: number, scale: number, yaw: number }} Tree */

/** Every tree, nudged a little by the hash of its place so no two stand on a grid. */
export function spruceSpots() {
  return GROUPS.flatMap((g) => g.trees.map(([x, z, s]) => /** @type {Tree} */ ({
    x: x + (hash01(x, z, PLANT_SEED) - 0.5) * 0.8,
    z: z + (hash01(z, x, PLANT_SEED + 1) - 0.5) * 0.8,
    scale: s * (0.95 + hash01(x, z, PLANT_SEED + 2) * 0.1),
    yaw: hash01(z, x, PLANT_SEED + 3) * 6.28,
  })));
}

/** One small collider per trunk: the trunk is about 0.3 m wide at the foot of a 5 m tree, and the lowest boughs are above her head. */
export const spruceColliders = () => spruceSpots().map((t) => ({ x: t.x, z: t.z, r: 0.3 + 0.12 * t.scale }));
