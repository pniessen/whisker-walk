// =============================================================================
// THE JUNGLE LODGE: NATURE CORNERS (beauty pass 25, 2026-12-22). Three small scenes close beside the cat's way, each one composed group: a big thing, some middle things, a few tiny ones.
//   * THE FALLEN LOG by the stone ring's court (seen from the arrival): a rotting trunk with moss painted into its bark, a snapped end and a cut end, a stub of branch, a shelf-fungus stair on the path side,
//     fern at both ends, three small pale mushrooms and two river pebbles at its foot.
//   * THE MOSSY STUMP on the court's other side: flared at the foot with three buttress roots, a hollow top with a splintered rim, moss painted over its damp side, fungus shelves, a fern, windfall figs.
//   * THE WINDFALL by the way to the mango grove: a short broken limb, moss on its back, four fallen mangoes sunk into the ground, a fern.
// True to a lowland rainforest floor: rotting wood in the damp, bracket fungi, ferns, and fruit the wind brings down. Nothing sacred, no words.
// ONE merged mesh (vertex colours, one material) + ONE kit fern mesh (natureplant.js): two draw calls, about 2,300 triangles on HIGH, about half on LOW, none on LITE. No light, no collider (the cat steps through; they stand
// clear of every collider and keep-out), no random number at run time (hash01 only), no clock of its own: the ferns' sway is the kit's, driven by the walk's t; reduced motion holds the kit's still frame.
// Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './jungleplan.js';
import { paint } from './jungleparts.js';
import { rungOf } from './junglesparkle.js';
import { makeFern } from './natureplant.js';

/** The three corners. `side` is the log's / stump's path side (a unit vector in x, z): the fungi face it. */
export const CORNERS = Object.freeze({
  log: Object.freeze({ x: -2.9, z: 30.2, yaw: -0.9, len: 2.6, r0: 0.5, r1: 0.37 }),
  stump: Object.freeze({ x: 2.7, z: 29.6, r: 0.7, h: 1.0 }),
  windfall: Object.freeze({ x: -19.6, z: 2.5, yaw: 2.5, len: 2.4, r0: 0.34, r1: 0.26 }),
});
/** Every spot the pass puts something at, with its reach: for the tests (zone, solids, keep-outs). */
export const SPOTS = Object.freeze([
  Object.freeze({ x: CORNERS.log.x, z: CORNERS.log.z, r: 2.4 }),
  Object.freeze({ x: CORNERS.stump.x, z: CORNERS.stump.z, r: 1.3 }),
  Object.freeze({ x: CORNERS.windfall.x, z: CORNERS.windfall.z, r: 1.4 }),
]);

const TAU = Math.PI * 2;
const sst = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Smooth value noise on a lattice (0..1). */
function vn(/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ salt) {
  const iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
  const a = hash01(iu, iv, salt), b = hash01(iu + 1, iv, salt), c = hash01(iu, iv + 1, salt), d = hash01(iu + 1, iv + 1, salt);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}
const _a = new THREE.Color(), _b = new THREE.Color();
/** The colour a mix of two hex colours, as [r, g, b]. */
function mix(/** @type {number} */ h0, /** @type {number} */ h1, /** @type {number} */ k) { _a.setHex(h0); _b.setHex(h1); _a.lerp(_b, k); return /** @type {[number, number, number]} */ ([_a.r, _a.g, _a.b]); }

const BARK = 0x6a4f35, BARK_DARK = 0x45331f, WOOD_PALE = 0xc9aa72, WOOD_MID = 0xa8864f, WOOD_ROT = 0x3b2d1d, MOSS_DARK = 0x3d6b2a, MOSS_LIGHT = 0x80ab42;

/**
 * A wrapped grid of vertices (rows x cols, the columns closing round), as one indexed geometry in `acc`. `at(j, i)` gives { p: [x,y,z], c: [r,g,b], o: [x,y,z] } (o: a vector pointing out of the surface, to set the winding).
 * When `apex` the first row is one point (a cap's middle): it makes one triangle a column instead of two.
 * @param {{ pos: number[], col: number[], idx: number[] }} acc @param {number} rows @param {number} cols @param {(j: number, i: number) => { p: number[], c: number[], o: number[] }} at @param {boolean} [apex]
 */
function grid(acc, rows, cols, at, apex = false) {
  const base = acc.pos.length / 3;
  /** @type {number[][]} */
  const ids = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const v = at(j, i); acc.pos.push(v.p[0], v.p[1], v.p[2]); acc.col.push(v.c[0], v.c[1], v.c[2]); ids.push(v.o); }
  const P3 = (/** @type {number} */ k) => [acc.pos[(base + k) * 3], acc.pos[(base + k) * 3 + 1], acc.pos[(base + k) * 3 + 2]];
  const tri = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => {
    const pa = P3(a), pb = P3(b), pc = P3(c); const ux = pb[0] - pa[0], uy = pb[1] - pa[1], uz = pb[2] - pa[2], vx = pc[0] - pa[0], vy = pc[1] - pa[1], vz = pc[2] - pa[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const o = ids[a];
    if (nx * o[0] + ny * o[1] + nz * o[2] >= 0) acc.idx.push(base + a, base + b, base + c); else acc.idx.push(base + a, base + c, base + b);
  };
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols; i++) {
    const i1 = (i + 1) % cols; const a = j * cols + i, b = j * cols + i1, c = (j + 1) * cols + i, d = (j + 1) * cols + i1;
    if (apex && j === 0) tri(a, c, d); else { tri(a, c, b); tri(b, c, d); }
  }
}
/** The accumulated grids as a smooth, painted, non-indexed geometry that merges with the paint() ones. */
function finish(/** @type {{ pos: number[], col: number[], idx: number[] }} */ acc) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(acc.col, 3)); g.setIndex(acc.idx);
  g.computeVertexNormals(); const n = g.toNonIndexed(); g.dispose(); n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n;
}
const newAcc = () => ({ pos: /** @type {number[]} */ ([]), col: /** @type {number[]} */ ([]), idx: /** @type {number[]} */ ([]) });

/** How finely a body is cut: HIGH 9 sides, LOW 7 (and half the rings). */
const sidesOf = (/** @type {boolean} */ hi) => (hi ? 9 : 7);

/**
 * A fallen log lying on the ground, sunk a third of its girth, its radius uneven and its bark ridged, moss painted over its top and into its flanks with a soft edge, the underside dark with damp.
 * One end is sawn (pale rings), the other snapped and rotten (a dark hollow). Returns { geo, point(s, a, k) } where point gives a spot on the skin (s along 0..1, a round the log: 0 is the top, k scales the radius).
 */
export function fallenLog(/** @type {{ x: number, z: number, yaw: number, len: number, r0: number, r1: number }} */ o, /** @type {number} */ salt, /** @type {boolean} */ hi) {
  const dx = Math.cos(o.yaw), dz = Math.sin(o.yaw), nx = -dz, nz = dx; const M = hi ? Math.round(o.len / 0.26) : Math.round(o.len / 0.5), N = sidesOf(hi);
  const rad = (/** @type {number} */ s) => (o.r0 + (o.r1 - o.r0) * s) * (1 + 0.08 * (vn(s * 5, salt, salt) - 0.5)) * (s < 0.04 ? 0.97 : 1);
  const axis = (/** @type {number} */ s) => { const x = o.x + dx * o.len * (s - 0.5), z = o.z + dz * o.len * (s - 0.5); return [x, P.jungleY(x, z) + rad(s) * 0.66, z]; };
  const point = (/** @type {number} */ s, /** @type {number} */ a, k = 1) => {
    const c = axis(s); const r = rad(s) * k * (1 + 0.045 * Math.sin(a * 6 + s * 7 + salt) + 0.03 * (hash01(Math.round(s * M), Math.round(a * 9), salt) - 0.5));
    return [c[0] + nx * Math.sin(a) * r, c[1] + Math.cos(a) * r, c[2] + nz * Math.sin(a) * r];
  };
  const acc = newAcc();
  grid(acc, M + 1, N, (j, i) => {
    const s = j / M, a = (i / N) * TAU; const p = point(s, a); const c0 = axis(s); const out = [p[0] - c0[0], p[1] - c0[1], p[2] - c0[2]];
    const top = Math.cos(a); const u = s * o.len * 2.4, v = a * 1.3;
    let moss = sst(0.26, 0.62, 0.62 * top + 0.5 * vn(u, v, salt + 3) - 0.04 + 0.12 * Math.sin(a * 0.5));
    if (top < -0.55) moss = Math.max(moss, 0.3 * vn(u * 1.5, v, salt + 4)); // a little green at the damp underside
    const ridge = 0.5 + 0.5 * Math.sin(a * 7 + vn(s * 4, 1, salt) * 3);
    let col = mix(BARK, BARK_DARK, 0.15 + 0.5 * ridge * (1 - sst(0.2, 0.7, top)) + 0.25 * vn(u * 3, v * 3, salt + 6));
    const mc = mix(MOSS_DARK, MOSS_LIGHT, vn(u * 2.2, v * 2.2, salt + 9) * 0.9); col = [col[0] + (mc[0] - col[0]) * moss, col[1] + (mc[1] - col[1]) * moss, col[2] + (mc[2] - col[2]) * moss];
    const damp = top < -0.3 ? 0.62 : 1; return { p, c: [col[0] * damp, col[1] * damp, col[2] * damp], o: out };
  });
  // the sawn end (s = 0): a flat face, pale, with two darker growth rings; the snapped end (s = 1): a rotten hollow, dark, its middle pulled in
  const cap = (/** @type {number} */ s, /** @type {number} */ sgn, /** @type {boolean} */ sawn) => {
    const rows = [[0, 0], [0.55, 1], [0.96, 2], [1, 3]]; const c = axis(s); const dir = [dx * sgn, 0, dz * sgn];
    grid(acc, rows.length, N, (j, i) => {
      const a = (i / N) * TAU; const [k, ring] = rows[j]; const p = k === 0 ? [...c] : point(s, a, k); const dent = sawn ? 0 : (1 - k) * 0.16 * rad(s) * (0.7 + 0.6 * hash01(i, 3, salt));
      p[0] -= dir[0] * (dent + (ring === 3 ? 0 : 0.012)); p[2] -= dir[2] * (dent + (ring === 3 ? 0 : 0.012));
      const col = sawn ? mix(WOOD_PALE, WOOD_MID, [0.1, 0.55, 0.0, 1][ring] + (ring === 1 ? 0.15 * hash01(i, 1, salt) : 0)) : mix(WOOD_ROT, BARK_DARK, [0, 0.3, 0.6, 1][ring] + 0.15 * hash01(i, 2, salt));
      return { p, c: col, o: dir };
    }, true);
  };
  cap(0, -1, true); cap(1, 1, false);
  return { geo: finish(acc), point, axis, rad, dir: [dx, dz], side: [nx, nz] };
}

/** A shelf fungus: a half-disc that grows out of a trunk at (x, y, z) towards (ox, oz): a cream rim under a banded rust-brown top. */
function shelf(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ ox, /** @type {number} */ oz, /** @type {number} */ R, /** @type {number} */ j) {
  const th = Math.atan2(-oz, ox); const out = [];
  const lower = new THREE.CylinderGeometry(R * 0.92, R, 0.032, 5, 1, false, 0, Math.PI).translate(-0.03, 0, 0); lower.rotateZ(0.1 + 0.05 * j); lower.rotateY(th); lower.translate(x, y, z);
  const upper = new THREE.CylinderGeometry(R * 0.6, R * 0.8, 0.034, 5, 1, false, 0, Math.PI).translate(-0.03, 0.026, 0); upper.rotateZ(0.1 + 0.05 * j); upper.rotateY(th); upper.translate(x, y, z);
  out.push(paint(lower, 0xe8d6a6, j), paint(upper, j % 2 ? 0xa8602e : 0xb4743a, j));
  return out;
}
/** A small pale mushroom standing in the ground at (x, z), `s` big: a stem and an overlapping cap. */
function mushroom(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ j) {
  const y = P.jungleY(x, z);
  return [paint(new THREE.CylinderGeometry(0.011 * s, 0.015 * s, 0.075 * s, 5).translate(x, y + 0.026 * s, z), 0xeadfc0, j), paint(new THREE.SphereGeometry(0.05 * s, 6, 2, 0, TAU, 0, Math.PI / 2).scale(1, 0.62, 1).translate(x, y + 0.058 * s, z), j % 2 ? 0xd9a441 : 0xcf8f3a, j)];
}
/** A round fruit lying on the ground, sunk to a third of its depth so it rests on the ground all round. */
function fruit(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ j, long = 1) {
  return paint(new THREE.SphereGeometry(r, 6, 4).scale(long, 0.86, 0.9).rotateY(j * 1.7).translate(x, P.jungleY(x, z) + r * 0.5, z), hex, j);
}
/** A river pebble half sunk in the ground. */
function pebble(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ j) {
  return paint(new THREE.IcosahedronGeometry(r, 0).scale(1.2, 0.62, 0.95).rotateY(j * 2.3).translate(x, P.jungleY(x, z) + r * 0.2, z), 0x8a8f86, j);
}

/** The stump: flared at the foot into three buttress roots, round above, a splintered rim round a hollow top, moss painted down its damp side, the foot dark. */
function stump(/** @type {{ x: number, z: number, r: number, h: number }} */ o, /** @type {boolean} */ hi) {
  const N = hi ? 12 : 8, ys = [-0.08, 0.04, 0.2, 0.4, 1.0], rs = [1.42, 1.0, 0.86, 0.82, 0.8]; const acc = newAcc();
  const rimY = (/** @type {number} */ i) => o.h * (0.93 + 0.07 * Math.sin(i * 2.1 + 1) + 0.05 * (hash01(i, 5, 31) - 0.5));
  const gy = P.jungleY(o.x, o.z);
  /** @param {number} j @param {number} i */
  const body = (j, i) => {
    const a = (i / N) * TAU; const buttress = 0.34 * Math.pow(Math.max(0, Math.cos(3 * a + 0.4)), 2) * (1 - sst(0, 0.3, ys[j] / o.h + 0.1)); const r = o.r * (rs[j] + buttress) * (1 + 0.05 * (hash01(i, j, 17) - 0.5));
    const y = gy + (j === 4 ? rimY(i) : ys[j] * o.h); const p = [o.x + Math.cos(a) * r, y, o.z + Math.sin(a) * r];
    const damp = Math.cos(a - 2.2) * 0.5 + 0.5; const moss = sst(0.2, 0.7, (1 - ys[j] / o.h) * 0.6 * damp + 0.55 * vn(i * 0.9, j * 1.3, 41) - 0.15 + (j === 4 ? 0.3 : 0));
    const base = mix(BARK, BARK_DARK, 0.2 + 0.4 * (1 - ys[j] / o.h) * 0.5 + 0.25 * hash01(i, j, 3)); const mc = mix(MOSS_DARK, MOSS_LIGHT, vn(i * 1.1, j * 1.7, 43));
    const k = j === 0 ? 0.62 : 1; return { p, c: [(base[0] + (mc[0] - base[0]) * moss) * k, (base[1] + (mc[1] - base[1]) * moss) * k, (base[2] + (mc[2] - base[2]) * moss) * k], o: [Math.cos(a), 0, Math.sin(a)] };
  };
  grid(acc, 5, N, body);
  // the top: from the splintered rim in, the pale cut face, then the dark hollow sunk below it
  grid(acc, 3, N, (j, i) => {
    const a = (i / N) * TAU; const k = [1, 0.7, 0.4][j]; const rim = rimY(i);
    const y = gy + (j === 0 ? rim : j === 1 ? rim - 0.02 : rim - 0.14); const r = o.r * 0.8 * k * (1 + 0.04 * (hash01(i, j, 19) - 0.5));
    const col = j === 0 ? mix(WOOD_MID, WOOD_PALE, hash01(i, 6, 7)) : j === 1 ? mix(WOOD_PALE, WOOD_MID, 0.5) : mix(WOOD_ROT, BARK_DARK, 0.3);
    return { p: [o.x + Math.cos(a) * r, y, o.z + Math.sin(a) * r], c: col, o: [0, 1, 0] };
  });
  const hollow = newAcc(); // the floor of the hollow, one fan
  grid(hollow, 2, N, (j, i) => { const a = (i / N) * TAU; const r = j === 0 ? 0 : o.r * 0.4 * 1.0; const y = gy + rimY(0) * 0.5 - 0.0; return { p: [o.x + Math.cos(a) * r, y + (j === 0 ? 0 : 0.0), o.z + Math.sin(a) * r], c: mix(WOOD_ROT, 0x241a10, 0.5), o: [0, 1, 0] }; }, true);
  return [finish(acc), finish(hollow)];
}

/** One corner's pieces for a rung. HIGH: all; LOW: the big shapes at half the cuts, one fungus stair, no mushrooms, fewer fruit. */
export function cornerPieces(/** @type {boolean} */ hi) {
  /** @type {THREE.BufferGeometry[]} */ const g = [];
  // --- the fallen log
  const L = CORNERS.log; const log = fallenLog(L, 11, hi); g.push(log.geo);
  const [sx, sz] = log.side; const at = (/** @type {number} */ s, /** @type {number} */ a, k = 1) => log.point(s, a, k);
  const stairs = hi ? [[0.34, 0.5], [0.62, 0.6]] : [[0.5, 0.55]];
  stairs.forEach(([s, a0], q) => { // each stair: three shelves one above another on the path side, the lowest the biggest
    for (let k = 0; k < 3; k++) { const p = at(s + 0.02 * k, a0 + 0.2 * k + 0.1 * q, 1.0); g.push(...shelf(p[0], p[1], p[2], sx * 0.95 + 0.3 * log.dir[0], sz * 0.95 + 0.3 * log.dir[1], 0.17 - 0.035 * k - 0.02 * q, k + q)); }
  });
  { const p = at(0.74, 0.5, 0.88); const tip = [p[0] - sx * 0.1, p[1] + 0.3, p[2] - sz * 0.1]; // a stub of branch, its foot inside the log
    const st = new THREE.CylinderGeometry(0.04, 0.062, 0.34, 6); st.translate(0, 0.17, 0); st.rotateZ(0.0); st.rotateX(0.0); st.translate(p[0], p[1], p[2]); g.push(paint(st, BARK_DARK, 1));
    g.push(paint(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 6).translate(tip[0] + (p[0] - tip[0]), p[1] + 0.346, p[2] + (p[2] - tip[2]) * 0), WOOD_PALE, 0)); }
  if (hi) { // three small pale mushrooms and two river pebbles at the foot, the path side
    const f = at(0.46, Math.PI / 2, 1.0); const bx = f[0] + sx * 0.3, bz = f[2] + sz * 0.3;
    [[0, 0, 1.1], [0.1, 0.07, 0.8], [-0.07, 0.1, 0.9]].forEach(([ox, oz, s], j) => g.push(...mushroom(bx + ox, bz + oz, s, j)));
    g.push(pebble(bx + 0.45, bz - 0.2, 0.07, 1), pebble(bx + 0.62, bz - 0.08, 0.045, 2));
  }
  // --- the mossy stump, with windfall figs
  const S = CORNERS.stump; g.push(...stump(S, hi));
  const sa = 0.55; // the fungus shelves face the court (towards the ring, north-west)
  const rimR = S.r * 0.9; const px = S.x + Math.cos(sa) * rimR, pz = S.z + Math.sin(sa) * rimR; const py = P.jungleY(S.x, S.z) + S.h * 0.52;
  [0, 1, 2].slice(0, hi ? 3 : 2).forEach((k) => g.push(...shelf(px + Math.cos(sa) * 0.0, py - k * 0.1, pz, Math.cos(sa), Math.sin(sa), 0.15 - 0.025 * k, k + 3)));
  [[0.7, 0.55], [0.55, 0.78], [0.82, 0.76]].slice(0, hi ? 3 : 2).forEach(([ox, oz], j) => g.push(fruit(S.x + ox + 0.1, S.z + oz + 0.5, 0.062 + 0.01 * (j % 2), [0xb8402a, 0xd47a2e, 0x8f2f2c][j], j)));
  if (hi) g.push(...mushroom(S.x - 0.62, S.z + 0.55, 0.9, 5), ...mushroom(S.x - 0.52, S.z + 0.66, 0.7, 6));
  // --- the windfall: a short limb, its moss, four mangoes
  const W = CORNERS.windfall; const limb = fallenLog(W, 23, hi); g.push(limb.geo);
  const pw = limb.point(0.55, 0.62, 1.0); g.push(...shelf(pw[0], pw[1], pw[2], limb.side[0], limb.side[1], 0.1, 7));
  [[0.5, 0.62, 0xd9a43a, 0.1], [0.78, 0.55, 0xb9b43e, 0.09], [0.35, 0.95, 0xc7632f, 0.1], [0.92, 0.9, 0xd2a63a, 0.085]].slice(0, hi ? 4 : 2).forEach(([ox, oz, hex, r], j) => g.push(fruit(W.x + limb.side[0] * ox + limb.dir[0] * (oz - 0.7), W.z + limb.side[1] * ox + limb.dir[1] * (oz - 0.7), r, hex, j + 9, 1.15)));
  return g;
}
/** The kit ferns: { x, z, scale } at both ends of the log, one at the stump's back and one by the windfall. LOW and LITE thinning is the kit's. */
export function fernSpots() {
  const L = CORNERS.log; const dx = Math.cos(L.yaw), dz = Math.sin(L.yaw); const nx = -dz, nz = dx; const S = CORNERS.stump, W = CORNERS.windfall;
  return [
    { x: L.x - dx * (L.len / 2 + 0.2) + nx * 0.2, z: L.z - dz * (L.len / 2 + 0.2) + nz * 0.2, scale: 0.9 },
    { x: L.x + dx * (L.len / 2 + 0.15) - nx * 0.25, z: L.z + dz * (L.len / 2 + 0.15) - nz * 0.25, scale: 0.85 },
    { x: S.x + 0.65, z: S.z - 0.55, scale: 0.9 },
    { x: W.x - Math.cos(W.yaw) * 0.95 - Math.sin(W.yaw) * 0.2, z: W.z - Math.sin(W.yaw) * 0.95 + Math.cos(W.yaw) * 0.2, scale: 0.85 },
  ].map((f) => ({ ...f, y: P.jungleY(f.x, f.z) }));
}

/** `ctx` = { scene, tier, reducedMotion }. `update(t, cat)` moves the ferns; LITE builds nothing. Triangles are in `tris`. */
export function createNatureCorners(/** @type {{ scene: THREE.Object3D, tier?: import('../types/walkdeps.js').WalkTier | null, reducedMotion?: boolean }} */ { scene, tier = null, reducedMotion = false }) {
  const rung = rungOf(tier); if (rung !== 'high' && rung !== 'low') return { count: 0, tris: 0, mesh: null, update() {}, dispose() {} };
  const hi = rung === 'high'; const pieces = cornerPieces(hi); const geo = mergeGeometries(pieces); for (const p of pieces) p.dispose();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'jungle:corners'; mesh.castShadow = false; mesh.receiveShadow = true; Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(mesh);
  const ferns = makeFern({ placements: fernSpots(), colours: [0x4a8a3c], seed: 25, tier, reducedMotion, keep: 'all' }); scene.add(ferns.object);
  const tris = geo.attributes.position.count / 3;
  return {
    count: pieces.length, tris, mesh, ferns,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat = null) { ferns.update(t, cat ?? undefined); },
    dispose() { scene.remove(mesh); scene.remove(ferns.object); geo.dispose(); mat.dispose(); ferns.dispose(); },
  };
}
