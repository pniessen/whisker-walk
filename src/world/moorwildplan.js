// =============================================================================
// THE MOOR, wild animals (beauty pass): WHERE they are. A pure, seeded plan: no random number, no clock, nothing built.
// Two hares and a rabbit, because a moor is hare and rabbit country: the brown hare lies up in the open heath and bolts when startled, and the
// warren (moor.js WARREN_BURROWS) is a rabbit's home that grazes the grass at its edges. Each stands 1 to 3 m off the sand of the first two paths the cat
// walks (46,50 to 46,22 to 34,-8), in the open: off the paths, clear of water, trees, tors, boulders, heather, gorse, reeds, finds and every job spot.
// The drawing is moorwild.js (the shared nature kit, docs/nature-kit/animals.md); it loads lazily (moorwildlife.js).
// =============================================================================
import { hash01 } from './builder.js';
import { MOOR_PATHS, moorHeather, moorGorse, moorReeds } from './moor.js';
import { fitsMoor, moorBoulders, moorClitter } from './moordress.js';
import * as JOB from '../jobs/places/moordata.js';

const PATH_W = 3;
/** Clearances: `path` is from a centreline (the sand is 1.5 either side, so 3 to 4.8 is 1.5 to 3.3 m off its edge). */
const RULE = Object.freeze({ water: 3, deck: 4, path: 2.5, trail: 2.4, clear: 3.2, spawn: 3, tor: 3, trunk: 1.8, camp: 3 });
/** Where an animal may step (the kit keeps it off anything this refuses): a little looser, never onto a path. */
const STEP = Object.freeze({ water: 1.5, deck: 2, path: 1.9, trail: 1.5, clear: 1.2, spawn: 3, tor: 1.2, trunk: 1, camp: 1 });

/** The animals: a kind, which path segment it grazes by, which side of it, and the stretch (0 to 1) it may fall in. */
export const WILD_ANIMALS = Object.freeze([
  Object.freeze({ kind: 'hare', seg: 0, side: -1, from: 0.3, to: 0.42, look: Object.freeze({ coat: 0xb77a42 }) }), // west of the first stretch, in sight of the spawn
  Object.freeze({ kind: 'rabbit', seg: 1, side: 1, from: 0.06, to: 0.2, look: Object.freeze({ coat: 0x84705a }) }), // east of the bend
  Object.freeze({ kind: 'hare', seg: 1, side: -1, from: 0.4, to: 0.52, look: Object.freeze({ coat: 0xb77a42 }) }), // the open heath on the way up
]);
export const WILD_COUNT = WILD_ANIMALS.length;
const SCALE = Object.freeze({ hare: 1.1, rabbit: 1.5 }); // the kit's bodies unchanged, only seen a little larger from the path (a moor hare is big)

/** @type {{ x: number, z: number }[] | null} */ let spots = null;
/** Every job spot, find and story point named in the Moor's data module (worked out once). */
function jobSpots() {
  if (spots) return spots;
  /** @type {{ x: number, z: number }[]} */ const out = [];
  const take = (/** @type {unknown} */ v) => {
    if (Array.isArray(v)) v.forEach(take);
    else if (v && typeof v === 'object') {
      const o = /** @type {Record<string, unknown>} */ (v);
      if (typeof o.x === 'number' && typeof o.z === 'number') out.push({ x: o.x, z: o.z });
    }
  };
  for (const [k, v] of Object.entries(JOB)) if (k !== 'COATS' && typeof v !== 'function') take(v);
  spots = out;
  return out;
}

/** Is (x, z) a place for one of them to stand, 1 m from every plant and rock the world lays down? */
function open(/** @type {number} */ x, /** @type {number} */ z, /** @type {Record<string, number>} */ rule, /** @type {number} */ roomy) {
  if (!fitsMoor(x, z, rule)) return false;
  const near = (/** @type {{ x: number, z: number, r?: number }[]} */ list, /** @type {number} */ d) => list.some((p) => Math.hypot(p.x - x, p.z - z) < d + (p.r ?? 0));
  if (near(moorHeather(), 0.7 * roomy) || near(moorGorse(), 1.5 * roomy) || near(moorReeds(), 1.2 * roomy)) return false;
  if (near(moorBoulders(), 0.9 * roomy) || near(moorClitter(), 0.9 * roomy)) return false;
  return !jobSpots().some((p) => Math.hypot(p.x - x, p.z - z) < 4 * roomy);
}
/** Where the kit may let an animal step: the same, looser. */
export const wildFree = (/** @type {number} */ x, /** @type {number} */ z) => open(x, z, STEP, 0.5);

/** The placements, fixed by the seed: `[{ kind, x, z, yaw, scale, look }]`. */
export function wildPlan(/** @type {number} */ seed = 1) {
  return WILD_ANIMALS.map((a, n) => {
    const [x1, z1, x2, z2] = MOOR_PATHS[a.seg], len = Math.hypot(x2 - x1, z2 - z1), nx = (z2 - z1) / len, nz = -(x2 - x1) / len; // the path's left-hand normal
    for (let t = 0; t < 80; t++) {
      const f = a.from + (a.to - a.from) * hash01(n, t, 7001 + seed), off = a.side * (PATH_W / 2 + 1.0 + 0.4 * hash01(n, t, 7002 + seed));
      const x = Math.round((x1 + (x2 - x1) * f + nx * off) * 100) / 100, z = Math.round((z1 + (z2 - z1) * f + nz * off) * 100) / 100;
      if (!open(x, z, RULE, 1)) continue;
      const toPath = Math.atan2(-a.side * nx, -a.side * nz); // looking back across the path, then turned a little
      return { kind: a.kind, x, z, yaw: toPath + (hash01(n, t, 7003 + seed) - 0.5) * 1.4, scale: SCALE[/** @type {'hare' | 'rabbit'} */ (a.kind)], look: { ...a.look } };
    }
    return null;
  }).filter((p) => p !== null);
}
