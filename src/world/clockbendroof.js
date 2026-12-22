// CLOCKBEND, beauty pass "landmark and walls": the terrace's pitched slate roofs (they replace the flat slabs, so they cost fewer triangles and stay on every tier). Kept apart from
// clockbendlandmark.js so the town's drawing can import it without an import cycle. Pure and seeded (hash01), no clock, no random number.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';

// ---- the terrace roofs ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** House i's roof: where its ridge runs and how steep it is (the same numbers drawTerrace and the slate courses use). */
export function roofShape(/** @type {number} */ i) {
  const T = P.TERRACE, ht = 6.4 + hash01(i, 1, 910) * 2.2, zf = T.maxZ + 0.35;
  return { ht, rise: 1.05 + hash01(i, 4, 920) * 0.35, zb: T.minZ, zf, zm: (T.minZ + zf) / 2, run: zf - (T.minZ + zf) / 2 };
}
/** A pitched slate roof for a terrace house: two slopes and two gable ends, in the kit's paint bucket 'roof' (it replaces a flat slab, and stays on every tier). */
export function terraceRoof(/** @type {import('./clockbenddraw.js').Ink} */ ink, /** @type {number} */ i, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ hex, jit = 0) {
  const g = roofShape(i), top = g.ht + g.rise, ya = g.ht;
  const A = [x0, ya, g.zb], B2 = [x1, ya, g.zb], C = [x1, ya, g.zf], D = [x0, ya, g.zf], R0 = [x0, top, g.zm], R1 = [x1, top, g.zm];
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ hint) => {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { [b, c] = [c, b]; n = [-n[0], -n[1], -n[2]]; }
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); nor.push(n[0] / l, n[1] / l, n[2] / l); }
  };
  const fz = g.rise, fy = g.zf - g.zm; // the front slope faces +z and up; the back slope faces -z and up
  tri(R0, R1, C, [0, fy, fz]); tri(R0, C, D, [0, fy, fz]);
  tri(R0, R1, B2, [0, fy, -fz]); tri(R0, B2, A, [0, fy, -fz]);
  tri(A, D, R0, [-1, 0, 0]); tri(B2, C, R1, [1, 0, 0]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  ink.kit.put('roof', ink.M.paint, K.paint(geo, hex, jit));
}
