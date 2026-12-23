// =============================================================================
// RED ROCK DESERT beauty pass: rock and bark (round 2). The six fins and the knoll (the buttes, arches and Balanced Rock are redrockdesertstone.js), drawn as layered sandstone instead of stacked drums and boxes.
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
export const BEDS = Object.freeze({ rust: 0xb0563a, maroon: 0x8e4232, brick: 0xa44a34, salmon: 0xc77a54, cream: 0xd6ab86, scree: 0xb08462, cap: 0xcf9468, dark: 0x7c3a2c, mid1: 0xb05a3c, mid2: 0xb8643f, mid3: 0xc06f48, mid4: 0xc87a52 });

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
    const lo = flat ? (out ? 0.82 : 1.05) : 0.9; const hi = flat ? lo : 1.05; // a bed is darker at its foot, paler at its lip; a ledge top is lit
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
 * A fin: a long, thin sandstone wall worn by weather. Its top is rounded (the cross-section domes over), its height rises and falls along it (lower, tapered ends; worn
 * notches; no two fins alike), and its courses lie level across it (each bed at one height, squeezed only where the top is low). `w` is the width at the middle line; `h` the plan's height.
 * @param {number} x @param {number} cz @param {number} w @param {number} len @param {number} h @param {number} salt
 */
export function fin(x, cz, w, len, h, salt) {
  const B = BEDS, NS = 14; // stations along the fin
  const LV = [0, 0.3, 0.72, 1.15, 1.55, 1.92].map((y) => (y * h) / 2.4); // the beds' tops, level across the fin
  const FR = [0, 0.15, 0.38, 0.6, 0.8, 0.93]; // ...squeezed to these shares of a low station's top
  const WD = [1.04, 0.96, 1.0, 0.93, 0.95, 0.82]; // half-width at each bed: a skirt, a soft bed cut back, near-sheer walls and a squared, worn shoulder (look round two: a wall, not a log)
  const COL = [B.scree, B.mid1, B.maroon, B.mid3, B.mid2, B.cream, B.cap];
  const tall = 0.86 + hash01(x, salt, 21) * 0.2, notch = [2 + Math.floor(hash01(x, salt, 22) * 4), 8 + Math.floor(hash01(x, salt, 23) * 4)];
  const st = Array.from({ length: NS }, (_, i) => {
    const t = i / (NS - 1), end = Math.pow(Math.sin(Math.PI * t), 0.28);
    const worn = notch.includes(i) ? 0.55 : notch.includes(i - 1) || notch.includes(i + 1) ? 0.9 : 1;
    const top = h * Math.min(1.08, tall * (0.38 + 0.62 * end) * worn * (0.9 + hash01(x + i, salt, 24) * 0.14));
    const half = (w / 2) * (0.72 + 0.28 * end) * (1 + (hash01(x - i, salt, 25) - 0.5) * 0.1);
    const z = cz - len / 2 + len * t + (i > 0 && i < NS - 1 ? (hash01(x, i, 26) - 0.5) * 0.3 : 0);
    /** @type {number[][]} */ const pr = [];
    LV.forEach((y, l) => pr.push([x + half * WD[l], Math.min(y, top * FR[l]), z])); // up the east side
    pr.push([x + (hash01(x, i, 27) - 0.5) * half * 0.3, top, z]); // the rounded crest
    for (let l = LV.length - 1; l >= 0; l--) pr.push([x - half * WD[l] * (1 + (hash01(x + l, i, 28) - 0.5) * 0.08), Math.min(LV[l], top * FR[l]), z]); // down the west side
    return pr;
  });
  const NP = st[0].length, N = LV.length, pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const band = (/** @type {number} */ j) => (j < N ? j : 2 * N - j - 1); // the bed a profile segment belongs to
  const tri = (/** @type {number[][]} */ ps, /** @type {number} */ hex, /** @type {number} */ shade) => { _c.setHex(hex).multiplyScalar(shade); for (const p of ps) { pos.push(p[0], p[1], p[2]); col.push(_c.r, _c.g, _c.b); } };
  for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NP - 1; j++) {
    const a = st[i][j], b = st[i][j + 1], c = st[i + 1][j], d = st[i + 1][j + 1], l = band(j), crest = j === N - 1 || j === N;
    const sh = (l === 3 ? 0.84 : 1) * (crest ? 1.08 : 1) * (1 + (hash01(salt + i, j, 4) - 0.5) * 0.1); // the soft bed shaded under its ledge; the crest lit
    tri([a, b, c], crest ? COL[6] : COL[l], sh); tri([b, d, c], crest ? COL[6] : COL[l], sh);
  }
  for (const [s, flip] of /** @type {[number[][], boolean][]} */ ([[st[0], true], [st[NS - 1], false]])) for (let j = 1; j < NP - 2; j++) { // the two ends, closed
    tri(flip ? [s[0], s[j + 1], s[j]] : [s[0], s[j], s[j + 1]], B.mid2, 0.92);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  return g;
}

/** The knoll: a low mound of rounded courses. */
export const KNOLL = /** @type {Step[]} */ ([
  [0, 1.05, BEDS.scree], [0.18, 0.95, BEDS.scree], [0.18, 1.0, BEDS.mid1], [0.5, 0.88, BEDS.mid3], [0.5, 0.84, BEDS.mid2], [0.78, 0.66, BEDS.mid3], [1, 0.4, BEDS.cap],
]);
