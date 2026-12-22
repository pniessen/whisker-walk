// Canal Lock, beauty pass "wild animals": two otters that have come up from the canal and a hedgehog in the meadow grass, the nature kit's bodies (natureanimals.js, docs/nature-kit/animals.md) unchanged.
// They sit 2 to 4 m off the meadow path and the towpath, below the cat's height, brown on the grey-green grass. Seeded (a fixed plan, no random number), clock-driven by the walk's clock, no light, no collider.
// Reduced motion holds the kit's one still frame; LOW keeps about half, LITE none. One draw call. Part of the lazy stage (canallockstageb.js).
import { makeAnimals } from './natureanimals.js';
import { tierName } from './natureplantbase.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';

/** Where they are: [kind, x, z, yaw]. The meadow path runs north along x -52; the towpath runs east along z 4. */
export const WILD = Object.freeze([
  ['hedgehog', -39.0, 6.4, 1.2], ['otter', -49.8, 15.5, 2.5], ['otter', -54.3, 20.0, 0.6],
].map(([kind, x, z, yaw]) => Object.freeze({ kind: /** @type {'otter' | 'hedgehog'} */ (kind), x: /** @type {number} */ (x), z: /** @type {number} */ (z), yaw: /** @type {number} */ (yaw) })));

/** Where an animal may step: inside the bounds, off the paths and the water, clear of trees, reeds and every collider. */
export function wildFree(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.CANALLOCK_BOUNDS;
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < 1 || P.inWater(x, z) || P.zoneAt(x, z)) return false;
  if (P.willows().some((t) => Math.hypot(x - t.x, z - t.z) < 0.5 * t.s + 0.8)) return false;
  if (P.reeds().some((r) => Math.hypot(x - r.x, z - r.z) < 0.8)) return false;
  return !P.canalLockColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6);
}

/** The animals on this walk's quality, as the kit's group (an object, update(t, cat), dispose, info). */
export function createCanalLockWild(/** @type {{ tier?: unknown, reducedMotion?: boolean }} */ ctx) {
  const name = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (ctx.tier));
  return makeAnimals({
    animals: WILD.map((w) => ({ ...w, scale: w.kind === 'hedgehog' ? 1.7 : 1.2 })), seed: 41,
    quality: name === 'high' ? 'high' : name === 'low' ? 'low' : 'lite', reducedMotion: !!ctx.reducedMotion,
    ground: (x, z) => G.CANALLOCK_GROUND.y(x, z), ok: wildFree, name: 'canallock:wild',
  });
}
