// Canal Lock: the little shapes the drawing is made of (boxes, wall runs, sloped slabs), painted one colour each into the Hollow's kit (hollowkit.js) and merged by bucket.
// No random number: the shape jitter is a hash of the piece's own place, so a wall is the same wall every walk.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

/** The materials of the place: one painted, vertex-coloured material (the kit's), and a pale one for the far horizon that ignores the fog (its haze is painted in). */
export function canalLockMaterials() {
  const m = K.hollowMaterials();
  const far = K.hollowMaterials().paint.clone();
  far.fog = false;
  return { paint: m.paint, far };
}
/** @typedef {ReturnType<typeof canalLockMaterials>} Mats */

export function addKit(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit) {
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
}

/** A box standing on `y` (its foot), centred on (x, z), `yaw` about its own middle. */
export function box(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, jit = 0, yaw = 0, opts = /** @type {{ noCast?: boolean, pitch?: number, roll?: number }} */ ({})) {
  kit.put(key, M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, { yaw, pitch: opts.pitch, roll: opts.roll }), hex, jit), { noCast: opts.noCast });
}

/** A level slab: the top of something, a thin flat box (0.04 thick) centred on (x, z) with its top at `y`. */
export function flat(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ w, /** @type {number} */ y, /** @type {number} */ hex, jit = 0) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  box(kit, M, key, (x0 + x1) / 2, y - 0.04, (z0 + z1) / 2, len, 0.04, w, hex, jit, -Math.atan2(z1 - z0, x1 - x0), { noCast: true });
}

/** A tilted top: from (x0, z0) at ya0 to (x1, z1) at ya1, `w` wide (centreline, like a ground strip). Top face only, facing up. */
export function slab(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ ya0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ ya1, /** @type {number} */ w, /** @type {number} */ hex, jit = 0) {
  const len = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / len) * (w / 2), nz = ((x1 - x0) / len) * (w / 2);
  const V = [[x0 + nx, ya0, z0 + nz], [x0 - nx, ya0, z0 - nz], [x1 - nx, ya1, z1 - nz], [x1 + nx, ya1, z1 + nz]];
  // the first triangle's normal (the cross product's y) says which way round it must be wound to face up
  const up = (V[1][2] - V[0][2]) * (V[2][0] - V[0][0]) - (V[1][0] - V[0][0]) * (V[2][2] - V[0][2]) > 0;
  /** @type {number[]} */ const pos = [];
  for (const i of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) pos.push(...V[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  kit.put(key, M.paint, K.paint(g, hex, jit), { noCast: true });
}

/** A run of wall (a vertical face, `th` thick) from (x0, z0) to (x1, z1), sampled every `step` m, each piece as tall as `top(x, z)` at its middle (so a wall can taper into a slope). */
export function wallRun(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ th, /** @type {(x: number, z: number) => number} */ top, /** @type {number} */ hex, step = 0.5) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / step)), yaw = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, h = top(x, z);
    if (h < 0.08) continue;
    box(kit, M, key, x, -0.1, z, len / n + 0.02, h + 0.1, th, hex, hash01(x, z, 61) - 0.5, yaw);
  }
}
