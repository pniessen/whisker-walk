// Bonebrook Valley, the first view (beauty pass): what she sees in her first ten seconds, from the lakeside trail's start to the ford. The near meadow beside the trail was bare turf with a few flat
// spiky tufts, and the brook's banks nothing. A Late-Jurassic river flat really has ferns in the shelter of a trail's edge and on the damp margin of the water (the same ferns that grow under the tree ferns).
// They come from the shared nature kit (docs/nature-kit/plants.md, makeFern): two clumps that share a root (a large fern with a small one) beside the first stretch of the trail, and three single ferns
// on the south bank round the stepping stones. One instanced draw. Seeded only (hash01 of the spot); no random number; the wind is the kit's clock-driven one, reduced motion holds the kit's still
// frame. LOW draws 3 of the 7, LITE none. Nothing is solid (soft, under a metre: no collider). Part of the lazy stage (bonebrookstageb.js loads it and hands the life's group in).
import { makeFern } from './natureplantflora.js'; // the exact kit module, not the kit's door (which pulls every plant)
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./natureplantbase.js').TierLike} TierLike */
/** @typedef {{ x: number, z: number, scale: number, yaw: number }} Spot */

export const FIRST_VIEW = Object.freeze({ maxTriangles: 1500, ferns: 7 });
const FERN_GREENS = [0x3f8a3c, 0x4a9640, 0x558f3a];
// A clump: [x, z, scale of the big plant, scale of its small neighbour]. Beside the trail's first stretch (the trail is 3 m wide at x = 0), clear of the spawn and the herd's grazing lines.
const FERN_CLUMPS = Object.freeze([[-3.3, 21.4, 2.1, 1.4], [3.6, 17.2, 1.9, 1.3]]);
const LOW_KEEP = new Set([0, 1, 5]); // LOW: the near clump whole and the far bank's big fern (3 of 7)
const BANK_FERNS = Object.freeze([[3.1, 12.4, 1.9], [-4.4, 14.8, 1.8], [-2.9, 11.4, 1.5]]);

/** Every plant the pass draws, as plain data (the tests read it): the same lists every walk. Each small fern grows from the big one's root, a hand's breadth away. */
export function firstViewPlan() {
  const ferns = /** @type {Spot[]} */ ([]);
  for (const [x, z, big, small] of FERN_CLUMPS) {
    ferns.push({ x, z, scale: big, yaw: hash01(x, z, 3) * 6.283 });
    const a = hash01(x, z, 7) * 6.283;
    ferns.push({ x: Math.round((x + Math.cos(a) * 0.55) * 100) / 100, z: Math.round((z + Math.sin(a) * 0.55) * 100) / 100, scale: small, yaw: hash01(x, z, 11) * 6.283 });
  }
  for (const [x, z, s] of BANK_FERNS) ferns.push({ x, z, scale: s, yaw: hash01(x, z, 13) * 6.283 });
  return { ferns };
}

/**
 * The ferns as one instanced mesh in `scene` (null on LITE). LOW keeps 3 of the 7.
 * @param {{ scene: import('three').Object3D, tier?: TierLike, reducedMotion?: boolean }} ctx
 */
export function createFirstView(ctx) {
  const tier = tierName(ctx.tier);
  if (tier === 'lite') return null;
  const plan = firstViewPlan(), half = tier === 'low';
  const ferns = plan.ferns.filter((_, i) => !half || LOW_KEEP.has(i));
  const base = { tier: 'high', reducedMotion: !!ctx.reducedMotion }; // (the halving is done here, by whole clumps, so LOW is exactly half and no bank is left bare)
  const fern = makeFern({ ...base, placements: ferns, colours: FERN_GREENS, seed: 61, frond: 0x4a9640 });
  fern.object.name = 'bonebrook:first-view-ferns';
  ctx.scene.add(fern.object);
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { fern.update(t, cat); },
    /** What is drawn: plants and triangles (the tests read it). */
    info: () => ({ plants: ferns.length, triangles: fern.stats.trianglesEach * fern.stats.count, draws: fern.stats.draws }),
    dispose() { ctx.scene.remove(fern.object); fern.dispose(); },
  };
}
