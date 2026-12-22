// LAVENDER VALLEY: NATURE CORNERS (a beauty pass). Three small scenes beside the arrival track and the lane, each one composed group a child can name, as they occur on the dry limestone hills of the south:
//   THE FALLEN OLIVE LIMB  (left of the track, in the open lawn between the track and the lane): a gnarled limb 2.6 m long lying in the grass, bark furrowed and lichened (ochre and grey-green painted into it), two cut
//     stubs, a pale sawn end, bracket fungi shelved on the side that faces the walk, a snail on top, a few fallen olives, and dry grass tufts rooted against both ends.
//   THE FIELD-STONE HEAP  (right of the spawn, at the foot of the big cypress): stones cleared from the terraces and tipped in a heap, pale limestone with lichen on their tops, acorns of the holm oak lying by it, grass at its foot.
//   THE LARK'S NEST  (by the lane): a woven ring of dry stems, a dark cup and four speckled eggs among tufts of grass: the small surprise.
// One merged mesh of our own (flat colours painted per corner, no texture) and one call of the shared nature kit (makeGrassClump, dry tufts the colour of the lawn they stand on); two draw calls, no collider (every piece is at most
// 0.55 m high, a thing she steps over), no light, no words. Seeded by hash01 only; the sites are fixed numbers, clear of every path (1.5 m), the lavender rows, the colliders and the spawn pad. Reduced motion is the same still frame
// (the kit holds one frame; nothing here moves). LOW draws about half (the smaller finds go, the limb and the blocks are plainer, the nest goes; the kit halves its own tufts), LITE (bare, rung 7 or more) none of it.
// Part of the lazy stage (lavenderstageb.js wraps the life slot with addCorners); nothing here runs at start-up.
import * as THREE from 'three';
import { Soup } from './lavenderfirst.js';
import { farLevel } from './lavenderfar.js';
import { makeGrassClump } from './natureplant.js';
import { limb, stub, bracket, snail, fruit, block, nest } from './lavendercornershape.js';
import { hash01 } from './hashmath.js';

/** @typedef {Parameters<typeof farLevel>[0]} Tier */
export const SEED = 0x1a7e;
export const MAX_TRIANGLES = 1350; // our own mesh on HIGH
export const MAX_TUFTS = 6; // the kit's dry grass tufts on HIGH (180 triangles each)
export const MAX_HEIGHT = 0.55; // nothing here stands higher than this: no collider is needed for it

/** The corners: where (x, z), a name and a radius that must stay clear of paths, rows and colliders. */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'limb', x: 43.5, z: 35.9, r: 1.2 }),
  Object.freeze({ id: 'heap', x: 46.7, z: 37.5, r: 0.7 }),
  Object.freeze({ id: 'nest', x: 38.0, z: 44.4, r: 0.7 }),
]);
const LIMB_YAW = Math.atan2(-0.1, 1); // along the lawn pocket, its far end toward the first bend
/** The dry grass tufts rooted where a corner meets the ground: ends of the limb, the foot of the heap, round the nest. Scale 1 (the kit's own size, never enlarged). */
export const TUFTS = Object.freeze([
  { x: 45.5, z: 36.7 }, { x: 43.0, z: 35.3 }, { x: 47.6, z: 38.7 }, { x: 47.7, z: 36.9 }, { x: 37.1, z: 44.3 }, { x: 38.9, z: 44.8 },
].map((p) => Object.freeze(p)));
const BLADE = 0x98a054; // the lawn's own olive-straw (the ground is 0xa3ad62): the tufts take their colour from the ground they stand on

/** Our own pieces of one corner into a soup. `detail`: 1 on HIGH, 0 on LOW (fewer sides, the small finds left out). */
function drawCorner(/** @type {Soup} */ s, /** @type {typeof CORNERS[number]} */ c, /** @type {number} */ detail) {
  if (c.id === 'limb') {
    const at = limb(s, { x: c.x, z: c.z, yaw: LIMB_YAW, len: 2.3, r: 0.2, sides: detail ? 12 : 8, rings: detail ? 14 : 8, seed: 3 });
    const ux = Math.cos(LIMB_YAW), uz = Math.sin(LIMB_YAW), nx = -uz, nz = ux; // the side that faces the arrival and the lane
    const t0 = detail ? [0.28, 0.46, 0.62] : [0.4, 0.62];
    t0.forEach((t, i) => bracket(s, at(t, 0.3 + 0.12 * i), nx, nz, 0.19 - 0.02 * i, 5 + i));
    if (detail) {
      bracket(s, at(0.3, 0.85), nx, nz, 0.12, 9); // a small one above the first
      stub(s, at(0.55, 1.35), [c.x + ux * 0.1 - nx * 0.28, 0.5, c.z + uz * 0.1 - nz * 0.28], 0.07, 0.045, 11);
      stub(s, at(0.78, 1.2), [c.x + ux * 0.62 - nx * 0.05, 0.42, c.z + uz * 0.62 - nz * 0.05], 0.06, 0.04, 12);
      const top = at(0.7, Math.PI / 2);
      snail(s, [top[0], top[1] - 0.01, top[2]], LIMB_YAW + 0.5, 0.22, 4);
      for (let i = 0; i < 5; i++) { // fallen olives on the grass at the limb's foot, on the walk's side
        const along = -0.9 + 1.9 * hash01(i, 1, SEED), off = 0.34 + 0.5 * hash01(i, 2, SEED);
        fruit(s, [c.x + ux * along + nx * off, 0.0, c.z + uz * along + nz * off], hash01(i, 3, SEED) * 6, 0.028 + 0.006 * hash01(i, 4, SEED), false, i);
      }
    }
  } else if (c.id === 'heap') {
    const B = [[0, 0, 1.2, 0.46, 0, 1], [0.78, 0.3, 0.9, 0.38, 1.2, 2], [-0.4, 0.42, 0.66, 0.3, 2.1, 3], [0.15, -0.68, 0.62, 0.27, 0.6, 4], [0.12, 0.1, 0.55, 0.55, 0.3, 5], [-0.2, -0.3, 0.42, 0.2, 1.5, 6], [0.5, -0.5, 0.36, 0.17, 2.6, 7]];
    (detail ? B : B.slice(0, 5)).forEach(([dx, dz, w, h, yaw, seed], i) => block(s, { x: c.x + dx * 0.75, z: c.z + dz * 0.75, w: w * 0.75, h: h * 0.8, yaw, seed: seed + 40, lean: i === 4 ? 0.1 : 0 }));
    if (detail) for (let i = 0; i < 3; i++) fruit(s, [c.x - 0.7 + 0.28 * i, 0.0, c.z + 0.72 + 0.1 * hash01(i, 8, SEED)], hash01(i, 9, SEED) * 6, 0.03, true, i);
  } else if (detail) {
    nest(s, { x: c.x, z: c.z, r: 0.21, seed: 2 });
  }
}

/** The corners a level draws, as one geometry and a count of what it holds. */
export function cornersGeometry(/** @type {string} */ level) {
  const soup = new Soup();
  if (level !== 'lite') for (const c of CORNERS) drawCorner(soup, c, level === 'high' ? 1 : 0);
  return { geometry: soup.geometry(), triangles: soup.triangles };
}

/** The kit's dry tufts for a level (the kit halves them on LOW and draws none on LITE itself). */
export const tuftsFor = (/** @type {string} */ level) => (level === 'lite' ? [] : TUFTS.map((p) => ({ x: p.x, z: p.z })));

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the nature corners to the valley's life: one mesh and one kit call into the scene. Returns the same life, grown (`corners` holds the level and the counts). */
export function addCorners(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = farLevel(ctx?.tier), reducedMotion = !!ctx?.reducedMotion;
  const state = { level, triangles: 0, tufts: 0, draws: 0 };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {ReturnType<typeof makeGrassClump> | null} */ let tufts = null;
  if (scene && level !== 'lite') {
    const { geometry, triangles } = cornersGeometry(level);
    mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }));
    mesh.name = 'lavender:corners';
    mesh.castShadow = false; mesh.receiveShadow = true;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true });
    scene.add(mesh);
    tufts = makeGrassClump({ placements: tuftsFor(level), blade: BLADE, dry: 0.65, seed: 7, tier: level, reducedMotion });
    scene.add(tufts.object);
    state.triangles = triangles + (tufts.stats.count * tufts.stats.trianglesEach); state.tufts = tufts.stats.count; state.draws = 1 + (tufts.stats.count ? 1 : 0);
  }
  const { update, dispose } = life;
  return Object.assign(life, {
    corners: state,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { update(dt, t, cat); tufts?.update(reducedMotion ? 0 : t, cat); },
    dispose() {
      if (mesh) { scene?.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh = null; }
      if (tufts) { scene?.remove(tufts.object); tufts.dispose(); tufts = null; }
      dispose();
    },
  });
}
