// ALPINE VILLAGE: WILD GROUND ANIMALS, THE SHAPES. One alpine marmot sitting up (a dark-capped head with a pale muzzle, a round warm-grey body with a darker back, buff belly, small ears, a low dark tail) and one mountain hare
// sitting in its summer coat (a long grey-brown body, big haunches, a pale chest, tall ears with dark tips, a small white tail), each ONE merged geometry in vertex colours facing +z with its feet at y 0; plus the static ground dressing of their homes
// (the marmots' burrow mounds with a dark mouth and a few stones, the hares' pressed forms with grass tufts). Pure shapes: no clock, no random draw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { slopeY } from './alpinevillageplan.js';

const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
/** A painted ball (r, centre, colour, stretch, how many segments round and up). */
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}, ws = 6, hs = 4) => K.paint(K.place(new THREE.SphereGeometry(r, ws, hs), x, y, z, o), hex, 0);
export const triCount = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

/** The marmot sitting up, about 0.75 m tall: the body an upright egg, the head a little forward of it. */
export function marmotGeometry() {
  const fur = 0x8b7860, back = 0x6d5b47, belly = 0xd4bc92, cap = 0x5e4a38, muzzle = 0xdbc9a4, dark = 0x241812;
  return merged([
    ball(0.21, 0, 0.29, 0, fur, { sy: 1.4, sz: 1.05 }, 8, 6), // the body
    ball(0.2, 0, 0.36, -0.07, back, { sx: 0.95, sy: 1.25, sz: 0.8 }, 6, 4), // the darker back
    ball(0.14, 0, 0.25, 0.1, belly, { sy: 1.3, sz: 0.55 }, 5, 4), // the buff belly
    ball(0.14, 0, 0.66, 0.05, cap, { sz: 1.1 }, 7, 5), // the head, dark on top
    ball(0.078, 0, 0.615, 0.18, muzzle, { sz: 1.05 }, 6, 4), // the pale muzzle
    ball(0.03, 0, 0.635, 0.25, dark, {}, 5, 3), // the nose
    ball(0.022, -0.075, 0.7, 0.14, 0x140e0a, {}, 4, 3), ball(0.022, 0.075, 0.7, 0.14, 0x140e0a, {}, 4, 3), // eyes
    ball(0.04, -0.1, 0.79, -0.01, 0x5a4733, { sy: 1.1 }, 5, 3), ball(0.04, 0.1, 0.79, -0.01, 0x5a4733, { sy: 1.1 }, 5, 3), // ears
    ball(0.075, -0.11, 0.04, 0.13, 0x594734, { sy: 0.55, sz: 1.9 }, 4, 3), ball(0.075, 0.11, 0.04, 0.13, 0x594734, { sy: 0.55, sz: 1.9 }, 4, 3), // the hind feet
    ball(0.06, 0, 0.05, -0.27, 0x4a3a2a, { sy: 0.8, sz: 3 }, 5, 3), // the low tail
  ]);
}

/** The hare sitting, about 0.4 m to the shoulder and 0.55 to the ear tips, facing +z. */
export function hareGeometry() {
  const fur = 0x9a8468, haunch = 0x8c7658, pale = 0xdcd2be, dark = 0x2a1c18;
  const ear = (/** @type {number} */ s) => [
    K.paint(K.place(new THREE.SphereGeometry(0.044, 5, 3), s * 0.05, 0.45, 0.09, { sy: 3.3, sz: 0.6, roll: -s * 0.22, pitch: -0.22 }), 0x93806a, 0),
    K.paint(K.place(new THREE.ConeGeometry(0.02, 0.05, 4), s * 0.07, 0.57, 0.06, { roll: -s * 0.2 }), 0x1c1410, 0),
  ];
  return merged([
    ball(0.15, 0, 0.18, -0.04, fur, { sz: 1.45, sy: 0.95 }, 7, 5), // the long body
    ball(0.115, -0.1, 0.13, -0.11, haunch, { sz: 1.3 }, 6, 4), ball(0.115, 0.1, 0.13, -0.11, haunch, { sz: 1.3 }, 6, 4), // the big haunches
    ball(0.1, 0, 0.19, 0.11, pale, { sy: 1.2, sz: 0.8 }, 6, 4), // the pale chest
    ball(0.088, 0, 0.31, 0.17, fur, { sz: 1.25 }, 6, 4), // the head
    ball(0.042, 0, 0.285, 0.255, 0xe6dccb, {}, 5, 3), ball(0.016, 0, 0.3, 0.292, dark, {}, 4, 3), // muzzle and nose
    ball(0.02, -0.062, 0.335, 0.2, dark, {}, 4, 3), ball(0.02, 0.062, 0.335, 0.2, dark, {}, 4, 3), // eyes
    ...ear(-1), ...ear(1),
    K.paint(K.place(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 5, 1), -0.045, 0.085, 0.14), 0xa89476, 0), K.paint(K.place(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 5, 1), 0.045, 0.085, 0.14), 0xa89476, 0), // the forelegs
    ball(0.05, -0.09, 0.02, 0.05, 0x7c6a50, { sy: 0.4, sz: 2.3 }, 4, 3), ball(0.05, 0.09, 0.02, 0.05, 0x7c6a50, { sy: 0.4, sz: 2.3 }, 4, 3), // the hind feet
    ball(0.05, 0, 0.15, -0.255, 0xf1ede2, {}, 5, 3), // the small white tail
  ]);
}

/** The homes' ground dressing (world coordinates, on the slope): a burrow mound with a dark mouth and stones for each marmot home, a pressed form with tufts for each hare's. */
export function homesGeometry(/** @type {readonly { kind: string, x: number, z: number, yaw: number }[]} */ homes) {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (const h of homes) {
    const y = slopeY(h.x, h.z), at = (/** @type {number} */ a, /** @type {number} */ d) => [h.x + Math.sin(a) * d, h.z + Math.cos(a) * d];
    if (h.kind === 'marmot') {
      const bz = h.z - 1.55, by = slopeY(h.x, bz); // the mound lies uphill of where they sit, its mouth turned to the lane
      parts.push(ball(0.72, h.x, by - 0.04, bz, 0x8c7050, { sy: 0.85, sz: 0.95 }, 8, 5)); // the heaped earth: a dome with two lower heaps beside it
      parts.push(ball(0.5, h.x - 0.75, by - 0.06, bz + 0.15, 0x7d6346, { sy: 0.55 }, 6, 3), ball(0.46, h.x + 0.7, by - 0.06, bz - 0.1, 0x9a7c58, { sy: 0.55 }, 6, 3));
      parts.push(ball(0.23, h.x, by + 0.2, bz + 0.66, 0x1a110b, { sy: 0.9, sz: 0.55 }, 7, 4)); // the dark mouth
      parts.push(K.paint(K.place(new THREE.CircleGeometry(0.5, 7), h.x, slopeY(h.x, bz + 1.0) + 0.02, bz + 1.0, { pitch: -Math.PI / 2, sy: 1.2 }), 0xa88a62, 0)); // the dug soil fanned out in front
      for (let k = 0; k < 2; k++) { const sx = h.x + (k ? 0.78 : -0.8), sz = bz + 0.55; parts.push(ball(0.13 + 0.04 * hash01(h.z, h.x, k), sx, slopeY(sx, sz) + 0.05, sz, k % 2 ? 0x9a9488 : 0x857f74, { sy: 0.65 }, 5, 3)); }
    } else {
      parts.push(K.paint(K.place(new THREE.CylinderGeometry(0.42, 0.46, 0.03, 6, 1), h.x, y + 0.01, h.z, { sz: 1.3, yaw: h.yaw }), 0x6c8a4c, 0)); // the pressed form
      for (let k = 0; k < 3; k++) { const [tx, tz] = at(h.yaw + k * 1.6, 0.6 + hash01(h.x, h.z, k + 5) * 0.2); parts.push(K.paint(K.place(new THREE.ConeGeometry(0.07, 0.34, 4, 1), tx, slopeY(tx, tz) + 0.16, tz, { roll: (k - 1.5) * 0.12 }), k % 2 ? 0x7f9f55 : 0x6a8a46, 0)); }
    }
  }
  return parts.length ? merged(parts) : new THREE.BufferGeometry();
}
