// The Moonflower's shapes: low-poly pieces folded into one vertex-coloured mesh each (one draw), sharing nothing, so the host frees them
// at walk end. No text, no clock, no dice. Every mesh is named moonflowerStory:<name>.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../../render/materials.js';

const SPINE = 0x6b5238, SPINE2 = 0x8a6d4a, FACE = 0xd8b890, NOSE = 0x2a2018, GREEN = 0x4f9a52, DRY = 0x9a7a4a;
const PETAL = 0xf4f0ff, PETAL2 = 0xd8c8f4, GOLD = 0xffe49a, FLUFF = 0xfffaf0, TIN = 0x7fa0b8;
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
const ball = (/** @type {number} */ r, /** @type {number} */ color, at = [0, 0, 0], scale = [1, 1, 1]) => part(new THREE.SphereGeometry(r, 8, 6), color, at, [0, 0, 0], scale);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ color, at = [0, 0, 0], rot = [0, 0, 0]) => part(new THREE.ConeGeometry(r, h, 5), color, at, rot);
const rod = (/** @type {number} */ r, /** @type {number} */ len, /** @type {number} */ color, at = [0, 0, 0], rot = [0, 0, 0]) => part(new THREE.CylinderGeometry(r, r, len, 7), color, at, rot);

function mesh(/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ parts, /** @type {{ emissive?: number }} */ look = {}) {
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, ...look }));
  m.name = `moonflowerStory:${name}`;
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

// Teasel, nose along +z: a round spiny back, a pale face, a dark nose, two small feet. Rolled up she is just the back.
export const teasel = () => mesh('teasel', [
  ball(0.3, SPINE, [0, 0.27, -0.04], [1, 0.85, 1.15]),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cone(0.07, 0.2, i % 2 ? SPINE2 : SPINE, [Math.sin(i * 0.9) * 0.18, 0.5 + (i % 3) * 0.02, -0.12 - Math.cos(i * 0.9) * 0.14], [-0.5, 0, Math.sin(i * 0.9) * 0.5])),
  ball(0.16, FACE, [0, 0.19, 0.3], [0.9, 0.8, 1.2]),
  ball(0.045, NOSE, [0, 0.19, 0.46]),
  ...[-1, 1].map((s) => ball(0.04, NOSE, [s * 0.07, 0.25, 0.37])),
  ...[-1, 1].map((s) => ball(0.05, FACE, [s * 0.14, 0.04, 0.12], [1, 0.7, 1.4])),
]);
// The moonflower's bud: a cluster of green sepals round a pale tip; the dry one is a brown husk. Facing every way.
const sepals = (/** @type {number} */ body, /** @type {number} */ tip) => [
  ...[0, 1, 2, 3, 4, 5].map((i) => part(new THREE.SphereGeometry(0.22, 6, 5), body, [Math.sin((i * Math.PI) / 3) * 0.13, 0.4, Math.cos((i * Math.PI) / 3) * 0.13], [0.25 * Math.cos((i * Math.PI) / 3), 0, -0.25 * Math.sin((i * Math.PI) / 3)], [0.55, 1.5, 0.55])),
  ball(0.12, tip, [0, 0.72, 0], [1, 1.3, 1]),
  rod(0.045, 0.5, body, [0, 0.2, 0]),
];
export const budDry = () => mesh('bud-dry', sepals(DRY, 0xb59a6a));
export const bud = () => mesh('bud', sepals(GREEN, PETAL2), { emissive: 0x203a20 });
// The open flower: two rings of long white petals round a gold heart; it glows.
export const flower = () => mesh('flower', [
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cone(0.14, 0.62, i % 2 ? PETAL : PETAL2, [Math.sin((i * Math.PI) / 4) * 0.34, 0.62, Math.cos((i * Math.PI) / 4) * 0.34], [Math.cos((i * Math.PI) / 4) * 0.9, 0, -Math.sin((i * Math.PI) / 4) * 0.9])),
  ...[0, 1, 2, 3].map((i) => cone(0.12, 0.5, PETAL, [Math.sin((i * Math.PI) / 2 + 0.4) * 0.17, 0.78, Math.cos((i * Math.PI) / 2 + 0.4) * 0.17], [Math.cos((i * Math.PI) / 2 + 0.4) * 0.4, 0, -Math.sin((i * Math.PI) / 2 + 0.4) * 0.4])),
  ball(0.13, GOLD, [0, 0.74, 0]),
  rod(0.05, 0.55, GREEN, [0, 0.27, 0]),
  ...[-1, 1].map((s) => ball(0.2, GREEN, [s * 0.3, 0.12, 0], [1.6, 0.25, 0.8])),
], { emissive: 0xc8b8f0 });
// A seed-fluff: a small white puff with a few strands, drifting.
export const fluff = () => mesh('fluff', [
  ball(0.14, FLUFF), ...[0, 1, 2, 3, 4].map((i) => ball(0.07, FLUFF, [Math.sin(i * 1.26) * 0.16, Math.cos(i * 2.1) * 0.08, Math.cos(i * 1.26) * 0.16])),
], { emissive: 0xfff4c0 });
// The small can she carries to the bud: a blue-grey tin with a spout and a handle, sized for her mouth.
export const can = () => mesh('can', [
  rod(0.14, 0.26, TIN, [0, 0.13, 0]), rod(0.035, 0.3, TIN, [0.2, 0.28, 0], [0, 0, -0.9]),
  part(new THREE.TorusGeometry(0.1, 0.02, 4, 8), 0x5a7890, [-0.12, 0.2, 0], [0, 0, 0.3]),
]);
