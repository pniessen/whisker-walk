// Marrakech Souk beauty pass: NATURE CORNERS. Loaded with the lazy stage (soukstageb.js), never at start-up.
// WHY THESE: in a dry old-town lane the little natural scenes a child stops at are the ones the wind, the sun and the trees make at the foot of a wall: a big clay water jar that has toppled and spilled its sand, with a tuft of dry
// grass rooting in the blown sand heaped behind it and a few snail shells (white dry-country snails sit out in the open) on the paving; an old stone mill wheel stood on edge against the wall, the same dry grass in its lee;
// and under the courtyard's orange tree the ripe fruit that fell, one split open. That is all this makes (no water that needs a sheet, no plant that needs a river, nothing sacred, no word, no brand, no animal made of parts).
// Three corners, each ONE composed group: a big thing (the jar, the wheel, the heap of oranges), middle things (rubble stones, spilled sand, a drift of grass from the shared plant kit) and tiny finds (snail shells).
// Two merged things: ONE vertex-coloured mesh (the solid pieces) and ONE kit grass call (six tufts at kit size, in two tight drifts). No collider, no light. Nothing moves but the kit's own grass in the wind; reduced motion holds
// the kit's still frame. No random number (hash01 of a piece's own place). LOW builds about half (the kit halves its own tufts: not halved again); LITE builds nothing (this adds, it replaces nothing).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as P from './soukplan.js';
import { groundRung } from './soukground.js';
import { makeGrassClump } from './natureplantflora.js';

export const TRI_CAP = 1500; // the solid mesh, at most (the grass tufts come on top: 6 x 180 on HIGH; together under the 2,500 of the brief)
const FLOOR = 0.05; // a hair under the flags' tops (soukground.js: 0.052 to 0.064): whatever rests here is sunk a little into the paving
const STONE = [0xcdbb98, 0xbfae8c, 0xd6c7a6, 0xb9a785]; // limestone and honey sandstone, close in tone with the walls' footing
const TERRA = 0xb8763c, SAND = 0xb98f4c, DARK = 0x3b2a1e, ORANGE = 0xe08a1c, PITH = 0xf3dfa2, FLESH = 0xeaa23a, SHELL = 0xeadfc6, BAND = 0x9a7648, MILL = 0xa99d86;
/** The straw colour of the drifts' grass (on the ochre paving and walls: straw, never a lawn green). */
export const STRAW = 0xb0a05a;

const _c = new THREE.Color();
/** @param {number} hex @param {number} k one factor for red, green and blue alike */
const rgb = (hex, k = 1) => { _c.setHex(hex); return [Math.min(1, _c.r * k), Math.min(1, _c.g * k), Math.min(1, _c.b * k)]; };

/** @typedef {{ pos: number[], col: number[] }} Sink */
/** One triangle, wound to face away from `from`. @param {Sink} s @param {number[]} a @param {number[]} b @param {number[]} c @param {number[][]} k @param {number[]} from */
function tri(s, a, b, c, k, from) {
  const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  const out = n[0] * (a[0] - from[0]) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2]) >= 0;
  const [q, r, kq, kr] = out ? [b, c, k[1], k[2]] : [c, b, k[2], k[1]];
  s.pos.push(...a, ...q, ...r); s.col.push(...k[0], ...kq, ...kr);
}

/** A rounded lump (a stone, an orange, a shell): a sphere of `L` sides and `R` bands, stretched to (rx, ry, rz), turned by `yaw`, its surface a little uneven (`bump`), colour a little lighter on top than under, and
 * everything under `cut` (a fraction of ry below the middle, 1 = none) flattened onto the ground so it sits IN it, not on it.
 * @param {Sink} s @param {number[]} at centre [x, y, z] @param {number[]} r radii [rx, ry, rz] @param {number} yaw @param {number} hex @param {number} salt
 * @param {{ L?: number, R?: number, bump?: number, cut?: number, top?: number, bandHex?: number }} [o] */
function lump(s, at, r, yaw, hex, salt, o = {}) {
  const L = o.L ?? 8, R = o.R ?? 4, bump = o.bump ?? 0.1, cut = o.cut ?? 1, ca = Math.cos(yaw), sa = Math.sin(yaw);
  const grid = [];
  for (let i = 0; i <= R; i++) {
    const phi = (i / R) * Math.PI, row = [];
    for (let j = 0; j < L; j++) {
      const th = (j / L) * Math.PI * 2, e = 1 + (hash01(at[0] * 7 + i, at[2] * 7 + j, salt) - 0.5) * 2 * bump * (i === 0 || i === R ? 0 : 1);
      const lx = Math.sin(phi) * Math.cos(th) * r[0] * e, lz = Math.sin(phi) * Math.sin(th) * r[2] * e;
      const ly = Math.max(Math.cos(phi) * r[1] * (i === 0 ? 1 : e), -r[1] * cut);
      const t = (ly / r[1] + 1) / 2, base = o.bandHex && (i % 2 === 1) ? o.bandHex : hex;
      const k = (0.76 + 0.34 * t) * (0.96 + hash01(j, i + at[0] * 3, salt + 5) * 0.08);
      row.push({ p: [at[0] + lx * ca - lz * sa, at[1] + ly, at[2] + lx * sa + lz * ca], c: rgb(base, k) });
    }
    grid.push(row);
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < L; j++) {
    const a = grid[i][j], b = grid[i][(j + 1) % L], c = grid[i + 1][j], d = grid[i + 1][(j + 1) % L];
    if (i === 0) { tri(s, a.p, c.p, d.p, [a.c, c.c, d.c], at); continue; }
    if (i === R - 1) { if (cut >= 1) tri(s, a.p, c.p, b.p, [a.c, c.c, b.c], at); continue; } // a flattened-in base is never seen
    tri(s, a.p, c.p, b.p, [a.c, c.c, b.c], at); tri(s, b.p, c.p, d.p, [b.c, c.c, d.c], at);
  }
}

/** A stone on the ground at (x, z): a flattened lump sunk a third into the paving. @param {Sink} s @param {number} x @param {number} z @param {number} rad @param {number} i @param {boolean} full */
function stone(s, x, z, rad, i, full) {
  const hex = STONE[Math.floor(hash01(x, z, 31 + i) * STONE.length)], ry = rad * (0.55 + hash01(z, x, 32 + i) * 0.2);
  lump(s, [x, FLOOR + ry * 0.45, z], [rad * (1 + hash01(x, i, 33) * 0.25), ry, rad * 0.85], hash01(x, z, 34 + i) * 6.283, hex, 35 + i, { L: full ? 10 : 6, R: full ? 5 : 3, bump: 0.13, cut: 0.62 });
}

/** A dry-country snail's shell: a squat spiral, cream with brown bands, resting on the paving (a quarter sunk). @param {Sink} s @param {number} x @param {number} z @param {number} i */
function shell(s, x, z, i) {
  const r = 0.028 + hash01(x, z, 41 + i) * 0.01;
  lump(s, [x, FLOOR + r * 0.55, z], [r, r * 0.82, r], hash01(z, x, 42 + i) * 6.283, SHELL, 43 + i, { L: 6, R: 3, bump: 0.05, cut: 0.7, bandHex: BAND });
}

/** Blown sand lying in a low tongue from (x, z) out along (dx, dz): a ragged oval, highest by the jar's mouth, level with the flags at its edge. @param {Sink} s @param {number} x @param {number} z @param {number} dx @param {number} dz @param {number} len @param {number} wide @param {number} high @param {number} hex */
function sand(s, x, z, dx, dz, len, wide, high, hex) {
  const px = -dz, pz = dx, N = 10, cx = x + dx * len * 0.5, cz = z + dz * len * 0.5, ring = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, e = 0.85 + hash01(x * 5 + i, z, 51) * 0.3, u = Math.cos(a) * len * 0.5 * e, v = Math.sin(a) * wide * e;
    ring.push([cx + dx * u + px * v, FLOOR + 0.004, cz + dz * u + pz * v]);
  }
  const top = [x + dx * len * 0.22, FLOOR + high, z + dz * len * 0.22], edge = rgb(hex, 0.97), crest = rgb(hex, 1.08);
  for (let i = 0; i < N; i++) tri(s, top, ring[i], ring[(i + 1) % N], [crest, edge, edge], [top[0], 5, top[2]]);
}
/** A toppled water jar lying on its side along (dx, dz), its mouth toward +(dx, dz): a lathe of five bands about a horizontal axis (round, so it reads round), the dark mouth open, resting on its belly and its rim.
 * @param {Sink} s @param {number} x @param {number} z @param {number} dx @param {number} dz @param {number} h jar length @param {number} seg */
function jar(s, x, z, dx, dz, h, seg) {
  const prof = [[0.5, 0], [0.92, 0.3], [1, 0.52], [0.7, 0.82], [0.46, 0.96], [0.56, 1]], R = 0.2 * h / 0.55, tilt = -0.1; // [radius in jar units, along the axis]; the mouth end sits lower (a rim is narrower than a belly)
  const ct = Math.cos(tilt), st = Math.sin(tilt), px = -dz, pz = dx;
  /** @type {number[][][]} */ const rings = [];
  /** @param {number} u along @param {number} v up @param {number} w across */
  const at = (u, v, w) => { const uu = u * ct - v * st, vv = u * st + v * ct; return [x + dx * uu + px * w, vv, z + dz * uu + pz * w]; };
  let lo = 9;
  for (const [pr, pa] of prof) {
    const ring = [];
    for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, p = at((pa - 0.5) * h, Math.sin(a) * pr * R, Math.cos(a) * pr * R); lo = Math.min(lo, p[1]); ring.push(p); }
    rings.push(ring);
  }
  const lift = FLOOR - 0.004 - lo; // the lowest point just into the flags
  for (const ring of rings) for (const p of ring) p[1] += lift;
  const from = (/** @type {number} */ k) => { const r = rings[k]; return [r.reduce((m, p) => m + p[0], 0) / seg, r.reduce((m, p) => m + p[1], 0) / seg, r.reduce((m, p) => m + p[2], 0) / seg]; };
  for (let j = 0; j < prof.length - 1; j++) {
    const ax = from(j), bx = from(j + 1), cen = [(ax[0] + bx[0]) / 2, (ax[1] + bx[1]) / 2, (ax[2] + bx[2]) / 2];
    for (let i = 0; i < seg; i++) {
      const a = rings[j][i], b = rings[j][(i + 1) % seg], c = rings[j + 1][i], d = rings[j + 1][(i + 1) % seg];
      const up = (/** @type {number[]} */ p) => Math.max(0, Math.min(1, (p[1] - FLOOR) / (2 * R * 1.05))); // brightness grows with height: the top of the belly catches the sun, the underside is shaded (one factor for r, g, b)
      const k = (/** @type {number[]} */ p, /** @type {number} */ jj) => rgb(TERRA, (0.72 + 0.4 * up(p)) * (0.9 + 0.05 * jj) * (1 - 0.05 * (i % 2)));
      tri(s, a, c, b, [k(a, j), k(c, j + 1), k(b, j)], cen); tri(s, b, c, d, [k(b, j), k(c, j + 1), k(d, j + 1)], cen);
    }
  }
  const mouthC = from(prof.length - 1), dark = rgb(DARK, 1), lipK = rgb(TERRA, 0.9), r5 = rings[prof.length - 1];
  for (let i = 0; i < seg; i++) { // the open mouth: a dark throat fanned from a point just inside
    const inner = [mouthC[0] - dx * 0.06, mouthC[1], mouthC[2] - dz * 0.06];
    tri(s, inner, r5[i], r5[(i + 1) % seg], [dark, lipK, lipK], [mouthC[0] - dx * 2, mouthC[1], mouthC[2] - dz * 2]);
  }
  const base = rings[0], bc = from(0), bk = rgb(TERRA, 0.7);
  for (let i = 0; i < seg; i++) tri(s, bc, base[i], base[(i + 1) % seg], [bk, bk, bk], [bc[0] + dx * 2, bc[1], bc[2] + dz * 2]);
  return { mouth: [mouthC[0], mouthC[2]] };
}

/** A mill wheel (a round stone with a hole) stood on edge, leaning against a lane wall (`side` -1 west, 1 east): its back on the wall, its foot in the paving, a dark hole and a worn rim.
 * @param {Sink} s @param {number} side @param {number} z @param {number} rad @param {number} n */
function wheel(s, side, z, rad, n) {
  const a = 0.22, t = 0.13, sa = Math.sin(a), ca = Math.cos(a), wallX = side * 2.86; // lean angle, thickness
  const up = [side * sa, ca, 0], nrm = [-side * ca, sa, 0]; // up the face, out of the face (toward the lane and the sky)
  const B = [wallX - side * (2 * rad * sa + t * ca * 0.5 + 0.005), FLOOR - 0.012, z]; // the foot's contact; the face's top back edge meets the wall
  const C = [B[0] + up[0] * rad, B[1] + up[1] * rad, B[2]];
  const ring = (/** @type {number} */ rr, /** @type {number} */ off, /** @type {number} */ i) => { const th = (i / n) * Math.PI * 2; return [C[0] + up[0] * Math.cos(th) * rr + nrm[0] * off, C[1] + up[1] * Math.cos(th) * rr + nrm[1] * off, C[2] + Math.sin(th) * rr]; };
  const hole = 0.075, from = [C[0] - nrm[0] * 3, C[1] - nrm[1] * 3, C[2]];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, kk = rgb(MILL, 1.02 - 0.05 * (i % 2)), kd = rgb(MILL, 0.9 - 0.05 * (i % 2)), ko = rgb(MILL, 0.78), hk = rgb(DARK, 1);
    const o0 = ring(rad, t / 2, i), o1 = ring(rad, t / 2, j), h0 = ring(hole, t / 2, i), h1 = ring(hole, t / 2, j);
    tri(s, o0, o1, h1, [kk, kk, kd], from); tri(s, o0, h1, h0, [kk, kd, kd], from); // the face
    const b0 = ring(rad, -t / 2, i), b1 = ring(rad, -t / 2, j), cen = [C[0] + (o0[0] + o1[0]) / 2 - C[0] - nrm[0] * t / 2 * 0, C[1], C[2]];
    tri(s, o0, b0, b1, [kk, ko, ko], [C[0] - up[0] * 0, C[1], C[2]]); tri(s, o0, b1, o1, [kk, ko, kk], [C[0], C[1], C[2]]); void cen; // the rim
    const dk = [C[0] - nrm[0] * t * 0.2, C[1], C[2]];
    tri(s, h0, h1, dk, [hk, hk, hk], from); // the hole
  }
  return { top: [C[0] + up[0] * rad, C[1] + up[1] * rad, z] };
}

/** A half-sunk heap of blown sand under the grass: a low mound with a ragged outline. @param {Sink} s @param {number} x @param {number} z @param {number} rad */
function mound(s, x, z, rad) {
  const N = 9, top = [x, FLOOR + 0.05, z], dust = 0xb59a6c, ring = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, rr = rad * (0.75 + hash01(x * 3 + i, z, 61) * 0.5); ring.push([x + Math.cos(a) * rr, FLOOR + 0.006, z + Math.sin(a) * rr * 0.8]); }
  for (let i = 0; i < N; i++) tri(s, top, ring[i], ring[(i + 1) % N], [rgb(dust, 1.04), rgb(dust, 0.96), rgb(dust, 0.96)], [x, 5, z]);
}

/** A ripe orange fallen from the tree, round, resting on the paving. @param {Sink} s @param {number} x @param {number} z @param {number} i */
function orange(s, x, z, i) {
  const r = 0.066 + hash01(x, z, 71 + i) * 0.01;
  lump(s, [x, FLOOR + r * 0.9, z], [r, r * 0.94, r], hash01(z, x, 72 + i) * 6.283, ORANGE, 73 + i, { L: 8, R: 4, bump: 0.03 });
}

/** An orange split in half, the cut face turned up and a little toward the lane: a rind dome, a pale pith ring and eight flesh segments. @param {Sink} s @param {number} x @param {number} z */
function splitOrange(s, x, z) {
  const r = 0.07, y = FLOOR + 0.002, N = 8, ring = [], cen = [x, y + 0.012, z], rind = rgb(ORANGE, 0.95), pith = rgb(PITH, 1), flesh = rgb(FLESH, 1.05), flesh2 = rgb(FLESH, 0.93);
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; ring.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); }
  const dome = [x, y + r * 0.9, z], inner = ring.map((p) => [x + (p[0] - x) * 0.82, y + 0.006, z + (p[2] - z) * 0.82]);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    tri(s, dome, ring[i], ring[j], [rgb(ORANGE, 1.1), rind, rind], [x, y - 1, z]); // the rind
    tri(s, cen, inner[i], inner[j], [flesh, i % 2 ? flesh : flesh2, i % 2 ? flesh2 : flesh], [x, 9, z]); // a segment
  }
  void pith;
}

// ---- where everything stands ------------------------------------------------------------------------------------------------------------
/** The three corners: where each lies and what it holds (x, z). The jar and the wheel stand against the lane's walls (inside the wall's own colliders), the oranges lie under the first courtyard tree. */
export const CORNERS = Object.freeze({
  jar: Object.freeze({ x: -2.88, z: 17.0, dx: 0, dz: 1, side: -1 }), // west wall, a few paces in from the gate: its mouth toward the gate, the cat's way in
  wheel: Object.freeze({ side: 1, z: 15.4 }), // east wall, ahead and across
  fruit: Object.freeze({ x: 3.95, z: -12.85 }), // the courtyard's first orange tree (the one by the lane's mouth), on its lane side
});
/** The kit grass: two tight drifts at the wall foot, each in the lee of its big thing (x, z). */
export function grassSpots() {
  const j = CORNERS.jar, w = CORNERS.wheel;
  return [{ x: j.x - 0.02, z: j.z - 0.78 }, { x: j.x + 0.14, z: j.z - 0.95 }, { x: j.x - 0.05, z: j.z - 1.1 }, { x: w.side * 2.78, z: w.z + 0.82 }, { x: w.side * 2.7, z: w.z + 1.0 }, { x: w.side * 2.8, z: w.z + 1.18 }];
}
/** The small things on the ground, as [x, z] (the tests ask these of the paths and the colliders). */
export function groundSpots(/** @type {'high' | 'low' | 'lite'} */ rung = 'high') {
  /** @type {number[][]} */ const out = [];
  buildCorners(rung).spots.forEach((p) => out.push(p));
  return out;
}

/** Every solid piece for a rung as flat `{ pos, col }` arrays, with where each small piece lies. 'lite' gives none. Pure and deterministic.
 * @param {'high' | 'low' | 'lite'} rung */
export function buildCorners(rung) {
  /** @type {Sink} */ const s = { pos: [], col: [] };
  /** @type {number[][]} */ const spots = [];
  if (rung === 'lite') return { pos: s.pos, col: s.col, tris: 0, spots };
  const full = rung === 'high', J = CORNERS.jar, W = CORNERS.wheel, F = CORNERS.fruit;
  // corner 1: the toppled jar, its spilled sand, rubble behind it, the heap under the grass, shells
  const m = jar(s, J.x, J.z, J.dx, J.dz, 0.95, full ? 12 : 8);
  sand(s, m.mouth[0] - 0.02, m.mouth[1] + 0.03, 0.3, 0.95, 0.85, 0.4, 0.1, SAND);
  mound(s, J.x + 0.02, J.z - 0.95, 0.5);
  stone(s, J.x + 0.22, J.z - 0.8, 0.2, 1, full); spots.push([J.x + 0.22, J.z - 0.8]);
  if (full) { stone(s, J.x + 0.2, J.z - 1.45, 0.16, 2, full); spots.push([J.x + 0.2, J.z - 1.45]); }
  for (let i = 0; i < (full ? 3 : 1); i++) { const p = [J.x + 0.18 + i * 0.04, J.z + 0.75 - i * 0.2 + (i === 2 ? 0.7 : 0)]; shell(s, p[0], p[1], i); spots.push(p); }
  // corner 2: the mill wheel against the east wall, its lee of grass, a stone, shells
  wheel(s, W.side, W.z, 0.5, full ? 16 : 8);
  mound(s, W.side * 2.78, W.z + 1.0, 0.45);
  stone(s, W.side * 2.76, W.z - 0.85, 0.17, 3, full); spots.push([W.side * 2.76, W.z - 0.85]);
  for (let i = 0; i < (full ? 3 : 1); i++) { const p = [W.side * (2.57 + i * 0.05), W.z + 0.62 + i * 0.12]; shell(s, p[0], p[1], 5 + i); spots.push(p); }
  // corner 3: the fallen fruit under the courtyard tree: a heap where the heavy branch let go, a few rolled on
  const pile = [[0, 0], [0.15, 0.06], [-0.08, 0.14], [0.07, -0.13], [-0.14, -0.05], [0.25, -0.1], [0.03, 0.28], [-0.22, 0.2], [0.36, 0.14]], rolled = [[0.62, 0.3], [-0.55, 0.42], [0.9, -0.3]];
  pile.slice(0, full ? 9 : 4).forEach(([dx, dz], i) => { orange(s, F.x + dx, F.z + dz, i); spots.push([F.x + dx, F.z + dz]); });
  if (full) rolled.forEach(([dx, dz], i) => { orange(s, F.x + dx, F.z + dz, 20 + i); spots.push([F.x + dx, F.z + dz]); });
  splitOrange(s, F.x - 0.42, F.z - 0.22); spots.push([F.x - 0.42, F.z - 0.22]);
  void P;
  return { pos: s.pos, col: s.col, tris: s.pos.length / 9, spots };
}

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | string | null | undefined} Tier */
/** The rung a tier asks for. @param {Tier} tier @returns {'high' | 'low' | 'lite'} */
export function cornersRung(tier) {
  if (tier && typeof tier === 'object' && (tier.bare || (tier.rung ?? 0) >= 7)) return 'lite';
  return /** @type {'high' | 'low' | 'lite'} */ (groundRung(tier));
}

/** Wraps a built life with the corners: one merged mesh and one kit grass call, both put in the life's group. Returns it unchanged on LITE. Adds `corners` ({ info }) for the pictures and the tests.
 * @param {ReturnType<typeof import('./souklife.js').createSoukLife>} life @param {{ scene?: THREE.Scene, tier?: Tier, reducedMotion?: boolean } | undefined} ctx */
export function addSoukCorners(life, ctx) {
  const rung = cornersRung(ctx?.tier);
  if (rung === 'lite') return life;
  const g = buildCorners(rung);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(g.pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(g.col), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((g.pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, emissive: 0x4a382a }); // the place's own warm glow of bounce light
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'souk:corners';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const grass = makeGrassClump({ placements: grassSpots(), blade: STRAW, dry: 0.8, seed: 5, tier: rung, reducedMotion: !!ctx?.reducedMotion });
  grass.object.name = 'souk:corners:grass';
  life.group.add(mesh, grass.object);
  let T = 0, done = false;
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (!ctx?.reducedMotion) { T += Math.min(dt, 0.1); grass.update(T, cat); }
    },
    corners: { rung, info: Object.freeze({ triangles: g.tris + grass.stats.count * grass.stats.trianglesEach, solidTriangles: g.tris, grassTufts: grass.stats.count, drawCalls: 1 + grass.stats.draws }) },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh, grass.object);
      geo.dispose(); mat.dispose(); grass.dispose();
    },
  };
}
