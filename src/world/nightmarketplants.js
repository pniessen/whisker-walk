// =============================================================================
// THE NIGHT MARKET'S BIG PLANTS (beauty pass). The lantern tree was a bare pole with a ring of lanterns: it now stands in a real tree crown (a forking trunk, leaf clusters with sky between, about 6 m, over the 4.2 m eaves),
// and two smaller shade trees of the kind a market town keeps against its tenement walls (a kumquat or a tea-house tree, 3.5 to 4 m) stand where the lanes widen: the square's south wall and the gate lane's east wall.
// Built from the nature kit (natureplant.js: makeTreeCrown), coloured for the always-evening grade: ONE draw call (one instanced mesh of three trees), no light, no collider (the lantern tree stands on the pole's own
// collider; the two others stand with their trunks against a block face, inside its wall collider row). Seeded: the plan below is pure data; no random number, no clock of its own (the walk's time comes in through `update`).
// Part of the lazy stage (nightmarketstageb.js): HIGH is drawn with the place, the life picks the tier (LOW the kit's lighter crowns, LITE none) and holds the kit's still frame under reduced motion.
// =============================================================================
import * as P from './nightmarketplan.js';
import { makeTreeCrown } from './natureplant.js';

/** The triangle ceiling for the plants together at HIGH, as drawn (a test holds it). */
export const BIGPLANTS_MAX_TRIS = 2500;
const LEAF = [0x3e7a3c, 0x2f6a38, 0x558a40, 0x4a8a44]; // deep leaf greens that still read under the warm evening light

/** The lantern tree's crown (on the pole's own spot, taller than the pole so the lantern ring sits inside the leaves), then the two shade trees against the walls (`face`: the block they stand against). Sizes and turns differ. */
export const TREES = Object.freeze([
  { x: P.LANTERN_TREE.x, z: P.LANTERN_TREE.z, scale: 1.4, yaw: 0.7, face: 'pole' },
  { x: -12.4, z: 11.55, scale: 0.95, yaw: 2.4, face: 'square-s' },
  { x: 3.2, z: 24.3, scale: 0.85, yaw: 4.1, face: 'gate-e' },
]);
export const TREE = TREES[0];

/** The pure plan: what stands where (the picture sheet and the tests read it). */
export function bigPlantPlan() {
  return { trees: TREES.map((t) => ({ ...t })) };
}

/** The kit's crown at `tier`; LOW keeps about half of the places by a hash of the spot, so the story's own tree is nudged (a few centimetres) until its hash keeps it and is never bare. */
function makeCrowns(/** @type {'high' | 'low'} */ tier) {
  const place = (/** @type {number} */ k) => TREES.map((t, i) => ({ x: t.x + (i === 0 ? k * 0.013 : 0), z: t.z, scale: t.scale, yaw: t.yaw }));
  let m = makeTreeCrown({ tier, kind: 'broadleaf', seed: 71, colours: LEAF, trunk: 0x4a3a2c, placements: place(0) });
  for (let k = 1; k < 12 && tier === 'low' && !hasTree(m); k++) {
    m.dispose();
    m = makeTreeCrown({ tier, kind: 'broadleaf', seed: 71, colours: LEAF, trunk: 0x4a3a2c, placements: place(k) });
  }
  m.object.name = `nightmarket:bigtree:${tier}`; m.object.userData.noCast = true; m.object.userData.plants = m;
  return m;
}
/** Whether the lantern tree itself (placement 0) is among the kept instances (its matrix sits on the pole). */
function hasTree(/** @type {ReturnType<typeof makeTreeCrown>} */ m) {
  const mesh = /** @type {import('three').InstancedMesh | undefined} */ (m.object.children[0]);
  if (!mesh) return false;
  for (let i = 0; i < mesh.count; i++) if (Math.abs(mesh.instanceMatrix.array[i * 16 + 12] - TREES[0].x) < 0.2 && Math.abs(mesh.instanceMatrix.array[i * 16 + 14] - TREES[0].z) < 0.2) return true;
  return false;
}

/** The walk second the plants hold under reduced motion: a mid-breeze lean, the same every time. */
export const PLANTS_STILL_T = 7.3;

/** Draws the plants (HIGH) into `scene`: the stage's draw. The life shows them, swaps them for the kit's lighter LOW crowns (`bigPlantsTier`) or hides them (LITE). @param {import('three').Scene} scene */
export function addBigPlants(scene) {
  scene.add(makeCrowns('high').object);
}

/**
 * Picks what the tier shows: HIGH as drawn, LOW the kit's lighter crowns (added to `parent`, the life's group, and taken down with it), LITE nothing. Returns the updaters and a `dispose`.
 * @param {import('three').Scene} scene @param {import('three').Object3D} parent @param {{ name?: string, rung?: number, bare?: boolean } | null | undefined} tier
 */
export function bigPlantsTier(scene, parent, tier) {
  const k = !tier ? 'high' : tier.bare === true || (tier.rung ?? 0) >= 7 ? 'lite' : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
  const high = scene.getObjectByName('nightmarket:bigtree:high');
  if (high) high.visible = k === 'high';
  const low = k === 'low' ? makeCrowns('low') : null;
  if (low) parent.add(low.object);
  /** @type {{ update: (t: number, cat?: { x: number, z: number }) => void }[]} */
  const live = low ? [low] : k === 'high' && high ? [high.userData.plants] : [];
  return { live, dispose() { if (low) { parent.remove(low.object); low.dispose(); } } };
}
