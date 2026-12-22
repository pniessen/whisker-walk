import { Box3, Mesh, IcosahedronGeometry, Vector3 } from 'three';
import { hash01 } from './builder.js';
import { makeTreeCrown } from './natureplantwoody.js';

// Woods beauty pass: big plants. Every scenery tree's drawing (its smooth faceted blob on a plain tube) is swapped, whole, for the
// nature kit's broadleaf crown: a trunk that flares and forks into branches that each carry a leaf cluster, with sky between.
// The Group, its collider and its userData stay (the climbing, perches, ambient leaves and the grow switch read those); only
// the two old meshes go. Two kit calls (two draw calls): the NEAR trees, the ones round the arrival, the clearing, the main
// path and the Great Oak, in the full shape; every other tree in the kit's cheap shape, so the whole wood is one drawing style.
// Every tree keeps a crown on every setting (keep: 'all'): LOW draws the kit's 160-triangle shape, LITE its 40-triangle far one.
// Seeded only (hash01 of the tree's place), no random draw, nothing built at import time. The kit's own clock moves the leaf
// tips; reduced motion holds its still frame.

export const NEAR_MAX = 11; // trees drawn in the full shape (832 triangles each on HIGH)
const SEED = 0x57d;
// Leaf tones per old kind, so the wood keeps its colours: oaks and old oaks darker, round ones mid, birches lighter.
const GREENS = /** @type {Record<string, number[]>} */ ({ oak: [0x4a8c3c, 0x42843a, 0x52933f], round: [0x4e9440, 0x58a046, 0x4a8c3c], birch: [0x6aa64a, 0x78b252, 0x62a046], old: [0x3f7d36, 0x377230, 0x468338] });
const BARK = 0x7a5230;
// How big each old kind stands against its tree scale (the old oak's crown was the widest, the birch's the narrowest).
const SIZE = /** @type {Record<string, number>} */ ({ oak: 1.15, round: 1.05, birch: 0.98, old: 1.4 });

/** @typedef {{ x: number, z: number, scale: number, kind?: string }} Spot */
/** @typedef {{ x: number, z: number, scale: number, kind: string }} Crown */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */

/** The old drawing's kind for a tree at (x, z): 'old' where the world made it so, else plants.js's own 40/35/25 split. */
export function kindOf(/** @type {number} */ x, /** @type {number} */ z, /** @type {boolean} */ old) {
  if (old) return 'old';
  const h = hash01(x, z, 41);
  return h < 0.4 ? 'oak' : h < 0.75 ? 'round' : 'birch';
}

/**
 * The plan: each tree's crown, and which of them are near. `anchors` are the places that matter most (the arrival, the clearing, the Great Oak,
 * the main path's middle); the NEAR_MAX trees closest to any anchor are near. Pure.
 * @param {Spot[]} spots @param {Set<number>} oldOaks @param {{ x: number, z: number }[]} anchors
 */
export function crownPlan(spots, oldOaks, anchors) {
  const crowns = spots.map((s, i) => /** @type {Crown & { i: number }} */ ({ ...s, kind: /** @type {{ kind?: string }} */ (s).kind ?? kindOf(s.x, s.z, oldOaks.has(i)), i }));
  const gap = (/** @type {Crown} */ c) => Math.min(...anchors.map((a) => Math.hypot(a.x - c.x, a.z - c.z)));
  const ranked = [...crowns].sort((p, q) => gap(p) - gap(q) || p.i - q.i).slice(0, NEAR_MAX);
  const near = new Set(ranked.map((c) => c.i));
  return { near: crowns.filter((c) => near.has(c.i)), far: crowns.filter((c) => !near.has(c.i)) };
}

const placement = (/** @type {Crown} */ c) => {
  const g = GREENS[c.kind] ?? GREENS.round;
  return { x: c.x, z: c.z, scale: c.scale * (SIZE[c.kind] ?? 1) * (0.94 + 0.12 * hash01(c.x, c.z, 55)), yaw: hash01(c.x, c.z, 56) * Math.PI * 2, colour: g[Math.floor(hash01(c.x, c.z, 57) * g.length) % g.length] };
};

/** @type {Plant[]} */ let live = [];
/** @type {Plant[]} */ let latest = [];

/** Swaps a tree Group's trunk and leaves for one 320-triangle hidden proxy (the stream sizes its stand-in against it) of the same size: the ?grow=1 stream builds the tree's far stand-in from its Group's shape, and draws nothing of the proxy. */
function shrinkToProxy(/** @type {import('three').Object3D} */ g) {
  const old = g.children.slice(0, 2), box = new Box3(), part = new Box3();
  for (const o of old) {
    const m = /** @type {import('three').Mesh} */ (o); m.updateMatrix(); m.geometry.computeBoundingBox();
    if (m.geometry.boundingBox) box.union(part.copy(m.geometry.boundingBox).applyMatrix4(m.matrix));
  }
  for (const o of old) { const m = /** @type {import('three').Mesh} */ (o); g.remove(m); m.geometry.dispose(); /** @type {import('three').Material} */ (m.material).dispose(); }
  if (box.isEmpty()) return;
  const size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3());
  const geo = new IcosahedronGeometry(0.5, 2); geo.scale(size.x, size.y, size.z); geo.translate(mid.x, mid.y, mid.z);
  const proxy = new Mesh(geo); proxy.visible = false; proxy.name = 'treeProxy'; proxy.userData.noCast = true; proxy.raycast = () => {};
  g.add(proxy);
}

/**
 * Builds the crowns into `scene`, and strips the old two meshes from `trees` (the Groups b.tree made, same order as `spots`).
 * @param {import('three').Scene} scene @param {unknown} tier a tier name or tier object @param {boolean} reducedMotion
 * @param {import('three').Object3D[]} trees @param {ReturnType<typeof crownPlan>} plan @param {Spot[]} spots
 */
export function drawCrowns(scene, tier, reducedMotion, trees, plan, spots) {
  latest = [];
  for (const p of live.filter((q) => q.object.parent === scene)) { scene.remove(p.object); p.dispose(); live.splice(live.indexOf(p), 1); } // this scene's own earlier crowns; another scene's stay whole
  const farTier = typeof tier === 'string' ? (tier === 'high' ? 'low' : tier) : (/** @type {{ name?: string }} */ (tier)?.name === 'high' ? 'low' : tier);
  const calls = /** @type {[Crown[], unknown, boolean][]} */ ([[plan.near, tier, true], [plan.far, farTier, false]]);
  for (const [list, t, shadow] of calls) {
    if (!list.length) continue;
    const plant = makeTreeCrown({ kind: 'broadleaf', placements: list.map(placement), colours: GREENS.oak, trunk: BARK, seed: SEED, tier: /** @type {never} */ (t), reducedMotion, keep: 'all', shadow });
    scene.add(plant.object); live.push(plant); latest.push(plant);
    const mesh = plant.object.children[0]; // the kit wants the walk's clock and a spot once a frame: the draw itself asks (as the fireflies do), with the camera as the spot
    if (mesh) mesh.onBeforeRender = (_r, _s, cam) => plant.update(reducedMotion ? 0 : performance.now() / 1000, cam.position);
  }
  // The old drawing off every tree: each now has a crown (keep: 'all'), so none is left bare.
  for (const g of trees) shrinkToProxy(g); // b.tree's trunk and leaves go (anything else on the Group, the Great Oak's limb, stays)
  return spots.length;
}

/** The walk's clock, once a frame; the kit keeps its own view-clearing hole round the spot it is given (none: just the clock). */
export function tickCrowns(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ spot) { for (const p of live) p.update(t, spot); }

/** Triangles the live crowns draw now (a test and the picture sheet read it). */
export function crownTriangles() { return latest.reduce((n, p) => n + (p.object.children[0] ? /** @type {import('three').InstancedMesh} */ (p.object.children[0]).count * p.stats.trianglesEach : 0), 0); }
