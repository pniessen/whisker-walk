// THE MOOR: BIG PLANTS (a beauty pass). The Pines' border pines are the old builder's stacked-cone trees; here each one is a slimmer tree from the nature kit (drooping star-edged tiers on a reddish trunk, dark Scots pine colours),
// and a few clumps of wall thorns (kit broadleaf hawthorns, branched, in dusty olive greens, from young to old) stand in the lee of the moor's east wall. The moor's scatter thorns and the Old Hawthorn keep their old drawing
// (main's trees, unchanged): no flattened crowns. Kit scale is never above 1. No collider, no light, nothing placed anew inside the bounds: the wall thorns stand just outside the wall, where no cat can go.
// The old pines' meshes are hidden (their groups stay, so the bigger-areas stream, the colliders and the forks go on as before). Two kit draws and their shade stand-ins. The Moor has no life (test/jobsmoor.test.js pins that),
// so the kit's clock never runs: every tree holds the kit's one mid-breeze frame. Only HIGH replaces the old pines; on LOW every old pine stays and the kit adds about half of the wall thorns, on LITE none. The north strip's trees keep the old drawing.
import { hash01 } from './hashmath.js';
import { tierName } from './natureplantbase.js';

/** @typedef {import('three').Scene} Scene */
/** @typedef {import('three').Object3D} Object3D */
/** @typedef {{ x: number, z: number, scale: number, young?: boolean }} TreeAt */
export const HAWTHORN_LEAF = Object.freeze([0x5f7d3f, 0x536f38, 0x6b8744, 0x4a6634]);
export const PINE_NEEDLE = Object.freeze([0x2b563a, 0x32603f, 0x274c36, 0x3a6a42]);
export const BARK_THORN = 0x5c4a3b;
export const BARK_PINE = 0x7d4f33;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** The wall thorns: the thorns that grow in the lee of the moor's east wall, just OUTSIDE its bounds (a cat can never reach them, so they need no collider and change no gameplay data): a few clumps of two or three, an old thorn with its young beside it, with gaps between, in view from the way in and the first stretch of path. Seeded, plain data. */
export function wallThorns() {
  /** @type {TreeAt[]} */
  const out = [];
  for (let c = 0; c < 5; c++) {
    const z = round2(46 - c * 8.4 + (hash01(c, 1, 81) - 0.5) * 3);
    const n = 1 + Math.floor(hash01(c, 2, 81) * 2.4);
    for (let k = 0; k < n; k++) {
      out.push({ x: round2(51.2 + hash01(c, k, 82) * 1.6), z: round2(z - k * (2.2 + hash01(c, k, 83) * 1.4)), young: k > 0, scale: round2(k === 0 ? 0.74 + 0.14 * hash01(c, k, 84) : 0.45 + 0.25 * hash01(c, k, 84)) });
    }
  }
  return out;
}

/** The placements of each kit mesh: the plan's pines plus the wall thorns, a kit size of its own (many middling, a few young and a few old, never above 1). @param {{ pines: readonly TreeAt[], groves?: readonly TreeAt[] }} trees */
export function plantPlan({ pines, groves = wallThorns() }) {
  const pine = pines.map((t) => ({ x: t.x, z: t.z, scale: round2(Math.min(1, 0.68 + 0.34 * hash01(t.x, t.z, 62))) }));
  const full = (/** @type {TreeAt} */ t) => !t.young && t.z > 33; // the old wall thorns nearest the way in get the kit's full shape, the rest its cheap one (the budget)
  const at = (/** @type {TreeAt} */ t) => ({ x: t.x, z: t.z, scale: t.scale });
  return { pine, grove: groves.filter(full).map(at), young: groves.filter((t) => !full(t)).map(at) };
}

/** Adds the layer once the kit has loaded (the kit is a lazy download; the walk's own scene teardown frees the meshes). Standing still: the Moor has no life to drive the kit's clock, so every tree holds the kit's one mid-breeze frame. On HIGH the old pines' meshes are hidden (their groups and colliders stay); on LOW the kit draws about half of the wall thorns and LITE none, and every old pine stays. @param {{ scene: Scene, tier?: unknown, reducedMotion?: boolean, groups: readonly Object3D[], pines: readonly TreeAt[] }} o */
export function addMoorPlants({ scene, tier: given, reducedMotion = false, groups, pines }) {
  const tier = /** @type {Parameters<typeof tierName>[0]} */ (given);
  const high = tierName(tier) === 'high';
  return import('./natureplantwoody.js').then(({ makeTreeCrown }) => {
    const plan = plantPlan({ pines });
    const hawthorn = { kind: /** @type {'broadleaf'} */ ('broadleaf'), colours: [...HAWTHORN_LEAF], trunk: BARK_THORN, reducedMotion: true };
    const builds = [makeTreeCrown({ ...hawthorn, placements: plan.grove, seed: 34, tier, shadow: true })]; // LOW keeps about half of the wall thorns, LITE none
    if (high) {
      builds.push(
        makeTreeCrown({ ...hawthorn, placements: plan.young, seed: 33, tier: 'low', keep: 'all' }), // the kit's LOW shape, every one kept
        makeTreeCrown({ kind: 'conifer', placements: plan.pine, colours: [...PINE_NEEDLE], trunk: BARK_PINE, seed: 32, tier, reducedMotion: true, shadow: true }),
      );
    }
    for (const g of high ? groups : []) g.traverse((o) => { if (o !== g) o.visible = false; });
    for (const b of builds) scene.add(b.object);
    void reducedMotion; // (every tree is the still frame either way)
    return builds;
  }).catch(() => null); // if the kit cannot load (or the walk is already gone) every old pine simply stays
}
