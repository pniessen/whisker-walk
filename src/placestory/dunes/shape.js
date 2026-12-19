// Sahar and her cracked jar: two small painted shapes (vertex colours, one mesh each), facing +z, feet at y 0. Written for the story's own chunk.
// Sahar is a young traveller about 1.45 m tall in a long teal robe, an ochre head-cloth and a red sash: round and friendly (about 400 triangles). The jar is a clay jar about 0.8 m tall with three dark
// cracks down its side; `crackRanges` says which vertices are each crack's, so the scene can turn them to gold one at a time.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const ROBE = 0x2f8a8a, ROBE_LO = 0x24706f, CLOTH = 0xd9a13a, SASH = 0xb8453a, SKIN = 0x8a5a3a, EYE = 0x2a1c12, SHOE = 0x5a3a24, CLAY = 0xc9784a, CLAY_LO = 0xa9603a, RIM = 0xdc9060, CRACK = 0x3a2418;

/** Paints a geometry one colour (non-indexed, no uvs). */
function paint(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) {
  const p = g.index ? g.toNonIndexed() : g;
  p.deleteAttribute('uv');
  const c = new THREE.Color(hex), n = p.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  p.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return p;
}
/** a sphere r, squashed by s, put at (x, y, z), painted */
const blob = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {[number, number, number]} */ s, /** @type {number} */ hex) => paint(new THREE.SphereGeometry(r, 8, 6).scale(...s).translate(x, y, z), hex);

export function saharShape() {
  const robe = new THREE.LatheGeometry([[0.36, 0], [0.34, 0.25], [0.26, 0.7], [0.19, 1.0], [0.13, 1.18]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const parts = [
    paint(robe, ROBE), // the long robe
    paint(new THREE.CylinderGeometry(0.352, 0.37, 0.12, 10, 1, true).translate(0, 0.06, 0), ROBE_LO), // its hem
    paint(new THREE.CylinderGeometry(0.205, 0.22, 0.1, 10).translate(0, 0.78, 0), SASH), // the sash
    blob(0.2, 0, 1.2, 0, [1.05, 0.6, 0.8], ROBE), // shoulders
    blob(0.13, 0, 1.4, 0.01, [1, 1.05, 1], SKIN), // the head
    blob(0.155, 0, 1.43, -0.015, [1, 0.95, 1], CLOTH), // the head-cloth
    blob(0.07, 0, 1.3, -0.15, [1, 1.7, 0.8], CLOTH), // its tail, down the back
    blob(0.016, -0.05, 1.4, 0.115, [1, 1, 0.8], EYE), blob(0.016, 0.05, 1.4, 0.115, [1, 1, 0.8], EYE),
    blob(0.02, 0, 1.35, 0.125, [1.3, 0.8, 0.8], 0x6a3f28), // the nose
    blob(0.052, -0.17, 1.0, 0.1, [0.9, 1.7, 0.9], ROBE), blob(0.052, 0.17, 1.0, 0.1, [0.9, 1.7, 0.9], ROBE), // sleeves
    blob(0.04, -0.17, 0.85, 0.2, [1, 1, 1], SKIN), blob(0.04, 0.17, 0.85, 0.2, [1, 1, 1], SKIN), // hands
    blob(0.07, -0.1, 0.03, 0.14, [1, 0.6, 1.5], SHOE), blob(0.07, 0.1, 0.03, 0.14, [1, 0.6, 1.5], SHOE), // shoes peep out
  ];
  return mergeGeometries(parts);
}

/** The jar and the vertex ranges of its three cracks: { geometry, crackRanges: [[start, count], ...] } (vertices of the merged, non-indexed geometry). */
export function jarShape() {
  const body = new THREE.LatheGeometry([[0.0, 0], [0.22, 0.02], [0.34, 0.2], [0.38, 0.4], [0.3, 0.62], [0.17, 0.74], [0.17, 0.82]].map(([r, y]) => new THREE.Vector2(r, y)), 12);
  const tops = [paint(body, CLAY), paint(new THREE.TorusGeometry(0.18, 0.035, 5, 12).rotateX(Math.PI / 2).translate(0, 0.83, 0), RIM), paint(new THREE.CylinderGeometry(0.34, 0.2, 0.1, 12).translate(0, 0.07, 0), CLAY_LO)];
  const cracks = [[0.4, 0.31, 0.1], [2.5, 0.36, -0.2], [4.4, 0.29, 0.3]].map(([a, y, tilt]) => {
    const g = new THREE.BoxGeometry(0.05, 0.26, 0.07).rotateZ(tilt).translate(0.35, y, 0).rotateY(a);
    return paint(g, CRACK);
  });
  const start = tops.reduce((n, g) => n + g.attributes.position.count, 0);
  let at = start;
  const ranges = cracks.map((g) => { const r = /** @type {[number, number]} */ ([at, g.attributes.position.count]); at += r[1]; return r; });
  return { geometry: mergeGeometries([...tops, ...cracks]), crackRanges: ranges };
}
