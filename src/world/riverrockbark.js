import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { Tris, lin, scale3, dressMesh } from './dressing.js';
import { segDist } from '../segdist.js';
import { canopyKind } from './builder.js';

// The River's rock-and-bark beauty pass: the TEXTURE of what stands there. One merged, non-casting mesh (one draw call), about 1,900 triangles, no collider, no light, no motion
// (so reduced motion is the same still frame). What it draws, biggest first:
//   * the trunks of the willows and alders nearest the paths (the biggest things in a path view): dark bark furrows, three buttress roots at the foot, damp moss on the shaded
//     (north) side that fades into the bark, and a pale lichen patch on the lit side. A real alder or willow on a wet bank has exactly these;
//   * the Sun-warmed Rocks (a plain pillar before): layered ledges, iron-stained bands, cracks, orange and grey crustose lichen, damp moss at the foot, a mossy cap;
//   * the two mossy boulders: moss fading over the up-facing faces and the shaded side, lichen specks;
//   * the fallen log: bark furrows, moss along the top, growth rings on both cut ends, three bracket fungi (a few centimetres), as a dead log in a marsh carries.
// Everything sits ON the shape it dresses (a hair outside the faceted surface, ledges closed at their ends), the colours fade into the base colour rather than ending in a hard patch,
// and the pieces are placed from the trees' and rocks' own records, so they are off the paths and add no collider. Seeded (hash01) only: no random number, no clock.
// The meshes join the River's streamed small layer (river.js), so a tree whose bark is hidden is never bare in the air. Reads nothing from river.js (it is handed the records),
// so it joins no import cycle.

export const RB = Object.freeze({ trees: 30, full: 10, furrows: 8, roots: 3, name: 'riverRockBark' });

const TAU = Math.PI * 2;
/** @typedef {number[]} V3 */
/** @typedef {{ x: number, z: number, scale: number }} TreeRec */
/** @typedef {{ x: number, z: number, r: number }} Item */

const BARK = lin(0x7a5230);
const BARK_DARK = scale3(BARK, 0.36);
const BARK_MID = scale3(BARK, 0.62);
const BARK_LIGHT = lin(0x9a6a44);
const MOSS = lin(0x6e9a3a);
const MOSS_DARK = lin(0x41602a);
const LICHEN = lin(0xa9b79c);
const LICHEN_GOLD = lin(0xc89c3a);
const ROCK = lin(0x9a9288);
const FUNGUS = lin(0xd8c9a0);
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp = (/** @type {number} */ v, /** @type {number} */ lo = 0, /** @type {number} */ hi = 1) => Math.max(lo, Math.min(hi, v));
const norm = (/** @type {number} */ th) => ((th % TAU) + TAU) % TAU;

/** How far out the surface of a regular prism of `sides` and corner radius `r` is, at angle `th` (corners at multiples of 2PI/sides, as three's cylinder has them). */
function facetRad(/** @type {number} */ sides, /** @type {number} */ r, /** @type {number} */ th) {
  const seg = TAU / sides, t = norm(th), mid = (Math.floor(t / seg) + 0.5) * seg;
  return (r * Math.cos(seg / 2)) / Math.cos(t - mid);
}

/** Collects triangles in a local frame (x, z, a turn about y, a uniform scale) and writes them to a Tris in the world. */
class Emit {
  constructor(/** @type {Tris} */ t, /** @type {number} */ x, /** @type {number} */ z, scale = 1, yaw = 0) {
    this.t = t; this.x = x; this.z = z; this.s = scale; this.cy = Math.cos(yaw); this.sy = Math.sin(yaw); this.count = 0;
  }
  /** @param {V3} p */ w(p) { return [this.x + this.s * (p[0] * this.cy + p[2] * this.sy), this.s * p[1], this.z + this.s * (-p[0] * this.sy + p[2] * this.cy)]; }
  /** One triangle a-b-c, its normal turned to face `out` (a local direction); `col` one colour or three. @param {V3} a @param {V3} b @param {V3} c @param {V3} out @param {number[] | number[][]} col */
  tri(a, b, c, out, col) {
    let n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0;
    if (flip) { const t = b; b = c; c = t; n = [-n[0], -n[1], -n[2]]; }
    const l = Math.hypot(n[0], n[1], n[2]) || 1, nw = [(n[0] / l) * this.cy + (n[2] / l) * this.sy, n[1] / l, (-n[0] / l) * this.sy + (n[2] / l) * this.cy];
    const cs = /** @type {number[][]} */ (Array.isArray(col[0]) ? (flip ? [col[0], col[2], col[1]] : col) : [col, col, col]);
    [a, b, c].forEach((p, i) => { const q = this.w(p); this.t.v(q[0], q[1], q[2], nw, cs[i]); });
    this.count++;
  }
  /** @param {V3} a @param {V3} b @param {V3} c @param {V3} d @param {V3} out @param {number[] | number[][]} col (four colours or one) */
  quad(a, b, c, d, out, col) {
    const cs = /** @type {number[][]} */ (Array.isArray(col[0]) ? col : [col, col, col, col]);
    this.tri(a, b, c, out, [cs[0], cs[1], cs[2]]);
    this.tri(a, c, d, out, [cs[0], cs[2], cs[3]]);
  }
}

/** A column of `sides` flat faces: point (angle, height, lift) on its surface, and the way out there. @param {number} sides @param {(t: number) => number} rAt */
const column = (sides, rAt) => ({
  pt: (/** @type {number} */ th, /** @type {number} */ y, lift = 0.012) => { const rad = facetRad(sides, rAt(y), th) + lift; return [rad * Math.sin(th), y, rad * Math.cos(th)]; },
  out: (/** @type {number} */ th) => [Math.sin(th), 0.05, Math.cos(th)],
});

/** A ragged round patch on a column: a fan out from (th, y), `rad` metres wide, colours centre to rim. @param {Emit} E @param {ReturnType<typeof column>} C @param {number} th @param {number} y @param {number} rad @param {number} radius @param {number[]} cMid @param {number[]} cRim @param {number} salt @param {number} [grow] how much further out it sits per metre of height (a swaying trunk) */
function patch(E, C, th, y, rad, radius, cMid, cRim, salt, grow = 0) {
  const n = 7, lf = 0.014 + grow * y, centre = C.pt(th, y, lf);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU;
    const rim = (/** @type {number} */ a, /** @type {number} */ k) => { const rr = rad * (0.7 + 0.5 * hash01(salt, k, 7)); return C.pt(th + (Math.cos(a) * rr) / radius, y + Math.sin(a) * rr, lf); };
    E.tri(centre, rim(a0, i), rim(a1, (i + 1) % n), C.out(th), [cMid, cRim, cRim]);
  }
}

// --- trunks -----------------------------------------------------------------------------------------------------------------------------------------
/** @param {Emit} E @param {number} x @param {number} z @param {number} rt top radius (0.25, or 0.3 for an old oak) @param {boolean} full the trees nearest the paths get every part, the others the furrows, roots and a moss patch only */
function barkTrunk(E, x, z, rt, full) {
  const rAt = (/** @type {number} */ y) => 0.35 + (rt - 0.35) * (y / 2);
  const C = column(10, rAt), h = (/** @type {number} */ k) => hash01(x, z, 400 + k);
  const base = h(0) * TAU;
  const nF = full ? RB.furrows : 5;
  for (let i = 0; i < nF; i++) { // dark furrows, running up and wandering a little
    const th0 = base + ((i + 0.25 + 0.5 * h(10 + i)) / nF) * TAU, y0 = 0.1 + 0.25 * h(20 + i), y1 = Math.min(1.5, y0 + 0.7 + 0.7 * h(30 + i));
    const w = 0.03 + 0.02 * h(40 + i), ws = [0.7, 1, 0.6], wob = [0, (h(50 + i) - 0.5) * 0.12, (h(60 + i) - 0.5) * 0.1];
    const ys = [y0, (y0 + y1) / 2, y1];
    const edge = (/** @type {number} */ j, /** @type {number} */ side) => C.pt(th0 + wob[j] + (side * w * ws[j]) / rAt(ys[j]), ys[j], 0.011 + 0.02 * ys[j]);
    const dark = scale3(BARK_DARK, 1.55 + 0.4 * h(70 + i));
    for (let j = 0; j < 2; j++) E.quad(edge(j, -1), edge(j, 1), edge(j + 1, 1), edge(j + 1, -1), C.out(th0), dark);
  }
  const nR = full ? RB.roots : 2;
  for (let i = 0; i < nR; i++) { // buttress roots: a low ridge from the trunk out into the ground
    const th = base + 0.5 + (i / nR) * TAU + (h(100 + i) - 0.5) * 0.5, d = [Math.sin(th), Math.cos(th)], t = [Math.cos(th), -Math.sin(th)], len = 0.3 + 0.2 * h(110 + i);
    const rIn = facetRad(10, rAt(0.3), th), rOut = 0.35 + len * 0.75, wi = 0.15, wo = 0.07;
    const at = (/** @type {number} */ rr, /** @type {number} */ y, /** @type {number} */ side, /** @type {number} */ wd) => [d[0] * rr + t[0] * side * wd, y, d[1] * rr + t[1] * side * wd];
    const Ai = at(rIn - 0.02, 0.3, 0, 0), Ao = at(rOut, 0.03, 0, 0), Li = at(rIn - 0.01, 0.02, -1, wi), Ri = at(rIn - 0.01, 0.02, 1, wi), Lo = at(rOut, -0.012, -1, wo), Ro = at(rOut, -0.012, 1, wo);
    const top = scale3(BARK, 0.92), foot = scale3(BARK, 0.62);
    E.quad(Li, Ai, Ao, Lo, [-t[0] * 0.7, 0.7, -t[1] * 0.7], [foot, top, mix(top, MOSS, 0.5), foot]);
    E.quad(Ai, Ri, Ro, Ao, [t[0] * 0.7, 0.7, t[1] * 0.7], [top, foot, foot, mix(top, MOSS, 0.5)]);
  }
  if (full ? h(130) < 0.9 : h(130) < 0.5) { // damp moss on the shaded (north) side, fading up into the bark
    const th0 = Math.PI + (h(131) - 0.5) * 0.5, top = [0.6, 0.95, 1.25, 0.95, 0.55].map((v, j) => v * (0.75 + 0.5 * h(140 + j)));
    const row = (/** @type {number} */ j, /** @type {number} */ k) => { const th = th0 + (j - 2) * 0.19, y = [0.04, top[j] * 0.5, top[j]][k]; return C.pt(th, y, 0.014 + 0.02 * y); };
    const colAt = (/** @type {number} */ j, /** @type {number} */ k) => { const edge = j === 0 || j === 4, fade = edge ? 0.85 : 1; return mix(BARK, mix(MOSS_DARK, MOSS, h(150 + j) * 0.6), k === 2 ? 0.1 : (k === 1 ? 0.7 : 0.95) * fade); };
    for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) E.quad(row(j, k), row(j + 1, k), row(j + 1, k + 1), row(j, k + 1), C.out(th0), [colAt(j, k), colAt(j + 1, k), colAt(j + 1, k + 1), colAt(j, k + 1)]);
  }
  if (!full) return;
  for (let j = 0; j < 10; j++) { // a damp, mossy foot: ragged, patchy, fading up into the bark (not a ring)
    if (h(170 + j) < 0.4) continue;
    const th = base + (j / 10) * TAU, hgt = 0.18 + 0.3 * h(180 + j), seg = TAU / 10 * 0.9;
    const cB = mix(BARK, MOSS_DARK, 0.7), cT = mix(BARK, MOSS, 0.12);
    E.quad(C.pt(th, 0.02, 0.013), C.pt(th + seg, 0.02, 0.013), C.pt(th + seg * 0.9, hgt, 0.015), C.pt(th + seg * 0.1, hgt * 0.8, 0.015), C.out(th + seg / 2), [cB, cB, cT, cT]);
  }
  const th = 0.6 + h(160) * 1.6; // lichen, on the sunny (east to south) side, low enough for the sway to leave it be
  patch(E, C, th, 0.55 + 0.6 * h(161), 0.07 + 0.04 * h(162), rAt(0.8), LICHEN, mix(LICHEN, BARK, 0.7), x * 7 + z, 0.02);
  if (h(163) < 0.6) patch(E, C, th + 0.4, 0.9 + 0.3 * h(164), 0.045, rAt(1), LICHEN_GOLD, mix(LICHEN_GOLD, BARK, 0.7), x * 3 + z * 5, 0.02);
}

// --- the Sun-warmed Rocks ----------------------------------------------------------------------------------------------------------------------------
/** @param {Emit} E @param {{ x: number, z: number, y: number, rTop: number, rBottom: number }} W @param {boolean} lite LOW: every other ledge, crack and lichen patch */
function warmRocks(E, W, lite) {
  const SIDES = 7, seg = TAU / SIDES, H = W.y, rAt = (/** @type {number} */ y) => W.rBottom + (W.rTop - W.rBottom) * (y / H), C = column(SIDES, rAt);
  const h = (/** @type {number} */ a, /** @type {number} */ b = 0) => hash01(W.x + a, W.z + b, 500);
  const rockAt = (/** @type {number} */ k) => scale3(ROCK, k);
  const has = (/** @type {number} */ lv, /** @type {number} */ f) => h(lv, f) > 0.14 && !(lite && (lv + f) % 2);
  for (let lv = 0; lv < 6; lv++) { // layered beds: a ledge on most faces at each level, so the courses read right round the rock (a few missing, each a little off in height)
    for (let f = 0; f < SIDES; f++) {
      if (!has(lv, f)) continue;
      const y0 = 0.18 + lv * 0.29 + (h(lv + 20, f) - 0.5) * 0.08, hh = 0.08 + 0.06 * h(lv + 40, f), L = 0.016 + 0.022 * h(lv + 60, f);
      const a = f * seg + 0.01, b = (f + 1) * seg - 0.01, mid = (f + 0.5) * seg, out = C.out(mid);
      const fb = (/** @type {number} */ th) => C.pt(th, y0, L), ft = (/** @type {number} */ th) => C.pt(th, y0 + hh, L), wb = (/** @type {number} */ th) => C.pt(th, y0 - 0.005, 0), wt = (/** @type {number} */ th) => C.pt(th, y0 + hh + 0.025, 0);
      const bed = [lin(0x958a78), lin(0x7c7a70), lin(0x9c8868), lin(0x847e72)][(lv + (f % 2)) % 4], tone = 0.8 + 0.25 * h(lv + 120, f);
      E.quad(fb(a), fb(b), ft(b), ft(a), out, scale3(bed, tone));
      E.quad(ft(a), ft(b), wt(b), wt(a), [0, 1, 0], scale3(bed, tone * 1.12));
      E.quad(wb(a), wb(b), fb(b), fb(a), [0, -1, 0], scale3(ROCK, 0.38));
      if (!has(lv, (f + SIDES - 1) % SIDES)) E.tri(fb(a), ft(a), wt(a), [-Math.cos(mid), 0, Math.sin(mid)], scale3(ROCK, 0.6));
      if (!has(lv, (f + 1) % SIDES)) E.tri(fb(b), ft(b), wt(b), [Math.cos(mid), 0, -Math.sin(mid)], scale3(ROCK, 0.6));
    }
  }
  for (let i = 0; i < (lite ? 3 : 6); i++) { // iron-stained bands
    const f = Math.floor(h(200 + i) * SIDES), y0 = 0.15 + 1.5 * h(210 + i), a = f * seg + seg * 0.05, b = (f + 1) * seg - seg * 0.05, mid = (f + 0.5) * seg;
    const rust = mix(ROCK, lin(0x9a6a3a), 0.45 + 0.2 * h(220 + i)), hh = 0.1 + 0.12 * h(230 + i);
    E.quad(C.pt(a, y0, 0.006), C.pt(b, y0, 0.006), C.pt(b, y0 + hh, 0.006), C.pt(a, y0 + hh, 0.006), C.out(mid), [rust, rust, mix(rust, ROCK, 0.7), mix(rust, ROCK, 0.7)]);
  }
  for (let i = 0; i < (lite ? 3 : 5); i++) { // cracks: thin, dark, tapering to nothing at both ends
    const f = (i * 3 + 1) % SIDES, th0 = (f + 0.2 + 0.6 * h(300 + i)) * seg, y1 = 1.2 + 0.6 * h(310 + i), y0 = y1 - 0.6 - 0.5 * h(320 + i), mid = (f + 0.5) * seg;
    const ys = [y1, y1 - (y1 - y0) * 0.35, y0 + (y1 - y0) * 0.2, y0], dx = [0, 0.04, -0.03, 0.02].map((v) => (v + (h(330 + i) - 0.5) * 0.04) / W.rBottom), ws = [0.002, 0.011, 0.008, 0.002];
    for (let j = 0; j < 3; j++) E.quad(C.pt(th0 + dx[j] - ws[j] / W.rBottom, ys[j], 0.008), C.pt(th0 + dx[j] + ws[j] / W.rBottom, ys[j], 0.008), C.pt(th0 + dx[j + 1] + ws[j + 1] / W.rBottom, ys[j + 1], 0.008), C.pt(th0 + dx[j + 1] - ws[j + 1] / W.rBottom, ys[j + 1], 0.008), C.out(mid), scale3(ROCK, 0.22));
  }
  for (let i = 0; i < (lite ? 6 : 12); i++) { // lichen: orange and pale grey-green, in clusters
    const th = (0.3 + i * 0.52 + (h(400 + i) - 0.5) * 0.4) % TAU, y = 0.35 + 1.4 * h(410 + i), gold = i % 3 !== 0;
    patch(E, C, th, y, 0.04 + 0.06 * h(420 + i), W.rBottom, gold ? LICHEN_GOLD : LICHEN, mix(gold ? LICHEN_GOLD : LICHEN, ROCK, 0.75), i * 31 + W.x);
  }
  const th0 = Math.PI + 0.1, rowOf = (/** @type {number} */ j, /** @type {number} */ k) => C.pt(th0 + (j - 3) * 0.2, [0.0, 0.3, 0.55][k] * (0.7 + 0.5 * hash01(j, 7, 501)) * (j === 0 || j === 6 ? 0.5 : 1), 0.012); // damp moss at the foot, shaded side
  const mcol = (/** @type {number} */ j, /** @type {number} */ k) => mix(MOSS_DARK, ROCK, k === 2 ? 1 : (j === 0 || j === 6 ? 0.55 : 0.12 + 0.3 * k));
  for (let j = 0; j < 6; j++) for (let k = 0; k < 2; k++) E.quad(rowOf(j, k), rowOf(j + 1, k), rowOf(j + 1, k + 1), rowOf(j, k + 1), C.out(th0), [mcol(j, k), mcol(j + 1, k), mcol(j + 1, k + 1), mcol(j, k + 1)]);
  // the cap: a ragged moss patch on the flat top, a little to one side
  const ox = (h(600) - 0.5) * 0.3, oz = (h(601) - 0.5) * 0.3, n = 9, ring = (/** @type {number} */ i) => { const a = (i / n) * TAU, rr = 0.34 * (0.6 + 0.5 * hash01(i, 5, 502)); return [ox + Math.cos(a) * rr, H + 0.004, oz + Math.sin(a) * rr]; };
  for (let i = 0; i < n; i++) E.tri([ox, H + 0.004, oz], ring(i), ring((i + 1) % n), [0, 1, 0], [mix(MOSS, ROCK, 0.1), mix(MOSS, ROCK, 0.75), mix(MOSS, ROCK, 0.75)]);
}

// --- the mossy boulders ------------------------------------------------------------------------------------------------------------------------------
/** @param {Emit} E @param {number} bx @param {number} bz @param {number} by */
function boulder(E, bx, bz, by) {
  const g = new THREE.DodecahedronGeometry(0.5, 0), p = g.attributes.position, base = lin(0x7f8a6c);
  for (let f = 0; f < 12; f++) {
    const v = /** @type {number[][]} */ ([]);
    for (let k = 0; k < 9; k++) v.push([p.getX(f * 9 + k), p.getY(f * 9 + k), p.getZ(f * 9 + k)]);
    const c = [0, 1, 2].map((a) => v.reduce((s, q) => s + q[a], 0) / 9), nl = Math.hypot(c[0], c[1], c[2]), n = [c[0] / nl, c[1] / nl, c[2] / nl];
    if (n[1] < 0 || by + c[1] < 0.12) continue;
    const m = clamp(0.25 + 0.75 * n[1] - 0.35 * n[2], 0, 1) * (0.7 + 0.3 * hash01(bx + f, bz, 503));
    const uniq = /** @type {number[][]} */ ([]);
    for (const q of v) if (!uniq.some((u) => Math.hypot(u[0] - q[0], u[1] - q[1], u[2] - q[2]) < 1e-4)) uniq.push(q);
    const lift = (/** @type {number[]} */ q, /** @type {number} */ s) => [bx + c[0] + (q[0] - c[0]) * s + n[0] * 0.014, by + c[1] + (q[1] - c[1]) * s + n[1] * 0.014, bz + c[2] + (q[2] - c[2]) * s + n[2] * 0.014];
    const mid = lift(c, 0), cMid = mix(base, m > 0.4 ? MOSS : MOSS_DARK, clamp(m * 1.35)), cRim = mix(base, MOSS_DARK, m * 0.45);
    // order round the face by the angle about its normal
    const ax = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]], ul = Math.hypot(u[0], u[1], u[2]), uu = u.map((q) => q / ul), vv = [n[1] * uu[2] - n[2] * uu[1], n[2] * uu[0] - n[0] * uu[2], n[0] * uu[1] - n[1] * uu[0]];
    uniq.sort((a, b) => Math.atan2((a[0] - c[0]) * vv[0] + (a[1] - c[1]) * vv[1] + (a[2] - c[2]) * vv[2], (a[0] - c[0]) * uu[0] + (a[1] - c[1]) * uu[1] + (a[2] - c[2]) * uu[2]) - Math.atan2((b[0] - c[0]) * vv[0] + (b[1] - c[1]) * vv[1] + (b[2] - c[2]) * vv[2], (b[0] - c[0]) * uu[0] + (b[1] - c[1]) * uu[1] + (b[2] - c[2]) * uu[2]));
    for (let i = 0; i < uniq.length; i++) E.tri(mid, lift(uniq[i], 0.97), lift(uniq[(i + 1) % uniq.length], 0.97), n, [cMid, cRim, cRim]);
    if (n[1] > 0.3 && hash01(bx, f, 504) < 0.7) { // a lichen speck on a lit face
      const t = [lift(c, 0.2).map((q, i) => q + uu[i] * 0.07), lift(c, 0.2).map((q, i) => q - uu[i] * 0.05 + vv[i] * 0.06), lift(c, 0.2).map((q, i) => q - uu[i] * 0.04 - vv[i] * 0.06)];
      E.tri(t[0], t[1], t[2], n, mix(LICHEN, LICHEN_GOLD, hash01(f, bz, 505)));
    }
  }
  g.dispose();
}

// --- the fallen log ----------------------------------------------------------------------------------------------------------------------------------
/** @param {Emit} E @param {number} L its length @param {boolean} lite LOW: half the furrows, one moss band, one fungus */
function fallenLog(E, L, lite) {
  const R = 0.42, Y = 0.5 - R, SIDES = 12, rAt = (/** @type {number} */ t) => R + (R * 0.9 - R) * ((t + L / 2) / L);
  const P = (/** @type {number} */ th, /** @type {number} */ t, lift = 0.01) => { const rad = facetRad(SIDES, rAt(t), th) + lift; return [rad * Math.sin(th), Y - rad * Math.cos(th), t]; };
  const out = (/** @type {number} */ th) => [Math.sin(th), -Math.cos(th), 0];
  const h = (/** @type {number} */ k) => hash01(L, k, 600);
  for (let i = 0; i < (lite ? 4 : 8); i++) { // furrows along the upper two thirds
    const th0 = Math.PI * 0.45 + (i / (lite ? 3 : 7)) * Math.PI * 1.1 + (h(i) - 0.5) * 0.2, t0 = -L / 2 + 0.3 + (L - 1.6) * h(10 + i), len = 0.7 + 0.8 * h(20 + i), w = 0.025 + 0.015 * h(30 + i), n = 3;
    const pts = [];
    for (let j = 0; j <= n; j++) pts.push({ t: t0 + (len * j) / n, th: th0 + (h(40 + i * 5 + j) - 0.5) * 0.1, w: w * (j === 0 || j === n ? 0.4 : 1) });
    for (let j = 0; j < n; j++) {
      const a = pts[j], b = pts[j + 1], e = (/** @type {{ t: number, th: number, w: number }} */ q, /** @type {number} */ s) => P(q.th + (s * q.w) / R, q.t, 0.009);
      E.quad(e(a, -1), e(a, 1), e(b, 1), e(b, -1), out(th0), scale3(BARK_DARK, 1.1));
    }
  }
  for (let k = 0; k < (lite ? 1 : 2); k++) { // moss along the top: a soft band fading into the bark
    const t0 = -L / 2 + 0.4 + k * (L * 0.5) + h(60 + k) * 0.4, len = 1.4 + 0.6 * h(70 + k), cols = 5, rows = 3;
    const at = (/** @type {number} */ j, /** @type {number} */ r) => { const th = Math.PI + (r - 1) * (0.3 + 0.12 * Math.sin(j * 2 + k)) * (r === 1 ? 0 : 1) * 1.2, t = t0 + (len * j) / cols; return P(th, t, 0.013); };
    const cAt = (/** @type {number} */ j, /** @type {number} */ r) => mix(BARK_MID, mix(MOSS_DARK, MOSS, h(80 + j + k * 7)), (r === 1 ? 0.95 : 0.2) * (j === 0 || j === cols ? 0.3 : 1));
    for (let j = 0; j < cols; j++) for (let r = 0; r < 2; r++) E.quad(at(j, r), at(j + 1, r), at(j + 1, r + 1), at(j, r + 1), [0, 1, 0], [cAt(j, r), cAt(j + 1, r), cAt(j + 1, r + 1), cAt(j, r + 1)]);
  }
  for (const end of [-1, 1]) { // the cut ends: growth rings and a check crack
    const t = (end * L) / 2 + end * 0.006, rr = rAt(end * L / 2) * 0.93, n = SIDES, o = [0, 0, end];
    const ringAt = (/** @type {number} */ i, /** @type {number} */ k) => { const a = (i / n) * TAU; return [Math.sin(a) * rr * k, Y - Math.cos(a) * rr * k, t]; };
    for (const [k0, k1, col] of /** @type {[number, number, number[]][]} */ ([[0.62, 0.68, scale3(BARK_MID, 0.7)], [0.3, 0.35, scale3(BARK_MID, 0.8)]])) {
      for (let i = 0; i < n; i++) if (ringAt(i, k0)[1] > 0.02 && ringAt(i + 1, k0)[1] > 0.02) E.quad(ringAt(i, k0), ringAt(i, k1), ringAt(i + 1, k1), ringAt(i + 1, k0), o, col); // (the lower part of the log is in the ground)
    }
    const a = Math.PI * (0.6 + 0.8 * h(90 + end)) - 0.07; // the check crack runs up from the heart
    const cr = (/** @type {number} */ ang) => [Math.sin(ang) * rr * 0.9, Y - Math.cos(ang) * rr * 0.9, t];
    E.tri([0, Y, t], cr(a), cr(a + 0.07), o, scale3(BARK_DARK, 1.1));
  }
  for (let i = 0; i < (lite ? 1 : 3); i++) { // bracket fungi on the lee side
    const th = Math.PI * 1.45 + (i - 1) * 0.4 + (h(100 + i) - 0.5) * 0.3, t = -L * 0.3 + i * L * 0.28 + (h(110 + i) - 0.5) * 0.4, r0 = 0.05 + 0.03 * h(120 + i), at = P(th, t, -0.01), o = out(th);
    const rim = (/** @type {number} */ a) => [at[0] + o[0] * r0 * 1.3 * Math.cos(a) * 0.9 + (a === 0 ? 0 : 0), at[1] + o[1] * r0 * 1.3 * Math.cos(a) * 0.9 + 0.01, at[2] + Math.sin(a) * r0 * 1.2];
    for (let k = 0; k < 4; k++) { const a0 = -Math.PI / 2 + (k / 4) * Math.PI, a1 = -Math.PI / 2 + ((k + 1) / 4) * Math.PI; E.tri(at, rim(a0), rim(a1), [0, 1, 0], [FUNGUS, scale3(FUNGUS, 0.8), scale3(FUNGUS, 0.8)]); }
  }
}

// --- placing it -------------------------------------------------------------------------------------------------------------------------------------
/** The LITE tier draws none, LOW about half. @param {string | { name?: string, bare?: boolean, rung?: number, shadows?: boolean } | null | undefined} tier */
export function tierLevel(tier) {
  const q = typeof tier === 'string' ? { name: tier } : tier;
  if (!q) return 1;
  const rung = q.rung ?? 0;
  if (q.bare === true || q.name === 'lite' || rung >= 7) return 0;
  return q.name === 'low' || q.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** The trees that get bark: the willows and (round-crowned, not birch) alders nearest the paths. Pure and seeded: the same records give the same list. @param {{ willows: TreeRec[], alders: TreeRec[] }} trees @param {readonly (readonly number[])[]} paths */
export function barkTrees(trees, paths) {
  const gap = (/** @type {TreeRec} */ t) => Math.min(...paths.map((s) => segDist(t.x, t.z, s[0], s[1], s[2], s[3])));
  const all = [...trees.willows.map((t) => ({ ...t, rt: 0.25 })), ...trees.alders.filter((t) => canopyKind(t.x, t.z) !== 'birch').map((t) => ({ ...t, rt: 0.25 }))];
  return all.sort((a, b) => gap(a) - gap(b) || a.x - b.x).slice(0, RB.trees);
}

/**
 * Builds the pass's one mesh. `spec` is the River's own records (nothing here reads river.js).
 * @param {import('three').Object3D} scene
 * @param {{ quality?: Parameters<typeof tierLevel>[0], trees: { willows: TreeRec[], alders: TreeRec[] }, oldWillow: TreeRec, rocks: Item[], warm: { x: number, z: number, y: number, rTop: number, rBottom: number }, log: { x: number, z: number, length: number, yaw: number }, paths: readonly (readonly number[])[] }} spec
 * @returns {{ mesh: import('three').Mesh, items: Item[] } | null}
 */
export function addRockAndBark(scene, spec) {
  const level = tierLevel(spec.quality);
  if (level <= 0) return null;
  const t = new Tris(), items = /** @type {Item[]} */ ([]);
  let trees = [{ ...spec.oldWillow, rt: 0.25 }, ...barkTrees(spec.trees, spec.paths)];
  if (level < 1) trees = trees.filter((_, i) => i % 2 === 0);
  for (const [i, tr] of trees.entries()) { barkTrunk(new Emit(t, tr.x, tr.z, tr.scale), tr.x, tr.z, tr.rt, i < (level < 1 ? 1 : RB.full)); items.push({ x: tr.x, z: tr.z, r: 0.6 * tr.scale + 0.3 }); }
  warmRocks(new Emit(t, spec.warm.x, spec.warm.z), spec.warm, level < 1); items.push({ x: spec.warm.x, z: spec.warm.z, r: 1.2 });
  spec.rocks.forEach((r, i) => { if (level >= 1 || i === 0) { boulder(new Emit(t, 0, 0), r.x, r.z, 0.3); items.push({ x: r.x, z: r.z, r: 0.8 }); } });
  const L = spec.log;
  fallenLog(new Emit(t, L.x, L.z, 1, L.yaw), L.length, level < 1);
  for (const k of [-0.33, 0, 0.33]) items.push({ x: L.x + Math.sin(L.yaw) * L.length * k, z: L.z + Math.cos(L.yaw) * L.length * k, r: L.length * 0.2 });
  const mesh = dressMesh([t.geometry()], { name: RB.name, side: THREE.FrontSide });
  scene.add(mesh);
  return { mesh, items };
}
