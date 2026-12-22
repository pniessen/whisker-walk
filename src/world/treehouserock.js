// =============================================================================
// THE TREEHOUSE VILLAGE: ROCK AND BARK (beauty pass, 2026-12-21). The great oak is the biggest thing a cat sees from the path, and it was a smooth tan post with painted stripes.
// A real old oak has deep, branching ridges of bark with dark furrows between them, lumpy roots that grip the earth, moss on the damp side and pale lichen on the sunny one.
//   * BARK RIDGES: forty or so long ridges of bark, each a low, wobbling, tapering ridge (dark in the furrow, lighter on the crest) that starts and ends at a different height, so
//     they overlap and fork like real furrowed bark. They keep clear of the knothole, the post box's knot, the nests, the hive, the woodpecker's place and the owls' perches.
//   * ROOTS: each of the eight pale root wedges gets rounded, gnarled bark knuckles over it, and moss on the top of the ones on the shaded side.
//   * MOSS and LICHEN: moss pillows hug the trunk's low shaded side (the sun is in the north-west, so the damp side faces the path); pale lichen discs on the sunny side.
// All of it goes into the village's existing merged 'paint' bucket (no new draw call), from its own seeded stream (mulberry32; no clock, no unseeded random number, no text). The pieces are
// small and lie within the oak's own radius, so the view fade (treehousefade.js) takes them away with the trunk. No collider, no light.
// =============================================================================

import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import * as P from './treehouseplan.js';
import { paint, placed } from './treehouseparts.js';

/** @typedef {ReturnType<typeof import('./treehouseparts.js').createKit>} Kit */
/** @typedef {ReturnType<typeof import('./treehouseparts.js').treehouseMaterials>} Mats */
/** @typedef {{ th: number, y0: number, len: number, segs: number, wid: number, hgt: number, ph: number, tone: number }} Ridge */
/** @typedef {{ th: number, y: number, a: number, b: number, hex: number }} Pillow */

const O = P.OAK;
const TAU = Math.PI * 2;
export const RIDGE_COUNT = 68;
export const RIDGE_TOP = 10.5; // m: the highest a ridge starts or ends (a cat's camera sees the trunk to about here)
// Things that sit on the trunk's face: [angle (atan2 of x over z), height, half angle, half height]. No ridge crosses one.
export const KEEP_CLEAR = Object.freeze([
  [-0.52, 1.7, 0.16, 0.6], [0.64, 1.35, 0.16, 0.5], [0.5, 3.4, 0.16, 0.5], [0.6, 4.6, 0.16, 0.5], [-0.24, 3.4, 0.16, 0.5], [1.15, 7.4, 0.16, 0.5], [-0.95, 6.2, 0.16, 0.5], [0.56, 0.4, 0.24, 0.6],
].map((z) => Object.freeze(z)));
/** The oak's radius at height y (treehouseparts.js drawOak: a tapering post of 14 sides, 0.975 of its radius at the middle of a face). @param {number} y */
export const trunkR = (y) => O.r - (O.r * 0.38 * y) / O.h;

/** @param {number} th @param {number} y0 @param {number} y1 */
const clearOf = (th, y0, y1) => KEEP_CLEAR.every(([zt, zy, zh, zv]) => {
  const d = Math.abs(((th - zt + Math.PI * 3) % TAU) - Math.PI);
  return d > zh || y1 < zy - zv || y0 > zy + zv;
});

// A pure plan of every placement (tests read it without THREE).
export function planRock() {
  const rng = mulberry32(0x62617266); // 'barf'
  const ridges = /** @type {Ridge[]} */ ([]);
  for (let i = 0; ridges.length < RIDGE_COUNT && i < RIDGE_COUNT * 4; i++) {
    const th = rng() * TAU - Math.PI; const len = 3.4 + rng() * 5.2; const y0 = 0.2 + rng() * (RIDGE_TOP - len);
    const wid = 0.3 + rng() * 0.22; const hgt = 0.2 + rng() * 0.14; const ph = rng() * TAU; const tone = rng();
    const whole = { th, y0, len, segs: 0, wid, hgt, ph, tone };
    const n = Math.round(len / 1.1); let from = -1; // cut the ridge into runs that clear everything on the trunk's face (a ridge ends sunk into the bark, so a cut looks like a real end)
    for (let k = 0; k <= n + 1; k++) {
      const y = y0 + (len * k) / n; const ok = k <= n && clearOf(sway(whole, y), y - 0.3, y + 0.3);
      if (ok && from < 0) from = k;
      if (!ok && from >= 0) { if (k - from >= 3 && ridges.length < RIDGE_COUNT) ridges.push({ ...whole, y0: y0 + (len * from) / n, len: (len * (k - 1 - from)) / n, segs: k - 1 - from }); from = -1; }
    }
  }
  const pillows = /** @type {Pillow[]} */ ([]);
  for (let i = 0; i < 8; i++) { // moss on the shaded face (south-east, towards the path), low
    const th = 0.1 + rng() * 1.7; const y = 0.6 + rng() * 3.2;
    if (clearOf(th, y - 0.3, y + 0.3)) pillows.push({ th, y, a: 0.3 + rng() * 0.3, b: 0.2 + rng() * 0.2, hex: rng() < 0.5 ? 0x5f8a3c : 0x76a044 });
  }
  for (let i = 0; i < 5; i++) { // pale lichen on the sunny face (north-west)
    const th = -2.9 + rng() * 1.5; const y = 1.2 + rng() * 5;
    if (clearOf(th, y - 0.3, y + 0.3)) pillows.push({ th, y, a: 0.25 + rng() * 0.3, b: 0.16 + rng() * 0.16, hex: rng() < 0.7 ? 0xb5bf98 : 0xd0b658 });
  }
  const roots = Array.from({ length: 8 }, (_, i) => ({ a: (i / 8) * TAU + 0.3, mossy: rng() < 0.6 }));
  return { ridges, pillows, roots };
}

/** The ridge's wander: it sways a little left and right as it climbs. @param {Ridge} r @param {number} y */
const sway = (r, y) => r.th + 0.07 * Math.sin(y * 0.9 + r.ph) + 0.03 * Math.sin(y * 2.3 + r.ph * 2);

const _a = new THREE.Vector3(); const _b = new THREE.Vector3(); const _c = new THREE.Vector3();
/** @param {number[]} pos @param {number[]} col @param {number[][]} v three corners [x, y, z, r, g, b] */
function tri(pos, col, v) {
  _a.set(v[0][0], v[0][1], v[0][2]); _b.set(v[1][0], v[1][1], v[1][2]); _c.set(v[2][0], v[2][1], v[2][2]);
  const n = _b.clone().sub(_a).cross(_c.clone().sub(_a));
  const mx = (v[0][0] + v[1][0] + v[2][0]) / 3 - O.x; const mz = (v[0][2] + v[1][2] + v[2][2]) / 3 - O.z;
  const t = n.x * mx + n.z * mz < 0 ? [v[0], v[2], v[1]] : v; // wind every face outwards from the trunk
  for (const p of t) { pos.push(p[0], p[1], p[2]); col.push(p[3], p[4], p[5]); }
}

/** One ridge of bark as an open ribbon: furrow-dark at its two feet, lighter on the crest. @param {Ridge} r */
export function ridgeGeo(r) {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const base = new THREE.Color(0x7a5a3c).offsetHSL(0, 0, (r.tone - 0.5) * 0.1); const furrow = new THREE.Color(0x5a4430); const crest = base.clone().offsetHSL(0, 0, 0.1);
  /** @type {number[][][]} */ const rings = [];
  for (let k = 0; k <= r.segs; k++) {
    const u = k / r.segs; const y = r.y0 + r.len * u; const th = sway(r, y);
    const taper = Math.sin(Math.PI * u) ** 0.7; // the ends sink into the trunk
    const w = (r.wid * (0.5 + 0.5 * taper)) / trunkR(y);
    const h = r.hgt * taper * (0.75 + 0.25 * Math.sin(y * 3.1 + r.ph));
    const rb = trunkR(y) * 0.995; const rp = trunkR(y) * 0.99 + h;
    const at = (/** @type {number} */ t, /** @type {number} */ rad, /** @type {THREE.Color} */ c) => [O.x + Math.sin(t) * rad, y, O.z + Math.cos(t) * rad, c.r, c.g, c.b];
    rings.push([at(th - w, rb, furrow), at(th, rp, crest), at(th + w, rb, furrow)]);
  }
  for (let k = 0; k < r.segs; k++) for (let j = 0; j < 2; j++) {
    tri(pos, col, [rings[k][j], rings[k][j + 1], rings[k + 1][j]]);
    tri(pos, col, [rings[k][j + 1], rings[k + 1][j + 1], rings[k + 1][j]]);
  }
  return finish(pos, col);
}

/** @param {number[]} pos @param {number[]} col */
function finish(pos, col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals(); // (not indexed: each face its own flat normal)
  return g;
}

/** A lumpy low-poly knuckle (a pushed icosahedron, closed: the same corner gets the same push). @param {() => number} rng */
function knuckleGeo(/** @type {() => number} */ rng) {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.attributes.position; const push = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!push.has(k)) push.set(k, 0.9 + rng() * 0.2);
    const f = push.get(k);
    p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
  }
  return g;
}
function knuckle(/** @type {() => number} */ rng, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ hex, /** @type {number} */ tone) {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.attributes.position; const push = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!push.has(k)) push.set(k, 0.8 + rng() * 0.4);
    const f = push.get(k);
    p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
  }
  return paint(placed(g, x, y, z, { yaw, sx: rx, sy: ry, sz: rz }), hex, tone);
}

export function drawRock(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const plan = planRock();
  const rng = mulberry32(0x6b6e7563); // 'knuc'
  for (const r of plan.ridges) kit.put('paint', M.paint, ridgeGeo(r));
  for (const q of plan.pillows) { // moss and lichen hug the trunk: thin in the radial direction
    const R = trunkR(q.y);
    kit.put('paint', M.paint, knuckle(rng, O.x + Math.sin(q.th) * (R + 0.1), q.y, O.z + Math.cos(q.th) * (R + 0.1), q.a, q.b, 0.17, q.th, q.hex, rng()));
  }
  for (const [i, rt] of plan.roots.entries()) { // gnarled bark over each root wedge (the wedge runs from r - 0.4 at y 0.9 down to r + 1.8 at y 0.05): fat knuckles that bury it, tilted along its fall
    const yaw = Math.PI / 2 - rt.a; const pitch = Math.atan(0.85 / 2.2);
    for (const f of [0.1, 0.45, 0.82]) {
      const d = O.r - 0.4 + 2.2 * f; const y = 0.9 - 0.85 * f;
      const s = 0.8 - 0.22 * f;
      kit.put('paint', M.paint, paint(placed(knuckleGeo(rng), O.x + Math.cos(rt.a) * d, y, O.z + Math.sin(rt.a) * d, { yaw: yaw + (rng() - 0.5) * 0.3, pitch, sx: s, sy: s * 0.85, sz: s * 1.5 }), i % 2 ? 0x5a4028 : 0x654a30, rng()));
      if (rt.mossy && f < 0.8) kit.put('paint', M.paint, knuckle(rng, O.x + Math.cos(rt.a) * d, y + s * 0.5, O.z + Math.sin(rt.a) * d, s * 0.62, s * 0.3, s * 0.9, yaw, 0x55803a, rng()));
    }
  }
}
