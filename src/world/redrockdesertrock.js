// =============================================================================
// RED ROCK DESERT beauty pass: rock and bark (round 2). The two buttes at the Gap, the six fins, Balanced Rock and the knoll, drawn as layered sandstone instead of stacked drums and boxes.
// Nature: red-bed sandstone country. Hard beds stand out as ledges, soft beds are cut back under them, so a face reads as many horizontal courses of unequal thickness; the foot is a sloping
// skirt of fallen rock, the top a pale hard caprock that overhangs. Each bed has its own colour (rust, maroon, cream, buff); each ledge top is lit and its underside shaded; each bed is a
// little darker at its foot and paler at its lip. There are no vertical stripes: the plan is a lumpy ellipse, not a drum, and the courses run level all round.
// Every piece is one painted geometry for the kit's existing 'buttes', 'fins' and 'rocks' buckets (no new mesh, no collider, no light). Seeded by hash01 of the piece's own place; no random
// number, no clock. Pieces stay inside the old colliders' reach (a butte inside 1.1 x its radius, a fin inside 0.68 m of its middle line).
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
const _c = new THREE.Color();

/** The beds' colours: rust, maroon (soft), brick, pale salmon (hard), cream (hard), and the buff of the scree and the caprock. */
export const BEDS = Object.freeze({ rust: 0xb0563a, maroon: 0x8e4232, brick: 0xa44a34, salmon: 0xc77a54, cream: 0xd6ab86, scree: 0xb08462, cap: 0xcf9468, dark: 0x7c3a2c });

/**
 * Lofts closed rings (each `n` points in plan, clockwise seen from above) into a painted solid: row k joins ring k to ring k+1, in the colour `hexes[k]`; the last ring is closed by a flat cap.
 * @param {number[][][]} rings [k][j] = [x, z] @param {number[]} ys the height of each ring @param {number[]} hexes one per row @param {number} cap the cap's colour @param {number} salt
 */
function loft(rings, ys, hexes, cap, salt) {
  const n = rings[0].length;
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const push = (/** @type {number} */ k, /** @type {number} */ j, /** @type {number} */ hex, /** @type {number} */ shade) => {
    const [x, z] = rings[k][j % n];
    _c.setHex(hex); _c.multiplyScalar(shade);
    pos.push(x, ys[k], z); col.push(_c.r, _c.g, _c.b);
  };
  for (let k = 0; k < rings.length - 1; k++) {
    const dy = ys[k + 1] - ys[k];
    const flat = Math.abs(dy) < 1e-6;
    const mean = (/** @type {number[][]} */ r) => r.reduce((s, p) => s + Math.hypot(p[0], p[1]), 0) / n;
    const out = flat && mean(rings[k + 1]) > mean(rings[k]); // the bed above reaches further out: this face looks down (shade)
    const lo = flat ? (out ? 0.66 : 1.1) : 0.86; const hi = flat ? lo : 1.05; // a bed is darker at its foot, paler at its lip; a ledge top is lit
    for (let j = 0; j < n; j++) {
      const t = 1 + (hash01(salt + k, j, 4) - 0.5) * 0.1; // each facet its own tone: chipped, not printed
      const hex = hexes[k];
      push(k, j, hex, lo * t); push(k + 1, j, hex, hi * t); push(k, j + 1, hex, lo * t);
      push(k, j + 1, hex, lo * t); push(k + 1, j, hex, hi * t); push(k + 1, j + 1, hex, hi * t);
    }
  }
  const L = rings.length - 1;
  const cx = rings[L].reduce((s, p) => s + p[0], 0) / n; const cz = rings[L].reduce((s, p) => s + p[1], 0) / n;
  for (let j = 0; j < n; j++) {
    _c.setHex(cap); _c.multiplyScalar(1.1 * (1 + (hash01(salt, j, 8) - 0.5) * 0.06));
    for (const p of [[cx, cz], rings[L][(j + 1) % n], rings[L][j]]) { pos.push(p[0], ys[L], p[1]); col.push(_c.r, _c.g, _c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  return g;
}

/** @typedef {[number, number, number]} Step height 0..1, the scale of the plan there, the colour of the row above it */

/**
 * A butte or boulder: a lumpy elliptical plan (no two beds alike), a profile of `steps` (a ledge is two steps at one height), a flat cap.
 * @param {number} x @param {number} y0 @param {number} z @param {number} R @param {number} H @param {Step[]} steps @param {number} cap
 * @param {{ n?: number, salt?: number, ax?: number, az?: number, lump?: number, yaw?: number }} [o]
 */
export function mass(x, y0, z, R, H, steps, cap, o = {}) {
  const n = o.n ?? 14; const salt = o.salt ?? 1; const ax = o.ax ?? 1; const az = o.az ?? 1; const lump = o.lump ?? 0.1; const yaw = o.yaw ?? 0;
  const p1 = hash01(salt, 1, 1) * TAU; const p2 = hash01(salt, 2, 1) * TAU; const cy = Math.cos(yaw); const sy = Math.sin(yaw);
  const rings = steps.map(([, s], k) => Array.from({ length: n }, (_, j) => {
    const a = (j / n) * TAU;
    const f = 1 + lump * Math.sin(2 * a + p1 + k * 0.12) + lump * 0.7 * Math.sin(3 * a + p2 - k * 0.1) + (hash01(salt + k, j, 2) - 0.5) * lump * 0.7;
    const lx = Math.cos(a) * R * s * f * ax; const lz = Math.sin(a) * R * s * f * az;
    return [x + lx * cy - lz * sy, z + lx * sy + lz * cy];
  }));
  return loft(rings, steps.map(([h]) => y0 + h * H), steps.slice(0, -1).map(([, , c]) => c), cap, salt);
}

/**
 * A butte's profile: a sloping skirt of fallen rock, then beds of unequal thickness, hard ones standing out and soft ones cut back, tapering up to a pale caprock that overhangs.
 * @param {number} salt @returns {Step[]}
 */
export function butteSteps(salt) {
  const B = BEDS; const hard = [B.salmon, B.cream, B.rust]; const soft = [B.maroon, B.brick, B.dark];
  /** @type {Step[]} */ const s = [[0, 1.12, B.scree], [0.1, 0.94, B.scree]];
  let y = 0.1; let i = 0;
  while (y < 0.78) {
    const t = 0.065 + hash01(salt, i, 5) * 0.06; const taper = 1 - 0.2 * y;
    const sh = (0.9 + hash01(salt, i, 6) * 0.05) * taper; // a soft bed, cut back
    const hd = (0.99 + hash01(salt, i, 7) * 0.04) * taper; // a hard bed, standing out
    const c = i % 2 ? soft[(i + salt) % 3] : hard[(i + salt) % 3];
    s.push([y, i % 2 ? sh : hd, c], [Math.min(y + t, 0.8), i % 2 ? sh : hd, c]); // the next bed's first ring, at this height, makes the ledge
    y += t; i++;
  }
  const t = 0.8;
  s.push([t, 0.8, B.maroon], [0.86, 0.8, B.maroon], [0.86, 0.97, B.cream], [0.97, 1.0, B.cream], [0.97, 0.96, B.cap], [1, 0.95, B.cap]);
  return s;
}

/**
 * A fin: a long wall of courses with the same ledges all along, but each side bumpy and chipped; the top is flat (its height is the plan's). `w` is the width at the middle line.
 * @param {number} x @param {number} cz @param {number} w @param {number} len @param {number} h @param {number} salt
 */
export function fin(x, cz, w, len, h, salt) {
  const B = BEDS; const S = 2; // 3 points down each side
  /** @type {Step[]} */ const steps = [
    [0, 1.03, B.scree], [0.1, 0.9, B.scree],
    [0.1, 0.99, B.maroon], [0.36, 0.97, B.salmon], [0.36, 0.89, B.brick], [0.56, 0.91, B.rust],
    [0.56, 0.99, B.cream], [0.76, 0.97, B.cream], [0.76, 0.9, B.maroon], [0.9, 0.92, B.salmon], [0.9, 0.99, B.cap], [1, 0.99, B.cap],
  ];
  const side = hash01(x, salt, 3);
  const rings = steps.map(([, s], k) => {
    const ring = /** @type {number[][]} */ ([]);
    for (let i = 0; i <= S; i++) { // the right side, running south (+z)
      const b = 1 + (hash01(x + i, salt + k, 11) - 0.5) * 0.1 * (k < 2 ? 1.3 : 1);
      ring.push([x + (w / 2) * s * b, cz - len / 2 + (len * i) / S + (hash01(x, i + k, 12) - 0.5) * 0.3 * (i === 0 || i === S ? 0.4 : 1)]);
    }
    for (let i = S; i >= 0; i--) { // the left side, running north
      const b = 1 + (hash01(x - i, salt + k, 13 + side) - 0.5) * 0.1 * (k < 2 ? 1.3 : 1);
      ring.push([x - (w / 2) * s * b, cz - len / 2 + (len * i) / S + (hash01(x, i + k, 14) - 0.5) * 0.3 * (i === 0 || i === S ? 0.4 : 1)]);
    }
    return ring;
  });
  return loft(rings, steps.map(([y]) => y * h), steps.slice(0, -1).map(([, , c]) => c), B.cap, salt);
}

/** Balanced Rock's pedestal: a flared foot, a waisted neck, a wide shoulder under the boulder. */
export const PEDESTAL = /** @type {Step[]} */ ([
  [0, 1.15, BEDS.scree], [0.12, 0.92, BEDS.scree], [0.12, 1.0, BEDS.maroon], [0.4, 0.78, BEDS.brick], [0.4, 0.84, BEDS.salmon], [0.62, 0.7, BEDS.rust], [0.62, 0.8, BEDS.cream], [0.84, 0.82, BEDS.maroon], [0.84, 1.0, BEDS.salmon], [1, 0.96, BEDS.cap],
]);
/** The boulder that sits on it: round-shouldered, in courses, narrow at the foot where it rests. */
export const BOULDER = /** @type {Step[]} */ ([
  [0, 0.55, BEDS.maroon], [0.16, 0.9, BEDS.rust], [0.16, 0.96, BEDS.salmon], [0.42, 1.0, BEDS.cream], [0.42, 0.97, BEDS.brick], [0.66, 0.92, BEDS.rust], [0.66, 0.86, BEDS.salmon], [0.86, 0.76, BEDS.cap], [1, 0.6, BEDS.cap],
]);
/** The knoll: a low mound of rounded courses. */
export const KNOLL = /** @type {Step[]} */ ([
  [0, 1.05, BEDS.scree], [0.18, 0.95, BEDS.scree], [0.18, 1.0, BEDS.rust], [0.5, 0.88, BEDS.salmon], [0.5, 0.84, BEDS.brick], [0.78, 0.66, BEDS.rust], [1, 0.4, BEDS.cap],
]);
