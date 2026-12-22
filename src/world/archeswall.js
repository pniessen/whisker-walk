// ARCHES beauty pass: landmark and walls. The north wall as one cliff: beds of sandstone that stand out as hard caps and are worn back into soft faces, buttress lobes that grow out of the face
// (no loose blocks), shallow flutes between them, the whole thing a continuous surface from the foot to the crown. Replaces the smooth half-wall and its separate buttress columns.
// Static: no clock, no random number (hash01 of the column's own place). The caller paints it with weather() (archesrock.js), whose beds are `band` metres thick, so the beds here are too.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
const n1 = (/** @type {number} */ t, /** @type {number} */ salt) => { const i = Math.floor(t); return hash01(i, salt, 5) + (hash01(i + 1, salt, 5) - hash01(i, salt, 5)) * sm(t - i); };

/** How far buttress lobes stand out at x (0 in a re-entrant between them, 1 at a lobe's crest): a lobe about every 7 m. */
export function lobeAt(/** @type {number} */ x, /** @type {number} */ salt) {
  let v = 0;
  for (let k = Math.floor(x / 7) - 1; k <= Math.floor(x / 7) + 1; k++) {
    const c = k * 7 + 3.5 + (hash01(k, salt, 1) - 0.5) * 3, w = 1.5 + hash01(k, salt, 2) * 1.3, a = 0.6 + 0.4 * hash01(k, salt, 3);
    v += a * Math.exp(-(((x - c) / w) ** 2));
  }
  return Math.min(1, v);
}

/** The cliff along x from `x0` to `x1`, its toe on the line z = `zToe` (nothing stands further south than that), `beds` beds of `band` metres, rising to `beds * band`, receding northward (-z).
 *  Faces south. Returns a non-indexed geometry. */
export function cliffWall(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ zToe, /** @type {number} */ beds, /** @type {number} */ band, /** @type {number} */ salt, step = 1.8) {
  const cols = Math.round((x1 - x0) / step) + 1, h = beds * band;
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const tri = [];
  const prof = (/** @type {number} */ x, /** @type {number} */ ci) => { // the column's outline: [setback toward the north, height] from the toe up
    const lobe = lobeAt(x, salt), re = 1 - lobe, rows = [[0.05 + 0.5 * re, 0]];
    let base = 0.25 + 1.3 * re;
    for (let k = 0; k < beds; k++) {
      const y0 = k * band + 0.04, y1 = (k + 1) * band + 0.04, hard = hash01(k, salt, 4), flute = (n1(x * 0.55 + k * 3.7, salt + 9) - 0.5) * 0.5 * (0.4 + re);
      const worn = 0.18 + 0.4 * (1 - hard) + (hash01(ci, k, salt) - 0.5) * 0.12; // a soft bed is worn back further
      const s0 = Math.max(0.05, base + flute);
      rows.push([s0, y0], [s0 + worn, y0 + band * 0.45], [s0 + worn, y1 - band * 0.2], [s0 - 0.1 - 0.12 * hard, y1 - band * 0.12]); // the bed: its foot, the worn face, under the cap, the cap's outer edge
      base += 0.1 + 0.2 * hash01(k, salt, 6) + 0.22 * re; // each bed steps back a little, more where a re-entrant is
    }
    rows.push([base + 0.1, h + 0.1], [base + 2.6, h + 0.25 + 0.2 * hash01(ci, 3, salt)]); // the crown, rounded off and flat behind
    return rows;
  };
  let per = 0;
  for (let ci = 0; ci < cols; ci++) {
    const x = x0 + ci * step + (hash01(ci, salt, 8) - 0.5) * step * 0.3, p = prof(x, ci);
    per = p.length;
    for (const [s, y] of p) pos.push(x, y === 0 ? -0.1 : y, zToe - s);
  }
  for (let ci = 0; ci < cols - 1; ci++) for (let j = 0; j < per - 1; j++) {
    const p = ci * per + j, q = (ci + 1) * per + j, s = ci * per + j + 1, u = (ci + 1) * per + j + 1;
    tri.push(p, q, s, q, u, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(tri);
  return g.toNonIndexed();
}
