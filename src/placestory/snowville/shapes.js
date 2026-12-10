// Pocket the hare and the fox cub, as small painted shapes (vertex colours, one mesh each). Facing +z, feet at y 0, about 0.6 m (hare, ears
// up) and 0.3 m (cub) tall before the scene scales them. Written for the story's own chunk: it imports no Snowville world code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const HARE = 0xd9cfc2, HARE_DARK = 0x8a7a68, PINK = 0xe8a8b0, FOX = 0xd8702c, FOX_TIP = 0xf6f2ea, DARK = 0x2a2420;
/** a sphere r, squashed by (sx, sy, sz), put at (x, y, z), turned about x by `rx` */
function blob(/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {[number, number, number]} */ s, /** @type {number} */ hex, rx = 0) {
  const g = new THREE.SphereGeometry(r, 8, 6).scale(...s).rotateX(rx).translate(x, y, z).toNonIndexed();
  g.deleteAttribute('uv');
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

export function hareShape() {
  const parts = [blob(0.15, 0, 0.17, 0, [0.9, 0.95, 1.25], HARE), blob(0.1, 0, 0.3, 0.17, [1, 1, 1.05], HARE), blob(0.045, 0, 0.17, -0.2, [1, 1, 1], PINK),
    blob(0.018, -0.055, 0.33, 0.25, [1, 1, 1], DARK), blob(0.018, 0.055, 0.33, 0.25, [1, 1, 1], DARK), blob(0.016, 0, 0.29, 0.27, [1, 0.8, 1], PINK)];
  for (const s of [-1, 1]) {
    parts.push(blob(0.04, s * 0.05, 0.53, 0.12, [0.7, 3.4, 0.45], HARE, -0.2), blob(0.026, s * 0.05, 0.53, 0.14, [0.6, 3, 0.3], PINK, -0.2), blob(0.045, s * 0.1, 0.06, 0.12, [0.8, 0.6, 1.8], HARE_DARK));
  }
  return mergeGeometries(parts);
}
export function foxShape() {
  return mergeGeometries([
    blob(0.1, 0, 0.12, 0, [0.8, 0.9, 1.4], FOX), blob(0.075, 0, 0.2, 0.15, [1, 0.95, 1], FOX), blob(0.03, 0, 0.18, 0.23, [1, 0.8, 1.4], FOX_TIP), blob(0.015, 0, 0.19, 0.27, [1, 1, 1], DARK),
    blob(0.025, -0.045, 0.285, 0.14, [0.8, 1.5, 0.8], FOX), blob(0.025, 0.045, 0.285, 0.14, [0.8, 1.5, 0.8], FOX),
    blob(0.075, 0, 0.1, -0.2, [0.8, 0.8, 1.9], FOX), blob(0.05, 0, 0.1, -0.33, [0.8, 0.8, 1.2], FOX_TIP),
  ]);
}
