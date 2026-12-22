// =============================================================================
// SUNREED, THE BUILT SURFACES (a beauty pass: the landmark and the walls). What the village is made of, drawn the way it is really built: the long dry-stone wall in full courses of uneven blocks (a dark core
// showing in the joints, a worn capstone with a chamfer, sand drifted against its foot, three places where the top has fallen), the three clay granaries as ridged coil-built drums (a plinth, five bands, plaster
// patches, a framed doorway, a small window and a hatch under a domed top) and the six market stalls (forked posts and rails, one sagging cloth with thin seams, a planked counter, baskets and pots).
// These REPLACE the plain boxes and drums the stage drew (sunreedlife.js takes them away when it draws these; LITE keeps them). One merged mesh, drawn once, built from numbers only: XX
// place, no random calls, no clock, nothing moves (reduced motion changes nothing). Built where the walk loads the lazy stage (sunreedstageb.js's life). LOW keeps every piece with fewer stones, bands and goods.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';
import { Raw, tone, shade } from './sunreedraw.js';
import { makeSunreedMonument } from './sunreedmonument.js';
import { tierName } from './natureplantbase.js';

/** @typedef {import('./sunreedraw.js').V3} V3 */
const STONES = [0xdcc594, 0xd0b682, 0xc7ab78, 0xe2cf9f, 0xd5bb8a, 0xcaae80];
const CORE = 0x9c8458;
const CLOTH = [0xc9553c, 0x3f7f8a, 0xd9a43a, 0x8a5a8c, 0x5a8f55, 0xc9553c];
const WOOD = 0x6e5435, WOOD_PALE = 0x8a6a45;

// ---- the wall ----------------------------------------------------------------------------------------------------------------------------------------------------
const WALLX = Object.freeze({ face: -42.72, back: -43.42 });
/** The three places the top has come down (z centre, length), clear of the Lookout bench (z -14) so the long look stays whole. */
const FALLS = Object.freeze([[-26, 2.6], [6, 2.2], [28, 2.8], [-34, 1.8]]);
const fallAt = (/** @type {number} */ z) => FALLS.find(([c, l]) => Math.abs(z - c) < l / 2 + 0.3) ?? null;

function drawWall(/** @type {Raw} */ r, /** @type {boolean} */ lo) {
  const y0 = P.sandY(P.WALL.x), Z0 = P.WALL.minZ, Z1 = P.WALL.maxZ, { face, back } = WALLX;
  const hc = lo ? [0.5, 0.42] : [0.34, 0.3, 0.26], L = lo ? 2.4 : 1.25, capH = 0.15;
  const topC = hc.reduce((a, b) => a + b, 0);
  // the core: a dark rubble body behind the face, lower where the top has fallen
  const core = tone(CORE);
  let z = /** @type {number} */ (Z0);
  while (z < Z1) {
    const f = fallAt(z + 0.01);
    let z1 = /** @type {number} */ (Z1);
    for (const [c, l] of FALLS) { const a = c - l / 2, b = c + l / 2; if (f ? b > z : a > z) z1 = Math.min(z1, f ? b : a); }
    const h = f ? hc[0] + hc[1] : topC;
    r.box((face - 0.07 + back) / 2, y0 + h / 2, (z + z1) / 2, face - 0.07 - back, h, z1 - z, core, '+x+y+z-z-x');
    z = z1;
  }
  // the courses: running bond, every block its own length, depth, height and tone
  let acc = 0;
  hc.forEach((h, c) => {
    const base = y0 + acc;
    acc += h;
    let zz = Z0 - hash01(c, 1, 301) * L * 0.8, k = 0;
    while (zz < Z1) {
      const len = L * (0.7 + 0.6 * hash01(c, k, 302)), a = Math.max(zz + 0.025, Z0), b = Math.min(zz + len - 0.025, Z1);
      zz += len; k++;
      const mid = (a + b) / 2, f = fallAt(mid);
      if (b <= a) continue;
      const top = c === hc.length - 1;
      const lost = top && f ? hash01(mid, c, 303) : 1; // at a fall the last course is ragged: a few low stumps
      if (top && f && lost < 0.4) continue;
      const hh = h * (0.93 + 0.1 * hash01(mid, c, 304)) * (top && f ? 0.4 + 0.5 * lost : 1);
      const dx = (hash01(mid, c, 305) - 0.4) * 0.09, x = face + dx;
      const col = tone(STONES[Math.floor(hash01(mid, c, 306) * STONES.length) % STONES.length], hash01(mid, c, 307) * 2 - 1);
      const ca = shade(col, c === 0 ? 0.8 : 0.93);
      r.quad([x, base, a], [x, base, b], [x, base + hh, b], [x, base + hh, a], ca, ca, col, col, [1, 0, 0]);
      if (top && f) r.flat([x, base + hh, a], [x, base + hh, b], [x - 0.5, base + hh, b], [x - 0.5, base + hh, a], shade(col, 1.08), [0, 1, 0]); // a broken top
    }
  });
  // the capstones: wider and rounder, a chamfer on the worn front edge, a lighter weathered top
  const cap = hc.length ? y0 + acc : y0;
  let zc = Z0 - hash01(9, 1, 311) * 0.5, k = 0;
  const CL = lo ? 1.6 : 1.0;
  while (zc < Z1) {
    const len = CL * (0.75 + 0.5 * hash01(k, 2, 312)), a = Math.max(zc + 0.02, Z0), b = Math.min(zc + len - 0.02, Z1);
    zc += len; k++;
    const mid = (a + b) / 2;
    if (b <= a || fallAt(mid)) continue;
    const h = capH * (0.8 + 0.5 * hash01(mid, 3, 313)), x = face + 0.07, col = tone(STONES[Math.floor(hash01(mid, 4, 314) * STONES.length) % STONES.length], hash01(mid, 5, 315) * 2 - 1);
    const lite = shade(col, 1.07), dark = shade(col, 0.78);
    if (lo) {
      r.quad([x, cap, a], [x, cap, b], [x, cap + h, b], [x, cap + h, a], dark, dark, col, col, [1, 0, 0]);
      r.flat([x, cap + h, a], [x, cap + h, b], [back + 0.1, cap + h, b], [back + 0.1, cap + h, a], lite, [0, 1, 0]);
    } else {
      r.quad([x, cap, a], [x, cap, b], [x, cap + h - 0.05, b], [x, cap + h - 0.05, a], dark, dark, col, col, [1, 0, 0]);
      r.quad([x, cap + h - 0.05, a], [x, cap + h - 0.05, b], [x - 0.06, cap + h, b], [x - 0.06, cap + h, a], col, col, lite, lite, [0.7, 0.7, 0]);
      r.flat([x - 0.06, cap + h, a], [x - 0.06, cap + h, b], [back + 0.1, cap + h, b], [back + 0.1, cap + h, a], lite, [0, 1, 0]);
    }
  }
  // the end faces of the core and the capstones' far side (seen from the bank's ends)
  const sand = tone(0xd0b682);
  for (let q = Z0; q < Z1; q += lo ? 2.8 : 1.4) { // sand drifted against the foot, in patches
    if (hash01(q, 1, 321) < 0.28) continue;
    const h = 0.05 + 0.09 * hash01(q, 2, 322), reach = 0.9 + 0.8 * hash01(q, 3, 323), b = q + 1.4 + (hash01(q, 4, 324) - 0.5) * 0.4;
    r.tri([face, y0 + h, q], [face, y0 + h, b], [face + reach, y0 + 0.016, (q + b) / 2], shade(sand, 1.02), shade(sand, 1.02), sand, [0, 1, 0]);
    r.tri([face, y0 + h, q], [face + reach, y0 + 0.016, (q + b) / 2], [face + reach * 0.5, y0 + 0.016, q - 0.2], shade(sand, 1.02), sand, sand, [0, 1, 0]);
  }
  for (const [c, l] of FALLS) { // the fallen blocks at the foot of each fall
    for (let i = 0; i < (lo ? 2 : 5); i++) {
      const s = 0.22 + 0.2 * hash01(c, i, 331), zz = c + (hash01(c, i, 332) - 0.5) * (l + 0.8), xx = face + 0.25 + hash01(c, i, 333) * 0.6;
      r.box(xx, y0 + s * 0.4, zz, s * 1.3, s * 0.8, s, tone(STONES[i % STONES.length], hash01(c, i, 334) * 2 - 1), '+x-x+y+z-z', { yaw: hash01(c, i, 335) * 3, ao: 0.2 });
    }
  }
}

// ---- the granaries -------------------------------------------------------------------------------------------------------------------------------------------------
const CLAY = 0xc98f5a, CLAY_DARK = 0x9a6a3e, PLASTER = 0xdcb88a, DOOR = 0x3a281c;

/** One coil-built clay granary at (s.x, s.z): ridged bands, plaster patches, a doorway toward the path (`face` is the turn it looks), a window and a hatch. */
function drawGranary(/** @type {Raw} */ r, /** @type {{ x: number, z: number, r: number }} */ s, /** @type {number} */ i, /** @type {boolean} */ lo) {
  const R = s.r, bands = lo ? 2 : 4, sides = lo ? 8 : 10, y0 = P.sandY(s.x), face = [0.15, -0.45, 0.75][i % 3];
  const bulge = (/** @type {number} */ y) => 0.94 + 0.07 * Math.sin(Math.min(1, Math.max(0, (y - 0.2) / 1.25)) * Math.PI);
  /** @type {number[][]} */ const prof = [[1.04 * R, 0], [1.04 * R, 0.17], [0.97 * R, 0.19], [0.97 * R, 0.22]];
  const kinds = [0, 0, 0]; // the rows' kind: 0 plinth, 1 a band's face, 2 a recess
  const step = 1.25 / bands;
  for (let b = 0; b < bands; b++) {
    const ys = 0.22 + b * step;
    prof.push([(bulge(ys) - 0.01) * R, ys + 0.015], [(bulge(ys + 0.05) + 0.035) * R, ys + 0.06], [(bulge(ys + step * 0.85) + 0.03) * R, ys + step * 0.85]);
    kinds.push(1, 1, 2);
  }
  const topY = 0.22 + bands * step;
  prof.push([0.9 * R, topY + 0.08], [0.78 * R, topY + 0.24], [0.56 * R, topY + 0.4], [0.34 * R, topY + 0.5], [0.3 * R, topY + 0.54]);
  kinds.push(3, 3, 3, 3);
  /** @param {number} row @param {number} side */
  const colour = (row, side) => {
    const k = kinds[row] ?? 3, th = (side / sides) * Math.PI * 2, band = Math.max(0, Math.floor((row - 4) / 3)), blk = hash01(i * 11 + band, Math.floor(side / 2), 341);
    if (row === 0 || row === 1) return tone(0xb09870, hash01(row, side, 344) - 0.5); // the stone plinth
    let hex = CLAY, j = (hash01(i, band, 345) - 0.5) * 0.9 + (hash01(row, side, 346) - 0.5) * 0.25; // a tone for each band, a hair of change from side to side
    if (k === 3) hex = row === kinds.length - 5 ? 0xe2c9a0 : CLAY; // the whitewashed shoulder line
    if (k !== 3 && blk > 0.9) { hex = PLASTER; j = 0; } else if (k !== 3 && blk < 0.05) hex = CLAY_DARK; // a fresh plaster patch (a whole block of the wall), and a worn place
    let c = tone(hex, j);
    const away = Math.abs(Math.atan2(Math.sin(th - face), Math.cos(th - face))); // rain runs down from the door's lintel
    if (away < 0.4 && k !== 3 && band < 2) c = shade(c, 0.85);
    return row > 5 ? shade(c, 1 + 0.02 * (row - 5)) : c;
  };
  r.lathe(s.x, y0, s.z, prof, sides, colour, 0);
  // the hatch on top: a clay lid on a short neck, with a lug
  const hy = topY + 0.54;
  r.lathe(s.x, y0, s.z, [[0.34 * R, hy], [0.36 * R, hy + 0.03], [0.36 * R, hy + 0.1], [0.2 * R, hy + 0.2], [0.05 * R, hy + 0.24]], lo ? 6 : 8, (k, side) => tone(k === 0 ? 0xa87a4a : CLAY_DARK, hash01(side, i, 343) * 2 - 1));
  // the doorway: a dark opening in a timber frame with a stone sill, on the side toward the path
  const dir = [Math.cos(face), Math.sin(face)], yaw = -face, rd = 1.0 * R + 0.015;
  const at = (/** @type {number} */ out, /** @type {number} */ up) => /** @type {[number, number, number]} */ ([s.x + dir[0] * (rd + out), y0 + up, s.z + dir[1] * (rd + out)]);
  const dp = at(0, 0.62), jp = at(0.04, 0.5);
  r.box(dp[0], dp[1], dp[2], 0.05, 0.84, 0.46, tone(DOOR), '+x', { yaw });
  for (const sd of [-1, 1]) { // posts
    const p = [jp[0] - dir[1] * sd * 0.29, jp[1], jp[2] + dir[0] * sd * 0.29];
    r.box(p[0], p[1], p[2], 0.12, 0.94, 0.08, tone(WOOD, sd), '+x-z+z', { yaw, ao: 0.15 });
  }
  const lp = at(0.045, 1.04);
  r.box(lp[0], lp[1], lp[2], 0.14, 0.1, 0.74, tone(WOOD_PALE), '+x+y+z-z', { yaw }); // the lintel
  const sp = at(0.1, 0.05);
  r.box(sp[0], sp[1], sp[2], 0.26, 0.1, 0.62, tone(0xb7a07a), '+x+y+z-z', { yaw, ao: 0.15 }); // the doorstep
  if (!lo) { // a small window high up, a stone sill, and the shadow under the shoulder
    const wa = face + 1.0, wd = [Math.cos(wa), Math.sin(wa)], wr = 0.98 * R + 0.03, wp = /** @type {V3} */ ([s.x + wd[0] * wr, y0 + 1.15, s.z + wd[1] * wr]);
    r.box(wp[0], wp[1], wp[2], 0.06, 0.22, 0.2, tone(DOOR), '+x', { yaw: -wa });
    r.box(wp[0] + wd[0] * 0.03, wp[1] - 0.14, wp[2] + wd[1] * 0.03, 0.12, 0.05, 0.3, tone(0xb7a07a), '+x+y+z-z', { yaw: -wa });
  }
}

// ---- the stalls -------------------------------------------------------------------------------------------------------------------------------------------------------
/** One market stall at (s.x, s.z) opening toward the lane (`f` = +1 or -1 along x). */
function drawStall(/** @type {Raw} */ r, /** @type {{ x: number, z: number }} */ s, /** @type {number} */ i, /** @type {boolean} */ lo) {
  const f = s.x < P.MARKET.x ? 1 : -1, cx = s.x, cz = s.z, w = [0.6, 0.55];
  const wood = (/** @type {number} */ j) => tone(WOOD, j), cloth = tone(CLOTH[i % CLOTH.length], hash01(cx, cz, 3) - 0.5);
  const hBack = 2.28, hFront = 2.0;
  // forked posts and the rails they carry
  for (const [dx, dz, h] of [[-w[0], -w[1], hBack + 0.1], [-w[0], w[1], hBack + 0.1], [w[0], -w[1], hFront + 0.1], [w[0], w[1], hFront + 0.1]]) {
    r.lathe(cx + f * dx, 0, cz + dz, [[0.06, 0], [0.045, h]], 5, (k, side) => wood(hash01(side, cx + dz, 351) * 2 - 1));
  }
  r.box(cx - f * w[0], hBack - 0.02, cz, 0.08, 0.08, 1.3, wood(1), '+x-x+y-y');
  r.box(cx + f * w[0], hFront - 0.02, cz, 0.08, 0.08, 1.3, wood(-1), '+x-x+y-y');
  const slope = Math.atan2(hBack - hFront, 2 * w[0]);
  for (const dz of [-w[1], w[1]]) r.box(cx, (hBack + hFront) / 2 - 0.02, cz + dz, 2 * w[0] + 0.14, 0.07, 0.07, wood(0.5), '+z-z+y-y', { roll: -f * slope });
  // the cloth: one colour, sagging between the rails, thin darker seams, a hanging front edge
  const nu = lo ? 1 : 3, nv = lo ? 1 : 2, W = 0.88, D = 0.8;
  const sheet = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ drop) => {
    const t = (v + 1) / 2, sag = 0.07 * (1 - u * u) * (1 - 0.5 * Math.abs(v)); // v -1 back .. +1 front
    return /** @type {V3} */ ([cx + f * v * D, hBack - (hBack - hFront) * t + 0.07 - sag - drop, cz + u * W]);
  };
  const lining = shade(cloth, 0.74), seam = shade(cloth, 0.7);
  for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) {
    const u0 = -1 + (2 * a) / nu, u1 = -1 + (2 * (a + 1)) / nu, v0 = -1 + (2 * b) / nv, v1 = -1 + (2 * (b + 1)) / nv;
    r.flat(sheet(u0, v0, 0), sheet(u1, v0, 0), sheet(u1, v1, 0), sheet(u0, v1, 0), shade(cloth, 1 + 0.04 * (b - 1)), [0, 1, 0]);
    r.flat(sheet(u0, v0, 0.02), sheet(u1, v0, 0.02), sheet(u1, v1, 0.02), sheet(u0, v1, 0.02), lining, [0, -1, 0]);
    if (!lo && a > 0) { // a seam along each join, a hair above the cloth
      const e = 0.014;
      r.flat([sheet(u0, v0, 0)[0], sheet(u0, v0, 0)[1] + 0.006, sheet(u0, v0, 0)[2] - e], [sheet(u0, v1, 0)[0], sheet(u0, v1, 0)[1] + 0.006, sheet(u0, v1, 0)[2] - e], [sheet(u0, v1, 0)[0], sheet(u0, v1, 0)[1] + 0.006, sheet(u0, v1, 0)[2] + e], [sheet(u0, v0, 0)[0], sheet(u0, v0, 0)[1] + 0.006, sheet(u0, v0, 0)[2] + e], seam, [0, 1, 0]);
    }
  }
  for (let a = 0; a < nu; a++) { // the valance hanging from the front edge, its hem a darker band
    const u0 = -1 + (2 * a) / nu, u1 = -1 + (2 * (a + 1)) / nu, p0 = sheet(u0, 1, 0), p1 = sheet(u1, 1, 0), p2 = sheet(u1, 1, 0.2), p3 = sheet(u0, 1, 0.2);
    r.quad(p3, p2, p1, p0, shade(cloth, 0.9), shade(cloth, 0.9), cloth, cloth, [f, 0, 0]);
    r.quad(p0, p1, p2, p3, lining, lining, lining, lining, [-f, 0, 0]);
    if (!lo) r.flat(sheet(u0, 1, 0.2), sheet(u1, 1, 0.2), [p2[0] + f * 0.003, p2[1] - 0.045, p2[2]], [p3[0] + f * 0.003, p3[1] - 0.045, p3[2]], seam, [f, 0, 0]);
  }
  // the counter: a plank top of uneven boards on a framed front of upright planks
  const ox = cx + f * 0.1, top = 0.82;
  r.box(ox, 0.4, cz, 0.6, 0.8, 1.04, tone(0x6e5538), '+x+z-z-x');
  const wid = [0.38, 0.3, 0.36];
  let zp = cz - 0.55;
  wid.forEach((wv, k) => { r.box(ox, top + 0.02, zp + wv / 2, 0.74 + 0.02 * k, 0.05, wv - 0.012, tone(WOOD_PALE, hash01(cx, k, 352) * 2 - 1), '+y+x-x', { top: tone(0xa68355, k) }); zp += wv; });
  const pw = lo ? [0.52, 0.52] : [0.2, 0.28, 0.17, 0.25, 0.14];
  let zq = cz - 0.5;
  pw.forEach((wv, k) => { r.box(ox + f * 0.31, 0.38, zq + wv / 2, 0.03 + 0.01 * (k % 2), 0.74, wv - 0.012, tone(k % 2 ? 0x8d7048 : 0x9b7a4e, hash01(cx, k, 353) * 2 - 1), f > 0 ? '+x+z-z' : '-x+z-z'); zq += wv; });
  // the goods: baskets heaped with fruit, a pot
  const fruit = [0xc9553c, 0xd9a43a, 0x7aa04a, 0xb86a3c][i % 4], FR = [0xd9a43a, 0xc9553c, 0x8c5a3a][(i + 1) % 3];
  const goods = lo ? 0 : 2;
  for (let k = 0; k < goods; k++) {
    const gz = cz - 0.28 + k * 0.5, gx = ox + f * 0.02, by = top + 0.045;
    r.lathe(gx, by, gz, [[0.13, 0], [0.19, 0.12], [0.2, 0.16]], 6, (q, side) => tone(side % 2 ? 0xa8854f : 0x8f6e3e));
    r.shape(new THREE.IcosahedronGeometry(0.19, 0), gx, by + 0.15, gz, tone(k ? FR : fruit, hash01(i, k, 354)), { sy: 0.55 });
  }
  if (!lo) {
    r.lathe(ox - f * 0.1, top + 0.045, cz + 0.42, [[0.06, 0], [0.12, 0.09], [0.1, 0.19], [0.06, 0.24]], 6, (k, side) => tone([0xb86a3c, 0xd9b36a, 0x8c5a3a][(i + side) % 3], side));
  }
}

/**
 * The built surfaces, ready for the scene (one draw call), and the monuments' (one).
 * @param {{ tier?: import('./natureplantbase.js').TierLike }} [o]
 */
export function makeSunreedBuilt(o = {}) {
  const tier = tierName(o.tier), lo = tier === 'low';
  const group = new THREE.Group();
  group.name = 'sunreed:builtgroup';
  /** @type {THREE.Material[]} */ const mats = [];
  if (tier === 'lite') return { object: group, stats: { draws: 0, triangles: 0, wall: 0, granaries: 0, stalls: 0, monuments: 0 }, dispose() {}, tier };
  const r = new Raw(), mark = (/** @type {THREE.Mesh} */ m, /** @type {boolean} */ cast) => { m.castShadow = cast; m.receiveShadow = true; if (!cast) m.userData.noCast = true; Object.assign(m.userData, { noContactShadow: true, noMerge: true }); return m; };
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  mats.push(mat);
  drawWall(r, lo);
  const wallTris = r.triangles;
  P.STORES.forEach((s, i) => drawGranary(r, s, i, lo));
  const granTris = r.triangles - wallTris;
  P.STALLS.forEach((s, i) => drawStall(r, s, i, lo));
  const geo = r.build();
  const built = mark(new THREE.Mesh(geo, mat), true);
  built.name = 'sunreed:built';
  group.add(built);
  const mon = makeSunreedMonument({ tier, material: mat });
  group.add(mark(mon.mesh, false));
  return {
    object: group,
    stats: { draws: 2, triangles: r.triangles + mon.triangles, wall: wallTris, granaries: granTris, stalls: r.triangles - wallTris - granTris, monuments: mon.triangles },
    tier,
    dispose() { geo.dispose(); mon.mesh.geometry.dispose(); for (const m of mats) m.dispose(); group.clear(); },
  };
}

/** A merged mesh's geometry without the vertex ranges `cut` ([start, count] each, in order): the pieces the stage drew `old` (sunreedparts.js markOld) leave their own mesh, which keeps its other pieces. */
function without(/** @type {THREE.BufferGeometry} */ geo, /** @type {number[][]} */ cut) {
  const out = new THREE.BufferGeometry(), n = geo.attributes.position.count, keep = [];
  let at = 0;
  for (const [s, c] of cut) { if (s > at) keep.push([at, s]); at = s + c; }
  if (at < n) keep.push([at, n]);
  for (const [name, a] of Object.entries(geo.attributes)) {
    const attr = /** @type {THREE.BufferAttribute} */ (a), size = attr.itemSize, arr = new Float32Array(keep.reduce((t, [x, y]) => t + (y - x), 0) * size);
    let o = 0;
    for (const [x, y] of keep) { arr.set(/** @type {Float32Array} */ (attr.array).subarray(x * size, y * size), o); o += (y - x) * size; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  out.computeBoundingSphere();
  return out;
}

/**
 * Takes the plain walls, drums, stalls and monuments out of the scene (they leave the merged meshes the stage drew them in) and puts these in their place (HIGH and LOW; LITE leaves the plain ones standing). `dispose` takes the new ones away again.
 * @param {THREE.Scene} scene @param {import('./natureplantbase.js').TierLike} tier
 */
export function addSunreedBuilt(scene, tier) {
  const built = makeSunreedBuilt({ tier });
  if (built.stats.draws) {
    for (const m of /** @type {THREE.Mesh[]} */ (scene.children)) {
      const cut = /** @type {number[][] | undefined} */ (m.userData?.oldRanges);
      if (!cut) continue;
      const old = m.geometry;
      m.geometry = without(old, cut);
      old.dispose();
      delete m.userData.oldRanges;
    }
    scene.add(built.object);
  }
  return { built, dispose() { scene.remove(built.object); built.dispose(); } };
}
