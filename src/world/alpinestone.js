// ALPINE VILLAGE, beauty pass "rock and bark": the TEXTURE of what stands there. Real flat shapes laid a finger's width over the existing walls, roofs and rocks, painted by vertex colour into ONE mesh (one draw call):
// the rock wall's strata (bands, ledges with shadow, cracks, lichen, moss at the foot), the chalets' and the dairy's weathering (damp grime at the base, mottled plaster, hairline cracks, plank seams and silvered boards,
// shingle courses with moss and pale patches, mortared plinth blocks), and moss and lichen laid on the boulders' own faces. Nothing here is a collider, a light or a clock: it is still, so reduced motion is already a pleasant still frame.
// Seeded only (hash01 of the piece's place). LOW keeps every other piece (about half the triangles); LITE (no shadows) draws none. The world's own files do not change.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './alpineplan.js';
import { gy } from './alpinekit.js';

/** @typedef {number[]} V3 */
/** @typedef {{ o: V3, u: V3, v: V3, n: V3, w: number }} Face a plane: point = o + u*a + v*b (+ n*off); `w` is its width along u */

const ROCK = [0x7d7466, 0x8c8272, 0x6f665a]; // alpinestageb.js's wall colours (not exported there)
const MOSS = 0x6c7a40, MOSS_DARK = 0x4d5a34, LICHEN = [0xb3a64e, 0xc2893a, 0xa9b59a];
const PLASTER = 0xeadcc0, TIMBER = 0x8a6242, ROOFS = [0x7a4a34, 0x5e4636, 0x6d4b38];

/** Low tier: every other piece is dropped. */
export const stoneRung = (/** @type {{ shadows?: boolean, name?: string, rung?: number } | null | undefined} */ tier) => (tier && tier.shadows === false ? 'lite' : tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3) ? 'low' : 'high');

/** The accumulator: flat-shaded triangles into plain arrays, oriented by an outward hint. */
export function makeAcc(/** @type {boolean} */ low) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const col = [];
  const c = new THREE.Color();
  let unit = 0;
  const api = {
    /** True when the next piece is drawn (LOW drops every other one). */
    keep() { return !(low && unit++ % 2); },
    tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {number} */ hex, /** @type {V3} */ hint, tone = 0) {
      let nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9) return;
      nx /= len; ny /= len; nz /= len;
      if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = d; d = t; nx = -nx; ny = -ny; nz = -nz; }
      c.setHex(hex);
      if (tone) c.offsetHSL(0, 0, tone);
      for (const p of [a, b, d]) { pos.push(p[0], p[1], p[2]); nor.push(nx, ny, nz); col.push(c.r, c.g, c.b); }
    },
    quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {V3} */ e, /** @type {number} */ hex, /** @type {V3} */ hint, tone = 0) { api.tri(a, b, d, hex, hint, tone); api.tri(a, d, e, hex, hint, tone); },
    triangles: () => pos.length / 9,
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      return g;
    },
  };
  return api;
}

/** @typedef {ReturnType<typeof makeAcc>} Acc */

const at = (/** @type {Face} */ f, /** @type {number} */ a, /** @type {number} */ b, off = 0) => [f.o[0] + f.u[0] * a + f.v[0] * b + f.n[0] * off, f.o[1] + f.u[1] * a + f.v[1] * b + f.n[1] * off, f.o[2] + f.u[2] * a + f.v[2] * b + f.n[2] * off];
/** A rectangle on a face: a in [a0, a1] along u, b in [b0, b1] along v, `off` metres out. */
function rect(/** @type {Acc} */ acc, /** @type {Face} */ f, /** @type {number} */ hex, /** @type {number} */ a0, /** @type {number} */ b0, /** @type {number} */ a1, /** @type {number} */ b1, /** @type {number} */ off, tone = 0) {
  acc.quad(at(f, a0, b0, off), at(f, a1, b0, off), at(f, a1, b1, off), at(f, a0, b1, off), hex, f.n, tone);
}
/** A ragged round patch (moss, lichen, a stain): a fan of k triangles with a seeded rim. */
function patch(/** @type {Acc} */ acc, /** @type {Face} */ f, /** @type {number} */ hex, /** @type {number} */ ca, /** @type {number} */ cb, /** @type {number} */ ra, /** @type {number} */ rb, /** @type {number} */ off, /** @type {number} */ seed, k = 6, tone = 0) {
  if (!acc.keep()) return;
  const mid = at(f, ca, cb, off), ring = [];
  for (let i = 0; i < k; i++) {
    const ang = ((i + 0.5 * hash01(seed, i, 3)) / k) * Math.PI * 2, rr = 0.6 + 0.6 * hash01(seed, i, 7);
    ring.push(at(f, ca + Math.cos(ang) * ra * rr, cb + Math.sin(ang) * rb * rr, off));
  }
  for (let i = 0; i < k; i++) acc.tri(mid, ring[i], ring[(i + 1) % k], hex, f.n, tone);
}
/** A thin line on a face from (a0, b0) to (a1, b1), `t` wide. */
function line(/** @type {Acc} */ acc, /** @type {Face} */ f, /** @type {number} */ hex, /** @type {number} */ a0, /** @type {number} */ b0, /** @type {number} */ a1, /** @type {number} */ b1, /** @type {number} */ t, /** @type {number} */ off, tone = 0) {
  const da = a1 - a0, db = b1 - b0, l = Math.hypot(da, db) || 1, pa = (-db / l) * (t / 2), pb = (da / l) * (t / 2);
  acc.quad(at(f, a0 - pa, b0 - pb, off), at(f, a1 - pa, b1 - pb, off), at(f, a1 + pa, b1 + pb, off), at(f, a0 + pa, b0 + pb, off), hex, f.n, tone);
}
/** A hairline crack: a zigzag of `n` short lines from (a, b), wandering by `dir` (-1 left, 1 right) and always down or up by `step`. */
function crack(/** @type {Acc} */ acc, /** @type {Face} */ f, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n, /** @type {number} */ step, /** @type {number} */ seed, /** @type {number} */ hex, t = 0.025, off = 0.03) {
  if (!acc.keep()) return;
  let ca = a, cb = b;
  for (let i = 0; i < n; i++) {
    const na = ca + (hash01(seed, i, 11) - 0.5) * step * 0.9, nb = cb + step * (0.7 + 0.5 * hash01(seed, i, 13));
    line(acc, f, hex, ca, cb, na, nb, t * (1 - i / (n + 1)), off);
    ca = na; cb = nb;
  }
}

const south = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hw, /** @type {number} */ hd) => /** @type {Face} */ ({ o: [x - hw, 0, z + hd], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], w: 2 * hw });
const east = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hw, /** @type {number} */ hd) => /** @type {Face} */ ({ o: [x + hw, 0, z + hd], u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0], w: 2 * hd });
const west = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hw, /** @type {number} */ hd) => /** @type {Face} */ ({ o: [x - hw, 0, z - hd], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], w: 2 * hd });

// ---- the rock wall ---------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The north wall's south face: horizontal strata of lighter and darker rock, ledges that throw a shadow, cracks, lichen, and moss in the damp at the foot. */
export function weatherWall(/** @type {Acc} */ acc) {
  const W = P.ROCK_WALL, step = 4;
  for (let x = W.minX; x < W.maxX; x += step) {
    const j = hash01(x, 1, 21), top = W.h + 0.5 * j, g0 = gy(x, W.z);
    const f = /** @type {Face} */ ({ o: [0, 0, W.z], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], w: 0 });
    const xa = x + 0.1, xb = x + step - 0.1;
    const lay = (/** @type {number} */ k, /** @type {number} */ xx) => (k === 3 ? top - 0.08 : k * 0.95 + 0.06 + 0.2 * Math.sin(xx * 0.31 + k * 2.1)); // strata run on across the blocks: the same wavy layer lines for every block
    for (let k = 0; k < 3; k++) { // three layers of rock (limestone, a darker seam, a pale one), each its own tone, continuous along the whole wall
      if (!acc.keep()) continue;
      const p = (/** @type {number} */ xx, /** @type {number} */ kk) => [xx, g0 + Math.min(lay(kk, xx), top - 0.08), W.z + 0.03];
      acc.quad(p(x, k), p(x + step, k), p(x + step, k + 1), p(x, k + 1), ROCK[k], [0, 0, 1], [0.02, -0.07, 0.05][k] + (hash01(x, k, 23) - 0.5) * 0.04);
    }
    for (let k = 0; k < 2; k++) { // ledges: a slab standing out with a lit top, a front, two ends and a dark shadow under it
      if (k === 0 ? hash01(x, 3, 24) < 0.4 : j < 0.8) continue;
      if (!acc.keep()) continue;
      const y0 = g0 + 0.8 + k * 1.1 + hash01(x, k, 24) * 0.5, len = 1.4 + hash01(x, k, 25) * 1.8, a0 = xa + hash01(x, k, 26) * (step - len - 0.2), a1 = a0 + len, d = 0.16 + 0.14 * hash01(x, k, 27), t = 0.14 + 0.1 * hash01(x, k, 28), hex = ROCK[(k + 1) % 3];
      const s = (/** @type {number} */ a, /** @type {number} */ y, /** @type {number} */ dz) => [a, y, W.z + dz];
      acc.quad(s(a0, y0, d), s(a1, y0, d), s(a1, y0 + t, d), s(a0, y0 + t, d), hex, [0, 0, 1], 0.03);
      acc.quad(s(a0, y0 + t, d), s(a1, y0 + t, d), s(a1, y0 + t, 0.02), s(a0, y0 + t, 0.02), hex, [0, 1, 0], 0.12);
      acc.quad(s(a0, y0, 0.02), s(a0, y0, d), s(a0, y0 + t, d), s(a0, y0 + t, 0.02), hex, [-1, 0, 0], -0.06);
      acc.quad(s(a1, y0, d), s(a1, y0, 0.02), s(a1, y0 + t, 0.02), s(a1, y0 + t, d), hex, [1, 0, 0], -0.06);
      rect(acc, f, 0x4a4338, a0 + 0.1, y0 - 0.1, a1 - 0.1, y0, 0.032, 0); // the shadow it throws on the face below
      if (hash01(x, k, 29) > 0.5) patch(acc, f, MOSS, (a0 + a1) / 2, y0 + t + 0.02, 0.4, 0.04, 0.2, x + k * 5, 4); // moss in the damp lip of a ledge
    }
    if (j > 0.3) crack(acc, f, x + 0.5 + hash01(x, 5, 30) * 3, g0 + top - 0.2, 3, -0.6, x, 0x2c2822, 0.07, 0.035);
    for (let k = 0; k < 1; k++) patch(acc, f, LICHEN[Math.floor(hash01(x, k, 31) * 3)], x + 0.4 + hash01(x, k, 32) * 3.2, g0 + 0.8 + hash01(x, k, 33) * 1.8, 0.28 + 0.2 * hash01(x, k, 34), 0.22, 0.036, x + k, 5);
    patch(acc, f, MOSS_DARK, x + 0.5 + hash01(x, 7, 35) * 3, g0 + 0.15, 0.7 + 0.5 * hash01(x, 8, 35), 0.3, 0.038, x + 3, 5); // moss in the damp foot
  }
}

// ---- boulders --------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** Lays moss on the up-turned faces of a boulder and lichen on its side faces, as slightly shrunk copies of the boulder's own triangles (so they sit exactly on it). The blob is rebuilt with the same numbers as the stage's. */
export function weatherRock(/** @type {Acc} */ acc, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, /** @type {{ detail: number, squash: number }} */ o) {
  const g = K.blob(x, y, z, r, salt, o), p = g.attributes.position;
  for (let i = 0; i + 2 < p.count; i += 3) {
    const v = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]);
    const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cy = (v[0][1] + v[1][1] + v[2][1]) / 3, cz = (v[0][2] + v[1][2] + v[2][2]) / 3;
    const h = hash01(cx, cz, salt + 3);
    let hex = 0, shrink = 0.8;
    if (ny > 0.6 && h < 0.34) { hex = h < 0.17 ? MOSS : MOSS_DARK; shrink = 0.9; }
    else if (ny > 0.0 && ny <= 0.6 && h < 0.1) { hex = LICHEN[Math.floor(hash01(cx, cz, salt) * 3)]; shrink = 0.6; }
    else if (ny <= 0.6 && cy < y + r * 0.1 && h < 0.25) hex = MOSS_DARK; // the damp foot
    if (!hex || cz < P.ROCK_WALL.z + 0.3 || !acc.keep()) continue; // (a face inside the wall is never seen)
    const off = 0.014 + 0.01 * r, q = v.map((a) => [cx + (a[0] - cx) * shrink + nx * off, cy + (a[1] - cy) * shrink + ny * off, cz + (a[2] - cz) * shrink + nz * off]);
    acc.tri(q[0], q[1], q[2], hex, [nx, ny, nz]);
  }
  g.dispose();
}

// ---- houses ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, z: number, bw: number, bd: number, floor: number, low: number, plasterH: number, timberH: number, pl: number, roof: { w: number, d: number, h: number, y0: number, hex: number } }} House */

/** The plinth: mortared blocks, each a little its own tone, with moss on its top edge. */
function plinth(/** @type {Acc} */ acc, /** @type {House} */ s) {
  for (const f of [south(s.x, s.z, s.bw / 2 + s.pl, s.bd / 2 + s.pl), east(s.x, s.z, s.bw / 2 + s.pl, s.bd / 2 + s.pl), west(s.x, s.z, s.bw / 2 + s.pl, s.bd / 2 + s.pl)]) {
    const top = s.floor + 0.1, n = Math.max(3, Math.round(f.w / 1.7)), bh = 0.5;
    for (let r = 0; r < 1; r++) {
      const y0 = top - 0.04 - (r + 1) * bh, off = (r % 2) * 0.5 / n;
      for (let k = 0; k < n; k++) {
        if (!acc.keep()) continue;
        const a0 = ((k + off) / n) * f.w + 0.05, a1 = ((k + 1 + off) / n) * f.w - 0.05;
        if (a1 > f.w || y0 < s.low) continue;
        rect(acc, f, 0xc9bda6, a0, Math.max(y0, s.low + 0.02), a1, y0 + bh - 0.05, 0.02, (hash01(s.x + k, s.z + r, f.n[0] + 41) - 0.5) * 0.16);
      }
    }
    if (f.n[2]) patch(acc, f, MOSS_DARK, 0.8 + hash01(s.x, s.z, 42 + f.n[0]) * (f.w - 1.6), top - 0.35, 0.4, 0.12, 0.03, s.x + f.n[2], 4);
  }
}

/** The plaster: a damp, dirty band at the foot, mottled patches, and hairline cracks. */
function plaster(/** @type {Acc} */ acc, /** @type {House} */ s) {
  const hw = s.bw / 2, hd = s.bd / 2;
  for (const f of [south(s.x, s.z, hw, hd), east(s.x, s.z, hw, hd), west(s.x, s.z, hw, hd)]) {
    const seg = 4, y0 = s.floor;
    for (let k = 0; k < seg; k++) { // the splash band: ragged on top
      if (!acc.keep()) continue;
      const a0 = (k / seg) * f.w, a1 = ((k + 1) / seg) * f.w, h0 = 0.18 + 0.3 * hash01(s.x + k, s.z, f.n[0] + 50), h1 = 0.18 + 0.3 * hash01(s.x + k + 1, s.z, f.n[0] + 50);
      acc.quad(at(f, a0, y0, 0.02), at(f, a1, y0, 0.02), at(f, a1, y0 + h1, 0.02), at(f, a0, y0 + h0, 0.02), 0x9c9078, f.n);
    }
    for (let k = 0; k < 1; k++) patch(acc, f, PLASTER, (0.15 + 0.7 * hash01(s.x, s.z + k, f.n[0] + 52)) * f.w, y0 + 0.6 + hash01(s.x + k, s.z, f.n[0] + 53) * (s.plasterH - 1.2), 0.5 + 0.5 * hash01(s.x, k, f.n[0] + 54), 0.4, 0.015, s.x + k * 3, 5, hash01(s.x, k, f.n[0] + 55) > 0.5 ? 0.05 : -0.07);
  }
  const f = south(s.x, s.z, hw, hd);
  for (const sd of [-1, 1]) crack(acc, f, hw + sd * (2.0 + 0.45), s.floor + 1.5 + (sd > 0 ? 0 : 0.2), 3, 0.35, s.x + sd, 0x6b6050, 0.03, 0.022); // off the corner of a window
}

/** The upper floor's boards: seams, butt joints, boards a shade lighter, a silvered patch. */
function boards(/** @type {Acc} */ acc, /** @type {House} */ s) {
  if (!s.timberH) return;
  const hw = s.bw / 2 + 0.1, hd = s.bd / 2 + 0.1, y0 = s.floor + s.plasterH, rows = 6, bh = s.timberH / rows;
  for (const f of [south(s.x, s.z, hw, hd), east(s.x, s.z, hw, hd), west(s.x, s.z, hw, hd)]) {
    for (let r = 0; r < rows; r++) {
      if (r % 2 && acc.keep()) rect(acc, f, TIMBER, 0, y0 + r * bh, f.w, y0 + (r + 1) * bh, 0.015, 0.05 + 0.04 * hash01(s.x, r, f.n[0] + 60));
      if (r && acc.keep()) rect(acc, f, 0x33241a, 0, y0 + r * bh - 0.012, f.w, y0 + r * bh + 0.012, 0.025);
      const joint = (0.1 + 0.8 * hash01(s.x + r, s.z, f.n[0] + 61)) * f.w;
      if (r % 2 === 0 && acc.keep()) rect(acc, f, 0x33241a, joint - 0.012, y0 + r * bh, joint + 0.012, y0 + (r + 1) * bh, 0.026);
    }
    if (f.n[2]) patch(acc, f, 0xa59482, hash01(s.x, s.z, f.n[0] + 62) * f.w, y0 + s.timberH * 0.6, 0.7, 0.25, 0.03, s.x + 4, 5);
  }
}

/** One roof slope: courses of shingles (shadow seams and paler courses), ragged tabs along the eave, moss and silvered patches. */
function slope(/** @type {Acc} */ acc, /** @type {House} */ s, /** @type {number} */ side) {
  const R = s.roof, a = R.w / 2, L = Math.hypot(a, R.h), ux = (-side * a) / L, uy = R.h / L; // up the slope
  const f = /** @type {Face} */ ({ o: [s.x + side * a, R.y0, s.z - R.d / 2], u: [0, 0, 1], v: [ux, uy, 0], n: [(side * R.h) / L, a / L, 0], w: R.d });
  const courses = Math.round(L / 0.34);
  for (let k = 1; k < courses; k++) {
    const b = (k / courses) * L;
    if (k % 2 === 0 && acc.keep()) rect(acc, f, R.hex, 0.02, b, R.d - 0.02, b + L / courses, 0.016, 0.075);
  }
  const tabs = Math.round(R.d / 1.0);
  for (let k = 0; k < tabs; k++) if (acc.keep()) acc.tri(at(f, (k / tabs) * R.d, 0.02, 0.03), at(f, ((k + 1) / tabs) * R.d, 0.02, 0.03), at(f, ((k + 0.5) / tabs) * R.d, -0.0 + 0.3, 0.03), 0x1e150f, f.n);
  for (let k = 0; k < 2; k++) patch(acc, f, MOSS, (0.1 + 0.8 * hash01(s.x, s.z + k, 70 + side)) * R.d, 0.5 + hash01(s.x + k, s.z, 71 + side) * 1.6, 0.5 + 0.4 * hash01(s.z, k, 72), 0.3, 0.032, s.x + k + side, 5);
  patch(acc, f, 0xb4a690, (0.15 + 0.7 * hash01(s.x, s.z, 73 + side)) * R.d, 2.2 + hash01(s.z, s.x, 74) * 1.5, 0.8, 0.35, 0.034, s.z + side, 4);
}

function house(/** @type {Acc} */ acc, /** @type {House} */ s) {
  plinth(acc, s);
  plaster(acc, s);
  boards(acc, s);
  slope(acc, s, 1);
  slope(acc, s, -1);
}

/** The chalets' and the dairy's numbers, read from the plan exactly as alpinebuildings.js reads them. */
export function houses() {
  /** @type {House[]} */ const list = P.CHALETS.map((h, i) => {
    const bd = 5.0, floor = gy(h.x, h.z) + 0.3;
    return { x: h.x, z: h.z, bw: 6.4, bd, floor, low: gy(h.x, h.z + bd / 2) - 0.1, plasterH: 2.4, timberH: 1.5, pl: 0.15, roof: { w: 8.0, d: 6.0, h: 2.3, y0: floor + 3.7, hex: ROOFS[i % ROOFS.length] } };
  });
  const D = P.DAIRY, floor = gy(D.x, D.z) + 0.2;
  list.push({ x: D.x, z: D.z, bw: 5.0, bd: 3.4, floor, low: gy(D.x, D.z + 1.7) - 0.1, plasterH: 2.2, timberH: 0, pl: 0.2, roof: { w: 6.0, d: 4.4, h: 1.7, y0: floor + 2.2, hex: 0x6a5a4c } });
  return list;
}

/** Everything, into one accumulator. */
export function weatherAll(/** @type {Acc} */ acc) {
  weatherWall(acc);
  for (const s of houses()) house(acc, s);
  const W = P.ROCK_WALL;
  for (const r of P.slopeRocks()) weatherRock(acc, r.x, gy(r.x, r.z) + r.r * 0.25, r.z, r.r * 1.2, 61, { detail: 1, squash: 0.65 });
  for (let x = W.minX; x < W.maxX; x += 4) {
    const j = hash01(x, 1, 21);
    if (j > 0.35) weatherRock(acc, x + 2 + (j - 0.5) * 2, gy(x + 2, W.z) + 0.2, W.z + 0.1, 0.55 + j * 0.5, 31, { detail: 0, squash: 0.7 });
  }
}

/** Adds the stone pass to the world's life object (same object back): its dispose also takes the weathering away. */
export function withStone(/** @type {{ dispose: () => void }} */ life, /** @type {{ scene: THREE.Scene, tier?: Parameters<typeof stoneRung>[0] }} */ ctx) {
  const stone = createAlpineStone(ctx), done = life.dispose;
  life.dispose = () => { stone.dispose(); done.call(life); };
  return life;
}

/** The pass for the world's life(): one mesh (or none on LITE). Still, so `update` does nothing and reduced motion is the same picture. */
export function createAlpineStone(/** @type {{ scene: THREE.Scene, tier?: Parameters<typeof stoneRung>[0] }} */ ctx) {
  const rung = stoneRung(ctx.tier);
  if (rung === 'lite') return { update() {}, dispose() {}, triangles: 0, mesh: null };
  const acc = makeAcc(rung === 'low');
  weatherAll(acc);
  const geo = acc.geometry(), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'alpine:weather';
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  ctx.scene.add(mesh);
  return { update() {}, dispose() { ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); }, triangles: acc.triangles(), mesh };
}
