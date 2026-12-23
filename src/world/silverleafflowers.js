// =============================================================================
// SILVERLEAF, BIRDS AND INSECTS (1 of 2): THE FLOWERS the bees and butterflies work, and the places everything alive may stand. Lazy stage only; nothing here runs at start-up.
// Wild flowers of a dry Aegean hillside in spring: red poppies, corn marigolds (yellow) and white chamomile, in low full clumps along the olive grove's margins and the hill below it, a hand's breadth
// to a stride off the paths. Built from the shared plants kit (natureplant.js, the cupped 'tulip' head: a poppy's bowl is the same shape), a clump knee-high to the cat at most, not a stalk taller than her.
// One instanced mesh: no collider, no light, no shadow, nothing see-through. Seeded placement only (mulberry32), the same clumps every walk; the flower heads are the `sites` makeInsects visits.
// LOW draws every second clump (the kit halves the plants again), LITE none. The wind moves them (the kit's own, from the walk's clock); reduced motion holds one still frame.
// =============================================================================
import { mulberry32 } from '../rng.js';
import { makeFlowers as makeKitFlowers } from './natureplantflora.js';
import * as P from './silverleafplan.js';
import { greeceY } from './silverleafheight.js';
import { isPaved } from './silverleafgroundtex.js';
import { DRIFTS, inDrift } from './silverleafdrifts.js';
import { SPOTS } from '../placestory/silverleaf/beats.js';

export const LIFE_SEED = 0x51e7a1f;
export const FLOWER_SPEC = Object.freeze({ clumps: 5, perClump: 3, triCap: 1700, draws: 1, name: 'silverleaf:flowers' });
const POPPY = 0xd2342a, MARIGOLD = 0xf0b81c, CHAMOMILE = 0xf6f2e4, PALETTE = [POPPY, MARIGOLD, CHAMOMILE];
const TULIP_H = 0.24; // the kit's low open flower at scale 1 (a wild poppy, marigold or chamomile, not a garden tulip)

const SPOT_LIST = Object.values(SPOTS).flatMap((p) => (Array.isArray(p) ? p.map((q) => (Array.isArray(q) ? { x: q[0], z: q[1] } : q)) : [p])).filter((p) => p && typeof p.x === 'number');
const OLIVES = P.oliveTrees();
const COLLIDERS = P.greeceColliders();

/** May something stand at (x, z)? Inside the hill, off every collider, olive trunk and story spot, and (unless `paths`) off the paths by `gap` metres. Pure. */
export function clearAt(/** @type {number} */ x, /** @type {number} */ z, gap = 0.5, paths = true) {
  const B = P.GREECE_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (paths && P.pathGap(x, z) < gap) return false;
  if (COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6)) return false;
  if (OLIVES.some((o) => Math.hypot(x - o.x, z - o.z) < o.s + 0.6)) return false;
  return SPOT_LIST.every((q) => Math.hypot(x - q.x, z - q.z) > 1.5);
}

/** The flower clumps: where, and which colour each flower takes. Pure and seeded; every clump on open hill 1.4 to 4.5 m off a path, 5 m from its neighbour. */
export function flowerClumps(count = FLOWER_SPEC.clumps) {
  const rnd = mulberry32(LIFE_SEED);
  /** @type {{ x: number, z: number, kinds: number[] }[]} */ const out = [];
  for (let i = 0; i < 900 && out.length < count; i++) {
    const d = DRIFTS[i % DRIFTS.length], x = d[0] + (rnd() * 2 - 1) * d[2], z = d[1] + (rnd() * 2 - 1) * d[3], kinds = [Math.floor(rnd() * 3), Math.floor(rnd() * 3)];
    const gap = P.pathGap(x, z);
    if (!inDrift(x, z, 0.8) || gap < 1.4 || isPaved(x, z) || !clearAt(x, z, 1.4)) continue;
    if (out.some((c) => Math.hypot(x - c.x, z - c.z) < 2.6)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, kinds });
  }
  return out;
}

/** The flowers of a clump: a tight bunch (within 0.36 m of the centre), each with a scale (a hand to a shin high) and one of the clump's two colours. Pure. */
export function clumpFlowers(/** @type {{ x: number, z: number, kinds: number[] }} */ c, /** @type {number} */ index) {
  const rnd = mulberry32(LIFE_SEED + 101 * (index + 1));
  return Array.from({ length: FLOWER_SPEC.perClump }, (_, k) => {
    const a = rnd() * 6.283, r = 0.04 + rnd() * 0.32, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    return { x, y: greeceY(x, z), z, colour: PALETTE[c.kinds[k % 2]], scale: 0.7 + rnd() * 0.3 };
  });
}

/** The flower heads' places [x, y, z] (the bees' and butterflies' sites). */
export function flowerSites(/** @type {{ x: number, z: number, kinds: number[] }[]} */ clumps) {
  return clumps.flatMap((c, i) => clumpFlowers(c, i).map((f) => [f.x, f.y + TULIP_H * f.scale * 0.95, f.z]));
}

/** Draws the flowers (or nothing); returns { object, clumps, triangles, drawCalls, update, dispose }. `share`: 1 all clumps, 0.5 every second, 0 none. `ctx`: reduced motion and the tier. */
export function makeFlowers(/** @type {number} */ share = 1, /** @type {{ reducedMotion?: boolean, tier?: 'high' | 'low' | 'lite' }} */ ctx = {}) {
  const all = flowerClumps(), clumps = share >= 1 ? all : share > 0 ? all.filter((_, i) => i % 2 === 0) : [];
  const placements = clumps.flatMap((c, i) => clumpFlowers(c, i));
  const kit = makeKitFlowers({ head: 'open', petals: 6, placements, colours: PALETTE, seed: 5, tier: placements.length ? 'high' : 'lite', reducedMotion: !!ctx.reducedMotion });
  kit.object.name = FLOWER_SPEC.name;
  kit.object.traverse((o) => { const m = /** @type {import('three').Mesh} */ (o); if (m.isMesh) { m.castShadow = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); } });
  const n = kit.stats.count;
  return { object: kit.object, clumps, triangles: n * kit.stats.trianglesEach, drawCalls: kit.stats.draws, update: kit.update, dispose: kit.dispose };
}
