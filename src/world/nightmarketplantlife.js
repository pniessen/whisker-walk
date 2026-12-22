// The big plants beside the life (nightmarketplants.js): the stage drew them; the life picks the pair for its tier, moves them by its own clock (reduced motion holds one still frame) and stops with it.
import { bigPlantsTier, PLANTS_STILL_T } from './nightmarketplants.js';

export { addBigPlants } from './nightmarketplants.js';

/**
 * @template {{ group: import('three').Object3D, update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} L
 * @param {{ scene: import('three').Scene, tier?: { name?: string, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} ctx
 * @param {L} life
 * @returns {L}
 */
export function withBigPlants(ctx, life) {
  const { live: plants, dispose: takeDown } = bigPlantsTier(ctx.scene, life.group, ctx.tier);
  const still = ctx.reducedMotion === true;
  let T = PLANTS_STILL_T, stopped = false;
  for (const p of plants) p.update(T, undefined);
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (stopped || still) return;
      T += Math.min(dt, 0.1);
      for (const p of plants) p.update(T, cat);
    },
    dispose() { stopped = true; takeDown(); life.dispose(); },
  };
}
