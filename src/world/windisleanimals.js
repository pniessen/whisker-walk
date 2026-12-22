// =============================================================================
// GULL CRATER ISLE: WILD ANIMALS (a beauty pass). The shared nature kit's ground animals (natureanimals.js), set on the west beach, the broad cream strand between the loop path and the coast rocks:
//   - one green sea turtle resting above the tide line (green turtles haul out on the sand of volcanic islands), its shell olive-brown on the pale sand;
//   - one red rock crab (the Sally Lightfoot kind that lives on dark volcanic shore), bright coral on the cream sand, a little way from the turtle (one, so the pass stays under its 2,500 triangles).
// The kit's bodies are used unchanged, only drawn larger (`scale`, so a child sees them from the path: the turtle about half a cat long, the crabs a palm wide). They are 2 to 4 m from the loop, none in the water,
// on a rock, on the path or beside the job spots; the turtle tucks its head in and the crabs sidestep a little way off when the cat comes near, and they go back when she has gone. One draw call.
// Seeded and clock-driven (the life's dt); reduced motion holds the kit's one pleasant frame; no collider, no light. LOW draws every other one (the kit's rule), LITE none. Part of the lazy stage (windislestageb.js).
// =============================================================================

import { makeAnimals } from './natureanimals.js';
import * as P from './windisleplan.js';
import { rockBarkLevel } from './windislerock.js';

/** The west beach: the turtle's spot, then the crabs' (x, z, the way they face). */
export const WILD_SPOTS = Object.freeze([
  { kind: /** @type {const} */ ('turtle'), x: -37.9, z: -4.6, yaw: 1.2, scale: 3.4 },
  { kind: /** @type {const} */ ('crab'), x: -37.7, z: -7.6, yaw: 2.4, scale: 4.2 },
]);
const CORAL = 0xd8452a, CORAL_BELLY = 0xf0b690;
/** What the kit's looks are changed to here: a deeper green-brown turtle, red-orange crabs. */
const LOOKS = Object.freeze({ turtle: { coat: 0x6a6a34 }, crab: { colours: [CORAL, CORAL_BELLY] } });

const groundY = (/** @type {number} */ x, /** @type {number} */ z) => P.WINDISLE_GROUND.y(x, z);
/** Where one may step: the dry sand between the loop and the coast rocks (never the path, the water or the rocks' own ring). */
export const beachFree = (/** @type {number} */ x, /** @type {number} */ z) => {
  const n = Math.hypot(x / P.ISLAND.oval.rx, z / P.ISLAND.oval.rz);
  return n > 0.905 && n < 0.955 && P.pathGap(x, z) > 1.2 && !P.inWater(x, z);
};

/**
 * Adds the wild animals to a life object (the lazy stage's chain). Nothing at LITE.
 * @param {{ group?: import('three').Object3D, update?: Function, dispose(): void }} life
 * @param {{ tier?: Parameters<typeof rockBarkLevel>[0], reducedMotion?: boolean } | undefined} ctx
 */
export function addWild(life, ctx) {
  const level = rockBarkLevel(ctx?.tier);
  const scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life;
  const still = !!ctx?.reducedMotion;
  const wild = makeAnimals({
    animals: WILD_SPOTS.map((s) => ({ ...s, look: LOOKS[s.kind] })),
    seed: 41, quality: level, reducedMotion: still, ground: groundY, ok: beachFree, name: 'windisle:wild',
  });
  scene.add(wild.object);
  let clock = 0, done = false;
  return {
    ...life,
    wild,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) {
      life.update?.(dt, t, cat, ...rest);
      if (!still) clock += Math.min(dt, 0.1);
      wild.update(clock, cat ?? null);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(wild.object);
      wild.dispose();
    },
  };
}
