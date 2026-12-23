// FLOATING MARKET: THE FIRST VIEW (a beauty pass on what a child sees from the spawn to the first bend). From the cat's eye the biggest thing in the arrival view was the bare green lawn behind the near walkway: a flat
// sheet with a few palms stuck in it and nothing between the planks and the sky. Now three clumps of the nature kit's fern stand on it BEHIND the egrets' ground, two or three ferns each at the kit's own size (scale 1.0, never enlarged), a few
// decimetres apart so they read as one bank of leaf; ferns really grow in the damp shade of palms beside a warm wet canal. The green plain breaks into banks of leaf at three distances and leads the eye along the walk to the bridge. Nothing is hand modelled: the kit's makeFern only
// (no kit shrub or vine). One merged mesh (one draw call), no collider, no light, no shadow pass, nothing see-through; same seed, same clumps (hash01 only, no Math.random, no clock read: the walk's time comes in through update); reduced motion holds the still frame;
// LOW draws about half; LITE none. Part of the lazy stage (floatingmarketstageb.js wraps the life slot with addFirstView); nothing here runs at start-up.
import { makeFern } from './natureplantflora.js';
import { hash01 } from './hashmath.js';
import * as P from './floatingmarketplan.js';
import { birdsLevel } from './floatingmarketbirds.js';

/** The pass's own ceiling (high): the shrubs and the ferns together stay under 1,500 triangles. */
export const FIRSTVIEW = Object.freeze({ maxTriangles: 1500, seed: 83 });

/** The clumps: where each shares one root (metres); each fern is [dx, dz] from it. All on the lawn BEHIND the two egrets' ground (z 18 or more, the egrets stalk z 14 to 17), at least 6 m along from either egret, so no plant stands between the walk and a bird. */
const CLUMPS = Object.freeze([
  Object.freeze({ x: -22.5, z: 18.8, ferns: [[0, 0], [0.9, 0.5], [-0.8, 0.3]] }), // behind the spawn, left of the arrival view
  Object.freeze({ x: -10.5, z: 19.4, ferns: [[0, 0], [1.0, 0.4], [0.3, 1.0]] }),
  Object.freeze({ x: -1.5, z: 19.4, ferns: [[0, 0], [-0.9, 0.5]] }), // out towards the bridge, so the lawn has something near, middle and far
]);
/** The fern's green (dark, a little yellow: a warm wet place). */
const FROND = 0x2f7034;

/** The kit's LOW build keeps a plant only where hash01(x, z, seed + 91) < 0.5. The ferns use the kit's lighter (LOW) build at every level, so each one is nudged a few centimetres along x to a spot the kit keeps. @param {number} x @param {number} z @param {number} seed */
const nudge = (x, z, seed) => { let nx = x; for (let k = 0; k < 60 && hash01(Math.round(nx * 1000) / 1000, z, seed + 91) >= 0.5; k++) nx = Math.round((nx + 0.04) * 1000) / 1000; return nx; };

/** Where every fern of the pass stands. Pure data: { ferns: [{x,z,yaw,scale}] }, all at the kit's own size (scale 1.0). */
export function firstViewPlan() {
  const ferns = CLUMPS.flatMap((c, i) => c.ferns.map(([dx, dz], j) => ({ x: nudge(c.x + dx, c.z + dz, FIRSTVIEW.seed + 1), z: c.z + dz, yaw: hash01(i * 7 + j, 2, FIRSTVIEW.seed) * Math.PI * 2, scale: 1.0 })));
  return { ferns };
}

/** Where a plant of the pass may stand: on the lawn, off every path, the canal, the steps and every palm trunk. */
export const firstViewOk = (/** @type {number} */ x, /** @type {number} */ z) => z >= 13 && z <= 23 && x > -33 && x < 33 && P.pathGap(x, z) > 1.2 && !P.inWater(x, z) && !P.palms().some((p) => Math.hypot(x - p.x, z - p.z) < 0.3 * p.s + 1.6);

/** The kit build for a level (not yet in any scene). */
export function makeFirstView(/** @type {'high' | 'low' | 'lite'} */ level, reducedMotion = false) {
  const plan = firstViewPlan();
  const placements = level === 'low' ? plan.ferns.filter((_, i) => i % 2 === 0) : plan.ferns; // LOW keeps every second fern (half the triangles)
  const ferns = makeFern({ placements, frond: FROND, seed: FIRSTVIEW.seed + 1, tier: level === 'lite' ? 'lite' : 'low', reducedMotion });
  return { ferns, triangles: ferns.stats.count * ferns.stats.trianglesEach, drawCalls: ferns.stats.draws };
}

/** Wraps the life: the clumps join the life's group (named for the pictures), wave in the wind, part a little for the cat. */
export function addFirstView(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: import('./floatingmarketbirds.js').Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = birdsLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  if (level === 'lite' || !life.group) return life;
  const set = makeFirstView(level, still);
  set.ferns.object.name = 'floatingmarket:firstview:ferns';
  life.group.add(set.ferns.object);
  let T = 0, done = false;
  return {
    ...life,
    firstView: set,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ at) {
      life.update(dt, t, at);
      if (done || still) return;
      T += Math.min(dt, 0.1);
      set.ferns.update(T, at);
    },
    dispose() {
      if (done) return;
      done = true;
      set.ferns.dispose();
      life.dispose();
    },
  };
}
