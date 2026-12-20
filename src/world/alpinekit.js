// ALPINE VILLAGE: THE DRAWING HELPERS. Boxes, gable roofs, rails and blobs painted one colour each into the Hollow's kit (hollowkit.js: merged by bucket, a handful of meshes).
// Everything sits on the plan's slope: `gy(x, z)` is slopeY, and a long piece (a rail, a hedge, the wire) is tilted to follow it. No Math.random: the little jitter is hash01 of the piece's own place.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { slopeY } from './alpinevillageplan.js';

export const gy = slopeY;

/** @typedef {{ kit: K.Kit, M: K.Mats }} Ctx */

/** A box with its base at y: [w, h, d] at (x, y, z), turned `yaw`. */
export function box(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number[]} */ [w, h, d], /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0, jitter = 0) {
  c.kit.put(key, c.M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, { yaw }), hex, jitter));
}

/** A gable roof (ridge along z, apex over the middle of x) with its base at y, turned `yaw`: [w, d, h]. The underside is closed so a low eye sees a soffit. */
export function gable(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number[]} */ [w, d, h], /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0, jitter = 0) {
  const a = w / 2, e = d / 2;
  const q = (/** @type {number[][]} */ ...p) => p.flat();
  const v = [
    ...q([a, 0, -e], [0, h, -e], [0, h, e], [a, 0, -e], [0, h, e], [a, 0, e]), // east slope
    ...q([-a, 0, e], [0, h, e], [0, h, -e], [-a, 0, e], [0, h, -e], [-a, 0, -e]), // west slope
    ...q([-a, 0, e], [a, 0, e], [0, h, e]), // south gable
    ...q([a, 0, -e], [-a, 0, -e], [0, h, -e]), // north gable
    ...q([-a, 0, -e], [a, 0, -e], [a, 0, e], [-a, 0, -e], [a, 0, e], [-a, 0, e]), // underside
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
  g.computeVertexNormals();
  c.kit.put(key, c.M.paint, K.paint(K.place(g, x, y, z, { yaw }), hex, jitter));
}

/** A thin bar from (x1, z1) to (x2, z2), `lift` metres over the ground at each end, `t` thick: it follows the slope (a rail, a hedge run, the wire). */
export function bar(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ x2, /** @type {number} */ z2, /** @type {number} */ lift, /** @type {number} */ t, th = t, jitter = 0) {
  const lh = Math.hypot(x2 - x1, z2 - z1);
  const dy = gy(x2, z2) - gy(x1, z1);
  const len = Math.hypot(lh, dy);
  const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
  c.kit.put(key, c.M.paint, K.paint(K.place(new THREE.BoxGeometry(len, th, t), mx, (gy(x1, z1) + gy(x2, z2)) / 2 + lift, mz, { roll: Math.atan2(dy, lh), yaw: Math.atan2(-(z2 - z1), x2 - x1) }), hex, jitter));
}

/** A bar between two free points in the air (the cable wire): thin, any slope. */
export function wire(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) {
  const [x1, y1, z1] = a, [x2, y2, z2] = b;
  const lh = Math.hypot(x2 - x1, z2 - z1), len = Math.hypot(lh, y2 - y1);
  c.kit.put(key, c.M.paint, K.paint(K.place(new THREE.BoxGeometry(len, t, t), (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, { roll: Math.atan2(y2 - y1, lh), yaw: Math.atan2(-(z2 - z1), x2 - x1) }), hex, 0));
}

/** A round post / drum with its base at y. */
export function post(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, seg = 6, r2 = r, jitter = 0) {
  c.kit.put(key, c.M.paint, K.paint(K.place(new THREE.CylinderGeometry(r2, r, h, seg, 1), x, y + h / 2, z), hex, jitter));
}

/** A lumpy blob (a bush, a boulder, a flower head). */
export function lump(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, o = {}, jitter = 0) {
  c.kit.put(key, c.M.paint, K.paint(K.blob(x, y, z, r, salt, o), hex, jitter));
}
