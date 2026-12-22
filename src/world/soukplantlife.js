// MARRAKECH SOUK, BIG PLANTS: the join. Adds the plant pass (soukplants.js) to the world's life object (same object back): the plants follow the life's own update (the walk's clock, the cat's spot) and go with its dispose.
// Part of the lazy stage (soukstageb.js).
import { createSoukPlants } from './soukplants.js';

/** @typedef {{ x: number, z: number } | undefined} Spot */
/** @template {{ update: (dt: number, t: number, cat?: Spot, ...rest: never[]) => void, dispose: () => void }} L @param {L} life @param {{ scene: import('three').Scene, tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} ctx @returns {L & { plants: ReturnType<typeof createSoukPlants> }} */
export function withPlants(life, ctx) {
  const plants = createSoukPlants(ctx), step = life.update, done = life.dispose;
  const out = /** @type {L & { plants: ReturnType<typeof createSoukPlants> }} */ (life);
  out.plants = plants;
  out.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {Spot} */ cat) => { step.call(life, dt, t, cat); plants.update(t, cat); };
  out.dispose = () => { plants.dispose(); done.call(life); };
  return out;
}
