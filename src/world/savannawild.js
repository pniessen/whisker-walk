// SUNSET SAVANNA, beauty pass: THE SMALL WILD ANIMALS (the shared nature kit, natureanimals.js). Two rock hyraxes sunning at the kopje's front (the rock hyrax is the kopje's own animal),
// and a frog on the mud rim of the watering hole. One merged mesh, one draw call; no light, no collider; the walk's own clock.
// They look round, nibble and sit up, and within a few metres of the cat they move a little way off and watch her. Reduced motion holds one still frame. LOW draws about half, LITE none.
// Lazy: this file is in stage c (savannastagec.js), never in the landing.
import { makeAnimals, animalTier } from './natureanimals.js';
import { HOLE, SAVANNA_BOUNDS, savannaColliders, trailDistance } from './savannaplan.js';
import { decorColliders } from './savannadecor.js';

/** Where each one sits (metres; the ground is flat). Seeded by hand: clear of the trail, the stones, the den and the water. */
export const WILD = Object.freeze([
  Object.freeze({ kind: 'hyrax', x: -26.0, z: -18.8, yaw: 3.3, scale: 1.5, look: { coat: 0x9a8466 } }),
  Object.freeze({ kind: 'hyrax', x: -24.4, z: -19.6, yaw: 2.8, scale: 1.3, look: { coat: 0x8d7a60 } }),
  Object.freeze({ kind: 'frog', x: -3.2, z: 10.6, yaw: 0.4, scale: 2.3 }),
]);
const SOLIDS = [...savannaColliders(), ...decorColliders()];
/** Where a wild animal may step: inside the rim, off the trail, out of every solid and the pool. */
export const wildFree = (/** @type {number} */ x, /** @type {number} */ z) =>
  x > SAVANNA_BOUNDS.minX + 3 && x < SAVANNA_BOUNDS.maxX - 3 && z > SAVANNA_BOUNDS.minZ + 3 && z < SAVANNA_BOUNDS.maxZ - 3 &&
  trailDistance(x, z) > 2.2 && Math.hypot(x - HOLE.cx, z - HOLE.cz) > HOLE.r + 0.6 && !SOLIDS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5);

/** The wild animals' builder, called by the life (savannastageb.js): the same shape the kit gives back. */
export function createSavannaWild(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const rung = ctx.tier?.rung ?? 0, t = animalTier(rung);
  const quality = ctx.tier?.bare ? 'lite' : ctx.tier?.name === 'low' && t === 'high' ? 'low' : t;
  const wild = makeAnimals({ animals: WILD.map((a) => ({ ...a })), seed: 17, quality, reducedMotion: !!ctx.reducedMotion, ground: () => 0, ok: wildFree, name: 'savanna:wild' });
  ctx.scene.add(wild.object);
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { wild.update(t, cat ? { x: cat.x, z: cat.z } : null); },
    info: wild.info,
    animals: wild.animals,
    object: wild.object,
    dispose() { ctx.scene.remove(wild.object); wild.dispose(); },
  };
}
