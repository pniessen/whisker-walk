// =============================================================================
// DUNE OASIS beauty pass: landmark and walls. The camp's bell tents, rebuilt as cloth: each striped panel is a little concave (the canvas sags between its seams, the wall billows), the
// foot is dusted with blown sand and the roof bleached by the sun, instead of eight flat triangles a tent. Replaces the old tent body in the stage's 'solid' bucket (same footprint,
// same height, same door), so it is there on every setting. The seam piping, the eave scallops, the awning's valance and the gate's back wall are dunesdress.js's (the part the lower rungs trim).
// Seeded by hash01 of the tent's own place; no random number, no clock, no collider, no light.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
const _c = new THREE.Color();
const _d = new THREE.Color();
const DUST = 0xcdae7d;

/** The tent's surface in its own frame (axis at the origin, y up): a point at column `j` (0..2n, an even one is a seam) and `row`. Wall rows 0..2 (foot, middle, top), the roof's eave row 3 (a hand wider than the wall), then rows 4, 5 and the peak, row 6. */
/** @param {{ r: number, h: number }} t @param {number} n @param {number} j @param {number} row */
export function tentPoint(t, n, j, row) {
  const a = (j / (2 * n)) * TAU; const odd = j % 2;
  const wallH = t.h * 0.34;
  if (row <= 2) { // the wall: it billows between the seams, a little at the foot, most at the middle
    const y = (wallH * row) / 2;
    const rr = t.r * (1 + (odd ? [0.012, 0.03, 0.016][row] : 0)) * (j === 4 ? [0.93, 0.93, 0.96][row] : 1); // (the door's seam, j 4, is set back: the door stands in the notch)
    return [Math.cos(a) * rr, y, Math.sin(a) * rr];
  }
  const q = (row - 3) / 3; // 0 at the eave .. 1 at the peak
  const rr = t.r * 1.06 * (1 - q);
  const sag = odd ? t.r * 0.07 * Math.sin(Math.PI * q) : 0; // concave: the panel is pulled in at its middle
  const y = wallH + (t.h - wallH) * q - (odd ? sag * 0.35 : 0);
  return [Math.cos(a) * (rr - sag), y, Math.sin(a) * (rr - sag)];
}

/** The tent's cloth as one painted, non-indexed geometry in the world (turned by its yaw, standing on the sand at `y0`). Returns { geo, tris }. */
/** @param {{ x: number, z: number, r: number, h: number, yaw: number, a: number, b: number }} t @param {number} y0 */
export function tentCloth(t, y0) {
  const n = 8; const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const cy = Math.cos(t.yaw); const sy = Math.sin(t.yaw);
  const wallH = t.h * 0.34;
  /** Colour at a vertex: the panel's stripe, dusted at the foot, bleached toward the peak, a shade darker in a sag. */
  const paint = (/** @type {number} */ j, /** @type {number} */ row, /** @type {number} */ k) => {
    _c.setHex(k % 2 ? t.b : t.a);
    const j2 = hash01(t.x * 3 + k, t.z, 5 + row) - 0.5;
    if (row <= 2) {
      _d.setHex(DUST); _c.lerp(_d, [0.42, 0.14, 0][row]);
      _c.multiplyScalar(0.97 + j2 * 0.06);
    } else {
      const q = (row - 3) / 3;
      _d.setHex(0xfff2d8); _c.lerp(_d, 0.04 + 0.1 * q);
      _c.multiplyScalar((j % 2 ? 0.95 : 1) + j2 * 0.05);
    }
    return [_c.r, _c.g, _c.b];
  };
  const P = (/** @type {number} */ j, /** @type {number} */ row, /** @type {number} */ k) => {
    const [lx, ly, lz] = tentPoint(t, n, j % (2 * n), row);
    return { p: [t.x + lx * cy + lz * sy, y0 + ly, t.z - lx * sy + lz * cy], c: paint(j % (2 * n), row, k), lp: [lx, ly, lz] };
  };
  /** One triangle, wound to face away from the axis (up and out). */
  const tri = (/** @type {ReturnType<typeof P>} */ A, /** @type {ReturnType<typeof P>} */ B, /** @type {ReturnType<typeof P>} */ C, down = false) => {
    const u = [B.p[0] - A.p[0], B.p[1] - A.p[1], B.p[2] - A.p[2]]; const v = [C.p[0] - A.p[0], C.p[1] - A.p[1], C.p[2] - A.p[2]];
    const nx = u[1] * v[2] - u[2] * v[1]; const ny = u[2] * v[0] - u[0] * v[2]; const nz = u[0] * v[1] - u[1] * v[0];
    const gx = (A.p[0] + B.p[0] + C.p[0]) / 3 - t.x; const gy = (A.p[1] + B.p[1] + C.p[1]) / 3 - (y0 + wallH * 0.3); const gz = (A.p[2] + B.p[2] + C.p[2]) / 3 - t.z;
    const out = (nx * gx + ny * gy + nz * gz >= 0) !== down;
    for (const V of out ? [A, B, C] : [A, C, B]) { pos.push(...V.p); col.push(...V.c); }
  };
  const rows = 6;
  for (let j = 0; j < 2 * n; j++) {
    for (let row = 0; row < rows; row++) {
      const k = j >> 1; const A = P(j, row, k); const B = P(j + 1, row, k); const C = P(j, row + 1, k); const D = P(j + 1, row + 1, k);
      if (row === rows - 1) tri(A, B, C); // the peak row meets in a point
      else { const dn = row === 2; tri(A, B, C, dn); tri(B, D, C, dn); } // (the strip under the eave faces down)
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  return { geo: g, tris: pos.length / 9 };
}
