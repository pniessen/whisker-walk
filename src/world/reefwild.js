// =============================================================================
// THE REEF: ITS WILD ANIMALS (a beauty pass; lives in the story stage with the rest of the walk's life). Two small seabed animals from the nature kit
// (natureanimals.js; its bodies unchanged, no thicker turtle): a sea turtle and a crab, resting on the open sand a few metres off the swim from the
// ladder, where she sees them from her first stroke. Turtles graze and crabs scuttle sideways on sand like this; a turtle has a green-brown shell and a
// crab a rusty red, both far darker than the pale sand. Each one shows plain on a phone from the swim (they are drawn a little over life size, as the fish are).
//   * the kit does the motion: they look about, graze and take a few calm steps; when she comes within a body or two they move a little way off
//     (the turtle tucks its head in) and turn to watch her, then go back to their round. Never frightened, never after her;
//   * no collider, no light, nothing see-through: one merged mesh, ONE draw call, 2,500 triangles at most (about half on the low rung, none on lite and bare);
//   * placed by this file's fixed table (hand-set, then proved clear by test/reef.contract.test.js: off every collider, coral, kelp, keep-out and story point) and
//     held by `ok` to a small round about each home; seeded by `SEED` alone (no Math.random, no clock); reduced motion holds one still frame.
// =============================================================================

import { makeAnimals, animalTier } from './natureanimals.js';
import * as P from './reefplan.js';

export const SEED = 0x7761; // the one seed
/** Where each animal lives: x, z, a yaw, a scale (the kit's body drawn this much larger, as the reef's own fish are) and its kit kind. */
export const HOMES = Object.freeze([
  Object.freeze({ kind: 'turtle', x: -1.1, z: 23.8, yaw: 0.9, scale: 4 }),
  Object.freeze({ kind: 'crab', x: 1.05, z: 34.9, yaw: -0.4, scale: 5 }),
]);
/** How far an animal may wander from its home (m). */
export const ROAM = 0.9;
/** The triangle ceiling on the high rung (the brief's: 2,500). */
export const MAX_TRIANGLES = 2500;

/** @param {number} x @param {number} z */
export const wildFree = (x, z) => HOMES.some((h) => Math.hypot(x - h.x, z - h.z) <= ROAM) && P.reefColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.6);

/**
 * The wild animals for one walk. `ctx` is the life's context ({ scene, tier, reducedMotion }).
 * @param {{ scene: import('three').Scene, tier?: { bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} ctx
 */
export function createReefWild({ scene, tier = null, reducedMotion = false }) {
  const quality = animalTier(tier?.bare ? 6 : tier?.rung ?? 0);
  const wild = makeAnimals({
    animals: HOMES.map((h) => ({ kind: h.kind, x: h.x, z: h.z, yaw: h.yaw, scale: h.scale })),
    seed: SEED, quality, reducedMotion, ground: P.reefY, ok: wildFree, name: 'reef:wild',
  });
  scene.add(wild.object);
  return {
    wild,
    info: wild.info,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { wild.update(t, cat ?? null); },
    dispose() { scene.remove(wild.object); wild.dispose(); },
  };
}
