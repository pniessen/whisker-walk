// =============================================================================
// THE NIGHT MARKET'S BIG PLANTS (beauty pass). The lantern tree was a bare pole with a ring of lanterns: it now stands in a real tree crown (a forking trunk, leaf clusters with sky between, 5 m), and kumquat and tea
// bushes (the cat's own namesake, and what a market town really keeps in tubs and against its walls) stand against the tenement foots where the lanes widen: the gate lane, the square's south wall and its west wall.
// Built from the nature kit (natureplant.js: makeTreeCrown, makeShrub), coloured for the always-evening grade; two draw calls, no light, no collider (the tree stands on the pole's own collider, the bushes lean
// into the block walls' collider rows, so the cat cannot stand inside them). Seeded: the plan below is pure data; no random number, no clock of its own (the walk's time comes in through `update`).
// Part of the lazy stage (nightmarketstageb.js), made when the life starts so the tier and reduced motion are known: LOW draws half, LITE none, reduced motion holds the kit's still frame.
// =============================================================================
import * as P from './nightmarketplan.js';
import { makeTreeCrown, makeShrub } from './natureplant.js';

/** The triangle ceiling for the two meshes together at HIGH (a test holds it). */
export const BIGPLANTS_MAX_TRIS = 2500;
const LEAF = [0x3e7a3c, 0x2f6a38, 0x558a40]; // deep leaf greens that still read under the warm evening light
const TEA = [0x3f8a4a, 0x56a052, 0x6aae50]; // tea and kumquat bushes: glossier, bluer greens

/** The lantern tree's crown: on the pole's own spot, a little taller than the pole so the lantern ring sits inside the leaves. */
export const TREE = Object.freeze({ x: P.LANTERN_TREE.x, z: P.LANTERN_TREE.z, scale: 1.4, yaw: 0.7 });
/** The bushes: each leans against a block face (`face`), centred 0.3 m off it, never on a path or near a stall. Sizes differ so no two are copies; two stand in a clump beside the tree. */
export const BUSHES = Object.freeze([
  { x: -3.1, z: 17.3, y: -0.22, scale: 1.1, face: 'gate-w', fruit: 0xe8902c },
  { x: 3.1, z: 24.2, y: -0.3, scale: 1.45, face: 'gate-e', fruit: 0xe07a24 },
  { x: -17.8, z: 11.7, y: -0.32, scale: 1.6, face: 'square-s', fruit: 0xf0a838 },
  { x: -12.2, z: 11.7, y: -0.24, scale: 1.2, face: 'square-s', fruit: 0xe8902c },
  { x: -19.15, z: 0.5, y: -0.28, scale: 1.4, face: 'west-n', fruit: 0xe07a24 },
]);

/** The pure plan: what stands where (the picture sheet and the tests read it). */
export function bigPlantPlan() {
  return { tree: { ...TREE }, bushes: BUSHES.map((b) => ({ ...b })) };
}

/** The walk second the plants hold under reduced motion: a mid-breeze lean, the same every time. */
export const PLANTS_STILL_T = 7.3;

/**
 * Draws the plants into `scene` (the stage's draw): the tree and the bushes, each made twice (the kit's HIGH and its LOW shape), and only one pair is ever visible, so it is two draws whatever the tier (the life
 * picks the pair: `bigPlantsTier`). Returns nothing; the life finds them by name.
 * @param {import('three').Scene} scene
 */
export function addBigPlants(scene) {
  const bush = BUSHES.map((b) => ({ x: b.x, z: b.z, y: b.y, scale: b.scale, colour: b.fruit }));
  for (const tier of /** @type {const} */ (['high', 'low'])) {
    let tree = makeTreeCrown({ tier, kind: 'broadleaf', seed: 71, colours: LEAF, trunk: 0x4a3a2c, placements: [TREE] });
    for (let k = 1; k < 12 && tree.stats.count === 0; k++) { // LOW keeps about half of the places by a hash of the spot: nudge the one tree (a few centimetres) until its hash keeps it, so the story's tree is never bare
      tree.dispose();
      tree = makeTreeCrown({ tier, kind: 'broadleaf', seed: 71, colours: LEAF, trunk: 0x4a3a2c, placements: [{ ...TREE, x: TREE.x + k * 0.013 }] });
    }
    const bushes = makeShrub({ tier, seed: 72, colours: TEA, blossom: true, placements: bush });
    for (const [m, name] of /** @type {const} */ ([[tree, 'bigtree'], [bushes, 'bushes']])) {
      m.object.name = `nightmarket:${name}:${tier}`; m.object.userData.noCast = true; m.object.userData.plants = m;
      scene.add(m.object);
    }
  }
}

/** Shows the pair that suits the tier (HIGH, LOW's lighter pair, or none for LITE) and returns the pair's updaters. @param {import('three').Scene} scene @param {{ name?: string, rung?: number, bare?: boolean } | null | undefined} tier */
export function bigPlantsTier(scene, tier) {
  const k = !tier ? 'high' : tier.bare === true || (tier.rung ?? 0) >= 7 ? 'lite' : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
  /** @type {{ update: (t: number, cat?: { x: number, z: number }) => void }[]} */
  const live = [];
  for (const t of ['high', 'low']) for (const n of ['bigtree', 'bushes']) {
    const o = scene.getObjectByName(`nightmarket:${n}:${t}`);
    if (!o) continue;
    o.visible = t === k;
    if (t === k) live.push(o.userData.plants);
  }
  return live;
}

/** The plan's triangles at HIGH (the kit's own count per plant, times how many). */
export function bigPlantTriangles(/** @type {import('three').Scene} */ scene) {
  let n = 0;
  for (const name of ['bigtree', 'bushes']) { const p = scene.getObjectByName(`nightmarket:${name}:high`)?.userData.plants; if (p) n += p.stats.count * p.stats.trianglesEach; }
  return n;
}
