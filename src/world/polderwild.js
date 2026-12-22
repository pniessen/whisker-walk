// =============================================================================
// TULIP POLDER, WILD ANIMALS (a beauty pass). Built from the shared animals kit (natureanimals.js, docs/nature-kit/animals.md), whose bodies are used unchanged: two brown hares
// on the open grass by the entry track (the hare is the polder's field animal: it lies up in the young crops and feeds on the verges), and an otter on the bank of the white-and-red
// field's east ditch (otters work the ditches and canals of every Dutch polder). All three stand 2 to 4 m from the entry track's edge, below the cat's height, brown on green grass, in the
// first views of the walk. One draw call for the three. No collider, no light, nothing see-through. Seeded (the kit's own seed): the same animals every time. LOW keeps every other one
// (the two hares), LITE none; reduced motion holds one pleasant still frame. They look up at the cat and move a little way off, calmly; the kit does the motion.
// The kit comes in with the lazy stage c (polderstagec.js, via ST.c); nothing here runs at start-up.
// =============================================================================

import { Group } from 'three';
import { ST } from './polderstages.js';
import { createPolderGround, polderColliders } from './polderplan.js';
import { pathGap, inWater, TULIPPOLDER_BOUNDS as B } from './tulippolderplan.js';

/** Where each one stands: { kind, x, z, yaw, scale }. Hare, otter, hare (LOW keeps the first and the last). */
export const WILD_HOMES = Object.freeze([
  Object.freeze({ kind: 'hare', x: 52.9, z: 27.5, yaw: 4.2, look: { size: 1.5 } }),
  Object.freeze({ kind: 'otter', x: 47.4, z: 8.6, yaw: 1.2, scale: 1.8 }),
  Object.freeze({ kind: 'hare', x: 47.5, z: 33.5, yaw: 2.4, look: { size: 1.5 } }),
]);
/** The grass they may stand on: east of the field ditches, clear of the track, the water, the poplar row and every collider. */
export function wildOk(/** @type {number} */ x, /** @type {number} */ z, circles = polderColliders()) {
  return x > 46.2 && x < B.maxX - 4 && z > -12 && z < 40 && pathGap(x, z) > 0.8 && !inWater(x, z) && !circles.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7);
}

/**
 * The polder's wild animals: { object (a group of one mesh), update(t, cat), dispose(), info, animals }.
 * @param {{ tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} ctx
 */
export function createPolderWild(ctx) {
  const W = ST.c, rung = ctx.tier?.rung ?? 0, tierOf = W ? W.animalTier(rung) : 'lite';
  const quality = !W || ctx.tier?.bare ? 'lite' : tierOf;
  const ground = createPolderGround(), circles = polderColliders();
  const kit = W?.makeAnimals({ animals: WILD_HOMES.map((h) => ({ ...h })), seed: 23, quality, reducedMotion: !!ctx.reducedMotion, ground: (x, z) => ground.y(x, z), ok: (x, z) => wildOk(x, z, circles), name: 'polder:wild' });
  const object = new Group();
  object.name = 'polder:wild-group';
  if (kit) object.add(kit.object);
  return {
    object, animals: kit?.animals ?? [], info: kit?.info ?? Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { kit?.update(t, cat ?? null); },
    dispose() { kit?.dispose(); },
  };
}
