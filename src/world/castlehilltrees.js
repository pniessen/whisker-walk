// CASTLE HILL beauty pass "big plants" (round 2): the trees, whole. The place drew every tree as a 7-sided post with five faceted lumps on it, and only the courtyard's apple tree stood anywhere near
// the path. Now each one is the nature kit's own whole tree (natureplantwoody.js: its own tapering trunk, forks and leaf clusters with sky between), nothing set on an old trunk:
//   - the old English oaks and ash of an abandoned castle's meadow (broadleaf) with a few slim poplars among them, at the rim as before;
//   - two natural groups where the arrival, the approach and the courtyard look: an old oak with a younger one and a slim poplar west of the arrival path, and the courtyard's apple oak with two
//     younger trees beside it and a pair against the north-east wall; a third small stand east of the path's first bend.
// Two instanced meshes (oaks, poplars), no light, no clock of its own (the walk's time comes in through the life's update), seeded: the rim is castlehillplan.js's meadowTrees(), the groups are fixed
// numbers in castlehillplan.js (GROVES, with their colliders) and a hash01 turn. Every tree still has a crown on every setting: the old tree is drawn too (castlehillparts.js's `tree`, in two buckets by the kit's LOW rule) and hidden where
// the kit's tree stands (HIGH: both buckets; LOW: the bucket of the places the kit keeps; LITE: none). The groups' trunks have colliders (groupColliders, added by the stage).
import * as P from './castlehillplan.js';
import { hash01 } from './hashmath.js';
import { makeTreeCrown } from './natureplantwoody.js'; // the tree module itself, not the kit's door (which pulls every plant)
import { createKit, hollowMaterials } from './hollowkit.js';

/** @typedef {{ x: number, z: number, y: number, s: number, kind: 'oak' | 'poplar', group: string }} Tree */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */
/** @typedef {(kit: ReturnType<typeof createKit>, M: { paint: import('three').Material }, x: number, y: number, z: number, s: number, hex: number) => void} OldTree castlehillparts.js's `tree` */
/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

export const OAK_SEED = 11, POPLAR_SEED = 17;
const OAK_GREENS = [0x6b9450, 0x7fa35e, 0x5f8a4a, 0x8fb46a];
const POPLAR_GREENS = [0x6f9a52, 0x82a860, 0x5f8a48];
const BARK = 0x6e5a42;
const KIT_SEED = /** @type {Record<string, number>} */ ({ oak: OAK_SEED, poplar: POPLAR_SEED });
/** The kit's crown is this many times the old tree's size `s` (an old tree of s 1 stood about 3.6 m, the kit's oak 4.2 m, its poplar 7 m). */
const SCALE = /** @type {Record<string, number>} */ ({ oak: 1.15, poplar: 0.75 });


/** Every tree the pass owns, pure: the apple oak, the meadow rim (all slim poplars, the far ones: 228 triangles each against the oak's 832), and the groups. */
export function treePlan() {
  /** @type {Tree[]} */ const out = [];
  const A = P.APPLE_TREE;
  out.push({ x: A.x, z: A.z, y: P.HILL.y, s: A.s, kind: 'oak', group: 'apple' });
  for (const t of P.meadowTrees()) out.push({ x: t.x, z: t.z, y: 0, s: t.s, kind: hash01(t.x, t.z, 5) < 0 ? 'oak' : 'poplar', group: 'rim' });
  for (const [x, z, s, p] of P.GROVES) out.push({ x, z, y: x > P.HILL.top.minX && x < P.HILL.top.maxX && z > P.HILL.top.minZ && z < P.HILL.top.maxZ ? P.HILL.y : 0, s, kind: p ? 'poplar' : 'oak', group: 'grove' });
  return out;
}
/** The trees that are new (the plan's groves, castlehillplan.js), with a collider each in the plan, like the old ones. */
export const groupTrees = () => treePlan().filter((t) => t.group === 'grove');
export const groupColliders = () => P.GROVES.map(([x, z, s]) => ({ x, z, r: Math.round(40 * s) / 100 }));

/** The kit's own LOW rule (natureplantbase.js: hash01 of the place against the call's seed): whether it keeps this tree on LOW. */
export const keptOnLow = (/** @type {Tree} */ t) => hash01(t.x, t.z, KIT_SEED[t.kind] + 91) < 0.5;
/** 'high' | 'low' | 'lite' from a tier object (the same ladder castlehillrock.js uses). */
export function levelOf(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const place = (/** @type {Tree} */ t) => { const k = SCALE[t.kind] * t.s; return { x: t.x, z: t.z, y: t.y - 0.02, scale: k, yaw: hash01(t.x, t.z, 31) * 6.283 }; };
/** Triangles the old tree's drawing costs (a trunk and five lumps), for the picture sheet's sum. */

/**
 * Builds the kit trees into `parent`, hides the old trees they replace, and returns what to tick and tear down. `old` is the stage's meshes by name (`castlehill:treeA` and B): A are the old trees at the
 * places the kit keeps on LOW, B the others.

 * @param {{ getObjectByName: (n: string) => import('three').Object3D | undefined }} root the scene (where the old trees are)
 * @param {{ add: (o: import('three').Object3D) => void, remove: (o: import('three').Object3D) => void }} parent where the kit trees go (the life's group)
 */
export function drawTrees(root, parent, /** @type {'high' | 'low' | 'lite'} */ level, reducedMotion = false) {
  /** @type {Plant[]} */ const live = [];
  const hide = (/** @type {string[]} */ names, /** @type {boolean} */ on) => { for (const n of names) { const m = root.getObjectByName(`castlehill:${n}`); if (m) m.visible = !on; } };
  const plan = treePlan();
  if (level === 'lite') return { live, tick() {}, dispose() {}, plan, covered: /** @type {Tree[]} */ ([]) };
  const calls = /** @type {[Tree[], Plant][]} */ ([]);
  /** @type {Tree[]} */ const covered = [];
  for (const kind of /** @type {const} */ (['oak', 'poplar'])) {
    const list = plan.filter((t) => t.kind === kind);
    const plant = makeTreeCrown({ kind: kind === 'oak' ? 'broadleaf' : 'poplar', placements: list.map(place), colours: kind === 'oak' ? OAK_GREENS : POPLAR_GREENS, trunk: BARK, seed: KIT_SEED[kind], tier: level, reducedMotion });
    const kept = level === 'high' ? list : list.filter(keptOnLow);
    if (plant.stats.count !== kept.length) { plant.dispose(); continue; } // the kit's rule moved: keep the old trees rather than leave a place bare
    calls.push([kept, plant]);
  }
  for (const [kept, plant] of calls) { parent.add(plant.object); live.push(plant); covered.push(...kept); }
  const allKept = covered.length === plan.filter((t) => level === 'high' || keptOnLow(t)).length;
  if (allKept) { if (level === 'high') hide(['treeA', 'treeB'], true); else hide(['treeA'], true); }
  return {
    live,
    plan,
    covered,
    tick(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of live) p.update(t, cat); },
    dispose() { for (const p of live.splice(0)) { parent.remove(p.object); p.dispose(); } hide(['treeA', 'treeB'], false); },
  };
}

/** The old trees (castlehillparts.js's `tree`), into two buckets by the kit's LOW rule: A the places the kit keeps on LOW, B the rest. `tree` is passed in so this file never imports the parts. */
export function drawOldTrees(/** @type {ReturnType<typeof createKit>} */ kit, /** @type {import('three').Material} */ paintMat, /** @type {OldTree} */ tree) {
  for (const t of treePlan().filter((q) => q.group !== 'grove')) { // the groves are new: their old drawing is made only where wanted (growFallback), never drawn on HIGH
    const set = keptOnLow(t) ? 'A' : 'B';
    const proxy = { ...kit, put: (/** @type {string} */ k, /** @type {import('three').Material} */ m, /** @type {import('three').BufferGeometry} */ g, /** @type {{ noCast?: boolean } | undefined} */ o) => kit.put('tree' + set, m, g, o) };
    const hex = [0x7fa35e, 0x8fb46a, 0x74975a][Math.floor(hash01(t.x, t.z, 9) * 3)];
    tree(proxy, { paint: paintMat }, t.x, t.y, t.z, t.s, hex);
  }
}

/**
 * Adds the kit trees to the life object (castlehilllife.js's, as castlehillrock.js does): ticks them with the walk's clock, takes them away on dispose, keeps every other member. LITE adds nothing.
 * @template {{ group?: import('three').Object3D, update: (dt: number, t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} L
 */
export function addBigPlants(/** @type {L} */ life, /** @type {{ scene?: import('three').Object3D, tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx, /** @type {OldTree} */ oldTree) {
  const level = levelOf(ctx?.tier);
  if (!ctx?.scene) return life;
  const home = life.group ?? ctx.scene;
  const trees = drawTrees(ctx.scene, home, level, !!ctx.reducedMotion);
  trees.tick(0, undefined);
  // The groves are new, so their old drawing is not in the stage: made here for the places the kit draws none (LOW the ones it drops, LITE all), so no new trunk (it has its collider) stands bare.
  const bare = groupTrees().filter((t) => level === 'lite' || (level === 'low' && !trees.covered.some((c) => c.x === t.x && c.z === t.z)));
  const mats = hollowMaterials(), made = /** @type {import('three').Mesh[]} */ ([]);
  if (bare.length) {
    const kit = createKit('castlehill');
    for (const t of bare) oldTree(kit, mats, t.x, t.y, t.z, t.s, [0x7fa35e, 0x8fb46a, 0x74975a][Math.floor(hash01(t.x, t.z, 9) * 3)]);
    for (const m of kit.meshes()) { m.name = `${m.name}:grove`; home.add(m); made.push(m); }
  }
  return {
    ...life,
    trees,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); trees.tick(ctx.reducedMotion ? 0 : t, cat); },
    dispose() { life.dispose(); trees.dispose(); for (const m of made.splice(0)) { home.remove(m); m.geometry.dispose(); } mats.paint.dispose(); },
  };
}

/** Triangles the live kit trees draw now (a test and the picture sheet read it). */
export function treeTriangles(/** @type {Plant[]} */ live) { return live.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0); }
