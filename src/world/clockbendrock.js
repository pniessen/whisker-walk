// CLOCKBEND, beauty pass "rock and bark": the texture of what stands there. Worn, stained, mossy surfaces laid ON the faces the place already draws (so no collider, perch or path moves):
// the terrace's brick fronts (a stone plinth, door surrounds and steps, string courses, a cornice, sills and lintels, white sashes, soot dripping under every sill, damp rising from the street),
// the clock tower's cut stone in courses with soot under its ledges and damp and moss on its shaded (north) foot, the raven keep's rubble courses with moss on its north side, the river wall's
// ashlar blocks with a green waterline of algae and moss on the shaded faces, and the London planes' flaking bark (cream, olive and grey patches; the trunk's foot dark, or green on the north side).
// One merged mesh in the paint material (one draw call, no shadow cast, no light, no collider), seeded by hash01 only, no clock and no random number. LOW draws the plain structure (about half),
// LITE nothing. Reduced motion changes nothing: nothing here moves.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { BRICK } from './clockbendtown.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {{ pos: number[], nor: number[], col: number[], parts: Record<string, number> }} Sheet */
/** @typedef {{ ox: number, oz: number, nx: number, nz: number, tx: number, tz: number }} Frame */

const WALL_HEX = 0xa8a396, STONE_PALE = 0xcfc8b6, PLINTH = 0x9a958a, SOOT = 0x3c3a36, MOSS = 0x4d6b38, ALGAE = 0x3f5a3a, SASH = 0xe0dccd, CREAM = 0xd9d3bf, ROUGH = 0xa49f90;
const _c = new THREE.Color();
/** A colour in the renderer's working space, toned the way hollowkit's paint() tones a piece (so an overlay matches the wall under it). */
export const tone = (/** @type {number} */ hex, j = 0) => { _c.setHex(hex); if (j) _c.offsetHSL(j * 0.012, 0, j * 0.05); return _c.clone(); };
export const mul = (/** @type {THREE.Color} */ c, /** @type {number} */ f) => c.clone().multiplyScalar(f);
export const mix = (/** @type {THREE.Color} */ a, /** @type {number[]} */ b, t = 0.5) => a.clone().lerp(new THREE.Color(b[0], b[1], b[2]), t);

/** How much of the pass a tier gets: 1 (full), 0.5 (LOW: the plain structure), 0 (LITE or bare: nothing). */
export function rockLevel(/** @type {unknown} */ quality) {
  if (quality === 'lite') return 0;
  if (quality === 'low') return 0.5;
  if (typeof quality !== 'object' || quality === null) return 1;
  const q = /** @type {{ name?: string, bare?: boolean, rung?: number, shadows?: boolean }} */ (quality);
  const rung = q.rung ?? 0;
  if (q.bare === true || q.name === 'lite' || rung >= 7) return 0;
  return q.name === 'low' || q.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** One lit quad (two triangles) with a colour at each corner; wound so its front faces the hint direction. */
export function quad(/** @type {Sheet} */ s, /** @type {V3[]} */ p, /** @type {THREE.Color[]} */ c, /** @type {V3} */ hint) {
  const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { p = [p[3], p[2], p[1], p[0]]; c = [c[3], c[2], c[1], c[0]]; n = [-n[0], -n[1], -n[2]]; }
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  for (const i of [0, 1, 2, 0, 2, 3]) { s.pos.push(p[i][0], p[i][1], p[i][2]); s.nor.push(n[0] / l, n[1] / l, n[2] / l); s.col.push(c[i].r, c[i].g, c[i].b); }
}
/** A face frame: a vertical wall facing (nx, nz) through (ox, oz); u runs along it, d out from it. */
export const frame = (/** @type {number} */ ox, /** @type {number} */ oz, /** @type {number} */ nx, /** @type {number} */ nz) => /** @type {Frame} */ ({ ox, oz, nx, nz, tx: nz, tz: -nx });
export const pt = (/** @type {Frame} */ F, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ d) => /** @type {V3} */ ([F.ox + F.tx * u + F.nx * d, y, F.oz + F.tz * u + F.nz * d]);
/** An upright plate on a face, from u0 to u1 and y0 to y1, `d` out, shaded from `cb` (bottom) to `ct` (top). */
export function plate(/** @type {Sheet} */ s, /** @type {Frame} */ F, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ d, /** @type {THREE.Color} */ cb, ct = cb) {
  quad(s, [pt(F, u0, y0, d), pt(F, u1, y0, d), pt(F, u1, y1, d), pt(F, u0, y1, d)], [cb, cb, ct, ct], [F.nx, 0, F.nz]);
}
/** A ledge standing out from a face (its front, and the underside when it is above a cat's eye or the top when it is below), `d0` to `d1` out. */
function ledge(/** @type {Sheet} */ s, /** @type {Frame} */ F, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ d0, /** @type {number} */ d1, /** @type {THREE.Color} */ c) {
  plate(s, F, u0, u1, y0, y1, d1, c);
  const high = y0 > 1.5, y = high ? y0 : y1;
  quad(s, [pt(F, u0, y, d0), pt(F, u1, y, d0), pt(F, u1, y, d1), pt(F, u0, y, d1)], high ? [mul(c, 0.6), mul(c, 0.6), mul(c, 0.6), mul(c, 0.6)] : [mul(c, 1.12), mul(c, 1.12), mul(c, 1.12), mul(c, 1.12)], [0, high ? -1 : 1, 0]);
}

// ---- the terrace: twelve brick fronts, each tiny house the same plan with its own tone (the house numbers are clockbendtown.js's) ------------------------------------------------------------
function terrace(/** @type {Sheet} */ s, /** @type {number} */ lvl) {
  const T = P.TERRACE, w = (T.maxX - T.minX) / T.houses, F = frame(0, T.maxZ, 0, 1), fine = lvl >= 1;
  for (let i = 0; i < T.houses; i++) {
    const x0 = T.minX + i * w, x1 = x0 + w - 0.12, cx = (x0 + x1) / 2, ht = 6.4 + hash01(i, 1, 910) * 2.2;
    const wall = tone(BRICK[i % BRICK.length], hash01(i, 2, 911) - 0.5), stone = tone(PLINTH, hash01(i, 5, 915) - 0.5), pale = tone(STONE_PALE, hash01(i, 6, 916) - 0.5);
    for (const [a, b] of [[x0, cx - 0.7], [cx + 0.7, x1]]) { // the stone plinth either side of the door, joints and a weathered top
      plate(s, F, a, b, 0, 0.95, 0.045, mul(stone, 0.62), stone);

      ledge(s, F, a, b, 0.92, 1.0, 0.04, 0.1, mul(pale, 0.92));
      const top = 1.9 + hash01(i, a, 917) * 0.7; // damp climbing the brick above it, thinning to nothing
      plate(s, F, a, b, 1.0, top, 0.03, mul(wall, 0.74), wall);
    }
    if (fine) for (const [a, b, k] of [[x0 + 0.1, cx - 1.5, 0], [cx + 1.5, x1 - 0.1, 1]]) { // London brick never weathers evenly: a sooty patch and a pale re-pointed one beside the windows
      const j = (/** @type {number} */ n) => hash01(i + k * 7, n, 1030), y0 = 1.9 + j(1) * 2.2, y1 = Math.min(ht - 0.5, y0 + 0.8 + j(2) * 1.4), u0 = a + j(3) * 0.4, u1 = b - j(4) * 0.4;
      const c = mul(wall, k ? 1.1 : 0.82);
      quad(s, [pt(F, u0, y0, 0.018), pt(F, u1, y0 + j(5) * 0.3, 0.018), pt(F, u1 - j(6) * 0.3, y1, 0.018), pt(F, u0 + j(7) * 0.3, y1 - j(8) * 0.3, 0.018)], [c, c, mix(c, [wall.r, wall.g, wall.b], 0.6), mix(c, [wall.r, wall.g, wall.b], 0.6)], [0, 0, 1]);
    }
    for (const sx of [-1, 1]) plate(s, F, sx < 0 ? cx - 0.7 : cx + 0.55, sx < 0 ? cx - 0.55 : cx + 0.7, 0, 2.3, 0.04, mul(pale, 0.82), pale); // the door surround
    ledge(s, F, cx - 0.8, cx + 0.8, 2.12, 2.36, 0.03, 0.14, pale);
    ledge(s, F, cx - 0.85, cx + 0.85, 0, 0.14, 0, 0.4, mul(pale, 0.9)); // the worn step
    for (const y of [3.45, 5.3]) if (y + 0.2 < ht) ledge(s, F, x0, x1, y, y + 0.12, 0.03, 0.11, mul(pale, 0.95)); // the string courses between the floors
    ledge(s, F, x0 - 0.05, x1 + 0.05, ht - 0.3, ht, 0.04, 0.28, pale); // the cornice under the slates
    if (fine) plate(s, F, x0, x1, ht - 0.62, ht - 0.3, 0.02, wall, mul(wall, 0.7)); // soot gathered under it
    for (const [wy, ww] of [[2.6, 0.8], [4.4, 0.8], [6.0, 0.7]]) {
      if (wy + 0.6 > ht) continue;
      for (const dx of [-0.95, 0.95]) {
        const wx = cx + dx;
        if (!fine) continue;
        plate(s, F, wx - ww / 2 - 0.12, wx + ww / 2 + 0.12, wy - 0.63, wy - 0.55, 0.12, pale); // the sill, standing out a hand
        plate(s, F, wx - ww / 2 - 0.12, wx + ww / 2 + 0.12, wy + 0.55, wy + 0.69, 0.04, mul(pale, 0.92)); // the lintel
        plate(s, F, wx - 0.02, wx + 0.02, wy - 0.55, wy + 0.55, 0.026, tone(SASH)); // the sash bars

        const drip = 0.62 + hash01(i, wy * 7 + dx, 918) * 0.3;
        plate(s, F, wx - 0.3 - hash01(i, wy, 919) * 0.1, wx + 0.3 + hash01(i, dx, 920) * 0.1, wy - 0.63 - drip, wy - 0.63, 0.02, wall, mul(wall, 0.64)); // soot dripping from the sill
      }
    }
  }
}

// ---- the clock tower: cut stone in courses ---------------------------------------------------------------------------------------------------------------------------------------------------
function tower(/** @type {Sheet} */ s, /** @type {number} */ lvl) {
  const { x, z, side } = P.TOWER, h = side / 2, fine = lvl >= 1;
  for (let k = 0; k < 4; k++) {
    const yaw = (k * Math.PI) / 2, F = frame(x, z, Math.sin(yaw), Math.cos(yaw)), north = F.nz < -0.5;
    const courses = (/** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ half, /** @type {number} */ base, /** @type {number} */ rows, /** @type {number} */ salt) => {
      const ch = (y1 - y0) / rows;
      for (let r = 0; r < rows; r++) {
        const ya = y0 + r * ch + 0.025, yb = y0 + (r + 1) * ch - 0.025, damp = (/** @type {number} */ y) => (y0 < 1 ? 1 - 0.4 * Math.max(0, 1 - (y - 0.9) / 3) : 1); // the stone is darker, damper, near the ground
        const cut = fine && half === h ? -half * 0.5 + half * hash01(r, k, salt + 1) : null; // a vertical joint, never in line with the course below
        for (const [a, b] of cut === null ? [[-half + 0.03, half - 0.03]] : [[-half + 0.03, cut - 0.025], [cut + 0.025, half - 0.03]]) {
          const c = mul(tone(base, (hash01(a, r + k, salt + 2) - 0.5) * 5), 0.95);
          plate(s, F, a, b, ya, yb, half + 0.02, mul(c, damp(ya)), mul(c, damp(yb)));
        }
      }
    };
    plate(s, F, -h, h, 0.9, 12.2, h + 0.012, mul(tone(CREAM), 0.5)); // the mortar, dark under the courses (two triangles)
    plate(s, F, -h - 0.3, h + 0.3, 12.2, 15, h + 0.312, mul(tone(0xd2ccb6), 0.5));
    courses(0.9, 12.2, h, CREAM, 12, 940);
    courses(12.2, 15, h + 0.3, 0xd2ccb6, 3, 950);
    if (fine) for (const y of [4, 8, 11.9]) { // soot streaming down from each ledge, on the shaft's own face
      for (let q = 0; q < 2; q++) {
        const u = -h + 0.4 + (q + hash01(k, y, 960 + q) * 0.7) * ((2 * h - 0.8) / 2), len = 1.2 + hash01(q, y + k, 961) * 1.6, cc = mul(tone(CREAM), 0.9);
        plate(s, F, u, u + 0.2 + hash01(q, k, 962) * 0.25, y - len, y - 0.02, h + 0.04, mul(cc, 0.88), mul(cc, 0.62));
      }
    }
    plate(s, F, -h - 0.3, h + 0.3, 0, 0.9, h + 0.32, mul(tone(WALL_HEX), north ? 0.6 : 0.72), mul(tone(WALL_HEX), 0.97)); // the plinth, darkest at the ground
    if (north) { // moss on the shaded face's foot
      const g = tone(MOSS);
      for (let q = 0; q < 4; q++) { const u0 = -h + q * (h / 2), top = 0.9 + 0.6 + hash01(q, 1, 964) * 1.1; plate(s, F, u0 + 0.02, u0 + h / 2 - 0.02, 0.9, top, h + 0.06, mul(g, 0.8), mul(mix(tone(CREAM), [g.r, g.g, g.b], 0.2), 0.72)); }
    }
  }
}

// ---- the raven keep: rough courses of stone round the drum --------------------------------------------------------------------------------------------------------------------------
function keep(/** @type {Sheet} */ s, /** @type {number} */ lvl) {
  const { x, z, r } = P.KEEP, N = 14, fine = lvl >= 1, rows = 7, H = 4.6;
  const R = (/** @type {number} */ y) => r - 0.04 * r * (y / H) + 0.025; // the drum narrows a hand's breadth to its top
  const at = (/** @type {number} */ a, /** @type {number} */ y, /** @type {number} */ off = 0) => /** @type {V3} */ ([x + Math.sin(a) * (R(y) + off), y, z + Math.cos(a) * (R(y) + off)]);
  for (let f = 0; f < N; f++) {
    const a0 = (f / N) * Math.PI * 2, a1 = ((f + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2, nrm = /** @type {V3} */ ([Math.sin(am), 0, Math.cos(am)]);
    const north = Math.cos(am) < -0.2, door = Math.abs(Math.sin(am)) < 0.5 && Math.cos(am) > 0.5;
    for (let q = 0; q < rows; q++) {
      const ya = (q * H) / rows + 0.02, yb = ((q + 1) * H) / rows - 0.02;
      if (door && ya < 2.5) continue; // the doorway
      if (door && ya < 3.5 && yb > 2.7) continue; // and the slits
      const base = 0xaaa597, c = tone(base, (hash01(f, q, 970) - 0.5) * 2.2), cut = fine ? 0.25 + 0.5 * hash01(q, f, 971) : 0.5;
      const lerpA = (/** @type {number} */ t) => a0 + (a1 - a0) * t;
      const parts = fine ? [[0.015, cut - 0.015], [cut + 0.015, 0.985]] : [[0.015, 0.985]];
      for (const [ta, tb] of parts) {
        const cc = fine ? tone(base, (hash01(f * 3 + ta, q, 972) - 0.5) * 2.4 + (hash01(q, f, 973) > 0.82 ? -1.6 : 0)) : c;
        quad(s, [at(lerpA(ta), ya), at(lerpA(tb), ya), at(lerpA(tb), yb), at(lerpA(ta), yb)], [cc, cc, mul(cc, 1.04), mul(cc, 1.04)], nrm);
      }
    }
    if (north) { // moss climbing the shaded foot
      const g = tone(MOSS), top = 0.7 + hash01(f, 4, 974) * 1.0, st = tone(0xaaa597);
      quad(s, [at(a0, 0, 0.04), at(a1, 0, 0.04), at(a1, top, 0.04), at(a0, top, 0.04)], [mul(g, 0.7), mul(g, 0.7), mix(st, [g.r, g.g, g.b], 0.1), mix(st, [g.r, g.g, g.b], 0.1)], nrm);
    }
  }
}

// ---- the river wall: ashlar blocks on the faces the cat walks beside, and a green waterline ----------------------------------------------------------------------------------
function wall(/** @type {Sheet} */ s, /** @type {number} */ lvl) {
  const fine = lvl >= 1;
  for (const [ax, az, bx2] of P.RIVER_WALL) {
    const south = az > 0, lo = Math.min(ax, bx2), hi = Math.max(ax, bx2), sgn = south ? 1 : -1;
    const walk = { ...frame(0, az, 0, sgn), tx: 1, tz: 0 }, river = { ...frame(0, az, 0, -sgn), tx: 1, tz: 0 }; // (u runs along x on both faces)
    const T = P.WALL_T;
    for (const row of [0, 1]) { // two courses of blocks, the upper offset against the lower
      const ya = row * 0.31 + 0.02, yb = row * 0.31 + 0.29;
      let u = lo + 0.02 + (row ? 0.9 : 0);
      if (row) { const c = tone(P.LOOK.wall, (hash01(ax, 9, 980) - 0.5) * 2); plate(s, walk, lo + 0.02, u - 0.02, ya, yb, T + 0.02, c, mul(c, 1.03)); }
      while (u < hi - 0.05) {
        const len = fine ? 2.4 + hash01(u, az, 981) * 2.0 : hi - lo, e = Math.min(hi - 0.02, u + len - 0.03);
        const c = tone(P.LOOK.wall, (hash01(u, row, 982) - 0.5) * 2.6);
        plate(s, walk, u, e, ya, yb, T + 0.02, c, mul(c, hash01(u, az, 983) > 0.8 ? 0.9 : 1.04));
        u = e + 0.03;
      }
    }
    const seg = fine ? 3.4 : hi - lo, n = Math.max(1, Math.round((hi - lo) / seg)); // the waterline: algae on the river side, moss at the foot of the shaded side
    for (let q = 0; q < n; q++) {
      const a = lo + ((hi - lo) * q) / n, b = lo + ((hi - lo) * (q + 1)) / n, hgt = 0.14 + hash01(a, az, 984) * 0.16, st = tone(P.LOOK.wall);
      const f = south ? river : walk, dd = T + 0.035; // the north-facing side of either wall is the shaded one
      plate(s, f, a, b, 0, hgt, dd, mul(tone(ALGAE), 0.8), mix(st, [0.18, 0.28, 0.17], 0.12));
    }
  }
}

// ---- the planes: flaking bark ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
function trunks(/** @type {Sheet} */ s, /** @type {number} */ lvl) {
  const fine = lvl >= 1;
  for (const t of P.parkTrees()) {
    const lean = (hash01(t.x, t.z, 7) - 0.5) * 0.12, S = t.s, cs = Math.cos(lean), sn = Math.sin(lean);
    const rAt = (/** @type {number} */ yl) => 0.32 * S + (0.2 * S - 0.32 * S) * ((yl + 1.2 * S) / (2.4 * S)); // the kit's trunk: narrower going up
    const at = (/** @type {number} */ a, /** @type {number} */ yl, /** @type {number} */ off) => { const rr = rAt(yl) + off, px = rr * Math.sin(a), pz = rr * Math.cos(a); return /** @type {V3} */ ([t.x + px * cs - yl * sn, Math.max(0.004, 1.2 * S + px * sn + yl * cs), t.z + pz]); };
    const bottom = -1.2 * S, top = 1.2 * S, bark = tone(0xa59f8a, (hash01(t.x, t.z, 990) - 0.5));
    for (let f = 0; f < 7; f++) {
      const a0 = (f / 7) * Math.PI * 2, a1 = ((f + 1) / 7) * Math.PI * 2, am = (a0 + a1) / 2, nrm = /** @type {V3} */ ([Math.sin(am), 0, Math.cos(am)]);
      const north = Math.cos(am) < -0.25, foot = north ? mul(tone(MOSS), 0.95) : mul(tone(0x6a5a46), 0.9);
      const mid = mul(bark, 0.86 + hash01(f, t.x, 991) * 0.24);
      quad(s, [at(a0, bottom, 0.012), at(a1, bottom, 0.012), at(a1, top, 0.012), at(a0, top, 0.012)], [foot, foot, mid, mid], nrm); // the whole facet: dark or green at the foot, pale grey-fawn above
      const l = (/** @type {number} */ q) => a0 + (a1 - a0) * q;
      const flake = (/** @type {number} */ k, /** @type {number} */ colour, /** @type {number} */ hi) => { // a patch of bark come away, its corners all a little different
        const j = (/** @type {number} */ n) => hash01(f + n, t.z + k, 1010 + n), ta = 0.04 + j(1) * 0.2, tb = 0.6 + j(2) * 0.36;
        const ya = bottom + (0.45 + j(3) * 0.9) * S, h = (0.55 + j(4) * 0.8) * S, cc = tone(colour, j(5) - 0.5);
        quad(s, [at(l(ta + j(6) * 0.1), ya + j(7) * 0.18 * S, 0.024), at(l(tb), ya + j(8) * 0.22 * S, 0.024), at(l(tb - j(9) * 0.2), Math.min(ya + h, top - 0.08), 0.024), at(l(ta), Math.min(ya + h * (0.8 + j(10) * 0.2), top - 0.08), 0.024)], [cc, cc, mul(cc, hi), mul(cc, hi)], nrm);
      };
      if (fine || hash01(f, t.x, 1001) > 0.55) flake(0, hash01(f, t.x, 999) > 0.45 ? 0xd2cdab : 0xa3aa80, 1.05); // the cream or olive patch of a plane's mottled bark
      if (fine && hash01(f, t.z, 1000) > 0.92) flake(1, 0x6e6552, 0.95);
    }
  }
}

const PARTS = { terrace, tower, keep, wall, trunks };
/** The pass as one sheet's arrays: pure and seeded (the same every time). Exported for the contract test. */
export function rockSheet(/** @type {number} */ lvl) {
  /** @type {Sheet} */
  const s = { pos: [], nor: [], col: [], parts: {} };
  if (lvl <= 0) return s;
  for (const [name, part] of Object.entries(PARTS)) { const n = s.pos.length; part(s, lvl); s.parts[name] = (s.pos.length - n) / 9; }
  return s;
}
/** The triangles the pass draws at a tier. */
export const rockTriangles = (/** @type {number} */ lvl) => rockSheet(lvl).pos.length / 9;

/** Adds the pass to the scene: one mesh, or nothing on a LITE tier. */
export function drawRock(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality) {
  const lvl = rockLevel(quality);
  if (lvl <= 0) return null;
  const s = rockSheet(lvl), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((s.pos.length / 3) * 2), 2));
  const mat = K.hollowMaterials().paint;
  mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -2; // lies on the faces it dresses, never fights them
  const m = new THREE.Mesh(g, mat);
  m.name = 'clockbendrock';
  m.castShadow = false;
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  scene.add(m);
  return m;
}
