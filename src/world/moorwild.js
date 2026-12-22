// =============================================================================
// THE MOOR, wild animals (beauty pass): THE DRAWING. Two hares and a rabbit from the shared nature kit (natureanimals.js): one joined body each, calm movement,
// feet on the ground, one draw call for the three. Where they are comes from moorwildplan.js alone. They look up as the cat comes near and move a little way off, never
// frightened. Reduced motion holds one still frame. LOW draws about half, LITE none. A lazy chunk: moorwildlife.js loads it after the walk starts, never at start-up.
// =============================================================================
import { makeAnimals, animalTier } from './natureanimals.js';
import { wildPlan, wildFree } from './moorwildplan.js';

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null, ground?: { y?: (x: number, z: number) => number } | null }} ctx */
export function createMoorWild(ctx) {
  const rung = ctx.tier?.rung ?? 0, base = ctx.tier?.bare ? 'lite' : animalTier(rung);
  const quality = base === 'high' && ctx.tier?.name === 'low' ? 'low' : base;
  const gy = ctx.ground?.y;
  const wild = makeAnimals({
    animals: wildPlan(1), seed: 41, quality, reducedMotion: !!ctx.reducedMotion, name: 'moor:wild', ok: wildFree,
    ground: gy ? (x, z) => gy(x, z) : null,
  });
  ctx.scene.add(wild.object);
  let T = 0, gone = false;
  return {
    wild,
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (gone) return;
      if (!ctx.reducedMotion) T += Math.min(dt, 0.1);
      wild.update(T, cat ?? null);
    },
    dispose() {
      if (gone) return;
      gone = true;
      ctx.scene.remove(wild.object);
      wild.dispose();
    },
  };
}
