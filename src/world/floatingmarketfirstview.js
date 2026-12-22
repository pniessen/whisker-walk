// FLOATING MARKET: THE FIRST VIEW (a beauty pass on what a child sees from the spawn to the first bend). From the cat's eye the biggest thing in the arrival view was the bare green lawn behind the near walkway: a flat
// flat sheet with a few palms stuck in it and nothing between the planks and the sky. Now three clumps of the nature kit's plants stand on it BEHIND the egrets' ground, each clump with ONE root: two or three small flowering bushes (scale 1.0 or less, a hibiscus-like shrub, which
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

/** The clumps: where each shares one root (metres), and the bloom tint. Each is two or three small bushes (scale 1.0 or less) a metre or so apart. All on the lawn BEHIND the two egrets' ground (z 18 or more, the egrets stalk z 14 to 17), at least 6 m along from either egret, so no bush stands between the walk and a bird. */
const CLUMPS = Object.freeze([
  Object.freeze({ x: -22.5, z: 18.8, bloom: 0xf3b6c4, bushes: [[0, 0, 1.0], [1.0, 0.5, 0.8], [-0.8, -0.2, 0.65]] }), // behind the spawn, left of the arrival view
  Object.freeze({ x: -10.5, z: 19.4, bloom: 0xf7e9b0, bushes: [[0, 0, 0.95], [1.1, 0.3, 0.7]] }),
  Object.freeze({ x: -1.5, z: 19.4, bloom: 0xf0a2b4, bushes: [[0, 0, 1.0], [-1.0, 0.6, 0.7]] }), // out towards the bridge, so the lawn has something near, middle and far
]);
/** The leaf greens of the bushes (a warm wet place: bright, a little yellow). */
const LEAVES = Object.freeze([0x2f6b34, 0x3a7a38, 0x2a5f30]);
/** The fern's green. */
const FROND = 0x2f7034;

/** The kit's LOW build keeps a plant only where hash01(x, z, seed + 91) < 0.5. These small far bushes use the kit's lighter (LOW) leaf build at every level (a bush of a metre or less, seen from 6 m and more, does not need the full leaf count: 176 triangles, not 288), so each one is nudged a few centimetres along x to a spot the kit keeps. @param {number} x @param {number} z @param {number} seed */
const nudge = (x, z, seed) => { let nx = x; for (let k = 0; k < 60 && hash01(Math.round(nx * 1000) / 1000, z, seed + 91) >= 0.5; k++) nx = Math.round((nx + 0.04) * 1000) / 1000; return nx; };

/** Where every plant of the pass stands. Pure data: { shrubs: [{x,z,yaw,scale,colour}], ferns: [...] } (the first of each three is kept at LOW). One fern per clump, at the clump's root's path side. */
export function firstViewPlan() {
  const shrubs = CLUMPS.flatMap((c, i) => c.bushes.map(([dx, dz, s], j) => ({ x: nudge(c.x + dx, c.z + dz, FIRSTVIEW.seed), z: c.z + dz, yaw: hash01(i * 7 + j, 1, FIRSTVIEW.seed) * Math.PI * 2, scale: s, colour: c.bloom })));
  const ferns = CLUMPS.map((c, i) => ({ x: nudge(c.x - 0.3, c.z - 0.9, FIRSTVIEW.seed + 1), z: c.z - 0.9, yaw: hash01(i, 2, FIRSTVIEW.seed) * Math.PI * 2, scale: 1.25 + 0.3 * hash01(i, 3, FIRSTVIEW.seed) }));
  return { shrubs, ferns };
}

/** Where a plant of the pass may stand: on the lawn, off every path, the canal, the steps and every palm trunk. */
export const firstViewOk = (/** @type {number} */ x, /** @type {number} */ z) => z >= 13 && z <= 23 && x > -33 && x < 33 && P.pathGap(x, z) > 1.2 && !P.inWater(x, z) && !P.palms().some((p) => Math.hypot(x - p.x, z - p.z) < 0.3 * p.s + 1.6);

/** The two kit builds for a level (not yet in any scene). */
export function makeFirstView(/** @type {'high' | 'low' | 'lite'} */ level, reducedMotion = false) {
  const plan = firstViewPlan();
  const some = (/** @type {unknown[]} */ a, /** @type {(i: number) => boolean} */ f) => a.filter((_, i) => f(i)); // LOW keeps the 1st, 4th and 7th bush and the 1st and 3rd fern (about half the triangles)
  const shrubs = makeShrub({ placements: level === 'low' ? /** @type {typeof plan.shrubs} */ (some(plan.shrubs, (i) => i % 3 === 0)) : plan.shrubs, colours: [...LEAVES], blossom: true, seed: FIRSTVIEW.seed, tier: level === 'lite' ? 'lite' : 'low', reducedMotion });
  const ferns = makeFern({ placements: level === 'low' ? /** @type {typeof plan.ferns} */ (some(plan.ferns, (i) => i !== 1)) : plan.ferns, frond: FROND, seed: FIRSTVIEW.seed + 1, tier: level === 'lite' ? 'lite' : 'low', reducedMotion });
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
