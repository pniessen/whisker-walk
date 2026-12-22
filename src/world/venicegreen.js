// Venice's big plants (beauty pass: big plants). A canal town has few trees, and they stand where a bank or a wall leaves room: two plane (or hackberry) trees on the grand canal's
// north bank, each in a low stone ring, and two tubs of bay laurel by the lane's mouth on the promenade, which is how the town really grows its green. All of it is the
// nature kit's (natureplantwoody.js: makeTreeCrown 'broadleaf', makeShrub; docs/nature-kit/plants.md): two instanced draws, made with the life (which knows the quality tier) and moved
// with its clock; every plant is drawn on every setting (`keep: 'all'`: LOW a cheap shape, LITE the far one), the crowns cast shade (`shadow: 'all'`), reduced motion holds one still frame. The stone rings, the soil and the tubs are the kit's `trim` bucket (venicekit.js: no draw of their
// own). The trunks and tubs have colliders (veniceplan.js TREE_SPOTS, TUB_SPOTS), the tubs flank the lane's mouth clear of every door; no light. Seeded: the plan is plain data (no random).
import * as THREE from 'three';
import { makeTreeCrown, makeShrub } from './natureplantwoody.js';
import { STONE } from './venicekit.js';
import { TREE_SPOTS, TUB_SPOTS } from './veniceplan.js';

/** @typedef {import('./venicekit.js').Kit} Kit */

const TERRA = 0xb5603f, SOIL = 0x4a3828;
/** The two shade trees on the grand canal's north bank (one old and wide, one younger and lighter); `ring` is the stone tree-guard's radius. */
export const TREES = Object.freeze([
  Object.freeze({ ...TREE_SPOTS[0], scale: 1.5, yaw: 0.6, ring: TREE_SPOTS[0].ring }),
  Object.freeze({ ...TREE_SPOTS[1], scale: 1.05, yaw: 2.4, ring: TREE_SPOTS[1].ring }),
]);
/** The tubs of bay laurel at the lane's mouth, on the promenade side of the houses (`r` and `h`: the tub's size). */
export const TUBS = Object.freeze([
  Object.freeze({ x: TUB_SPOTS[0].x, z: TUB_SPOTS[0].z, scale: 1.1, yaw: 0.3, r: TUB_SPOTS[0].r, h: 0.62 }),
  Object.freeze({ x: TUB_SPOTS[1].x, z: TUB_SPOTS[1].z, scale: 0.9, yaw: 1.9, r: TUB_SPOTS[1].r, h: 0.5 }),
]);
export const SEED = 17;
const LEAF = [0x6a9a42, 0x7fae4e, 0x55843a, 0x8aa648]; // a plane's mid greens, one warmed by the evening
const BAY = [0x3f6e3c, 0x4c7d42, 0x376236];

/** The stone tree-guards, their soil, and the tubs (merged into the kit's `trim` bucket: no extra draw). @param {Kit} kit */
export function drawPlanters(kit) {
  for (const t of TREES) {
    const r = t.ring;
    const ring = new THREE.LatheGeometry([[r, 0], [r, 0.2], [r - 0.13, 0.2], [r - 0.13, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
    kit.put('trim', ring, STONE, [t.x, 0, t.z]);
    kit.put('trim', new THREE.CircleGeometry(r - 0.12, 6).rotateX(-Math.PI / 2), SOIL, [t.x, 0.1, t.z]);
  }
  for (const t of TUBS) { // a terracotta tub: a flared body and a thicker rim (one lathe, open at the bottom: it stands on the stone)
    const pot = new THREE.LatheGeometry([[t.r * 0.72, 0], [t.r, t.h * 0.82], [t.r * 1.08, t.h * 0.82], [t.r * 1.08, t.h], [t.r * 0.85, t.h]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
    kit.put('trim', pot, TERRA, [t.x, 0, t.z]);
  }
}

/**
 * The living greens: the two trees and the two tubs. Same seed, same plants.
 * @param {{ scene: THREE.Scene, tier?: import('./natureplantbase.js').PlantOptions['tier'], reducedMotion?: boolean }} ctx
 */
export function createGreenery({ scene, tier, reducedMotion = false }) {
  const common = { seed: SEED, tier, reducedMotion: !!reducedMotion, keep: /** @type {const} */ ('all') }; // every plant on every setting: the trunks and tubs have colliders, so none may be bare
  const trees = makeTreeCrown({ ...common, kind: 'broadleaf', shadow: /** @type {const} */ ('all'), colours: LEAF, trunk: 0x9a9080, placements: TREES.map(({ x, z, scale, yaw }) => ({ x, z, scale, yaw })) });
  const tubs = makeShrub({ ...common, colours: BAY, placements: TUBS.map((t) => ({ x: t.x, z: t.z, y: t.h * 0.6, scale: t.scale, yaw: t.yaw })) });
  const parts = [trees, tubs];
  for (const p of parts) { p.object.name = 'venice:green'; scene.add(p.object); }
  return {
    parts,
    stats: { triangles: parts.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0), draws: parts.reduce((n, p) => n + p.stats.draws, 0) },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { for (const p of parts) p.update(t, cat ?? undefined); },
    dispose() { for (const p of parts) { scene.remove(p.object); p.dispose(); } },
  };
}
