// THE ZINC QUAYS beauty pass "big plants": the plane trees. The place drew each as a plain pale post carrying three faceted lumps. Here every plane tree and every lime of the west wall is one whole tree of the nature kit's
// (natureplantwoody.js): a tapering, forking trunk, branches that each carry a leaf cluster, sky between. The old tree is NOT kept under it: a tree that has a kit crown has no old post and no old lumps (parisstageb.js draws the old
// tree only for the places listed here as not crowned). Two styles by distance, never mixed in one view: the ten trees the cat passes closest (the quay's row and the carousel garden's near trees) are the kit's full shape; the other
// garden trees and the lime wall are the kit's LOW shape, which is the same tree drawn plainer. Two instanced meshes, no light, no collider (the trunks' circles are parisplan.js's quaysColliders), seeded by the plan's own trees.
// Tiers: HIGH every tree; LOW the kit's half of the near ten, my half of the far ones (the dropped trees keep the old whole tree, so none stands bare); LITE draws none of this. Reduced motion holds the kit's still frame.
import * as P from './parisplan.js';
import { hash01 } from './hashmath.js';
import { makeTreeCrown } from './natureplantwoody.js'; // the exact kit module, not the kit's door (which pulls every plant)
import { tierName } from './natureplantbase.js';

/** @typedef {{ x: number, z: number, scale: number, y: number }} Crown */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */

export const NEAR_SEED = 5, NEAR_COUNT = 10;
/** The far trees' seeds: the kit's LOW shape keeps a tree only where hash01(x, z, seed + 91) < 0.5, so a seed is found that keeps every tree of the list (a pure search, found once, pinned by the contract test). */
export const FAR_SEED = 255449, FAR_SEED_LOW = 8;
const LEAVES = [0x6f9a4f, 0x7fa85a, 0x628f48, 0x8bb064];
const BARK = 0xa9a48c; // a plane's pale mottled bark

/** The lime wall's places (it stood in parisstageb.js: a tree every 6.5 m just outside the west edge). */
export function limeWall() {
  const B = P.PARIS_BOUNDS, out = /** @type {{ x: number, z: number, s: number }[]} */ ([]);
  for (let z = B.minZ + 2; z <= B.maxZ - 2; z += 6.5) out.push({ x: B.minX - 3.2, z, s: 1.7 });
  return out;
}
const yAt = (/** @type {number} */ z) => (z > P.LEVELS.quayEdgeZ ? P.LEVELS.quayY : 0);
const key = (/** @type {{ x: number, z: number }} */ t) => `${t.x},${t.z}`;
const kept = (/** @type {{ x: number, z: number }} */ c, /** @type {number} */ seed) => hash01(c.x, c.z, seed + 91) < 0.5;

/** The crowns, pure: the near ten (by distance to a path) and the far ones, each { x, z, scale, y }. Sizes vary by hash of the place (young, grown, old); the lime wall's are taller. */
export function crownPlan() {
  const trees = P.planeTrees().map((t) => ({ x: t.x, z: t.z, s: t.s })).sort((a, b) => P.pathGap(a.x, a.z) - P.pathGap(b.x, b.z));
  const grown = (/** @type {{ x: number, z: number, s: number }} */ t, k = 1.5) => { // the foot sunk a fifth of its height, so it comes out of the ground (no flared stump on top of it) and the canopy hangs a little lower
    const scale = Math.round(t.s * k * (0.84 + 0.22 * hash01(t.x, t.z, 3)) * 100) / 100;
    return /** @type {Crown} */ ({ x: t.x, z: t.z, scale, y: Math.round((yAt(t.z) - 0.2 * scale) * 100) / 100 });
  };
  const near = trees.slice(0, NEAR_COUNT).map((t) => grown(t));
  const far = [...trees.slice(NEAR_COUNT).map((t) => grown(t)), ...limeWall().map((t) => grown(t, 1.35))];
  return { near, far };
}

/** @type {Plant[]} */ let live = [];
/** Builds the crowns into `scene` for this tier. Returns the keys ("x,z") of the places that now have a kit tree, so the stage leaves the old tree off exactly those. */
export function drawCrowns(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ quality, reducedMotion = false) {
  for (const p of live.splice(0)) { p.object.removeFromParent(); p.dispose(); }
  const done = new Set(/** @type {string[]} */ ([]));
  const tier = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (quality));
  if (tier === 'lite') return done;
  const plan = crownPlan(), high = tier === 'high';
  const farList = plan.far.filter((_c, i) => high || i % 2 === 1); // LOW: every other far tree (8 of 17)
  const calls = /** @type {[Crown[], Plant, (c: Crown) => boolean][]} */ ([
    [plan.near, makeTreeCrown({ kind: 'broadleaf', placements: plan.near, colours: LEAVES, trunk: BARK, seed: NEAR_SEED, tier, reducedMotion }), (c) => high || kept(c, NEAR_SEED)],
    [farList, makeTreeCrown({ kind: 'broadleaf', placements: farList, colours: LEAVES, trunk: BARK, seed: high ? FAR_SEED : FAR_SEED_LOW, tier: 'low', reducedMotion }), () => true],
  ]);
  for (const [list, plant, has] of calls) {
    const want = list.filter(has).length;
    if (plant.stats.count !== want) { plant.dispose(); continue; } // the kit's rule moved: keep the old trees rather than leave one bare
    if (list === plan.near) plant.object.traverse((o) => { if (o.userData.noCast) { o.userData.noCast = false; o.castShadow = true; } }); // the ten near trees throw their shade on the quay, as the old crowns did (the far ones are too small to matter)
    scene.add(plant.object); live.push(plant);
    for (const c of list) if (has(c)) done.add(key(c));
  }
  return done;
}

/** The walk's clock and the cat's spot, once a frame (parislife.js calls it). */
export function tickCrowns(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of live) p.update(t, cat); }

/** Triangles the live crowns draw now (a test and the picture sheet read it). */
export function crownTriangles() { return live.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0); }
