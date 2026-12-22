// SNOWVILLE'S WILD ANIMALS (beauty pass: wild animals). Two mountain hares in their winter-moult coat (grey-brown, so they show against the snow) and a red squirrel at the firs, built with the shared
// nature kit (natureanimals.js): one joined body per animal, calm clock-driven movement, feet on the snow. They live here truly: hares and red squirrels are the winter animals of a fir wood and its village edge.
// They sit 3 to 4 m off the way she walks (the square's approach and the road to the Fir Wood), look up when she comes within a few metres, and move a little way off and watch her; nothing is frightened.
// Seeded and fixed (the spots below; same seed, same animals), clear of the village's keep-out spots, the cottages, firs and rocks. No light, no collider, one draw call; LOW draws half, LITE none; reduced motion
// holds one still frame. Lazy: stage c (snowvillestagec.js) carries the kit, start-up never imports this file.
import * as THREE from 'three';
import { makeAnimals, animalTier } from './natureanimals.js';
import { clearOf, scatterFirs, scatterRocks, snowY } from './snowvilleplan.js';

/** Where they are: the hare by the square's approach, the hare by the Fir Wood road, the squirrel at the firs. x, z, yaw. */
export const WILD_SPOTS = Object.freeze([
  Object.freeze({ kind: 'hare', x: -3.6, z: 16.5, yaw: 0.9, scale: 1.4, look: Object.freeze({ coat: 0x7a6650 }) }),
  Object.freeze({ kind: 'hare', x: -4.8, z: -7.6, yaw: 0.6, scale: 1.4, look: Object.freeze({ coat: 0x7a6650 }) }),
  Object.freeze({ kind: 'squirrel', x: 3.4, z: -9.2, yaw: -2.2, scale: 1.7 }),
]);

const BLOCKED = [...scatterFirs().filter((k) => !k.rim).map((k) => [k.x, k.z, 0.42 * k.s + 0.4]), ...scatterRocks().map((k) => [k.x, k.z, k.s * 0.9 + 0.4])];
/** Where one may step: clear of the village's own spots, firs and rocks. */
export const wildFree = (/** @type {number} */ x, /** @type {number} */ z) => clearOf(x, z, 0.4) && !BLOCKED.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2]);

/** The wild animals of one walk. `ctx`: scene, reducedMotion, tier (as every life gets it). */
export function createSnowvilleWild(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const rung = ctx.tier?.rung ?? 0, top = animalTier(rung);
  const quality = ctx.tier?.bare ? 'lite' : ctx.tier?.name === 'low' && top === 'high' ? 'low' : top;
  const wild = makeAnimals({ animals: WILD_SPOTS.map((s) => ({ ...s })), seed: 41, quality, reducedMotion: !!ctx.reducedMotion, ground: snowY, ok: wildFree, name: 'snowville:wild' });
  ctx.scene.add(wild.object);
  let T = 0;
  return {
    wild,
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (!ctx.reducedMotion) T += Math.min(dt, 0.1);
      wild.update(T, cat ?? null);
    },
    dispose() { ctx.scene.remove(wild.object); wild.dispose(); },
  };
}
