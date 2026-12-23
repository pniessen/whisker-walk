// PIRATE COVE: THE FAR SKY AND SEA (the second look pass). Soft low clouds at the horizon, a hazy far island and one small sail on the open sea to the
// north, and three far gulls. One unlit, fog-free mesh ('piratecove:sky', no shadow): the fog would wash things this far out to nothing.
import * as THREE from 'three';
import { paint, place, blob } from './hollowkit.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./hollowkit.js').Kit} Kit */

const SHADE = new THREE.Color();

/** Shades a painted piece from `low` at its foot to its own colour at `y1` (a cloud's grey belly, an island's hazy foot). */
function shadeUp(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ low, /** @type {number} */ y0, /** @type {number} */ y1) {
  const pos = g.getAttribute('position'), col = g.getAttribute('color');
  SHADE.setHex(low);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, (pos.getY(i) - y0) / (y1 - y0)));
    col.setXYZ(i, SHADE.r + (col.getX(i) - SHADE.r) * t, SHADE.g + (col.getY(i) - SHADE.g) * t, SHADE.b + (col.getZ(i) - SHADE.b) * t);
  }
  return g;
}

/** A soft cloud: a few flattened puffs side by side, white on top, a warm grey underneath. */
function cloud(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ salt) {
  const n = 3 + Math.floor(hash01(salt, 1, 2) * 3);
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1) - 0.5) * w, r = w * (0.23 + 0.14 * Math.sin((Math.PI * i) / (n - 1)) + hash01(i, salt, 3) * 0.06);
    const g = paint(place(blob(0, 0, 0, r, salt + i, { detail: 1, squash: 1 }), x + u, y + r * 0.12 + hash01(i, salt, 4) * r * 0.2, z + hash01(i, salt, 5) * 4, { sy: 0.42, sz: 0.5 }), 0xfbf7ef);
    kit.put('sky', M, shadeUp(g, 0xcfc7bb, y - r * 0.4, y + r * 0.3), { noCast: true });
  }
}

/** A far gull: a thin dark V, wings bent a little. */
function gull(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s) {
  const p = [[0, 0], [-0.55, 0.22], [-1.1, 0.12], [-0.55, 0.3], [0, 0.08], [0.55, 0.3], [1.1, 0.12], [0.55, 0.22]].map(([a, b]) => [x + a * s, y + b * s, z]);
  const tri = [0, 1, 3, 1, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 7, 7, 5, 6].flatMap((i) => p[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
  g.computeVertexNormals();
  kit.put('sky', M, paint(g, 0x4a4f57), { noCast: true });
}

/** The far things, into their own 'sky' bucket of the kit. */
export function drawSky(/** @type {Kit} */ kit) {
  const M = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  for (const [x, y, z, w, s] of [[-105, 24, -195, 70, 1], [-30, 17, -210, 52, 2], [48, 29, -205, 80, 3], [125, 20, -185, 62, 4], [-170, 30, -140, 58, 5], [165, 26, -140, 54, 6]]) cloud(kit, M, x, y, z, w, s * 37);
  // the far island: a low hazy hump with a higher shoulder, sunk in the sea; a small sail off its east end
  for (const [x, z, r, sy] of [[-62, -190, 22, 0.3], [-46, -194, 14, 0.48], [-79, -186, 12, 0.22]]) kit.put('sky', M, shadeUp(paint(place(blob(0, 0, 0, r, 90 + r, { detail: 1, squash: 1 }), x, -r * 0.05, z, { sy }), 0x8d9ea6), 0xb8c3c4, -1, r * sy), { noCast: true });
  kit.put('sky', M, paint(place(new THREE.ConeGeometry(1.6, 4.6, 3, 1), 38, 2.6, -150, { yaw: 0.4 }), 0xf2ece0), { noCast: true });
  kit.put('sky', M, paint(place(new THREE.BoxGeometry(3.6, 0.7, 1.2), 38, 0.2, -150), 0x5d4a3a), { noCast: true });
  gull(kit, M, -14, 13, -48, 1.5);
  gull(kit, M, -8.5, 14.8, -53, 1.2);
  gull(kit, M, 20, 11.5, -44, 1.3);
}
