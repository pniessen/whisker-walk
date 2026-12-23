// PIRATE COVE: ONE CLIFF FACE. A single continuous rock skin along a smooth plan curve: columns along the curve, rows up the height, then a few rows that run
// back over the top (the cliff's grassy brow). The caller gives the top line (a headland and a saddle, broken), how far back each point stands (the lean,
// the buttresses and cracks that run through the whole height, the few ledges) and a colour for each triangle (tilted strata, wet feet, grass where it is
// flat). Flat-shaded and non-indexed, with position, normal, uv and colour, so it merges with the kit's other rock (hollowkit.js).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** Smooth 1D value noise in 0..1 (deterministic: hash01 at whole numbers, eased between). */
export function vn(/** @type {number} */ x, /** @type {number} */ salt) {
  const i = Math.floor(x), f = x - i, e = f * f * (3 - 2 * f);
  return hash01(i, 7, salt) * (1 - e) + hash01(i + 1, 7, salt) * e;
}

/** Smooth 2D value noise in 0..1. */
export function vn2(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ salt) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ex = fx * fx * (3 - 2 * fx), ey = fy * fy * (3 - 2 * fy);
  const a = hash01(i, j, salt), b = hash01(i + 1, j, salt), c = hash01(i, j + 1, salt), d = hash01(i + 1, j + 1, salt);
  return (a * (1 - ex) + b * ex) * (1 - ey) + (c * (1 - ex) + d * ex) * ey;
}

/** A soft bump: 1 at 0, 0 from |t| >= 1. */
export const bump = (/** @type {number} */ t) => (Math.abs(t) >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * t));

/**
 * @typedef {{ x: number, y: number, z: number, s: number, row: number, top: boolean }} FacePoint the middle of a triangle: where it is, how far along the curve (m), its row
 * @typedef {{
 *   pts: [number, number][], side: 1 | -1, from?: number, to?: number, colW: number, rows: number, base: number,
 *   top: (s: number) => number, depth: (s: number, y: number, v: number) => number, brow: [number, number][],
 *   colour: (p: FacePoint, n: THREE.Vector3, out: THREE.Color) => void,
 * }} FaceSpec
 * `pts` the plan curve (x, z), `side` 1 when the cove is to the left of the curve's direction; `from`/`to` the part of the curve to build (m along it);
 * `brow` the rows behind the top edge as [metres back, metres down].
 */

/** One cliff face as a merged-ready geometry. */
export function cliffFace(/** @type {FaceSpec} */ o) {
  const curve = new THREE.CatmullRomCurve3(o.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const len = curve.getLength(), s0 = o.from ?? 0, s1 = Math.min(len, o.to ?? len);
  const cols = Math.max(1, Math.round((s1 - s0) / o.colW)), R = o.rows + o.brow.length;
  /** @type {THREE.Vector3[][]} */ const grid = [];
  /** @type {number[]} */ const ss = [];
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= cols; i++) {
    const s = s0 + ((s1 - s0) * i) / cols, u = Math.max(0, Math.min(1, s / len));
    curve.getPointAt(u, p); curve.getTangentAt(u, t);
    const nx = -t.z * o.side, nz = t.x * o.side, H = o.top(s); // (nx, nz): toward the cove
    /** @type {THREE.Vector3[]} */ const col = [];
    for (let j = 0; j <= o.rows; j++) {
      const v = j / o.rows, y = o.base + (H - o.base) * Math.pow(v, 0.92), d = o.depth(s, y, v);
      col.push(new THREE.Vector3(p.x - nx * d, y, p.z - nz * d));
    }
    const dTop = o.depth(s, H, 1);
    for (const [back, down] of o.brow) col.push(new THREE.Vector3(p.x - nx * (dTop + back), H - down, p.z - nz * (dTop + back)));
    grid.push(col); ss.push(s);
  }
  const tris = cols * R * 2, pos = new Float32Array(tris * 9), nor = new Float32Array(tris * 9), colr = new Float32Array(tris * 9);
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  let k = 0;
  const tri = (/** @type {THREE.Vector3} */ a, /** @type {THREE.Vector3} */ b, /** @type {THREE.Vector3} */ d, /** @type {number} */ s, /** @type {number} */ row) => {
    const [q, r] = o.side === 1 ? [b, d] : [d, b];
    e1.subVectors(q, a); e2.subVectors(r, a); n.crossVectors(e1, e2).normalize();
    o.colour({ x: (a.x + q.x + r.x) / 3, y: (a.y + q.y + r.y) / 3, z: (a.z + q.z + r.z) / 3, s, row, top: row >= o.rows }, n, c);
    for (const w of [a, q, r]) {
      pos[k] = w.x; pos[k + 1] = w.y; pos[k + 2] = w.z;
      nor[k] = n.x; nor[k + 1] = n.y; nor[k + 2] = n.z;
      colr[k] = c.r; colr[k + 1] = c.g; colr[k + 2] = c.b;
      k += 3;
    }
  };
  for (let i = 0; i < cols; i++) {
    const s = (ss[i] + ss[i + 1]) / 2;
    for (let j = 0; j < R; j++) {
      const a = grid[i][j], b = grid[i + 1][j], cc = grid[i + 1][j + 1], d = grid[i][j + 1];
      tri(a, b, cc, s, j); tri(a, cc, d, s, j);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tris * 6), 2));
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  return g;
}

/** The point on the curve `pts` at `s` metres along it, and the unit direction toward the cove there (for pines, rubble and the cave). */
export function curveAt(/** @type {[number, number][]} */ pts, /** @type {1 | -1} */ side, /** @type {number} */ s) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const u = Math.max(0, Math.min(1, s / curve.getLength())), p = curve.getPointAt(u), t = curve.getTangentAt(u);
  return { x: p.x, z: p.z, nx: -t.z * side, nz: t.x * side, len: curve.getLength() };
}
