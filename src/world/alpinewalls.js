// ALPINE VILLAGE, beauty pass "landmark and walls": the fountain (the village's one landmark) and the big built faces round it. ONE merged mesh (one draw call) of coloured flat shapes laid a finger's width over the stage's boxes:
// the fountain basin in two courses of cut stone with a mossy foot; on every chalet and the dairy: corner quoins, the upper floor's windows (they were buried in the boards), door surrounds with planks, window crosses and lintels,
// rain streaks under the window boxes, a side window on each plaster wall, timber corner posts, the gable closed with vertical boards under dark bargeboards, shingle courses with a shadow line under each, a batten with its weighting stones, eave fascia and ridge cap.
// Nothing is a collider, a light or a clock: it is still, so reduced motion is already a pleasant still frame. Seeded only (hash01). LOW keeps every other unit (about half the triangles); LITE (no shadows) draws none.
// Part of the lazy stage (alpinestageb.js wraps the life slot with withWalls); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './alpineplan.js';
import { gy } from './alpinekit.js';
import { makeAcc, stoneRung, houses } from './alpinestone.js';

/** @typedef {ReturnType<typeof makeAcc>} Acc */
/** @typedef {number[]} V3 */
/** @typedef {((a: number, b: number, off: number) => V3) & { n: V3 }} Face a face of a house: (along, up (world y), out) -> a point; `n` points out */

const rgb = (/** @type {number} */ hex, tone = 0) => { const c = new THREE.Color(hex); if (tone) c.offsetHSL(0, 0, tone); return [c.r, c.g, c.b]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => a.map((v, i) => v + (b[i] - v) * t);
const STONE = [0xd2c7ae, 0xc2b69c, 0xb9ad94], TIMBER = [0x7a5a3e, 0x6a4d36, 0x8a6a48, 0x5e4636], DARK = 0x3b2b20, RED = 0xc8402e, MOSS = 0x4d5a34;

/** @type {(cx: number, cz: number, hw: number, hd: number, kind: 'S' | 'E' | 'W') => Face} */
function face(cx, cz, hw, hd, kind) {
  const f = kind === 'S' ? (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ o) => [cx + a, b, cz + hd + o]
    : kind === 'E' ? (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ o) => [cx + hw + o, b, cz - a]
      : (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ o) => [cx - hw - o, b, cz + a];
  return Object.assign(f, { n: kind === 'S' ? [0, 0, 1] : kind === 'E' ? [1, 0, 0] : [-1, 0, 0] });
}
const rq = (/** @type {Acc} */ acc, /** @type {Face} */ F, /** @type {number} */ hex, /** @type {number} */ a0, /** @type {number} */ b0, /** @type {number} */ a1, /** @type {number} */ b1, /** @type {number} */ off, tone = 0) => acc.quad(F(a0, b0, off), F(a1, b0, off), F(a1, b1, off), F(a0, b1, off), hex, F.n, tone);
/** A rectangle shaded from `lo` at the bottom to `hi` at the top (two colours, so a course or a block has a soft shadow edge). */
function gq(/** @type {Acc} */ acc, /** @type {Face} */ F, /** @type {number[]} */ lo, /** @type {number[]} */ hi, /** @type {number} */ a0, /** @type {number} */ b0, /** @type {number} */ a1, /** @type {number} */ b1, /** @type {number} */ off) {
  const p = F(a0, b0, off), q = F(a1, b0, off), r = F(a1, b1, off), s = F(a0, b1, off);
  acc.triv(p, q, r, lo, lo, hi, F.n); acc.triv(p, r, s, lo, hi, hi, F.n);
}

/** Corner quoins on the plaster: blocks alternating long and short, the long one on one face turning the corner as the short one on the next. */
function quoins(/** @type {Acc} */ acc, /** @type {import('./alpinestone.js').House} */ s) {
  const hw = s.bw / 2, hd = s.bd / 2, n = 4, bh = (s.plasterH - 0.26) / n;
  for (const sd of [-1, 1]) {
    const S = face(s.x, s.z, hw, hd, 'S'), T = face(s.x, s.z, hw, hd, sd > 0 ? 'E' : 'W');
    for (let k = 0; k < n; k++) {
      if (!acc.keep()) continue;
      const y0 = s.floor + 0.14 + k * bh, y1 = y0 + bh - 0.025, long = k % 2 === 0, w = long ? 0.58 : 0.34, wr = long ? 0.34 : 0.58;
      const lo = mix(rgb(STONE[Math.floor(hash01(s.x + sd, k, 111) * 3)]), rgb(0x6b6050), 0.22), hi = rgb(STONE[Math.floor(hash01(s.x + sd, k, 112) * 3)], 0.02);
      gq(acc, S, lo, hi, sd * hw - (sd > 0 ? w : 0), y0, sd * hw + (sd < 0 ? w : 0), y1, 0.04);
      gq(acc, T, lo, hi, -hd, y0, -hd + wr, y1, 0.04);
    }
  }
}

/** A window of glass (lit sky above, dark room below) with a cross and, when asked, a lintel, sill and red shutters. `off` is the wall's own offset. */
function window(/** @type {Acc} */ acc, /** @type {Face} */ F, /** @type {number} */ ca, /** @type {number} */ wy, /** @type {number} */ off, /** @type {{ w: number, h: number, shutters: boolean, glass: boolean, frame: boolean }} */ o) {
  const hw = o.w / 2;
  if (o.glass) gq(acc, F, rgb(0x5d717e), rgb(0xaec6d4), ca - hw, wy, ca + hw, wy + o.h, off);
  const t = 0.05;
  if (o.frame) { // the four frame boards, a pale stone sill and a heavy lintel
    rq(acc, F, DARK, ca - hw - t, wy - t, ca - hw, wy + o.h + t, off + 0.005); rq(acc, F, DARK, ca + hw, wy - t, ca + hw + t, wy + o.h + t, off + 0.005);
    rq(acc, F, 0xcfc3a8, ca - hw - 0.14, wy - 0.1, ca + hw + 0.14, wy - 0.01, off + 0.02);
    rq(acc, F, DARK, ca - hw - 0.12, wy + o.h, ca + hw + 0.12, wy + o.h + 0.13, off + 0.02);
  }
  rq(acc, F, DARK, ca - 0.012, wy, ca + 0.012, wy + o.h, off + 0.006); rq(acc, F, DARK, ca - hw, wy + o.h * 0.5 - 0.012, ca + hw, wy + o.h * 0.5 + 0.012, off + 0.006);
  if (o.shutters) for (const sd of [-1, 1]) rq(acc, F, RED, ca + sd * (hw + 0.05) - (sd > 0 ? 0 : 0.4), wy - 0.02, ca + sd * (hw + 0.05) + (sd > 0 ? 0.4 : 0), wy + o.h + 0.03, off + 0.015, sd * 0.02);
}

/** A rain streak: a narrow dark triangle under a sill, fading to the plaster at its point. */
function streak(/** @type {Acc} */ acc, /** @type {Face} */ F, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ len, /** @type {number} */ w, /** @type {number} */ off) {
  const d = rgb(0xa49778), pl = rgb(0xe0d3b6);
  acc.triv(F(a - w, b, off), F(a + w, b, off), F(a + w * 0.2, b - len, off), d, d, pl, F.n);
}

/** The front (south) face of a house: window dressing, door, posts. */
function front(/** @type {Acc} */ acc, /** @type {import('./alpinestone.js').House} */ s, /** @type {number} */ i) {
  const hw = s.bw / 2, hd = s.bd / 2, S = face(s.x, s.z, hw, hd, 'S'), T = face(s.x, s.z, hw + 0.1, hd + 0.1, 'S'), chalet = s.timberH > 0;
  // the door: pale stone jambs, a dark lintel, two plank joints
  const dw = chalet ? 0.475 : 0.45, dh = chalet ? 1.9 : 1.7, dz = chalet ? 0 : 0;
  if (acc.keep()) {
    rq(acc, S, 0xcfc3a8, dz - dw - 0.14, s.floor, dz - dw, s.floor + dh + 0.05, 0.1); rq(acc, S, 0xcfc3a8, dz + dw, s.floor, dz + dw + 0.14, s.floor + dh + 0.05, 0.1);
    rq(acc, S, DARK, dz - dw - 0.2, s.floor + dh, dz + dw + 0.2, s.floor + dh + 0.16, 0.115);
    for (const k of [-1, 1]) rq(acc, S, 0x2a1d14, dz + k * dw * 0.34 - 0.012, s.floor + 0.05, dz + k * dw * 0.34 + 0.012, s.floor + dh - 0.05, 0.1);
  }
  if (chalet) {
    const ground = s.floor + 1.0, upper = s.floor + 2.9;
    for (const sd of [-1, 1]) {
      const wx = sd * 2.0;
      if (acc.keep()) { // ground windows: the glass is the stage's; a cross, a lintel and the stains under the flower box
        rq(acc, S, DARK, wx - 0.95, ground + 0.9, wx + 0.95, ground + 1.04, 0.1); rq(acc, S, 0xcfc3a8, wx - 0.72, ground - 0.4, wx + 0.72, ground - 0.31, 0.06);
        for (const k of [-1, 1]) streak(acc, S, wx + k * 0.38, ground - 0.4, 0.85 + 0.4 * hash01(s.x + k, sd, 121), 0.07, 0.05);
      }
      if (acc.keep()) window(acc, T, wx, upper, 0.12, { w: 0.85, h: 0.85, shutters: true, glass: true, frame: true }); // the upper floor's windows, which the boards hid
    }
    // the upper floor's timber posts: the corners and one between the windows
    for (const sd of [-1, 1]) if (acc.keep()) { rq(acc, T, DARK, sd * (hw + 0.1) - (sd > 0 ? 0.2 : 0), s.floor + s.plasterH, sd * (hw + 0.1) + (sd < 0 ? 0.2 : 0), s.floor + s.plasterH + s.timberH, 0.115); rq(acc, face(s.x, s.z, hw + 0.1, hd + 0.1, sd > 0 ? 'E' : 'W'), DARK, -hd - 0.1, s.floor + s.plasterH, -hd + 0.1, s.floor + s.plasterH + s.timberH, 0.115); }
  } else if (acc.keep()) { // the dairy's one window: cross and lintel over the stage's glass
    const wx = 1.5;
    window(acc, S, wx, s.floor + 1.0, 0.09, { w: 0.7, h: 0.7, shutters: false, glass: false, frame: true });
    for (const k of [-1, 1]) streak(acc, S, wx + k * 0.25, s.floor + 0.88, 0.8, 0.06, 0.05);
  }
  void i;
}

/** The plaster's side walls: one small window each (glass, frame, red shutters), so no wall is blank. */
function sides(/** @type {Acc} */ acc, /** @type {import('./alpinestone.js').House} */ s) {
  const hw = s.bw / 2, hd = s.bd / 2;
  for (const kind of /** @type {const} */ (['E', 'W'])) {
    if (!acc.keep()) continue;
    const F = face(s.x, s.z, hw, hd, kind), sh = s.timberH > 0;
    window(acc, F, 0.4 * (kind === 'E' ? 1 : -1), s.floor + 1.15, 0.045, { w: 0.8, h: 0.85, shutters: sh, glass: true, frame: true });
  }
}

/** The south gable closed with vertical boards (a hay-loft hatch in the middle) and dark bargeboards along the rakes. */
function gable(/** @type {Acc} */ acc, /** @type {import('./alpinestone.js').House} */ s) {
  const R = s.roof, a = R.w / 2, zf = s.z + R.d / 2 + 0.035, n = 8, wb = R.w / n, hh = (/** @type {number} */ x) => R.h * (1 - Math.abs(x) / a);
  /** @type {V3} */ const hint = [0, 0, 1];
  for (let k = 0; k < n; k++) {
    if (!acc.keep()) continue;
    const xa = -a + k * wb, xb = xa + wb, c = rgb(TIMBER[Math.floor(hash01(s.x + k, s.z, 131) * 4)], (hash01(k, s.z, 132) - 0.5) * 0.06), d = mix(c, rgb(0x2a1d14), 0.35);
    const X = s.x, p = [X + xa + 0.012, R.y0, zf], q = [X + xb - 0.012, R.y0, zf], r = [X + xb - 0.012, R.y0 + hh(xb) - 0.06, zf], t = [X + xa + 0.012, R.y0 + hh(xa) - 0.06, zf];
    acc.triv(p, q, r, d, d, c, hint); acc.triv(p, r, t, d, c, c, hint);
  }
  const at = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ o) => [s.x + x, y, zf + o];
  if (acc.keep()) { // the hatch: a dark opening
    const y = R.y0 + R.h * 0.28;
    acc.quad(at(-0.38, y + 0.1, 0.02), at(0.38, y + 0.1, 0.02), at(0.38, y + 0.7, 0.02), at(-0.38, y + 0.7, 0.02), 0x2a1d14, hint);
  }
  if (acc.keep()) for (const sd of [-1, 1]) { // the bargeboards, thick and dark, along both rakes
    const k = 0.22;
    acc.quad(at(sd * a, R.y0, 0.012), at(0, R.y0 + R.h, 0.012), at(0, R.y0 + R.h - k, 0.012), at(sd * a * (1 - k / R.h), R.y0, 0.012), DARK, hint);
  }
}

/** One roof slope: shingle courses with a shadow edge under each, a fascia along the eave, a ridge cap, and a batten with its weighting stones. */
function slope(/** @type {Acc} */ acc, /** @type {import('./alpinestone.js').House} */ s, /** @type {number} */ side) {
  const R = s.roof, a = R.w / 2, L = Math.hypot(a, R.h), ux = (-side * a) / L, uy = R.h / L; // up the slope
  const o = [s.x + side * a, R.y0, s.z - R.d / 2], nrm = [(side * R.h) / L, a / L, 0];
  const pt = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ off) => [o[0] + ux * v + nrm[0] * off, o[1] + uy * v + nrm[1] * off, o[2] + u];
  const base = rgb(R.hex), courses = Math.max(5, Math.round(L / 0.8)), ch = L / courses;
  for (let k = 0; k < courses; k++) {
    if (!acc.keep()) continue;
    const tone = (hash01(s.x + k, s.z + side, 141) - 0.5) * 0.08 + (k % 2 ? 0.03 : -0.01), top = rgb(R.hex, tone + 0.02), lo = mix(rgb(R.hex, tone), rgb(0x1e150f), 0.5), b0 = k * ch + 0.02, b1 = (k + 1) * ch;
    const lt = lo, tt = top, ua = 0.02, ub = R.d - 0.02;
      acc.triv(pt(ua, b0, 0.02), pt(ub, b0, 0.02), pt(ub, b1, 0.02), lt, lt, tt, nrm); acc.triv(pt(ua, b0, 0.02), pt(ub, b1, 0.02), pt(ua, b1, 0.02), lt, tt, tt, nrm);
  }
  void base;
  const strip = (/** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ hex, /** @type {number} */ off) => acc.quad(pt(0, v0, off), pt(R.d, v0, off), pt(R.d, v1, off), pt(0, v1, off), hex, nrm);
  if (acc.keep()) strip(0, 0.17, DARK, 0.04); // the fascia
  const v = L * 0.45;
  if (acc.keep()) { // the batten and the stones that hold the shingles down
    strip(v, v + 0.1, 0x3b2b20, 0.036);
    for (let k = 0; k < 3; k++) {
      const u = R.d * (0.2 + 0.3 * k + 0.05 * (hash01(s.x + k, side, 143) - 0.5)), w = 0.2 + 0.08 * hash01(s.x, k, 144), c = [0x7d776a, 0x6b665a, 0x75705f][k % 3];
      const p = [pt(u - w, v - 0.12, 0.04), pt(u + w, v - 0.12, 0.04), pt(u + w * 0.8, v + 0.22, 0.04), pt(u - w * 0.8, v + 0.22, 0.04)], top = pt(u, v + 0.05, 0.27);
      for (let j = 0; j < 4; j++) acc.tri(p[j], p[(j + 1) % 4], top, c, nrm, j === 0 ? 0.07 : j === 2 ? -0.06 : 0);
    }
  }
}

/** The fountain's basin: two courses of cut stone, each block its own tone and set a hair proud so the mortar shows between, the lower course shaded to moss at its foot. */
function basin(/** @type {Acc} */ acc) {
  const F = P.FOUNTAIN, N = 18, r = F.r, g0 = gy(F.x, F.z + r) - 0.15, top = gy(F.x, F.z) + 0.55, apo = r * Math.cos(Math.PI / N);
  const yTop = top - 0.14, yMid = yTop - 0.36;
  const stone = rgb(P.LOOK.stone);
  const pt = (/** @type {number} */ i, /** @type {number} */ t, /** @type {number} */ y) => {
    const a0 = (2 * Math.PI * i) / N, a1 = (2 * Math.PI * (i + 1)) / N, am = (a0 + a1) / 2;
    const x = r * (Math.sin(a0) * (1 - t) + Math.sin(a1) * t) + Math.sin(am) * 0.014, z = r * (Math.cos(a0) * (1 - t) + Math.cos(a1) * t) + Math.cos(am) * 0.014;
    return [F.x + x, y, F.z + z];
  };
  void apo;
  for (let i = 0; i < N; i++) {
    const am = (2 * Math.PI * (i + 0.5)) / N, hint = [Math.sin(am), 0, Math.cos(am)];
    const ground = gy(F.x + Math.sin(am) * r, F.z + Math.cos(am) * r), yb = Math.max(g0, ground - 0.03);
    const tone = (/** @type {number} */ k) => (hash01(i, k, 151) - 0.5) * 0.15;
    if (acc.keep()) { // upper course: a block on each facet, a little lighter at its top edge
      const c = rgb(P.LOOK.stone, tone(1)), lo = mix(c, rgb(0x6b6050), 0.14), hi = mix(c, rgb(0xf0ead8), 0.1);
      const p = pt(i, 0.03, yMid + 0.015), q = pt(i, 0.97, yMid + 0.015), u = pt(i, 0.97, yTop), w = pt(i, 0.03, yTop);
      acc.triv(p, q, u, lo, lo, hi, hint); acc.triv(p, u, w, lo, hi, hi, hint);
    }
    // lower course: blocks that straddle the facet edges (staggered against the upper), damp and green at the foot
    for (const [ta, tb, ia, ib] of [[0, 1, i, i]]) {
      void ia; void ib;
      if (yMid - yb < 0.05 || !acc.keep()) continue;
      const c = mix(stone, [0.5, 0.5, 0.5], 0), blk = mix(c, rgb(0x8c8573), 0.12 + 0.18 * hash01(i, ta, 152)), foot = mix(blk, mix(rgb(MOSS), rgb(0x6c7a40), hash01(i, ta, 153)), 0.7);
      const yy = Math.max(yb, yMid - 0.36), a = 0.03, b = 0.97;
      const p = pt(i, a, yy), q = pt(i, b, yy), u = pt(i, b, yMid - 0.015), w = pt(i, a, yMid - 0.015);
      acc.triv(p, q, u, foot, foot, blk, hint); acc.triv(p, u, w, foot, blk, blk, hint);
    }
  }
}

/** Everything, into one accumulator. */
export function wallsAll(/** @type {Acc} */ acc) {
  basin(acc);
  houses().forEach((s, i) => { quoins(acc, s); front(acc, s, i); sides(acc, s); gable(acc, s); slope(acc, s, 1); slope(acc, s, -1); });
}

/** Adds the walls pass to the world's life object (same object back): its dispose takes the mesh away too. */
export function withWalls(/** @type {{ dispose: () => void }} */ life, /** @type {{ scene: THREE.Scene, tier?: Parameters<typeof stoneRung>[0] }} */ ctx) {
  const walls = createAlpineWalls(ctx), done = life.dispose;
  life.dispose = () => { walls.dispose(); done.call(life); };
  return life;
}

/** The pass for the world's life(): one mesh (or none on LITE). Still, so `update` does nothing and reduced motion is the same picture. */
export function createAlpineWalls(/** @type {{ scene: THREE.Scene, tier?: Parameters<typeof stoneRung>[0] }} */ ctx) {
  const rung = stoneRung(ctx.tier);
  if (rung === 'lite') return { update() {}, dispose() {}, triangles: 0, mesh: null };
  const acc = makeAcc(rung === 'low');
  wallsAll(acc);
  const geo = acc.geometry(), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'alpine:walls';
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  ctx.scene.add(mesh);
  return { update() {}, dispose() { ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); }, triangles: acc.triangles(), mesh };
}
