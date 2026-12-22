// THE MOOR: BIG PLANTS (a beauty pass). The moor's lone hawthorns and the Pines' border pines were the old builder's stacked-ball and stacked-cone trees. Now EVERY one of them (the scatter thorns and the border pines the plan
// already places, each with its collider and Sure Claws fork, and the Old Hawthorn) is a tree from the nature kit, in one style: wind-bent hawthorns (a bark trunk forking into leaf clusters with sky between, in dusty olive greens,
// from young to old) and dark Scots pines (drooping star-edged tiers on a reddish trunk), plus a few clumps of wall thorns in the lee of the east wall. True to the place: an upland moor keeps single thorns standing alone in the
// heather and a stand of pine on its sheltered edge. Kit scale is never above 1. No collider, no light, nothing placed anew inside the bounds: the plan's own trees (the wall thorns stand just outside the wall, where no cat can go).
// The old trees' meshes are hidden (their groups stay, so the bigger-areas stream, the colliders and the forks go on as before). Three kit draws and their shade stand-ins. The Moor has no life (test/jobsmoor.test.js pins that),
// so the kit's clock never runs: every tree holds the kit's one mid-breeze frame. Only HIGH replaces the old trees; on LOW every old tree stays and the kit adds about half of the wall thorns, on LITE none. The north strip's trees keep the old drawing.
import { hash01 } from './hashmath.js';
import { tierName } from './natureplantbase.js';

/** @typedef {import('three').Scene} Scene */
/** @typedef {import('three').Object3D} Object3D */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
/** @typedef {{ x: number, z: number, scale: number, young?: boolean }} TreeAt */
const OPENING = Object.freeze([[46, 44], [37, 30], [37, 15], [27, 5]]); // the views a walk opens with: the old thorns near them get the kit's full shape, the rest its cheap one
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

/** The placements of each kit mesh: the plan's own thorns and pines plus the groves, a kit size of its own (many middling, a few young and a few old, never above 1). @param {{ thorns: readonly TreeAt[], pines: readonly TreeAt[], groves?: readonly TreeAt[] }} trees */
export function plantPlan({ thorns, pines, groves = wallThorns() }) {
  const old = thorns.map((t) => ({ x: t.x, z: t.z, scale: round2(Math.min(0.88, 0.5 + 0.42 * hash01(t.x, t.z, 61) ** 0.8)) }));
  const near = (/** @type {TreeAt} */ t) => OPENING.some(([x, z]) => Math.hypot(t.x - x, t.z - z) < 12);
  const pine = pines.map((t) => ({ x: t.x, z: t.z, scale: round2(Math.min(1, 0.68 + 0.34 * hash01(t.x, t.z, 62))) }));
  const full = (/** @type {TreeAt} */ t) => !t.young && t.z > 33; // the old wall thorns nearest the way in get the kit's full shape, the rest its cheap one (the budget)
  const at = (/** @type {TreeAt} */ t) => ({ x: t.x, z: t.z, scale: t.scale });
  return { thorn: old.filter(near), far: old.filter((t) => !near(t)), pine, grove: groves.filter(full).map(at), young: groves.filter((t) => !full(t)).map(at) };
}

/** The hawthorns' crowns, flattened a little toward an acacia's flat top: every vertex above 3 m is pressed halfway down to it and spread a tenth wider across. Changes the geometry of the one build only (the pines are left alone). @param {Object3D} object */
export function flattenCrown(object) {
  object.traverse((o) => {
    const mesh = /** @type {import('three').Mesh} */ (o);
    const pos = mesh.geometry?.attributes?.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y <= 3) continue;
      pos.setXYZ(i, pos.getX(i) * 1.1, 3 + (y - 3) * 0.5, pos.getZ(i) * 1.1);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeBoundingSphere();
    mesh.geometry.computeBoundingBox();
  });
}

/** Adds the layer once the kit has loaded (the kit is a lazy download; the walk's own scene teardown frees the meshes). Standing still: the Moor has no life to drive the kit's clock, so every tree holds the kit's one mid-breeze frame, as under reduced motion. On HIGH the old trees' meshes are hidden (their groups, colliders and forks stay); on LOW the kit draws about half of the wall thorns and LITE none, and every old tree stays. @param {{ scene: Scene, tier?: unknown, reducedMotion?: boolean, groups: readonly Object3D[], thorns: readonly TreeAt[], pines: readonly TreeAt[] }} o */
export function addMoorPlants({ scene, tier: given, reducedMotion = false, groups, thorns, pines }) {
  const tier = /** @type {Parameters<typeof tierName>[0]} */ (given);
  const high = tierName(tier) === 'high';
  return import('./natureplantwoody.js').then(({ makeTreeCrown }) => {
    const plan = plantPlan({ thorns, pines });
    const old = high ? scene.getObjectByName('oldHawthorn') : undefined; // the Old Hawthorn too, so no old-style tree stands among the new (its collider, fork and the mouse's limb stay)
    if (old) plan.thorn.push({ x: old.position.x, z: old.position.z, scale: 1 });
    const hawthorn = { kind: /** @type {'broadleaf'} */ ('broadleaf'), colours: [...HAWTHORN_LEAF], trunk: BARK_THORN, reducedMotion: true };
    const builds = [makeTreeCrown({ ...hawthorn, placements: high ? [...plan.thorn, ...plan.grove] : plan.grove, seed: 34, tier, shadow: true })]; // LOW keeps about half of the wall thorns, LITE none
    if (high) {
      builds.push(
        makeTreeCrown({ ...hawthorn, placements: [...plan.far, ...plan.young], seed: 33, tier: 'low', keep: 'all' }), // the kit's LOW shape, every one kept
        makeTreeCrown({ kind: 'conifer', placements: plan.pine, colours: [...PINE_NEEDLE], trunk: BARK_PINE, seed: 32, tier, reducedMotion: true, shadow: true }),
      );
    }
    for (const g of high ? [...groups, ...(old ? [old] : [])] : []) g.traverse((o) => { if (o !== g && o.visible && o.name !== 'hawthornLimb') o.visible = false; });
    const limb = old?.getObjectByName('hawthornLimb'); // the kit's trunk is slimmer than the old one: bring the limb's root in to it
    if (limb && old) limb.position.x += 0.1 / old.scale.x;
    builds.slice(0, high ? 2 : 1).forEach((b) => flattenCrown(b.object)); // the hawthorns (the pines are the last build)
    for (const b of builds) scene.add(b.object);
    void reducedMotion; // (every tree is the still frame either way)
    return builds;
  }).catch(() => null); // if the kit cannot load (or the walk is already gone) every old tree simply stays
}
