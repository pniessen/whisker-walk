// FJORD HARBOUR, beauty pass: THE WILD ANIMALS. Two kinds that truly live on a fjord's shore, both from the shared nature kit (natureanimals.js, loaded by stage c): a red fox on the
// west bank's meadow and a pair of otters on the east shore, a metre or two off the path where she walks up to Thread Fall. One draw call, about 2,450 triangles on HIGH, about 40% of that
// on LOW, none on LITE. Seeded and clock-driven (the walk's clock); reduced motion is one pleasant still frame. No collider, no light, nothing see-through. Nothing here runs at start-up.
import { ST } from './fjordstages.js';
/** @typedef {import('./fjordstagec.js').AnimalKit} AnimalKit */
import { pathGap, inChannel, fjordHarbourColliders, FJORDHARBOUR_GROUND } from './fjordharbourplan.js';

/** The animals (fox first, so LOW, which keeps every other one, keeps the fox and one otter). Each 1 to 4 m off a path, on dry ground, below the cat's height; `scale` lifts the kit's small bodies to a size a child sees from the path. */
export const WILD = Object.freeze([
  Object.freeze({ kind: 'fox', x: -20.9, z: 31.5, yaw: 1.2, scale: 1.6 }),
  Object.freeze({ kind: 'otter', x: 15.7, z: 37.4, yaw: -1.4, scale: 1.6, look: Object.freeze({ colours: Object.freeze([0x94602f, 0xe0c9a0]) }) }),
  Object.freeze({ kind: 'otter', x: 15.75, z: 40.6, yaw: -1.7, scale: 1.5, look: Object.freeze({ colours: Object.freeze([0x94602f, 0xe0c9a0]) }) }),
]);
const SEED = 21;

/** Where a wild animal may step: inside the walkable box, dry, off the paths, clear of every collider (trunks, stones, houses). */
export function wildFree(/** @type {number} */ x, /** @type {number} */ z) {
  return !inChannel(x, z) && pathGap(x, z) > 0.5 && !fjordHarbourColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.35);
}

/** The life with the wild animals added (the same shape as it was: update, dispose, state...). */
export function withFjordWild(/** @type {ReturnType<typeof import('./fjordlife.js').createFjordLife>} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const W = ST.c, rung = ctx.tier?.rung ?? 0;
  const high = W ? W.animalTier(rung) : 'lite';
  const q = !W || ctx.tier?.bare ? 'lite' : ctx.tier?.name === 'low' && high === 'high' ? 'low' : high;
  const colliders = fjordHarbourColliders();
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => !inChannel(x, z) && pathGap(x, z) > 0.5 && !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.35);
  const wild = W ? W.makeAnimals({ animals: /** @type {Parameters<AnimalKit['makeAnimals']>[0]['animals']} */ (/** @type {unknown} */ (WILD.map((a) => ({ ...a })))), seed: SEED, quality: q, reducedMotion: !!ctx.reducedMotion, ground: (x, z) => FJORDHARBOUR_GROUND.y(x, z), ok, name: 'fjord:wild' }) : null;
  const host = ctx.scene.getObjectByName('fjordb:village') ?? ctx.scene; // hung on one of the place's own meshes, as the trees are: the scene's child count has a ceiling
  if (wild) host.add(wild.object);
  let T = 0;
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (!wild || ctx.reducedMotion) return;
      T += Math.min(dt, 0.1);
      wild.update(T, cat ? { x: cat.x, z: cat.z } : null);
    },
    dispose() { life.dispose(); if (wild) { host.remove(wild.object); wild.dispose(); } },
    /** What the animals are doing now (a test and the picture sheet read it). */
    wild: wild ?? { object: null, animals: [], info: Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }) },
  };
}
