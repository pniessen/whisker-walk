// FLOATING MARKET: THE FIRST VIEW (a beauty pass on what a child sees from the spawn to the first bend). From the cat's eye the biggest thing in the arrival view was the bare green lawn behind the near walkway: a flat
// sheet with a few palms stuck in it and nothing between the planks and the sky. Now three clumps of the nature kit's plants stand on it, each clump with ONE root: a big flowering shrub (a hibiscus-like bush, which
// really grows beside a warm wet canal with palms) and a fern rosette at its foot (ferns really grow in the damp shade of such bushes and palms), pushed to a different size, turn and bloom colour each, so the
// green plain breaks into banks of leaf at three distances and leads the eye along the walk to the bridge. Nothing is hand modelled: the kit's makeShrub and makeFern only. Two merged meshes (two draw calls), no
// collider, no light, no shadow pass, nothing see-through; same seed, same clumps (hash01 only, no Math.random, no clock read: the walk's time comes in through update); reduced motion holds the still frame;
// LOW draws about half; LITE none. Part of the lazy stage (floatingmarketstageb.js wraps the life slot with addFirstView); nothing here runs at start-up.
import { makeShrub, makeFern } from './natureplant.js';
import { hash01 } from './hashmath.js';
import * as P from './floatingmarketplan.js';
import { birdsLevel } from './floatingmarketbirds.js';

/** The pass's own ceiling (high): the shrubs and the ferns together stay under 1,500 triangles. */
export const FIRSTVIEW = Object.freeze({ maxTriangles: 1500, seed: 83 });

/** The clumps: where each root is (metres), how big the bush grows, and the bloom tint. All on the lawn behind the near walkway, 2.5 m or more from the plank lane's edge, off every palm and egret spot. */
const CLUMPS = Object.freeze([
  Object.freeze({ x: -20.4, z: 15.2, s: 1.9, bloom: 0xf3b6c4 }), // near the spawn, on the right of the arrival view
  Object.freeze({ x: -13.6, z: 16.4, s: 1.7, bloom: 0xf7e9b0 }),
  Object.freeze({ x: -6.2, z: 14.8, s: 2.1, bloom: 0xf0a2b4 }), // out towards the bridge, so the lawn has something near, middle and far
]);
/** The leaf greens of the bushes (a warm wet place: bright, a little yellow). */
const LEAVES = Object.freeze([0x2f6b34, 0x3a7a38, 0x2a5f30]);
/** The fern's green. */
const FROND = 0x2f7034;

/** Where every plant of the pass stands. Pure data: { shrubs: [{x,z,yaw,scale,colour}], ferns: [...] }. A fern shares its bush's root: 0.9 m (scaled) to the path side of it. */
export function firstViewPlan() {
  const shrubs = CLUMPS.map((c, i) => ({ x: c.x, z: c.z, yaw: hash01(i, 1, FIRSTVIEW.seed) * Math.PI * 2, scale: c.s, colour: c.bloom }));
  const ferns = CLUMPS.map((c, i) => ({ x: c.x - 0.25 * c.s, z: c.z - 0.62 * c.s, yaw: hash01(i, 2, FIRSTVIEW.seed) * Math.PI * 2, scale: 1.25 + 0.3 * hash01(i, 3, FIRSTVIEW.seed) }));
  return { shrubs, ferns };
}

/** Where a plant of the pass may stand: on the lawn, off every path, the canal, the steps and every palm trunk. */
export const firstViewOk = (/** @type {number} */ x, /** @type {number} */ z) => z >= 13 && z <= 22 && x > -33 && x < 33 && P.pathGap(x, z) > 1.2 && !P.inWater(x, z) && !P.palms().some((p) => Math.hypot(x - p.x, z - p.z) < 0.3 * p.s + 1.6);

/** The two kit builds for a level (not yet in any scene). */
export function makeFirstView(/** @type {'high' | 'low' | 'lite'} */ level, reducedMotion = false) {
  const plan = firstViewPlan();
  const shrubs = makeShrub({ placements: plan.shrubs, colours: [...LEAVES], blossom: true, seed: FIRSTVIEW.seed, tier: level, reducedMotion });
  const ferns = makeFern({ placements: plan.ferns, frond: FROND, seed: FIRSTVIEW.seed + 1, tier: level, reducedMotion });
  const tri = (/** @type {{ stats: { count: number, trianglesEach: number, draws: number } }} */ r) => r.stats.count * r.stats.trianglesEach;
  return { shrubs, ferns, triangles: tri(shrubs) + tri(ferns), drawCalls: shrubs.stats.draws + ferns.stats.draws };
}

/** Wraps the life: the clumps join the life's group (named for the pictures), wave in the wind, part a little for the cat. */
export function addFirstView(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: import('./floatingmarketbirds.js').Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = birdsLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  if (level === 'lite' || !life.group) return life;
  const set = makeFirstView(level, still);
  set.shrubs.object.name = 'floatingmarket:firstview:shrubs';
  set.ferns.object.name = 'floatingmarket:firstview:ferns';
  life.group.add(set.shrubs.object, set.ferns.object);
  let T = 0, done = false;
  return {
    ...life,
    firstView: set,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ at) {
      life.update(dt, t, at);
      if (done || still) return;
      T += Math.min(dt, 0.1);
      set.shrubs.update(T, at);
      set.ferns.update(T, at);
    },
    dispose() {
      if (done) return;
      done = true;
      set.shrubs.dispose();
      set.ferns.dispose();
      life.dispose();
    },
  };
}
