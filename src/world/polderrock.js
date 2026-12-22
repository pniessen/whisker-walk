// TULIP POLDER, ROCK AND BARK (beauty pass). The texture of what stands there, on the biggest things first: the bulb barn (brick courses that run the whole wall, a stone plinth of uneven blocks, light corner quoins,
// a ridged pantile roof, a brick gable with bargeboards), the windmill (a brick foot of courses with ragged plaster over it, a block plinth, rising damp, rain streaks under the windows, casings that join each window to its wall, a
// plank-lined gallery underside, a stone door frame) and the tree trunks (bark fissures and a moss side on the north, buttress roots on the willows). One merged geometry of flat-shaded, vertex-coloured faces put into the stage's own
// flat bucket (so no new draw call, no new light, no collider moves): every face sits a hand's width proud of what it dresses. No random number, no clock: hash01 of each piece's own place. Static (reduced motion changes nothing).
// Detail steps with the quality rung: full on high, about half on the low rungs (rung 3 and up), nothing on lite and bare (rung 5 and up).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './polderplan.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {import('./polderland.js').Kit} Kit */
/** @typedef {import('./polderland.js').Mats} Mats */

/** The detail step of a quality (a tier name or a resolved tier): 1 full, 2 about half, 0 none. */
export function rockDetail(/** @type {unknown} */ quality) {
  const q = /** @type {{ name?: string, rung?: number } | string | null | undefined} */ (quality);
  const rung = typeof q === 'object' && q ? (q.rung ?? (q.name === 'low' ? 3 : 0)) : q === 'low' ? 3 : 0;
  return rung >= 5 ? 0 : rung >= 3 ? 2 : 1;
}

export const C = (/** @type {number} */ hex, /** @type {number} */ l = 0, /** @type {number} */ h = 0) => new THREE.Color(hex).offsetHSL(h, 0, l);
export const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, t);

/** Flat-shaded triangles with a colour per face corner; the winding is turned to face the `out` hint. */
export class Soup {
  constructor() {
    /** @type {number[]} */ this.pos = [];
    /** @type {number[]} */ this.nrm = [];
    /** @type {number[]} */ this.col = [];
  }
  /** One triangle (a, b, c) with a colour at each corner, facing `out`. */
  tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {THREE.Color} */ ca, /** @type {THREE.Color} */ cb, /** @type {THREE.Color} */ cc, /** @type {V3} */ out) {
    let n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
    if (n.lengthSq() < 1e-12) return;
    if (n.x * out[0] + n.y * out[1] + n.z * out[2] < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; n = n.negate(); }
    n.normalize();
    for (const [p, k] of /** @type {[V3, THREE.Color][]} */ ([[a, ca], [b, cb], [c, cc]])) { this.pos.push(p[0], p[1], p[2]); this.nrm.push(n.x, n.y, n.z); this.col.push(k.r, k.g, k.b); }
  }
  /** A quad a-b (the bottom edge, colour c0) and d-c (the top edge, colour c1). */
  quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {THREE.Color} */ c0, /** @type {THREE.Color} */ c1, /** @type {V3} */ out) {
    this.tri(a, b, c, c0, c0, c1, out);
    this.tri(a, c, d, c0, c1, c1, out);
  }
  /** An axis-aligned block seen from outside only: its faces except those listed in `skip` ('-x', '+x', '-z', '+z'), each capped by a steep bevel that slopes back into the wall (no flat lid, so nothing shows from behind or above the wall). */
  block(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {THREE.Color} */ col, skip = '') {
    const lo = mix(col, C(0x000000), 0.18), hi = mix(col, C(0xffffff), 0.1), b = 0.075, up = 0.13;
    if (!skip.includes('-x')) { this.quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], lo, col, [-1, 0, 0]); this.quad([x0, y1, z1], [x0, y1, z0], [x0 + b, y1 + up, z0], [x0 + b, y1 + up, z1], col, hi, [-1, 1, 0]); }
    if (!skip.includes('+x')) { this.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], lo, col, [1, 0, 0]); this.quad([x1, y1, z0], [x1, y1, z1], [x1 - b, y1 + up, z1], [x1 - b, y1 + up, z0], col, hi, [1, 1, 0]); }
    if (!skip.includes('-z')) { this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], lo, col, [0, 0, -1]); this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1 + up, z0 + b], [x0, y1 + up, z0 + b], col, hi, [0, 1, -1]); }
    if (!skip.includes('+z')) { this.quad([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], lo, col, [0, 0, 1]); this.quad([x1, y1, z1], [x0, y1, z1], [x0, y1 + up, z1 - b], [x1, y1 + up, z1 - b], col, hi, [0, 1, 1]); }
  }
  /** A box geometry (any placement) as faces of one colour, darker underneath; the bottom is left out. */
  addBox(/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Color} */ col) {
    const g = geo.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      const out = /** @type {V3} */ ([n.getX(i), n.getY(i), n.getZ(i)]);
      if (out[1] < -0.5) continue;
      const c = out[1] > 0.5 ? mix(col, C(0xffffff), 0.1) : col;
      this.tri([p.getX(i), p.getY(i), p.getZ(i)], [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)], [p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)], c, c, c, out);
    }
    g.dispose();
    geo.dispose();
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
  get triangles() { return this.pos.length / 9; }
}

const BRICK = 0xa05642, STONE = 0x948e82, MOSS = 0x5d7a40, DAMP = 0x6a4a3a, PLASTER = 0xeae3d2;

/** The barn's faces: outward normal n, tangent t, length L along t, half depth h from the centre. */
function barnFaces() {
  const { w, d } = P.BARN;
  return [
    { id: 's', n: [0, 1], t: [1, 0], L: w, h: d / 2, shade: 0.2 },
    { id: 'n', n: [0, -1], t: [-1, 0], L: w, h: d / 2, shade: 1 },
    { id: 'e', n: [1, 0], t: [0, -1], L: d, h: w / 2, shade: 0.5 },
    { id: 'w', n: [-1, 0], t: [0, 1], L: d, h: w / 2, shade: 0.6 },
  ];
}

/** The bulb barn's brick walls, stone plinth, quoins, gables and roof. `k` is the detail step (1 full, 2 about half). */
function barnSkin(/** @type {Soup} */ S, /** @type {number} */ k) {
  const { x, z, w, d } = P.BARN, wall = 4.2, ridge = 7.4, plinthH = 0.75;
  for (const f of barnFaces()) {
    /** Where a point sits: s along the face, y up, `off` proud of the wall. @type {(s: number, y: number, off: number) => V3} */
    const at = (s, y, off) => [x + f.n[0] * (f.h + off) + f.t[0] * s, y, z + f.n[1] * (f.h + off) + f.t[1] * s];
    const out = /** @type {V3} */ ([f.n[0], 0, f.n[1]]);
    const door = f.id === 'w' ? 1.75 : 0; // the big door stands in the west wall
    // the brick courses: long strips that run the whole face, a tone and a weather to each stretch
    const rows = Math.round(9 / k), pitch = (wall - plinthH - 0.1) / rows;
    for (let j = 0; j < rows; j++) {
      const y0 = plinthH + 0.05 + j * pitch, y1 = y0 + pitch - 0.045;
      const cuts = [-f.L / 2]; // each course breaks in its own places, so no seam runs up the wall
      for (let c = -f.L / 2 + 1.1 + ((j * 1.9) % 4.2); c < f.L / 2 - 0.9; c += 4.2) cuts.push(c);
      cuts.push(f.L / 2);
      for (let q = 0; q + 1 < cuts.length; q++) {
        let s0 = cuts[q], s1 = cuts[q + 1];
        if (door && y0 < 3.2 && s0 < door && s1 > -door) { if (s0 < -door) { s1 = -door; } else if (s1 > door) { s0 = door; } else continue; }
        const jit = (hash01(q + j * 7, f.L, 301 + f.n[0] * 3 + f.n[1]) - 0.5) * 0.07;
        const low = 1 - j / rows; // the foot of the wall is damp and darker, the north side greener
        let base = C(j % 2 ? 0x9a5240 : BRICK, jit);
        base = mix(base, C(DAMP), Math.max(0, low - 0.55) * 1.1);
        base = mix(base, C(MOSS), Math.max(0, low - 0.7) * f.shade * hash01(q, j, 302) * 1.3);
        if (j === rows - 1) base = mix(base, C(0x3c2a22), 0.18); // under the eaves
        S.quad(at(s0, y0, 0.018), at(s1, y0, 0.018), at(s1, y1, 0.018), at(s0, y1, 0.018), mix(base, C(0x000000), 0.1), base, out);
      }
    }
    // two bands of brick that stand proud of the wall: a lit top, a shadowed face
    for (const y of [1.9, 3.1]) {
      const edge = (/** @type {number} */ a, /** @type {number} */ b) => {
        S.quad(at(a, y, 0.075), at(b, y, 0.075), at(b, y + 0.09, 0.075), at(a, y + 0.09, 0.075), C(0x8a4636), C(0xa65c46), out);
        S.quad(at(a, y + 0.09, 0.075), at(b, y + 0.09, 0.075), at(b, y + 0.21, 0.0), at(a, y + 0.21, 0.0), C(0xc27058), C(0xc27058), [f.n[0], 1.2, f.n[1]]); // a steep bevel back into the wall, never a flat lid
      };
      if (door && y < 3.2) { edge(-f.L / 2, -door); edge(door, f.L / 2); } else edge(-f.L / 2, f.L / 2);
    }
    // the plinth: two rows of uneven stone, jointed (dark mortar behind them), the top edge a little ragged, mossy on the north
    const a0 = -f.L / 2 + 1.1, a1 = f.L / 2 - 1.1; // the corners have their own stone blocks (below): a flat face out there would stand off the walls the colliders ring
    if (door) { S.quad(at(a0, 0, 0.07), at(-door, 0, 0.07), at(-door, plinthH, 0.07), at(a0, plinthH, 0.07), C(0x4f4a43), C(0x6a655c), out); S.quad(at(door, 0, 0.07), at(a1, 0, 0.07), at(a1, plinthH, 0.07), at(door, plinthH, 0.07), C(0x4f4a43), C(0x6a655c), out); } else S.quad(at(a0, 0, 0.07), at(a1, 0, 0.07), at(a1, plinthH, 0.07), at(a0, plinthH, 0.07), C(0x4f4a43), C(0x6a655c), out);
    for (let row = 0; row < (k === 1 ? 2 : 1); row++) {
      const ry0 = row * (plinthH / (k === 1 ? 2 : 1)), ry1 = ry0 + plinthH / (k === 1 ? 2 : 1) - 0.035;
      let s = a0 + (row ? 0.5 : 0);
      for (let i = 0; s < a1 - 0.2 && i < 40; i++) {
        const bw = (0.8 + hash01(i, row, 303 + f.n[0] * 2 + f.n[1]) * 0.7) * (k === 1 ? 1 : 1.6);
        const s0 = Math.max(s, a0), s1 = Math.min(s + bw - 0.045, a1);
        s += bw;
        if (door && s1 > -door && s0 < door) continue;
        if (s1 - s0 < 0.2) continue;
        const h1 = hash01(i, row, 304), h2 = hash01(i, row, 305);
        let col = C(STONE, (hash01(i, row, 306) - 0.5) * 0.12, (hash01(row, i, 307) - 0.5) * 0.02);
        col = mix(col, C(MOSS), Math.max(0, f.shade * hash01(i, row, 308) - 0.35) * (row ? 0.5 : 1.1));
        S.quad(at(s0, ry0, 0.075), at(s1, ry0, 0.075), at(s1, ry1 - h1 * 0.06, 0.075), at(s0, ry1 - h2 * 0.06, 0.075), mix(col, C(0x2a2620), 0.28), col, out);
      }
    }
    S.quad(at(a0, plinthH, 0.075), at(a1, plinthH, 0.075), at(a1, plinthH + 0.13, 0.0), at(a0, plinthH + 0.13, 0.0), C(0xb4ae9f), C(0xb4ae9f), [f.n[0], 1.2, f.n[1]]);
  }
  // the quoins: pale corner stones, long and short in turn, one box a course; every other corner stone on the low rungs
  const hw = w / 2, hd = d / 2;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    for (let i = 0; i < Math.round(4 / k); i++) {
      const y0 = plinthH + 0.05 + i * 0.85 * k, y1 = y0 + 0.78 * k, long = i % 2 === 0, lx = long ? 0.8 : 0.45, lz = long ? 0.5 : 0.8;
      const cx0 = sx > 0 ? x + hw - lx : x - hw - 0.075, cx1 = sx > 0 ? x + hw + 0.075 : x - hw + lx;
      const cz0 = sz > 0 ? z + hd - lz : z - hd - 0.075, cz1 = sz > 0 ? z + hd + 0.075 : z - hd + lz;
      S.block(cx0, cx1, y0, y1, cz0, cz1, C(0xc4b898, (hash01(i, sx * 3 + sz, 309) - 0.5) * 0.1), `${sx > 0 ? '-x' : '+x'}${sz > 0 ? '-z' : '+z'}`);
    }
  }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { // the plinth's corner stones: solid blocks that wrap the corner, a long one over a short one
    for (let r = 0; r < Math.round(2 / k); r++) {
      const y0 = (r * plinthH) / Math.round(2 / k), y1 = y0 + plinthH / Math.round(2 / k) - 0.035, lx = r ? 1.05 : 1.2, lz = r ? 1.2 : 1.05;
      const col = C(STONE, (hash01(r, sx * 3 + sz, 340) - 0.5) * 0.12);
      S.block(sx > 0 ? x + hw - lx : x - hw - 0.075, sx > 0 ? x + hw + 0.075 : x - hw + lx, y0, y1, sz > 0 ? z + hd - lz : z - hd - 0.075, sz > 0 ? z + hd + 0.075 : z - hd + lz, col, `${sx > 0 ? '-x' : '+x'}${sz > 0 ? '-z' : '+z'}`);
    }
  }
  // the brick gables over the dark roof ends, with white bargeboards and a loft round
  for (const e of [-1, 1]) {
    const gx = x + e * (w / 2 + 0.5 + 0.012), halfB = d / 2 + 0.6, hh = ridge - wall, rowsG = Math.round(8 / k);
    const out = /** @type {V3} */ ([e, 0, 0]);
    for (let j = 0; j < rowsG; j++) {
      const t0 = j / rowsG, t1 = (j + 1) / rowsG - 0.012;
      const base = C(j % 2 ? 0x985040 : BRICK, (hash01(j, e, 310) - 0.5) * 0.06);
      S.quad([gx, wall + t0 * hh, z - halfB * (1 - t0)], [gx, wall + t0 * hh, z + halfB * (1 - t0)], [gx, wall + t1 * hh, z + halfB * (1 - t1)], [gx, wall + t1 * hh, z - halfB * (1 - t1)], mix(base, C(0x000000), 0.08), base, out);
    }
    for (const sd of [-1, 1]) S.quad([gx + e * 0.03, wall - 0.05, z + sd * (halfB + 0.04)], [gx + e * 0.03, wall - 0.05 + 0.14, z + sd * (halfB + 0.2)], [gx + e * 0.03, ridge + 0.1, z + sd * 0.03], [gx + e * 0.03, ridge - 0.12, z], C(0xe8e0d0), C(0xd8d0bc), out);
    const ry = wall + 1.5;
    for (const [rad, col, off] of [[0.52, 0xe8e0d0, 0.02], [0.4, 0x2f2622, 0.035]]) {
      const n = 8;
      for (let i = 0; i < n; i++) S.tri([gx + e * off, ry, z], [gx + e * off, ry + Math.cos((i / n) * Math.PI * 2) * rad, z + Math.sin((i / n) * Math.PI * 2) * rad], [gx + e * off, ry + Math.cos(((i + 1) / n) * Math.PI * 2) * rad, z + Math.sin(((i + 1) / n) * Math.PI * 2) * rad], C(col), C(col), C(col), out);
    }
  }
  // the roof: pantiles laid in rolls (ridges and troughs run down the slope), three courses to a slope, weathered; a ridge capping on top
  const waves = k === 1 ? 16 : 6, halfWaves = waves * 2, sections = k === 1 ? 2 : 1, rl = w + 1, rise = ridge - wall, run = d / 2 + 0.6;
  for (const sd of [-1, 1]) {
    const len = Math.hypot(rise, run), nrm = [0, run / len, (sd * rise) / len]; // up and out of the slope
    /** @type {(c: number, u: number, off: number) => V3} */
    const rp = (c, u, off) => [x - rl / 2 + (rl * c) / halfWaves, wall + rise * u + nrm[1] * off, z + sd * run * (1 - u) + nrm[2] * off];
    for (let c = 0; c < halfWaves; c++) {
      for (let m = 0; m < (sd < 0 ? 1 : sections); m++) {
        const o0 = 0.03 + (c % 2 ? 0.1 : 0), o1 = 0.03 + ((c + 1) % 2 ? 0.1 : 0);
        const tone = (hash01(c >> 1, m + sd * 5, 311) - 0.5) * 0.07, crest = c % 2 ? 1 : 0;
        let col = C(crest ? 0x6b625a : 0x3a3430, tone);
        if (sd < 0) col = mix(col, C(MOSS), Math.max(0, 0.5 - m * 0.2) * hash01(c, m, 312) * (crest ? 0.35 : 0.6)); // the shaded north slope greens at its foot
        const u0 = m / (sd < 0 ? 1 : sections), u1 = (m + 1) / (sd < 0 ? 1 : sections);
        S.quad(rp(c, u0, o0), rp(c + 1, u0, o1), rp(c + 1, u1, o1), rp(c, u1, o0), mix(col, C(0x1c1816), 0.22), mix(col, C(0x8a8076), 0.06), /** @type {V3} */ ([0, nrm[1], nrm[2]]));
      }
    }
  }
  const rc = C(0x5a4f48), rd = C(0x2c2623);
  for (const sd of [-1, 1]) S.quad([x - rl / 2, ridge + 0.12, z + sd * 0.38], [x + rl / 2, ridge + 0.12, z + sd * 0.38], [x + rl / 2, ridge + 0.34, z], [x - rl / 2, ridge + 0.34, z], rd, rc, [0, 0.6, sd]);
}

/** A point on the mill's faceted body: facet k (8 sides, face centre at k * 45 degrees from south), u along it (-1..1), y up, `off` proud. R(y) is the corner radius. */
function millPoint(/** @type {number} */ k, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ off, /** @type {(y: number) => number} */ R, sides = 8) {
  const { x, z } = P.MILL, phi = (k * Math.PI * 2) / sides, half = Math.PI / sides, a = R(y) * Math.cos(half) + off, hw = R(y) * Math.sin(half);
  return /** @type {V3} */ ([x + Math.sin(phi) * a + Math.cos(phi) * u * hw, y, z + Math.cos(phi) * a - Math.sin(phi) * u * hw]);
}

/** The windmill: brick foot, plaster body, plinth, window casings, door frame and the gallery underside. */
function millSkin(/** @type {Soup} */ S, /** @type {number} */ k) {
  const { x, z, r } = P.MILL, top = 15;
  const foot = (/** @type {number} */ y) => r + 0.05 - (0.3 * (y - 1)) / 2.2; // the brick foot's corner radius (y 1 to 3.2)
  const body = (/** @type {number} */ y) => r - 0.25 + ((2.25 - (r - 0.25)) * (y - 3.2)) / (top - 3.2); // the plaster body's
  const plinth = (/** @type {number} */ y) => r + 0.3 - 0.2 * y; // the 16-sided plinth, y 0 to 1
  // the plinth: two rows of stone blocks round its sixteen facets, the second row staggered, moss on the north side
  for (let j = 0; j < 16; j++) {
    const a0 = (j * Math.PI) / 8, a1 = ((j + 1) * Math.PI) / 8, mid = (a0 + a1) / 2, out = /** @type {V3} */ ([Math.sin(mid), 0, Math.cos(mid)]);
    const north = Math.max(0, -Math.cos(mid));
    const P2 = (/** @type {number} */ t, /** @type {number} */ y, /** @type {number} */ off) => /** @type {V3} */ ([x + Math.sin(a0) * plinth(y) * (1 - t) + Math.sin(a1) * plinth(y) * t + out[0] * off, y, z + Math.cos(a0) * plinth(y) * (1 - t) + Math.cos(a1) * plinth(y) * t + out[2] * off]);
    const rowsP = k === 1 ? [[0, 0.5, [0, 0.5, 1]], [0.5, 1, [0, 0.27, 0.73, 1]]] : [[0, 1, [0, 0.55, 1]]];
    for (const [y0, y1, ts] of /** @type {[number, number, number[]][]} */ (rowsP)) {
      for (let i = 0; i + 1 < ts.length; i++) {
        const h = hash01(j * 7 + i, y0 * 9, 320);
        let col = C(0x8a8478, (h - 0.5) * 0.12);
        col = mix(col, C(MOSS), north * Math.max(0, hash01(j, i + y0 * 5, 321) - 0.3) * (y0 ? 0.35 : 0.8));
        S.quad(P2(ts[i] + 0.015, y0 + 0.02, 0.03), P2(ts[i + 1] - 0.015, y0 + 0.02, 0.03), P2(ts[i + 1] - 0.015, y1 - 0.03 - hash01(j, i, 322) * 0.05, 0.03), P2(ts[i] + 0.015, y1 - 0.03 - hash01(i, j, 323) * 0.05, 0.03), mix(col, C(0x2a2620), 0.3), col, out);
      }
    }
  }
  // the brick foot: courses all round, then the plaster's ragged edge where it has fallen away in teeth
  const rows = Math.round(7 / k), pitch = 2.2 / rows;
  for (let f = 0; f < 8; f++) {
    const out = /** @type {V3} */ ([Math.sin((f * Math.PI) / 4), 0, Math.cos((f * Math.PI) / 4)]);
    const north = Math.max(0, -Math.cos((f * Math.PI) / 4));
    for (let j = 0; j < rows; j++) {
      const y0 = 1.0 + j * pitch + 0.02, y1 = y0 + pitch - 0.045, low = 1 - j / rows;
      for (const [u0, u1] of [[-1, 0.05], [0.05, 1]]) {
        let col = C(j % 2 ? 0x9c5240 : 0xa8553c, (hash01(f * 2 + (u0 < 0 ? 0 : 1), j, 324) - 0.5) * 0.08);
        col = mix(col, C(DAMP), Math.max(0, low - 0.5) * 0.7);
        col = mix(col, C(MOSS), north * Math.max(0, low - 0.6) * hash01(f, j + u0, 325));
        S.quad(millPoint(f, u0, y0, 0.02, foot), millPoint(f, u1, y0, 0.02, foot), millPoint(f, u1, y1, 0.02, foot), millPoint(f, u0, y1, 0.02, foot), mix(col, C(0x000000), 0.1), col, out);
      }
    }
    const teeth = 3;
    for (let t = 0; t < teeth; t++) {
      const u0 = -1 + (2 * t) / teeth + 0.04, u1 = -1 + (2 * (t + 1)) / teeth - 0.04, up = Math.floor(hash01(f, t, 326) * 3.4) * 0.3 / (k === 1 ? 1 : 1.4); // 0 to 0.9 m of brick showing above the foot
      for (let j = 0; j * 0.3 < up - 1e-6; j++) {
        const y0 = 3.2 + j * 0.3 + 0.02, y1 = y0 + 0.255, ju = u0 + (u1 - u0) * (0.08 * (j + 1)), col = C(j % 2 ? 0x9c5240 : 0xa8553c, (hash01(f, t + j, 327) - 0.5) * 0.08);
        S.quad(millPoint(f, u0 + ju * 0, y0, 0.02, body), millPoint(f, u1 - (u1 - u0) * 0.08 * (j + 1), y0, 0.02, body), millPoint(f, u1 - (u1 - u0) * 0.08 * (j + 1), y1, 0.02, body), millPoint(f, u0, y1, 0.02, body), mix(col, C(0x000000), 0.1), col, out);
      }
    }
    // rising damp: a stain that climbs the plaster and fades into it; a grey weather coat further up
    S.quad(millPoint(f, -1, 3.2, 0.018, body), millPoint(f, 1, 3.2, 0.018, body), millPoint(f, 1, 4.9, 0.018, body), millPoint(f, -1, 4.9, 0.018, body), mix(C(0xa3a894), C(MOSS), north * 0.3), C(PLASTER), out);
    S.quad(millPoint(f, -1, 13.4, 0.018, body), millPoint(f, 1, 13.4, 0.018, body), millPoint(f, 1, top - 0.1, 0.018, body), millPoint(f, -1, top - 0.1, 0.018, body), C(PLASTER), C(0x9d998d), out); // soot and run-off under the cap
    if (k === 1) for (let q = 0; q < (f % 2 ? 1 : 2); q++) { // long rain runs down the plaster, dark at the top, fading out
      const u = -0.6 + q * 1.1 + (hash01(f, q, 333) - 0.5) * 0.3, y1 = 13.4 - hash01(q, f, 334) * 2, y0 = y1 - 4.5 - hash01(f, q, 335) * 2;
      S.quad(millPoint(f, u - 0.1, y0, 0.019, body), millPoint(f, u + 0.1, y0, 0.019, body), millPoint(f, u + 0.14, y1, 0.019, body), millPoint(f, u - 0.14, y1, 0.019, body), C(PLASTER), C(0xb8b3a1), out);
    }
  }
  // the windows: a plaster casing and a stone sill join each one to the wall it floats off, and a rain streak runs down from the sill
  for (const [wy, wr] of [[6.5, 3.05], [9.5, 2.8], [12, 2.6]]) {
    for (const a of k === 1 ? [0.9, 2.6, 4.4, 5.6] : [2.6, 5.6]) {
      const facet = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8, phi = (facet * Math.PI) / 4, ap = body(wy) * Math.cos(Math.PI / 8) / Math.cos(a - phi);
      const depth = wr - ap + 0.1, mid = ap - 0.1 + depth / 2;
      const casing = new THREE.BoxGeometry(0.85, 1.1, depth).rotateY(a).translate(x + Math.sin(a) * mid, wy, z + Math.cos(a) * mid);
      S.addBox(casing, C(0xd8d0bb, (hash01(a, wy, 328) - 0.5) * 0.05));

      const u = ((wr * Math.sin(a - phi)) / (body(wy) * Math.sin(Math.PI / 8))) * 0.9;
      const out = /** @type {V3} */ ([Math.sin(phi), 0, Math.cos(phi)]);
      const sw = 0.2;
      S.quad(millPoint(facet, Math.max(-0.95, Math.min(0.95, u - sw)), wy - 2.3, 0.02, body), millPoint(facet, Math.max(-0.95, Math.min(0.95, u + sw)), wy - 2.3, 0.02, body), millPoint(facet, Math.max(-0.95, Math.min(0.95, u + sw)), wy - 0.65, 0.02, body), millPoint(facet, Math.max(-0.95, Math.min(0.95, u - sw)), wy - 0.65, 0.02, body), C(PLASTER), C(0xbdb7a3), out);
    }
  }
  // the door: a stone surround (jambs and a lintel) that reaches back to the wall, and a second, lower step
  const dz = z + r - 0.05;
  S.addBox(new THREE.BoxGeometry(0.22, 2.4, 0.55).translate(x - 0.76, 2.2, dz - 0.15), C(0xa49e90));
  S.addBox(new THREE.BoxGeometry(0.22, 2.4, 0.55).translate(x + 0.76, 2.2, dz - 0.15), C(0x9a9486));
  S.addBox(new THREE.BoxGeometry(1.75, 0.26, 0.55).translate(x, 3.4, dz - 0.15), C(0xb2ac9d));
  S.addBox(new THREE.BoxGeometry(2.0, 0.14, 0.7).translate(x, 0.97, z + r + 0.5), C(0x827c70));
  // the gallery's underside: planks that run out from the mill like spokes, alternate boards darker
  const spokes = k === 1 ? 24 : 6;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * Math.PI * 2 + 0.01, a1 = ((i + 1) / spokes) * Math.PI * 2 - 0.01, col = C(i % 2 ? 0x7d6040 : 0x6b5338, (hash01(i, 1, 329) - 0.5) * 0.06);
    const pt = (/** @type {number} */ a, /** @type {number} */ rad) => /** @type {V3} */ ([x + Math.sin(a) * rad, 3.88, z + Math.cos(a) * rad]);
    S.quad(pt(a0, 3.35), pt(a1, 3.35), pt(a1, 6.45), pt(a0, 6.45), mix(col, C(0x000000), 0.2), col, [0, -1, 0]);
  }
}

/** Bark: fissures that run up each trunk, a moss side on the north that fades up into the bark, and on the willows the pollard's swollen head. */
function trunkSkin(/** @type {Soup} */ S, /** @type {number} */ k) {
  /** @type {(t: { x: number, z: number, s: number }, i: number, kind: 'poplar' | 'willow') => void} */
  const one = (t, i, kind) => {
    const sides = kind === 'poplar' ? 6 : 7, rTop = (kind === 'poplar' ? 0.2 : 0.27) * t.s, rBot = (kind === 'poplar' ? 0.3 : 0.34) * t.s, hgt = (kind === 'poplar' ? 2.6 : 1.7) * t.s;
    const bark = C(kind === 'poplar' ? 0x6a5a48 : 0x7a6a56);
    const R = (/** @type {number} */ y) => rBot + ((rTop - rBot) * y) / hgt;
    const face = (/** @type {number} */ f, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ off) => {
      const phi = ((f + 0.5) * Math.PI * 2) / sides, hw = R(y) * Math.sin(Math.PI / sides), a = R(y) * Math.cos(Math.PI / sides) + off;
      return /** @type {V3} */ ([t.x + Math.sin(phi) * a + Math.cos(phi) * u * hw, y, t.z + Math.cos(phi) * a - Math.sin(phi) * u * hw]);
    };
    for (let f = 0; f < sides; f++) {
      const phi = ((f + 0.5) * Math.PI * 2) / sides, out = /** @type {V3} */ ([Math.sin(phi), 0, Math.cos(phi)]), north = Math.max(0, -Math.cos(phi));
      const jitter = hash01(t.x * 3 + f, t.z, 330);
      if (north > 0.3 && (kind === 'willow' || f === 2)) { // the moss side: a green foot that fades up into the bark
        const mh = hgt * (0.35 + 0.3 * jitter);
        S.quad(face(f, -1, 0, 0.012), face(f, 1, 0, 0.012), face(f, 1, mh, 0.012), face(f, -1, mh, 0.012), mix(C(MOSS, -0.03), bark, 0.15), bark, out);
      }
      if (kind === 'poplar' ? f !== 0 : f % 2) continue;
      // a fissure that wanders up the facet (two pieces, a dark foot), with a pale ridge of bark beside it on the willows
      const dark = mix(bark, C(0x1f1812), 0.55), wd = 0.1 + jitter * 0.1, u0 = -0.55 + jitter * 0.9, u1 = u0 + (hash01(f, t.z, 336) - 0.5) * 0.5, u2 = u1 + (hash01(t.x, f, 337) - 0.5) * 0.5;
      S.quad(face(f, u0 - wd, 0, 0.02), face(f, u0 + wd, 0, 0.02), face(f, u1 + wd * 0.7, hgt * 0.5, 0.02), face(f, u1 - wd * 0.7, hgt * 0.5, 0.02), dark, mix(dark, bark, 0.35), out);
      S.quad(face(f, u1 - wd * 0.7, hgt * 0.5, 0.02), face(f, u1 + wd * 0.7, hgt * 0.5, 0.02), face(f, u2 + wd * 0.4, hgt, 0.02), face(f, u2 - wd * 0.4, hgt, 0.02), mix(dark, bark, 0.35), mix(bark, dark, 0.2), out);
      if (kind === 'willow') S.quad(face(f, u0 + 0.4, 0, 0.02), face(f, u0 + 0.62, 0, 0.02), face(f, u1 + 0.62, hgt * 0.8, 0.02), face(f, u1 + 0.4, hgt * 0.8, 0.02), mix(bark, C(0x2e241c), 0.15), mix(bark, C(0xb4a88c), 0.18), out);
    }
    if (kind === 'willow') {
      for (let b = 0; b < Math.round(3 / k); b++) { // the pollard's head: swollen burls round the top, with their pale cut ends
        const a = (b / Math.round(3 / k)) * Math.PI * 2 + hash01(t.x, i, 332), cx = t.x + Math.sin(a) * rTop * 1.0, cz = t.z + Math.cos(a) * rTop * 1.0, by = hgt + 0.02, rb = 0.22 * t.s;
        const apex = /** @type {V3} */ ([cx + Math.sin(a) * 0.05, by + rb * 0.7, cz + Math.cos(a) * 0.05]);
        const ring = [0, 1, 2, 3, 4].map((q) => /** @type {V3} */ ([cx + Math.sin(a + (q / 5) * Math.PI * 2) * rb, by - rb * 0.3, cz + Math.cos(a + (q / 5) * Math.PI * 2) * rb]));
        for (let q = 0; q < 5; q++) S.tri(ring[q], ring[(q + 1) % 5], apex, mix(bark, C(0x2e241c), 0.25), mix(bark, C(0x2e241c), 0.25), mix(bark, C(0xb4a88c), 0.35), [Math.sin(a), 0.4, Math.cos(a)]);
      }
    }
  };
  P.poplars().forEach((t, i) => { if (k === 1 || i % 2 === 0) one(t, i, 'poplar'); });
  P.willows().forEach((t, i) => { if (k === 1 || i % 2 === 0) one(t, i, 'willow'); });
}

/** Everything of the pass, as one geometry; null on the rung that has none. */
export function rockAndBarkGeometry(/** @type {number} */ detail, /** @type {Record<string, number>} */ parts = {}) {
  if (!detail) return null;
  const S = new Soup();
  barnSkin(S, detail);
  parts.barn = S.triangles;
  millSkin(S, detail);
  parts.mill = S.triangles - parts.barn;
  trunkSkin(S, detail);
  parts.trees = S.triangles - parts.barn - parts.mill;
  return S.geometry();
}

/** Puts the pass into the stage's flat bucket (no new draw call). */
export function drawRockAndBark(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {unknown} */ quality) {
  const g = rockAndBarkGeometry(rockDetail(quality));
  if (g) kit.put('rockbark', M.paint, g, { noCast: true });
}
