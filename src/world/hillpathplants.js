// THE LONG HILL: BIG PLANTS (beauty pass). The two big plants of this hill, drawn the shared nature kit's way (docs/nature-kit/plants.md): cedars and bamboo.
//   the cedars: the kit's conifer crown (makeTreeCrown, drooping star-edged tiers, dark underneath) on the four cedars that stand nearest the climb; the stage's old cone stack stays under it as a narrow dark core
//   (hillpathstageb.js) so the crown has depth and its gaps show shade, and so the trees beyond the four keep their old look
//   the bamboo: the kit has no bamboo, so this is the one own shape: on the stalks that stand nearest the path, jointed nodes (a swollen dark collar at every joint, close together low down and wider apart higher up)
//   and a crown of fine drooping leaves in whorls, built with the kit's mesher and put in the world by the kit's assembler (one instanced draw, the kit's wind, reduced motion and tiers)
// Why these: tall hill cedars (sugi) and runner bamboo on a damp slope are what such a hill really grows together, and the bamboo's golden older culms stand among the green ones.
// Nothing here is solid: no collider, no light, no random draw (hash01 of the place), no clock of its own (the walk's time comes in). LOW draws about half (the kit's own rule), LITE (rung 5 or more, or bare) none.
// Part of the lazy stage (hillpathstageb.js wraps the life slot with addBigPlants); nothing here runs at start-up.
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';
import { makeTreeCrown } from './natureplantwoody.js';
import { assemble } from './natureplantbase.js';
import { createMesher, rgb } from './natureplantgeo.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./natureplantbase.js').TierLike} TierLike */
/** @typedef {{ x: number, z: number, y: number, scale: number, yaw: number }} Spot */

const CEDAR_COUNT = 5, BAMBOO_COUNT = 14; // five full crowns where the climb looks; every other cedar of the hill carries the kit's cheap crown
const CROWN_SCALE = 1.2; // the kit's conifer is 5 m at scale 1: the hill's cedars stand about 6 x their own size, so 1.2 x s gives the same height as the old cone stack
const STALK_H = 4.4; // the stage's bamboo stalk is 4.4 m at s 1 (hillpathstageb.js drawBamboo): the unit geometry below is scaled by this and the stalk's own s

/** The cedars that get the full kit crown: the ones standing nearest the climb, in the plan's own order of nearness. */
export function bigCedars() {
  return P.hillTrees().map((t) => ({ t, gap: P.pathGap(t.x, t.z) })).sort((a, b) => a.gap - b.gap).slice(0, CEDAR_COUNT).map((e) => e.t);
}
/** The rest of the hill's cedars (the plan's own order): they carry the kit's cheap crown (a few cones on a trunk), so every cedar is drawn on every setting. */
export function farCedars() {
  const near = new Set(bigCedars().map((t) => t.x + ',' + t.z));
  return P.hillTrees().filter((t) => !near.has(t.x + ',' + t.z));
}

/** The bamboo stalks that get joints and a crown of leaves: the ones of the visible grove nearest the path (the plan's own stalks), nearest first. */
export function bigBamboo() {
  const G = P.VISIBLE_GROVE;
  return P.bambooStalks().filter((s) => s.x >= G.minX && s.x <= G.maxX && s.z >= G.minZ && s.z <= G.maxZ).map((s) => ({ s, gap: P.pathGap(s.x, s.z) })).sort((a, b) => a.gap - b.gap).slice(0, BAMBOO_COUNT).map((e) => e.s);
}

/** The stalk's own pose, as the stage draws it (hillpathstageb.js): the yaw, the height and the colour tone (golden older culms among the green). */
export function stalkLook(/** @type {{ x: number, z: number, s: number }} */ s) {
  const o = hash01(s.x, s.z, 7), gold = o > 0.82 ? 1 : 0, deep = o < 0.22 ? 1 : 0, t = 0.88 + hash01(s.x, s.z, 6) * 0.22; // about one in five an older golden culm, one in five a deeper blue-green one
  return { yaw: hash01(s.x, s.z, 5) * Math.PI * 2, h: STALK_H * s.s, rgb: /** @type {[number, number, number]} */ ([t * (1 + 0.3 * gold - 0.12 * deep), t * (1.02 - 0.08 * gold - 0.04 * deep), t * (0.96 - 0.3 * gold + 0.1 * deep)]), gold };
}

/** One bamboo stalk at unit height (the stage's stalk: radius 0.0085 at the foot, 0.0055 at the top): dark swollen joints, then a crown of fine drooping leaves in whorls. Rigid joints, leaves that bend. */
export function bambooGeometry() {
  const m = createMesher(), r = (/** @type {number} */ y) => 0.0085 - 0.003 * y;
  const joint = rgb(0x6a8a4c), jointHi = rgb(0x7a9a5a);
  for (const y of [0.1, 0.22, 0.36]) { // the joints: a little closer together low, further apart higher; a thin ridge only just wider than the stalk, in the stalk's own colour family
    m.tube([[0, y - 0.003, 0], [0, y + 0.003, 0]], () => r(y) * 1.07 + 0.0002, 5, joint, jointHi, 0);
  }
  const leafTones = [rgb(0x6f9c53), rgb(0x84b266), rgb(0x5f8c47)], bend = (/** @type {number} */ _x, /** @type {number} */ y) => Math.min(1, Math.max(0.25, (y - 0.5) * 2));
  /** @type {[number, number, number][]} */ const whorls = [[0.82, 5, 0.066], [0.92, 5, 0.056]];
  whorls.forEach(([y, n, len], w) => {
    for (let k = 0; k < n; k++) {
      const a = k * 2.399 + w * 0.9, dx = Math.cos(a), dz = Math.sin(a), lift = 0.014 - w * 0.004, L = len * (0.85 + 0.3 * hash01(k, w, 91)), c = leafTones[(k + w) % 3];
      const base = /** @type {[number, number, number]} */ ([dx * 0.007, y, dz * 0.007]);
      const mid = /** @type {[number, number, number]} */ ([dx * L * 0.6, y + lift, dz * L * 0.6]);
      const tip = /** @type {[number, number, number]} */ ([dx * L, y - L * 0.32, dz * L]);
      const wd = 0.0065;
      m.tri([base[0] - dz * wd, base[1], base[2] + dx * wd], [base[0] + dz * wd, base[1], base[2] - dx * wd], mid, c, c, rgb(0x9cc277), bend);
      m.tri([mid[0] - dz * wd * 1.2, mid[1], mid[2] + dx * wd * 1.2], [mid[0] + dz * wd * 1.2, mid[1], mid[2] - dx * wd * 1.2], tip, rgb(0x9cc277), rgb(0x9cc277), rgb(0xb4d68c), bend);
    }
  });
  for (let k = 0; k < 4; k++) { // the tuft at the very top, leaves standing up and out
    const a = k * 1.7, dx = Math.cos(a), dz = Math.sin(a), c = leafTones[k % 3], wd = 0.006;
    m.tri([-dz * wd, 0.99, dx * wd], [dz * wd, 0.99, -dx * wd], [dx * 0.04, 1.04, dz * 0.04], c, c, rgb(0xb4d68c), bend);
  }
  return m.build();
}

/** The plan: which cedars and which stalks, as the kit's placements. Pure: the same every time. */
export function bigPlantsPlan() {
  const spot = (/** @type {{ x: number, z: number, s: number }} */ t) => /** @type {Spot} */ ({ x: t.x, z: t.z, y: terrainY(t.x, t.z), scale: CROWN_SCALE * t.s, yaw: hash01(t.x, t.z, 12) * Math.PI * 2 });
  const cedars = bigCedars().map(spot), far = farCedars().map(spot);
  const bamboo = bigBamboo().map((s) => /** @type {Spot} */ ({ x: s.x, z: s.z, y: terrainY(s.x, s.z) - 0.05, scale: stalkLook(s).h, yaw: stalkLook(s).yaw }));
  return { cedars, far, bamboo };
}

/**
 * Builds both and returns the kit's two results, in the order cedars, bamboo.
 * @param {{ tier?: TierLike, reducedMotion?: boolean }} o
 */
export function makeBigPlants(o) {
  const plan = bigPlantsPlan();
  const colours = [0x4e6b4f, 0x587a55, 0x476249];
  const cedars = makeTreeCrown({ kind: 'conifer', placements: plan.cedars, colours, trunk: 0x4a3426, seed: 31, tier: o.tier, reducedMotion: o.reducedMotion, keep: 'all', shadow: true }); // every tree drawn on every setting; the crowns cast shade (HIGH)
  const far = makeTreeCrown({ kind: 'conifer', placements: plan.far, colours, trunk: 0x4a3426, seed: 33, tier: 'lite', reducedMotion: o.reducedMotion, keep: 'all' }); // the kit's cheapest shape (about 40 triangles) further back, on every setting
  const bamboo = assemble({ kind: 'hillpath-bamboo', placements: plan.bamboo, seed: 37, tier: o.tier, reducedMotion: o.reducedMotion, geometry: bambooGeometry(), amp: 0.045, push: 0, reach: 0 });
  return { cedars, far, bamboo, plan };
}

/** Adds the two to a life object (hillpathlife.js's): the kit's results go into the scene (the life's own group stays the animals and the weathering), its update runs them on the walk's clock, its dispose frees them. */
export function addBigPlants(/** @type {{ group: import('three').Group, update?: (dt: number, t: number, cat: { x: number, z: number } | undefined, ...rest: unknown[]) => void, dispose: () => void }} */ life, /** @type {{ scene?: import('three').Scene, tier?: TierLike, reducedMotion?: boolean } | undefined} */ ctx) {
  const made = makeBigPlants({ tier: ctx?.tier, reducedMotion: ctx?.reducedMotion });
  const parts = [made.cedars, made.far, made.bamboo], home = ctx?.scene ?? life.group;
  for (const p of parts) home.add(p.object);
  let done = false;
  return {
    ...life,
    bigplants: made,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) {
      life.update?.(dt, t, cat, ...rest);
      for (const p of parts) p.update(t, cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const p of parts) { home.remove(p.object); p.dispose(); }
    },
  };
}
