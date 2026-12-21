// THE ZINC QUAYS: THE DRAWING KIT. Small helpers over the Hollow's painted-and-merged kit (hollowkit.js): a box standing on a height, a slab along a slope, a lamp, a tree. No random number, no clock.
// Every number a piece is drawn at comes from parisplan.js (the callers); a tree's tone and lean are hash01 of its own place.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

export function parisMaterials() {
  return {
    paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }),
    water: litMaterial(0xffffff, { vertexColors: true, roughness: 0.3 }),
    far: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), // the cut-out cards: unlit, haze painted in, never an emissive map or a light
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }), // the round white lamp globes
  };
}
/** @typedef {ReturnType<typeof parisMaterials>} PMats */

/** A box whose foot is at `y` (centred on x, z), painted one colour. Goes in bucket `key`. */
export function box(/** @type {K.Kit} */ kit, /** @type {PMats} */ M, /** @type {string} */ key, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, yaw = 0) {
  kit.put(key, M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, { yaw }), hex, hash01(x, z, 5) - 0.5));
}
/** A slab running along z from (z0, y0) to (z1, y1), `w` wide and `t` thick, its TOP on the line (a stair's ramp, a bridge's deck). */
export function slope(/** @type {K.Kit} */ kit, /** @type {PMats} */ M, /** @type {string} */ key, /** @type {number} */ x, /** @type {number} */ z0, /** @type {number} */ y0, /** @type {number} */ z1, /** @type {number} */ y1, /** @type {number} */ w, /** @type {number} */ t, /** @type {number} */ hex) {
  const dz = z1 - z0, dy = y1 - y0, len = Math.hypot(dz, dy), a = Math.atan2(dy, dz);
  const cz = (z0 + z1) / 2, cy = (y0 + y1) / 2;
  kit.put(key, M.paint, K.paint(K.place(new THREE.BoxGeometry(w, t, len), x, cy - (t / 2) * Math.cos(a), cz + (t / 2) * Math.sin(a), { pitch: -a }), hex, hash01(x, cz, 7) - 0.5));
}
/** A street lamp: a slim iron post, a cap and a round white globe (the globe is in the unlit `glow` bucket). */
export function lamp(/** @type {K.Kit} */ kit, /** @type {PMats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, h = 3, hex = 0x3b4a44) {
  kit.put('iron', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.06, 0.09, h, 6), x, y + h / 2, z), hex, 0));
  kit.put('iron', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.16, 0.11, 0.12, 8), x, y + 0.06, z), hex, 0));
  kit.put('glow', M.glow, K.paint(K.place(new THREE.SphereGeometry(0.24, 10, 7), x, y + h + 0.16, z), 0xf5f0e0, 0), { noCast: true });
  kit.put('iron', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.22, 0.12, 8), x, y + h + 0.46, z), hex, 0));
}
/** A plane tree: a pale mottled trunk that forks, and three round masses of leaf in `hex`. `s` is the plan's size. */
export function planeTree(/** @type {K.Kit} */ kit, /** @type {PMats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ hex) {
  const trunk = 3.2 * s, lean = (hash01(x, z, 1) - 0.5) * 0.12;
  kit.put('trunks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.2 * s, 0.32 * s, trunk, 6), x, y + trunk / 2, z, { roll: lean }), 0xb9b49c, hash01(x, z, 2) - 0.5));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + hash01(x, z, 3) * 3, r = (1.5 + hash01(x, z, 4 + i) * 0.4) * s;
    kit.put('leaves', M.paint, K.paint(K.blob(x + Math.cos(a) * r * 0.5, y + trunk + 0.5 * s + (i === 0 ? 0.8 * s : 0), z + Math.sin(a) * r * 0.5, r, 40 + i, { detail: 1, squash: 0.82 }), hex, i - 1));
  }
}

/** Adds the kit's merged meshes to the scene; the ones that cast nothing are tagged `noCast`, so the walk's shadow sweep (render/rig.js) leaves them out too. */
export function addKit(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit) {
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
}
