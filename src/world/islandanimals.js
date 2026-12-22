// THE ISLAND (the Pines' lake island) beauty pass "wild animals": two small ground animals of a lake island, made with the shared animals kit (docs/nature-kit/animals.md), so a lite phone never builds them.
// Nature is true: a dry lake island in a conifer-and-ash landscape. A SKINK (a dark, glossy lizard with a pale belly and a long tail) basks on the grey stone and the grass by the Meeting Ring,
// where its dark coat stands out on the pale ground; a TURTLE (a dark domed shell with a yellow belly and a plated head) comes up on the dry bank by the lake view, where the shell reads against the grass.
// Each one lives 1 to 4 m from the island's walk (the way from the bridge's end, round the Meeting Ring, to the lake view), below the cat's height, on dry ground: never in the water, on a stone, a bush, the
// Old Ash, the puddle, a path or a rock. The kit does the motion: they bask, look round and groom, look up at the cat and move calmly aside when she comes close.
// ONE draw call for the group (the kit merges), no light, no collider, no glowing points, no new mesh the scene did not have. Seeded (the kit's seed), no random generator: the same every walk, and reduced motion holds one still frame.
// Budget (the owner's pass): up to 2,500 triangles, at most 2 new draw calls; LOW builds half (one animal), LITE none.
import { makeAnimals, animalTier } from './natureanimals.js';
import { ISLAND_LAND, ISLAND_SCENICS, ISLAND_BUSHES, ISLAND_PUDDLES, MEETING_STONES } from './island.js';
import { segDist } from '../segdist.js';

export const ISLAND_ANIMALS_CAPS = Object.freeze({ triangles: 2500, newDrawCalls: 2 });
export const ISLAND_ANIMALS_SEED = 0x51e1;

/** The island's walk, in Pines metres: the bridge's end, round the Meeting Ring, to the lake view. */
export const ISLAND_WALK = Object.freeze(/** @type {{ x: number, z: number }[]} */ (ISLAND_SCENICS).map((s) => Object.freeze([s.x, s.z])));

/** Where they live. yaw 0 faces +z (south). Both sit between 1.5 and 3 m from the walk (the rule is 1 to 4 m). */
export const ISLAND_ANIMAL_PLACES = Object.freeze([
  Object.freeze({ kind: 'skink', x: 25.2, z: 24.6, yaw: 0.6, scale: 6 }),
  Object.freeze({ kind: 'turtle', x: 32.5, z: 35.5, yaw: 2.4, scale: 2 }),
]);

/** Walk distance: the nearest point of the island's walk to (x, z), in metres. */
export function walkDist(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (let i = 0; i + 1 < ISLAND_WALK.length; i++) {
    const [x1, z1] = ISLAND_WALK[i], [x2, z2] = ISLAND_WALK[i + 1];
    best = Math.min(best, segDist(x, z, x1, z1, x2, z2));
  }
  return best;
}

/** Solid things an animal must not stand on: the Meeting Ring's stones and the Old Ash (with the bushes and the puddle). */
const SOLID = [
  .../** @type {{ x: number, z: number }[]} */ (MEETING_STONES).map((s) => [s.x, s.z, 1.2]),
  [ISLAND_LAND.x, ISLAND_LAND.z, 2.2],
  .../** @type {{ x: number, z: number }[]} */ (ISLAND_BUSHES).map((b) => [b.x, b.z, 1.4]),
  .../** @type {{ x: number, z: number, r: number }[]} */ (ISLAND_PUDDLES).map((p) => [p.x, p.z, p.r + 0.8]),
];

/** May an animal stand or step at (x, z)? On the island's dry ground, 1 to 4 m from the walk, clear of anything solid. */
export function islandAnimalFree(/** @type {number} */ x, /** @type {number} */ z) {
  if (Math.hypot(x - ISLAND_LAND.x, z - ISLAND_LAND.z) > ISLAND_LAND.r - 1.5) return false;
  const d = walkDist(x, z);
  if (d < 1 || d > 4) return false;
  return !SOLID.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2]);
}

/** The kit's quality for the island: LITE none, LOW half (one animal), otherwise the rung's tier. @param {{ name?: string, rung?: number } | null | undefined} tier */
export function islandAnimalQuality(tier) {
  if (!tier || tier.name === 'lite') return tier ? 'lite' : 'high';
  const t = animalTier(tier.rung ?? 0);
  return tier.name === 'low' && t === 'high' ? 'low' : t;
}

/**
 * The island's wild animals as a life part (a Group and update/dispose), added to the Pines' life by pinesjob.js.
 * @param {import('three').Scene} scene
 * @param {{ reducedMotion?: boolean, tier?: { name?: string, rung?: number } | null }} [o]
 */
export function createIslandAnimals(scene, o = {}) {
  const quality = islandAnimalQuality(o.tier);
  if (quality === 'lite') return { triangles: 0, dispose() {}, update() {} };
  const wild = makeAnimals({
    animals: ISLAND_ANIMAL_PLACES.map((p) => ({ ...p })),
    seed: ISLAND_ANIMALS_SEED,
    quality,
    reducedMotion: !!o.reducedMotion,
    ground: () => 0,
    ok: islandAnimalFree,
    name: 'island:animals',
  });
  wild.object.userData.noMerge = true;
  scene.add(wild.object);
  let done = false;
  return {
    triangles: wild.info.triangles,
    wild,
    /** The life's update(dt, t, cat): the kit takes the time and the cat's place. @param {number} _dt @param {number} t @param {{ x: number, z: number } | null | undefined} [cat] */
    update(_dt, t, cat) {
      wild.update(t, cat ? { x: cat.x, z: cat.z } : null);
    },
    dispose() {
      if (done) return;
      done = true;
      scene.remove(wild.object);
      wild.dispose();
    },
  };
}
