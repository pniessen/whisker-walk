// The Driftwood Raft's shapes: low-poly pieces folded into one vertex-coloured mesh each (one draw), sharing nothing, so the
// host frees them at walk end. No text, no clock, no dice. Every mesh is named raftStory:<name>.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../../render/materials.js';
import { GULL_JOINTS, gullPieces, gullGeometry } from '../../world/gullshape.js';

const OLDWOOD = 0x6f5a42, DRIFT = 0xc89258, DRIFT2 = 0xb8824c, SAND = 0xc9a466, ROPE = 0x9a7a48;
const _c = new THREE.Color();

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
const rod = (/** @type {number} */ r, /** @type {number} */ len, /** @type {number} */ color, at = [0, 0, 0], rot = [0, 0, 0]) => part(new THREE.CylinderGeometry(r, r, len, 7), color, at, rot);
const dome = (/** @type {number} */ r, /** @type {number} */ color, at = [0, 0, 0], scale = [1, 1, 1]) => part(new THREE.SphereGeometry(r, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), color, at, [0, 0, 0], scale);

function mesh(/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ parts, /** @type {{ emissive?: number }} */ look = {}) {
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, ...look }));
  m.name = `raftStory:${name}`;
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

// The frame: two long logs, three cross beams, and four posts that stand out of the sand even when the rest is buried.
export const frame = () => mesh('frame', [
  rod(0.08, 2.3, OLDWOOD, [0, 0.06, -0.78], [0, 0, Math.PI / 2]), rod(0.08, 2.3, OLDWOOD, [0, 0.06, 0.78], [0, 0, Math.PI / 2]),
  ...[-1, 0, 1].map((x) => box(0.14, 0.08, 1.7, OLDWOOD, [x, 0.09, 0])),
  ...[[-1.05, -0.82, 0.12], [1.05, -0.82, -0.08], [-1.05, 0.82, -0.1], [1.05, 0.82, 0.14]].flatMap(([x, z, lean]) => [
    rod(0.06, 0.5, OLDWOOD, [x, 0.27, z], [lean, 0, lean]),
    rod(0.075, 0.06, ROPE, [x, 0.34, z], [lean, 0, lean]),
  ]),
]);
// one third of the deck: three weathered boards, a little uneven
export const deck = (/** @type {number} */ i) => mesh(`deck${i}`, [-0.23, 0, 0.23].map((x, k) => (
  box(0.21, 0.045, 1.72 - ((i + k) % 3) * 0.08, (i + k) % 2 ? DRIFT2 : DRIFT, [x, 0.155, ((k + i) % 2) * 0.03], [0, (k - 1) * 0.015, 0])
)));
// a loose plank, sized to be carried across her mouth
export const plank = (/** @type {number} */ i) => mesh(`plank${i}`, [
  box(0.7, 0.06, 0.16, i === 1 ? DRIFT2 : DRIFT), box(0.07, 0.062, 0.165, OLDWOOD, [0.24, 0, 0]), box(0.07, 0.062, 0.165, OLDWOOD, [-0.24, 0, 0]),
]);
export const heap = (/** @type {number} */ i) => mesh(`heap${i}`, [
  dome(0.55, SAND, [0, 0, 0], [1, 0.5, 0.85]), dome(0.28, 0xd6b478, [0.28, 0, 0.18], [1, 0.55, 1]),
]);
// the glowing place for the next plank
export const mark = () => mesh('mark', [
  ...[-0.31, 0.31].map((x) => box(0.05, 0.03, 1.66, 0xfff0a0, [x, 0, 0])),
  ...[-0.82, 0.82].map((z) => box(0.66, 0.03, 0.05, 0xfff0a0, [0, 0, z])),
], { emissive: 0xc8a040 });
export const glint = (/** @type {string} */ name, size = 0.12) => mesh(name, [gem(size, 0xfff4c0, [0, 0, 0], [0.6, 1.5, 0.6]), gem(size, 0xfff4c0, [0, 0, 0], [1.3, 0.35, 0.35])], { emissive: 0xd8c060 });
// a hump of sand clear of the water, with something dark and brass-bound just showing
export const sandbar = () => mesh('sandbar', [
  dome(3.2, SAND, [0, 0, 0], [1, 0.2, 0.75]), dome(1.6, 0xe4cd9a, [0.9, 0.2, -0.3], [1, 0.3, 0.9]),
  box(0.7, 0.3, 0.45, 0x5a3a24, [-0.3, 0.68, 0.1], [0.12, 0.5, 0.18]), box(0.08, 0.32, 0.47, 0xd8b050, [-0.3, 0.69, 0.1], [0.12, 0.5, 0.18]),
]);
// a gull, nose along +z, wings out and legs tucked away (it only ever circles): gullshape.js's, half again its size, its middle at the origin
export const gull = () => mesh('gull', [gullGeometry({ BufferGeometry: THREE.BufferGeometry, BufferAttribute: THREE.BufferAttribute, Color: THREE.Color }, gullPieces({ far: true }).slice(0, 4), { origin: GULL_JOINTS.body }).scale(1.5, 1.5, 1.5).toNonIndexed()]);
