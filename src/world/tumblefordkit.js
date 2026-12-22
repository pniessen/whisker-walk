// TUMBLEFORD: THE DRAWING KIT. The Hollow's painted-piece kit (one colour a piece, merged by bucket into a handful of meshes), with box and pole helpers for timber things.
// Every number comes from tumblefordplan.js; the only jitter is hash01 of a piece's own place, so it is the same town every walk.
import * as THREE from 'three';
import * as K from './hollowkit.js';

export { paint, place, blob } from './hollowkit.js';

/** The Hollow's kit, but every piece goes into the current `bucket` (all pieces share one material, so a bucket per name would only cost draws): a piece named `noCast` always goes to 'far'. */
export function createKit(/** @type {string} */ prefix) {
  const inner = K.createKit(prefix);
  return {
    bucket: 'town',
    put(/** @type {string} */ _key, /** @type {import('three').Material} */ mat, /** @type {THREE.BufferGeometry} */ geo, /** @type {{ noCast?: boolean }} */ o = {}) { inner.put(o.noCast ? 'far' : this.bucket, mat, geo, o); },
    meshes: inner.meshes,
  };
}
/** @typedef {{ kit: ReturnType<typeof createKit>, M: K.Mats }} Ctx */
/** @typedef {{ yaw?: number, pitch?: number, roll?: number, sx?: number, sy?: number, sz?: number }} Turn */

export const materials = K.hollowMaterials;

/** A box w x h x d centred at (x, y, z) in a bucket. */
export function box(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, o = /** @type {Turn} */ ({}), jit = 0) {
  c.kit.put(key, c.M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y, z, o), hex, jit));
}

/** A round post r wide and h tall standing on the ground at (x, z); `top` is its top radius. */
export function pole(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ z, top = r, y0 = 0, seg = 6) {
  c.kit.put(key, c.M.paint, K.paint(K.place(new THREE.CylinderGeometry(top, r, h, seg), x, y0 + h / 2, z), hex, 0));
}

/** A long thin box from (x1, z1) to (x2, z2) at height y (a rail, a plank run): w across, h tall. */
export function run(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ x2, /** @type {number} */ z2, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, jit = 0) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  if (len < 0.01) return;
  box(c, key, hex, len, h, w, (x1 + x2) / 2, y, (z1 + z2) / 2, { yaw: -Math.atan2(z2 - z1, x2 - x1) }, jit);
}

/** A flat shape in the x-y plane facing +z (a sign icon, a star): `geo` is made by the caller. */
export function face(/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number} */ hex, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, o = /** @type {Turn} */ ({})) {
  c.kit.put(key, c.M.paint, K.paint(K.place(geo, x, y, z, o), hex, 0));
}
