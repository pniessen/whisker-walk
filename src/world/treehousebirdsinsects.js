// The Treehouse village's birds (beauty pass, birds and insects, round 2): a loose flock of three songbirds on the lawn beside the arrival path, 2 to 3 m off
// its centre line, so the first view on the path shows them. Built from the nature kit (naturebirds.js), never from beads or discs on poles. Loaded by the story
// stage (treehousestagestory.js), so it costs nothing until a walk starts. Placement is fixed (no clock, no Math.random): the three birds stand on the ground
// (y 0), two on the west side of the path and one on the east. The daisy bed of round 1 is gone (its flowers were not this pass's subject).
// Size comes from `look.size` (a songbird is 0.115 m long in the kit; 1.8 gives a body of about 0.2 m, which reads beside the cat).
// Reduced motion holds every bird still on its spot.
import { makeBirds } from './naturebirds.js';
import { withLocalUuids } from './localuuids.js';

// the flock: three songbirds of one kind, loose (not in a row); the path runs from the spawn at (0, 24.5) to the Bakery stair at (-7.4, 14.6)
export const FLOCK = Object.freeze([
  { kind: 'songbird', x: -3.3, z: 23.0, yaw: 0.6 },
  { kind: 'songbird', x: -4.2, z: 20.0, yaw: 2.1 },
  { kind: 'songbird', x: 1.6, z: 21.0, yaw: -1.2 },
]);
const SIZE = 1.8;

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
  const flock = withLocalUuids('treehouse-flock', () => makeBirds({ birds: FLOCK.map((p) => ({ ...p })), seed, quality, reducedMotion, ground: () => 0, look: { size: SIZE }, name: 'treehouse:flock' }));
  return {
    objects: [flock.object],
    info: { birds: flock.info },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (reducedMotion) return;
      flock.update(t, cat);
    },
    dispose() {
      flock.dispose();
    },
  };
}
