// A WEEPING WILLOW'S CURTAIN, leafy: 36 broad fronds (each a tapering four-row ribbon, five triangles) that start under the dome's rim and fall in an overlapping
// curtain, dark where they leave the crown and yellow-green at the tips, swinging a little in the wind (aBend, treeflutter.js). It replaces the old 18 plain strands (boxes).
// The same contract as the old curtain: nothing hangs lower than `curtainFloor`, nothing reaches past 1.6 m from the axis (the fight camera's curtain cylinder, TREE_OCCLUDER
// in plants.js) or above 2.9, and the geometry count is the old one (18 chunks and their merge, 19), so the area builds' uuid draws do not move. Pure in (x, z, curtainFloor).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
const FRONDS = 36, CHUNKS = 18;

/** @param {number} x @param {number} z @param {number} curtainFloor */
export function willowCurtainGeometry(x, z, curtainFloor) {
  const geos = [];
  for (let c = 0; c < CHUNKS; c++) {
    const pos = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), bnd = /** @type {number[]} */ ([]);
    for (let k = 0; k < FRONDS / CHUNKS; k++) {
      const i = c + k * CHUNKS, H = (/** @type {number} */ s) => hash01(x + i, z, 5000 + s);
      const a = ((i + H(1) * 0.8) / FRONDS) * TAU, rad = 1.1 + 0.3 * H(2), top = 2.9 - 0.12 * H(3);
      const bottom = Math.min(top - 0.1, Math.max(curtainFloor, top - (1.15 + 1.0 * H(4))));
      const len = top - bottom, ca = Math.cos(a), sa = Math.sin(a), shade = 0.85 + 0.3 * H(5), wide = 0.2 + 0.07 * H(6);
      const rows = [0, 1 / 3, 2 / 3, 1].map((t) => ({ t, r: rad + 0.1 * Math.sin(t * Math.PI) + 0.04 * t, y: top - t * len, w: (wide * (1 - 0.8 * t * t)) / 2 }));
      const v = (/** @type {typeof rows[number]} */ q, /** @type {number} */ side) => {
        const lit = 0.55 + 0.6 * q.t, g = shade * lit;
        pos.push(ca * q.r - sa * q.w * side, q.y, sa * q.r + ca * q.w * side);
        nor.push(ca * 0.9, 0.35, sa * 0.9);
        col.push(g * (1 + 0.1 * q.t), g, g * (1 - 0.25 * q.t));
        bnd.push(Math.pow(q.t, 1.4));
      };
      for (let r = 0; r < rows.length - 1; r++) {
        const p = rows[r], q = rows[r + 1];
        if (r === rows.length - 2) { v(p, -1); v(p, 1); v(q, 0); } // the tip is a point
        else { v(p, -1); v(p, 1); v(q, -1); v(p, 1); v(q, 1); v(q, -1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aBend', new THREE.Float32BufferAttribute(bnd, 1));
    geos.push(g);
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  merged.computeBoundingSphere();
  return merged;
}
