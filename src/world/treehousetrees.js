// TREEHOUSE VILLAGE, beauty pass "big plants": the forest rim. The ring of forest outside the walk's edge was thirty-nine trees, each a bent trunk with four to six faceted lumps stacked on it. They are now the
// nature kit's own oaks (natureplantwoody.js, docs/nature-kit/plants.md, kind 'broadleaf'): a trunk forking into branches that each carry a leaf cluster with sky between, a few turning gold, standing in
// uneven groups of two and three with gaps, as a lowland oak wood really grows round a giant oak. The whole tree is replaced (treehousenature.js no longer stamps the old trunk and lumps, so no crown sits
// on an old trunk and no trunk pokes out). Every tree stays at the kit's natural size (0.85 to 1.15 times). The seven rim spots nearest where the walk looks (the arrival, the first path, the oak's roots) are the
// kit's full oak; the rest, in front of and behind them, are its cheap shape (a fifth of the triangles) so the ring stays inside the iPad's budget.
// keep: 'all', so every tree has a crown on every setting (HIGH: full near, cheap far; LOW: cheap near and far; LITE: the kit's smallest). Rim trees stand outside the walk's bounds, so none has or needs a
// collider. Two instanced draws, no light, no collider, seeded by the plan's own rim (treehouseplan.js scatterRim), no random number and no clock of its own: the walk's clock comes in through update; reduced
// motion holds the kit's still frame. Built in the life hook (it knows the quality).
import * as P from './treehouseplan.js';
import { hash01 } from './hashmath.js';
import { makeTreeCrown } from './natureplant.js';
import { tierName } from './natureplantbase.js';

/** @typedef {import('./natureplantbase.js').PlantResult} Plant */
/** @typedef {{ x: number, z: number, scale: number, yaw: number }} Spot */

export const NEAR = 7; // the oaks in the kit's full shape
export const FAR_MAX = 53; // the cheap oaks (the triangle budget: 5,000 net over the 9,402 the old rim drew)
export const SEED_NEAR = 21, SEED_FAR = 22;
const COLOURS = [0x4f9a48, 0x5f9f4a, 0x7cbc54, 0x3f8a40, 0x6aa84e, 0xb9a23e, 0xc8803a]; // green with a few turning
const BARK = 0x6a4a32;
/** Where the walk looks from: the arrival, the first path past the post box, the first landing and the oak's roots. */
const EYES = [[0, 25], [-5, 8], [10, 12], [-10, 14], [0, -2]];

const size = (/** @type {number} */ s) => 0.85 + Math.min(1, Math.max(0, (s - 1.3) / 1.1)) * 0.3;
const side = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? -1 : v > hi ? 1 : 0);
/** The plan, pure: NEAR full oaks (the rim spots nearest the walk's eyes) and the cheap oaks (the other rim spots, and companions: a second tree 2.4 to 4 m along the rim, a third 4 to 8 m deeper, with gaps). */
export function rimPlan() {
  const rim = P.scatterRim();
  const ranked = rim.map((t) => ({ t, eye: Math.min(...EYES.map(([ex, ez]) => Math.hypot(t.x - ex, t.z - ez))) })).sort((a, b) => a.eye - b.eye || a.t.x - b.t.x).map((r) => r.t);
  const spot = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => /** @type {Spot} */ ({ x, z, scale: size(s), yaw: hash01(x, z, 41) * 6.283 });
  const near = ranked.slice(0, NEAR).map((t) => spot(t.x, t.z, t.s));
  const far = ranked.slice(NEAR).map((t) => spot(t.x, t.z, t.s));
  const B = P.TREEHOUSE_BOUNDS, all = [...near, ...far];
  const free = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x, z - 33) >= 6 && all.every((o) => Math.hypot(o.x - x, o.z - z) >= 2.4);
  for (const t of rim) {
    const alongX = t.z < B.minZ || t.z > B.maxZ; // on the north or south side the rim runs along x
    const a = (hash01(t.x, t.z, 43) < 0.5 ? -1 : 1) * (2.4 + hash01(t.x, t.z, 44) * 1.6), d = 4 + hash01(t.x, t.z, 45) * 4;
    const cand = [
      [t.x + (alongX ? a : 0), t.z + (alongX ? 0 : a), 0.55],
      [t.x + side(t.x, B.minX, B.maxX) * d + (alongX ? a * 0.5 : 0), t.z + side(t.z, B.minZ, B.maxZ) * d + (alongX ? 0 : a * 0.5), 0.3],
    ];
    for (const [x, z, p] of cand) {
      if (hash01(x, z, 46) < 1 - p || far.length >= FAR_MAX || !free(x, z)) continue;
      const s = spot(x, z, 1.3 + hash01(x, z, 47) * 1.1); far.push(s); all.push(s);
    }
  }
  return { near, far };
}

/** @type {Plant[]} */ let live = [];
/** Builds the rim's trees into `scene` on this quality (a name or quality.js's tier object). Every tree has a crown on every setting. */
export function drawRimTrees(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  const name = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier));
  const plan = rimPlan();
  // the near ones on the walk's own quality; the far ones one step cheaper (the kit's cheap shape on HIGH, its smallest on LOW and LITE)
  const cheap = name === 'high' ? 'low' : 'lite';
  const near = makeTreeCrown({ kind: 'broadleaf', placements: plan.near, colours: COLOURS, trunk: BARK, seed: SEED_NEAR, tier: name, keep: 'all', reducedMotion });
  const far = makeTreeCrown({ kind: 'broadleaf', placements: plan.far, colours: COLOURS, trunk: BARK, seed: SEED_FAR, tier: cheap, keep: 'all', reducedMotion });
  for (const p of [far, near]) { scene.add(p.object); live.push(p); }
  return live;
}

/** The walk's clock and the cat's spot, once a frame (treehouse.js's life calls it). */
export function tickRimTrees(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of live) p.update(t, cat); }
/** Takes the trees out of `scene` and frees them. */
export function disposeRimTrees(/** @type {import('three').Scene} */ scene) { for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); } }
/** Triangles the live trees draw now (a test and the picture sheet read it). */
export function rimTriangles() { return live.reduce((n, p) => n + (p.object.children[0] ? /** @type {import('three').InstancedMesh} */ (p.object.children[0]).count * p.stats.trianglesEach : 0), 0); }
