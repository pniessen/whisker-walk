// CLOCKBEND: the little drawing helpers of its stage (boxes, flat plates, posts, rails) into the Harvest Hollow kit: one colour per piece, merged by bucket. No random number.
import * as THREE from 'three';
import * as K from './hollowkit.js';

/** @typedef {{ kit: K.Kit, M: K.Mats & { glass: THREE.Material } }} Ink */
/** @typedef {{ noCast?: boolean }} PutOpts */

export const STONE = 0xb6b1a4, WALL = 0xa8a396, IRON = 0x3d4a50, RED = 0xb8362a, CREAM = 0xd9d3bf, SLATE = 0x59636a, GLASS = 0xa9c4c8, WOOD = 0x7a5a3a;

/** The material a bucket is drawn in: the 'glass' bucket is see-through, every other is painted. */
const matFor = (/** @type {Ink} */ ink, /** @type {string} */ key) => (key === 'glass' ? ink.M.glass : ink.M.paint);

/** A box between two corners (x0..x1, y0..y1, z0..z1). */
export function bx(/** @type {Ink} */ ink, /** @type {string} */ key, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ hex, jit = 0, /** @type {PutOpts} */ opts = {}) {
  ink.kit.put(key, matFor(ink, key), K.paint(K.place(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex, jit), opts);
}
/** A flat plate lying on the ground between x0..x1 and z0..z1, `y` up. */
export function flat(/** @type {Ink} */ ink, /** @type {string} */ key, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y, /** @type {number} */ hex, jit = 0) {
  ink.kit.put(key, ink.M.paint, K.paint(K.place(new THREE.PlaneGeometry(x1 - x0, z1 - z0), (x0 + x1) / 2, y, (z0 + z1) / 2, { pitch: -Math.PI / 2 }), hex, jit), { noCast: true });
}
/** A standing cylinder (a post, a pot, a pier) from y0 up `h`, `sides` round. */
export function cyl(/** @type {Ink} */ ink, /** @type {string} */ key, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ y0, /** @type {number} */ h, /** @type {number} */ hex, sides = 8, jit = 0) {
  ink.kit.put(key, ink.M.paint, K.paint(K.place(new THREE.CylinderGeometry(r1, r0, h, sides, 1), x, y0 + h / 2, z), hex, jit));
}
/** A flat upright plate facing +z (a window, a clock face), centre (x, y, z), turned by `yaw`. */
export function face(/** @type {Ink} */ ink, /** @type {string} */ key, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ hex, yaw = 0) {
  ink.kit.put(key, matFor(ink, key), K.paint(K.place(new THREE.PlaneGeometry(w, h), x, y, z, { yaw }), hex, 0), { noCast: true });
}
/** A round dial facing +z (turned by `yaw`), radius r. */
export function dial(/** @type {Ink} */ ink, /** @type {string} */ key, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex, yaw = 0) {
  ink.kit.put(key, ink.M.paint, K.paint(K.place(new THREE.CircleGeometry(r, 18), x, y, z, { yaw }), hex, 0), { noCast: true });
}

/** An iron railing along (x0, z0) to (x1, z1): posts every ~2 m from `y0`, a top rail at `y1` and a mid rail. */
export function railing(/** @type {Ink} */ ink, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y0, /** @type {number} */ y1) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2));
  for (let i = 0; i <= n; i++) cyl(ink, 'iron', x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.035, 0.035, y0, y1 - y0, IRON, 5);
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (const y of [y1 - 0.03, (y0 + y1) / 2]) {
    ink.kit.put('iron', ink.M.paint, K.paint(K.place(new THREE.BoxGeometry(0.05, 0.05, len), (x0 + x1) / 2, y, (z0 + z1) / 2, { yaw }), IRON, 0));
  }
}
