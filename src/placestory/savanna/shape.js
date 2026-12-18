// Zuri, the lion cub: one small painted shape (vertex colours, one mesh), facing +z, feet at y 0, about 0.45 m long before the scene scales her up. Round and soft, big paws, a tufted tail.
// Written for the story's own chunk. Nothing in her face or build says "hunter": big dark eyes, a round head, small round ears.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const FUR = 0xdcae5e, BELLY = 0xf0d9a6, DARK = 0x6a4524, SPOT = 0xb88a44, EYE = 0x2a1c12, NOSE = 0xc07a6a;
/** a sphere r, squashed by (sx, sy, sz), put at (x, y, z), painted one colour */
function blob(/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {[number, number, number]} */ s, /** @type {number} */ hex) {
  const g = new THREE.SphereGeometry(r, 8, 6).scale(...s).translate(x, y, z).toNonIndexed();
  g.deleteAttribute('uv');
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

export function cubShape() {
  const parts = [
    blob(0.17, 0, 0.27, 0, [0.85, 0.8, 1.35], FUR), // the body
    blob(0.1, 0, 0.19, 0.04, [0.8, 0.6, 1.5], BELLY), // the pale belly
    blob(0.13, 0, 0.36, 0.25, [1, 0.95, 0.95], FUR), // the round head
    blob(0.06, 0, 0.31, 0.35, [1, 0.7, 0.8], BELLY), // the muzzle
    blob(0.018, 0, 0.34, 0.41, [1.2, 0.8, 0.8], NOSE),
    blob(0.02, -0.055, 0.4, 0.34, [1, 1, 0.8], EYE), blob(0.02, 0.055, 0.4, 0.34, [1, 1, 0.8], EYE),
    blob(0.04, 0, 0.17, -0.3, [0.6, 0.6, 1.8], FUR), // the tail
    blob(0.045, 0, 0.17, -0.44, [1, 1, 1.2], DARK), // its tuft
    blob(0.05, -0.08, 0.32, -0.04, [1, 1, 1], SPOT), blob(0.045, 0.09, 0.3, -0.12, [1, 1, 1], SPOT), // a few cub spots
  ];
  for (const s of [-1, 1]) {
    parts.push(blob(0.045, s * 0.1, 0.5, 0.2, [1, 1, 0.6], FUR), blob(0.025, s * 0.1, 0.5, 0.225, [1, 1, 0.5], DARK)); // small round ears
    parts.push(blob(0.05, s * 0.085, 0.05, 0.17, [0.95, 0.95, 1.4], FUR), blob(0.05, s * 0.085, 0.05, -0.15, [0.95, 0.95, 1.4], FUR)); // big paws
  }
  return mergeGeometries(parts);
}
