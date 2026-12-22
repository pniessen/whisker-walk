// The Treehouse village's birds (beauty pass, birds and insects): a loose flock of three songbirds on the lawn beside the path, and a small bed of four daisies on the
// east side. Built from the nature kit (naturebirds.js, natureplantflora.js), never from beads or discs on poles. Loaded by the story stage (treehousestagestory.js),
// so it costs nothing until a walk starts. Placement is fixed (no clock, no Math.random): the flock sits 5 to 10 m off the path (path at x 0, flock at x -5 to -6),
// the daisy bed sits 5 to 10 m off it on the east side (x 7 to 9). Reduced motion holds every bird and flower still on its spot.
// Butterflies are not in this pass: the two new draw calls went to the flock and the daisy bed (the budget allows two).
import { makeBirds } from './naturebirds.js';
import { makeFlowers } from './natureplantflora.js';
import { withLocalUuids } from './localuuids.js';

// the flock: three songbirds of one kind, loose (not in a row), on the lawn at ground level (y 0)
const FLOCK = Object.freeze([
  { kind: 'songbird', x: -5.4, z: 12.6, yaw: 0.6, scale: 2.6 },
  { kind: 'songbird', x: -6.2, z: 13.9, yaw: 2.1, scale: 2.5 },
  { kind: 'songbird', x: -5.7, z: 15.2, yaw: -1.2, scale: 2.7 },
]);

// the daisy bed: four heads, a loose cluster on the east side of the path
const BED = Object.freeze([
  { x: 7.4, z: 11.2, yaw: 0.2, scale: 1.8 }, { x: 8.1, z: 11.9, yaw: 1.4, scale: 2 }, { x: 7.8, z: 12.8, yaw: 2.7, scale: 1.8 }, { x: 8.6, z: 10.9, yaw: -0.8, scale: 1.6 },
]);

/**
 * @param {{ scene?: import('three').Scene, tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean, roomSeed?: number }} ctx
 */
export function createTreehouseBirdsInsects(ctx = {}) {
  const tier = ctx.tier ?? null;
  const rung = typeof tier === 'object' && tier ? tier.rung ?? 0 : 0;
  /** @type {'high' | 'low' | 'lite'} */
  const quality = rung >= 6 ? 'lite' : rung >= 3 ? 'low' : 'high';
  const reducedMotion = !!ctx.reducedMotion;
  const seed = 0x5a17 ^ ((ctx.roomSeed ?? 7) & 0xffff);
  const flock = withLocalUuids('treehouse-flock', () => makeBirds({ birds: FLOCK.map((p) => ({ ...p })), seed, quality, reducedMotion, ground: () => 0, name: 'treehouse:flock' }));
  const bed = withLocalUuids('treehouse-daisy-bed', () => makeFlowers({ head: 'daisy', placements: BED.map((p) => ({ ...p })), seed: seed + 3, tier, reducedMotion, colours: [0xfbfbf4] }));
  return {
    objects: [flock.object, bed.object],
    info: { birds: flock.info, flowers: bed.info },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (reducedMotion) return;
      flock.update(t, cat);
      bed.update(t, cat);
    },
    dispose() {
      flock.dispose();
      bed.dispose();
    },
  };
}
