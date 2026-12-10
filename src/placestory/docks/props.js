// The supper story's shapes: low-poly pieces folded into one vertex-coloured mesh each (one draw), sharing nothing, so the host
// frees them at walk end. No text, no clock, no dice. Every mesh is named dockStory:<name>.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../../render/materials.js';
import { buildCat } from '../../cat/model.js';
import { restCatGeometry } from '../../cat/restcat.js';
import { STEPS_X } from './layout.js';

const WOOD = 0x8a6a46, DARKWOOD = 0x5a4030, STONE = 0xa8a294, MOSS = 0x5f8a4a, PALE = 0xf2ead8, BLANKET = 0xd86a3a, PAPER = 0xd9c39a, STRING = 0xa83a34;
const _c = new THREE.Color();
// offsets inside a group (the group itself is placed by index.js)
const FLICK_H = 1.2, LANTERN = Object.freeze(/** @type {const} */ ([0.45, 1.55, -0.9]));

/** One piece: `geo` turned, moved and tinted. */
function part(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  g.scale(scale[0], scale[1], scale[2]);
  g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])));
  g.translate(at[0], at[1], at[2]);
  _c.set(color);
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) col.set([_c.r, _c.g, _c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ color, at = [0, 0, 0], rot = [0, 0, 0]) => part(new THREE.BoxGeometry(w, h, d), color, at, rot);
const gem = (/** @type {number} */ r, /** @type {number} */ color, at = [0, 0, 0], scale = [1, 1, 1]) => part(new THREE.OctahedronGeometry(r), color, at, [0, 0, 0], scale);
const rod = (/** @type {number} */ r, /** @type {number} */ len, /** @type {number} */ color, at = [0, 0, 0], rot = [0, 0, 0], sides = 6) => part(new THREE.CylinderGeometry(r, r, len, sides), color, at, rot);

function mesh(/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ parts, /** @type {{ emissive?: number }} */ look = {}) {
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, ...look }));
  m.name = `dockStory:${name}`;
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

// ---- the plate and the crates -------------------------------------------------
export const plate = (/** @type {string} */ name, full = false) => mesh(name, [
  rod(0.28, 0.05, PALE, [0, 0.025, 0], [0, 0, 0], 10),
  gem(0.07, 0x9a8a7a, [0.08, 0.08, 0.04], [1.4, 0.6, 1]), gem(0.05, 0x8aa0b0, [-0.1, 0.07, -0.06], [1.8, 0.5, 0.8]),
  ...(full ? [box(0.3, 0.1, 0.22, PAPER, [-0.02, 0.1, 0.1], [0, 0.4, 0]), gem(0.09, 0xc87a5a, [0.04, 0.1, -0.1], [1.3, 0.8, 1])] : []),
]);
export const crates = (/** @type {number} */ i) => mesh(`crates${i}`, [
  box(0.78, 0.62, 0.66, WOOD, [0, 0.31, 0]), box(0.8, 0.07, 0.68, DARKWOOD, [0, 0.58, 0]),
  box(0.52, 0.42, 0.5, 0xa88058, [0.06, 0.83, -0.02], [0, 0.35, 0]),
]);
// a pale bobbing light: where to look, or where to hide
export const glint = (/** @type {string} */ name) => mesh(name, [gem(0.13, 0xfff4c0, [0, 0, 0], [0.7, 1.4, 0.7])], { emissive: 0xc8b060 });

// ---- the cats --------------------------------------------------------------------
const NOTHING = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
const SMOKE = { base: 0x8a9098, belly: 0xa6acb4, accent: 0x676d76 };
const SITTER_TRIS = 1000; // the story's own triangle row is tight (test/dockstory.test.js): each sitter is the cat model at this many
const OLD_LOOK = { base: 0x9a8a78, belly: 0xd8d2c8, accent: 0x6e6256 };

/** The grey cat of chapter 1, a job-style actor (the walk's own cat model), thin, with a white tail tip. */
export function greyCat() {
  const g = new THREE.Group();
  g.name = 'dockStory:grey';
  const cat = buildCat('tabby', { ...NOTHING }, { simple: true, style: Object.freeze({ ...SMOKE, scale: 0.92, body: [0.82, 0.95, 1] }) });
  const tip = cat.userData.parts?.tailPivots?.at(-1);
  if (tip) {
    const box3 = new THREE.Box3().setFromObject(tip);
    const white = mesh('tailtip', [gem(0.075, 0xffffff, [0, 0, 0], [1, 1, 1.5])], { emissive: 0x333333 });
    cat.updateMatrixWorld(true);
    white.position.copy(tip.worldToLocal(new THREE.Vector3((box3.min.x + box3.max.x) / 2, box3.max.y, (box3.min.z + box3.max.z) / 2)));
    tip.add(white);
  }
  cat.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) { o.castShadow = false; o.userData.noCast = true; } });
  g.add(cat);
  const flick = mesh('flick', [box(0.05, 0.22, 0.05, PALE, [-0.17, 0, 0], [0, 0, 0.5]), box(0.05, 0.27, 0.05, PALE, [0, 0.05, 0]), box(0.05, 0.22, 0.05, PALE, [0.17, 0, 0], [0, 0, -0.5])], { emissive: 0x887744 });
  flick.position.y = FLICK_H;
  flick.visible = false;
  g.add(flick);
  g.userData.noMerge = true;
  return { group: g, cat, flick };
}
/** A sitting cat: the walk's own cat model in one pose, baked into one mesh (cat/restcat.js), facing -z. `tail` paints the tip of its tail white. */
function sitter(/** @type {string} */ name, /** @type {{ base: number, belly: number, accent: number }} */ look, tail = false) {
  const geo = restCatGeometry(look, 'sit', { tris: SITTER_TRIS, tip: tail ? 0xffffff : null });
  const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true }));
  m.name = `dockStory:${name}`;
  m.userData.noCast = true;
  return m;
}
export const oldCat = () => sitter('old', OLD_LOOK);
export const greySitter = () => sitter('greySmall', SMOKE, true);

export const rowboat = () => mesh('rowboat', [
  // upturned: a rounded hull pointed at both ends, a pale rim on the ground and the keel along its back
  part(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x3f7a8a, [0, 0.06, 0], [0, 0, 0], [0.62, 0.52, 1.3]),
  part(new THREE.CylinderGeometry(1, 1, 0.08, 8, 1, true), PALE, [0, 0.06, 0], [0, 0, 0], [0.64, 1, 1.34]),
  box(0.07, 0.07, 1.5, DARKWOOD, [0, 0.57, 0]),
]);
export const mat = () => mesh('mat', [box(0.7, 0.03, 0.6, 0xb8a070, [0, 0.03, 0]), box(0.72, 0.035, 0.07, STRING, [0, 0.032, 0.2]), box(0.72, 0.035, 0.07, STRING, [0, 0.032, -0.2])]);
export const gull = () => mesh('gull', [gem(0.2, 0xf4f4f4, [0, 0, 0], [0.8, 0.8, 1.6]), box(0.9, 0.03, 0.18, 0xc8ccd4, [0, 0.04, 0]), gem(0.07, 0xe8b030, [0, 0.04, -0.36], [0.7, 0.7, 1.4])]);

// ---- her things ---------------------------------------------------------------------
export const blanket = () => mesh('blanket', [box(0.66, 0.1, 0.42, BLANKET, [0, 0.05, 0]), box(0.68, 0.11, 0.08, PALE, [0, 0.055, 0.08]), rod(0.09, 0.66, BLANKET, [0, 0.1, -0.15], [0, 0, Math.PI / 2])]);
export const supper = () => mesh('supper', [box(0.36, 0.24, 0.36, PAPER, [0, 0.12, 0]), box(0.38, 0.25, 0.06, STRING, [0, 0.122, 0]), box(0.06, 0.25, 0.38, STRING, [0, 0.122, 0]), gem(0.07, STRING, [0, 0.28, 0])]);

// ---- the punt, its steps, the barge's new deck -------------------------------------
// Long axis +z. Mossy green with square ends, a tall pole and a lit lantern: not one more moored boat.
export function punt() {
  const g = new THREE.Group();
  g.name = 'dockStory:punt';
  const hull = [box(1.0, 0.1, 2.4, WOOD, [0, 0.09, 0]), box(0.9, 0.08, 0.3, 0xb08a5a, [0, 0.2, 0.7])];
  for (const s of [-1, 1]) hull.push(box(0.12, 0.24, 2.4, MOSS, [s * 0.55, 0.19, 0]), box(1.22, 0.26, 0.14, 0xe8c860, [0, 0.19, s * 1.15]));
  hull.push(rod(0.035, 1.5, DARKWOOD, [0.42, 0.85, -0.95], [0.06, 0, -0.04]));
  g.add(mesh('hull', hull));
  const lamp = mesh('lantern', [gem(0.13, 0xffd870, [0, 0, 0], [1, 1.3, 1]), box(0.2, 0.04, 0.2, DARKWOOD, [0, 0.19, 0])], { emissive: 0xa87820 });
  lamp.position.set(...LANTERN);
  g.add(lamp);
  g.userData.noMerge = true;
  return g;
}
export function steps() {
  const parts = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) parts.push(box(1.8, 0.12, 0.28, STONE, [STEPS_X, 0.38 - i * 0.12, s * (3.9 - i * 0.28)]));
    for (const dx of [-1, 1]) parts.push(box(0.16, 0.9, 0.16, DARKWOOD, [STEPS_X + dx, 0.45, s * 3.75]), gem(0.1, 0xe8c860, [STEPS_X + dx, 0.98, s * 3.75]));
  }
  return mesh('steps', parts);
}
export const deck = () => mesh('deck', [
  ...[-0.55, -0.18, 0.19, 0.56].map((z) => box(0.9, 0.08, 0.33, WOOD, [0, 0.3, z])),
  box(0.08, 0.5, 0.08, DARKWOOD, [0.4, 0.2, -0.72]), box(0.08, 0.5, 0.08, DARKWOOD, [0.4, 0.2, 0.72]),
]);
// what washes up on it: a different one each walk
const FINDS = [
  () => [rod(0.09, 0.2, 0xc8a070, [0, 0.1, 0]), rod(0.095, 0.04, STRING, [0, 0.13, 0])], // a cork
  () => [rod(0.1, 0.34, 0x58b090, [0, 0.1, 0], [0, 0, Math.PI / 2]), rod(0.04, 0.18, 0x58b090, [0.24, 0.1, 0], [0, 0, Math.PI / 2])], // a bottle
  () => [rod(0.26, 0.03, 0x4a6ab0, [0, 0.02, 0], [0, 0, 0], 10), rod(0.15, 0.18, 0x4a6ab0, [0, 0.12, 0], [0, 0, 0], 8), rod(0.155, 0.05, PALE, [0, 0.07, 0], [0, 0, 0], 8)], // a lost hat
  () => [gem(0.2, 0xf0b0a0, [0, 0.08, 0], [1, 0.45, 1]), gem(0.07, PALE, [0.06, 0.16, 0])], // a shell
  () => [part(new THREE.IcosahedronGeometry(0.15, 0), 0xd8403a, [0, 0.15, 0]), rod(0.155, 0.05, PALE, [0, 0.15, 0], [0, 0, 0.5], 8)], // a ball
];
export const find = (/** @type {number} */ n) => mesh('find', FINDS[n % FINDS.length]());
