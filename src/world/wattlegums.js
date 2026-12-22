// Wattle Creek beauty pass: BIG PLANTS. The sixteen gums (four ghost gums on the plain, twelve blue gums in the grove) drawn again as real eucalypts in ONE merged mesh (one draw call, no collider, no light, no motion).
//   Ghost gum: a short, thick, chalk-white trunk with warm pink-orange tints, a dark rough flared foot, forking low into three or four wide limbs that sweep up and out, each ending in drooping leaf pads.
//   Blue gum: a tall trunk, a dark rough "stocking" on its lower part that ends raggedly into smooth cream-and-grey bark, a high crown of sparse limbs and pads. The four koala
//   trees (the first four, wattlelifepose.js) carry a low limb through the koala's fork, so the sleeper sits on wood.
//   Leaf pads: a drooping, jagged-skirted dome (48 triangles) lit light on top, dark underneath, an odd one bronze with new growth, as gum crowns are. Same trees, same places as before (wattleplan.js);
//   every old gum is replaced, none left beside a new one. Seeded only (mulberry32 of the tree's own place), no clock, no Math.random. Lazy stage: wattlestageb.js draws it; the life hook calls thin() with the tier
//   (LOW keeps about half the pads and no twigs, LITE none: the old simple gums come back).
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './wattleplan.js';
import { hollowMaterials, createKit } from './hollowkit.js';
import { koalaFork } from './wattlelifepose.js';
import { drawOldGums } from './wattleparts.js';

export const GUMS_NAME = 'wattle-gums';
/** @typedef {[number, number, number]} V3 */

const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
const norm = (/** @type {V3} */ v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return /** @type {V3} */ ([v[0] / l, v[1] / l, v[2] / l]); };
const cross = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);

/** Vertices, colours and triangles for one merged mesh. */
class Acc {
  /** @type {number[]} */ pos = [];
  /** @type {number[]} */ col = [];
  /** @type {number[]} */ idx = [];
  vert(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ c) { this.pos.push(x, y, z); this.col.push(c.r, c.g, c.b); return this.pos.length / 3 - 1; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}
/** Joins two rings of the same size (the second further along the axis). */
function stitch(/** @type {Acc} */ a, /** @type {number[]} */ r0, /** @type {number[]} */ r1) {
  const n = r0.length;
  for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; a.idx.push(r0[k], r0[k2], r1[k2], r0[k], r1[k2], r1[k]); }
}

/**
 * A tube along `pts` (radius `rad[i]` at each, `sides` round, a little uneven by `wob`), coloured per ring and side by `colourOf(i, k)`; it closes to a point at its far end.
 * @param {Acc} a @param {V3[]} pts @param {number[]} rad @param {number} sides @param {(i: number, k: number) => THREE.Color} colourOf @param {number} wob @param {number} salt
 */
function tube(a, pts, rad, sides, colourOf, wob, salt) {
  const n = pts.length, first = pts[0], last = pts[n - 1];
  const axis = norm([last[0] - first[0], last[1] - first[1], last[2] - first[2]]);
  /** @type {V3} */ const ref = Math.abs(axis[0]) > 0.85 ? [0, 0, 1] : [1, 0, 0];
  /** @type {number[][]} */ const rings = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)];
    const t = norm([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]);
    const u = norm(cross(ref, t)), w = cross(t, u);
    const ring = [];
    for (let k = 0; k < sides; k++) {
      const ang = (k / sides) * Math.PI * 2, r = rad[i] * (1 + wob * (hash01(i * 7.3 + k, salt, 33) - 0.5) * 2);
      const c = Math.cos(ang) * r, s = Math.sin(ang) * r;
      ring.push(a.vert(pts[i][0] + u[0] * c + w[0] * s, pts[i][1] + u[1] * c + w[1] * s, pts[i][2] + u[2] * c + w[2] * s, colourOf(i, k)));
    }
    rings.push(ring);
  }
  for (let i = 0; i + 1 < n; i++) stitch(a, rings[i], rings[i + 1]);
  const tip = a.vert(last[0], last[1], last[2], colourOf(n - 1, 0));
  const top = rings[n - 1];
  for (let k = 0; k < sides; k++) a.idx.push(top[k], top[(k + 1) % sides], tip);
}

const DARK = col(0x3a5236), LIGHT = col(0xbcc98f);
/** A drooping leaf pad: bottom centre, a jagged skirt, a rim, a shoulder and a crown (42 triangles at 7 sides). `bronze` tints it with new growth. */
function pad(/** @type {Acc} */ a, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {() => number} */ rnd, /** @type {THREE.Color} */ base, /** @type {boolean} */ bronze, /** @type {number} */ n = 7) {
  const yaw = rnd() * 6.28, ax = 1.1 + rnd() * 0.2, az = 0.85 + rnd() * 0.15, sy = 0.8 + rnd() * 0.25;
  const top = mix(base, col(bronze ? 0xb89a68 : 0xb5c48a), bronze ? 0.3 : 0.28), mid = bronze ? mix(base, col(0x9a7a50), 0.3) : base, low = mix(base, col(0x2e3a26), 0.5);
  const at = (/** @type {number} */ k, /** @type {number} */ rr, /** @type {number} */ h, /** @type {THREE.Color} */ c) => {
    const ang = yaw + (k / n) * Math.PI * 2, dx = Math.cos(ang) * rr * ax, dz = Math.sin(ang) * rr * az;
    return a.vert(x + dx, y + h, z + dz, mix(c, rnd() < 0.5 ? DARK : LIGHT, rnd() * 0.24)); // each point a little darker or paler: leaves, not a plate
  };
  const jit = () => 0.85 + rnd() * 0.3;
  const bottom = a.vert(x, y - 0.1 * r * sy, z, mix(low, col(0x1c2418), 0.4));
  const C = [], B = [], A = [];
  for (let k = 0; k < n; k++) C.push(at(k, 0.78 * r * jit(), -r * sy * (k % 2 ? 0.75 : 0.45), mix(low, mid, 0.25)));
  for (let k = 0; k < n; k++) B.push(at(k, r * jit(), -0.02 * r * sy, mid));
  for (let k = 0; k < n; k++) A.push(at(k, 0.62 * r * jit(), 0.5 * r * sy, mix(mid, top, 0.7)));
  const apex = a.vert(x, y + 0.58 * r * sy, z, top);
  for (let k = 0; k < n; k++) a.idx.push(C[k], bottom, C[(k + 1) % n]);
  stitch(a, C, B); stitch(a, B, A);
  for (let k = 0; k < n; k++) a.idx.push(A[k], A[(k + 1) % n], apex);
}

/** A trunk or limb's centre line, growing from `from` along `dir`, bending up by `rise` and wandering a little. */
function path(/** @type {V3} */ from, /** @type {V3} */ dir, /** @type {number} */ len, /** @type {number} */ n, /** @type {number} */ rise, /** @type {number} */ sway, /** @type {() => number} */ rnd) {
  /** @type {V3[]} */ const pts = [from];
  let d = norm(dir);
  for (let i = 1; i <= n; i++) {
    d = norm([d[0] + (rnd() - 0.5) * sway, d[1] + rise, d[2] + (rnd() - 0.5) * sway]);
    const p = pts[i - 1];
    pts.push([p[0] + (d[0] * len) / n, p[1] + (d[1] * len) / n, p[2] + (d[2] * len) / n]);
  }
  return { pts, dir: d };
}
const lerpR = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => r0 + ((r1 - r0) * i) / n);

/** Trees further than this from every path (metres) are drawn with fewer sides and smaller pads: the walk never sees them close. */
const FAR_GAP = 5;
const GHOST = Object.freeze({ cream: 0xeae5d5, pink: 0xd9b090, grey: 0xbcc2b8, foot: 0x4a4034, limb: 0xdcd9c8, leaf: 0x667f52 });
const BLUE = Object.freeze({ cream: 0xd9d4c2, grey: 0xa3aaa0, olive: 0xb4b28a, stock: 0x564d40, stockLight: 0x7b6f5d, limb: 0xc6c4b2, leaf: 0x7f9a8a });

/** A pad that LOW thins to every other one (`tick` counts them). */
function leaf(/** @type {Acc} */ a, /** @type {{ n: number, far: boolean }} */ tick, /** @type {number} */ level, /** @type {V3} */ p, /** @type {number} */ r, /** @type {() => number} */ rnd, /** @type {THREE.Color} */ base) {
  const bronze = rnd() < 0.1;
  if (level < 1 && tick.n++ % 2) return;
  pad(a, p[0], p[1], p[2], r, rnd, base, bronze, tick.far ? 5 : 7);
}

/** The six ring heights of a ghost gum's trunk, always rising (foot sunk in the ground, up to the fork). @param {number} s */
export function ghostRingHeights(s) {
  const fork = 0.36 * 3.3 * s;
  return [-0.2, 0.3, 0.3 + (fork - 0.3) * 0.3, 0.3 + (fork - 0.3) * 0.55, 0.3 + (fork - 0.3) * 0.8, fork];
}

/** @param {Acc} a @param {{ x: number, z: number, s: number, colour: number }} t @param {number} level */
function ghostGum(a, t, level) {
  const rnd = mulberry32(Math.floor(hash01(t.x, t.z, 9101) * 2 ** 30)), s = t.s, salt = Math.floor(hash01(t.x, t.z, 9102) * 90), tick = { n: 0, far: P.pathGap(t.x, t.z) > FAR_GAP };
  const H = 3.3 * s, fork = 0.36 * H, lean = rnd() * 6.28, leanAmt = 0.1 + rnd() * 0.12;
  const cream = col(GHOST.cream), pink = col(GHOST.pink), grey = col(GHOST.grey), foot = col(GHOST.foot), limbC = col(GHOST.limb), leafC = col(GHOST.leaf);
  const ys = ghostRingHeights(s);
  const rr = [0.33 * s, 0.28 * s, 0.24 * s, 0.22 * s, 0.2 * s, 0.18 * s];
  /** @type {V3[]} */ const tp = ys.map((y, i) => [t.x + Math.cos(lean) * leanAmt * (y + 0.2) * (i ? 1 : 0) + Math.sin(i * 1.7 + salt) * 0.06 * s, y, t.z + Math.sin(lean) * leanAmt * (y + 0.2) * (i ? 1 : 0) + Math.cos(i * 1.3 + salt) * 0.06 * s]);
  tube(a, tp, rr, tick.far ? 6 : 8, (i, k) => {
    const m = hash01(i * 3 + k, salt, 34), q = hash01(k, i + salt, 35);
    if (i === 0) return foot;
    if (i <= 3) return mix(foot, cream, (i - 1) * 0.42 + 0.04 + m * 0.2);
    return mix(mix(cream, pink, m * 0.8 * (0.3 + (i % 2) * 0.7)), grey, q * 0.4);
  }, 0.05, salt);
  const top = tp[tp.length - 1], base = mix(col(t.colour), leafC, 0.75), nLimb = 3 + (rnd() > 0.5 ? 1 : 0);
  for (let k = 0; k < nLimb; k++) {
    const ang = lean + (k / nLimb) * 6.28 + (rnd() - 0.5) * 0.7, el = 0.6 + rnd() * 0.3, len = (0.62 + rnd() * 0.18) * H;
    const L = path(top, [Math.sin(el) * Math.cos(ang), Math.cos(el), Math.sin(el) * Math.sin(ang)], len, 4, 0.17, 0.3, rnd);
    tube(a, L.pts, lerpR(0.135 * s, 0.04 * s, 4), tick.far ? 4 : 5, (i, kk) => mix(mix(limbC, pink, hash01(kk, i + k, 43) * 0.3), grey, i * 0.1 + hash01(kk, i + k, 36) * 0.2), 0.08, salt + 10 + k);
    const tip = L.pts[4], mid = L.pts[2];
    if (!tick.far) leaf(a, tick, level, [mid[0], mid[1] + 0.25 * s, mid[2]], (0.62 + rnd() * 0.2) * s, rnd, mix(base, leafC, rnd() * 0.5));
    leaf(a, tick, level, [tip[0], tip[1] + 0.15 * s, tip[2]], (0.95 + rnd() * 0.2) * s, rnd, mix(base, leafC, rnd() * 0.5));
    if (k % 2 === 0 && !tick.far) leaf(a, tick, level, [tip[0] + Math.cos(ang) * 0.9 * s, tip[1] - 0.15 * s, tip[2] + Math.sin(ang) * 0.9 * s], (0.7 + rnd() * 0.2) * s, rnd, mix(base, leafC, rnd() * 0.5));
  }
}

/** The point on a trunk's centre line (the ring centres `tp`, rising) at height `y`. @param {V3[]} tp @param {number} y @returns {V3} */
export function trunkCentreAt(tp, y) {
  for (let i = 1; i < tp.length; i++) {
    if (y <= tp[i][1] || i === tp.length - 1) {
      const u = (y - tp[i - 1][1]) / ((tp[i][1] - tp[i - 1][1]) || 1);
      return [tp[i - 1][0] + (tp[i][0] - tp[i - 1][0]) * u, y, tp[i - 1][2] + (tp[i][2] - tp[i - 1][2]) * u];
    }
  }
  return [tp[0][0], y, tp[0][2]];
}

/** @param {Acc} a @param {{ x: number, z: number, s: number, colour: number }} t @param {number} level @param {number} index @param {boolean} rich */
function blueGum(a, t, level, index, rich) {
  const rnd = mulberry32(Math.floor(hash01(t.x, t.z, 9111) * 2 ** 30)), s = t.s, salt = Math.floor(hash01(t.x, t.z, 9112) * 90), tick = { n: 0, far: P.pathGap(t.x, t.z) > FAR_GAP };
  const H = 5.6 * s, lean = rnd() * 6.28, leanAmt = 0.03 + rnd() * 0.05;
  const cream = col(BLUE.cream), grey = col(BLUE.grey), olive = col(BLUE.olive), stock = col(BLUE.stock), stockL = col(BLUE.stockLight), limbC = col(BLUE.limb), leafC = col(BLUE.leaf);
  const fr = [-0.02, 0.03, 0.1, 0.2, 0.36, 0.66];
  const stockTop = (/** @type {number} */ k) => 0.15 + 0.12 * hash01(k, salt, 37); // the dark stocking ends raggedly, higher on one side of the trunk
  /** @type {V3[]} */ const tp = fr.map((f, i) => [t.x + Math.cos(lean) * leanAmt * f * H + Math.sin(i * 1.9 + salt) * 0.05 * s, f * H, t.z + Math.sin(lean) * leanAmt * f * H + Math.cos(i * 1.1 + salt) * 0.05 * s]);
  const rr = fr.map((f) => 0.18 * s * (1 + 0.5 * Math.exp(-f * H / 0.8)) * (1 - 0.42 * f));
  tube(a, tp, rr, tick.far ? 6 : 8, (i, k) => {
    const f = fr[i], m = hash01(i * 5 + k, salt, 38), st = stockTop(k);
    if (f < st) return mix(stock, stockL, m * 0.8);
    if (f < st + 0.14) return mix(stockL, cream, (f - st) / 0.14 + m * 0.15);
    return mix(mix(cream, grey, hash01(k, i, 39) * 0.6), olive, m * 0.45 * (i % 2));
  }, 0.05, salt);
  const top = tp[tp.length - 1], base = mix(col(t.colour), leafC, 0.5), nL = rich ? 4 : 3;
  for (let k = 0; k < nL; k++) {
    const ang = lean + (k / nL) * 6.28 + (rnd() - 0.5) * 0.6, e0 = 0.45 + rnd() * 0.35;
    const L = path(top, [Math.sin(e0) * Math.cos(ang), Math.cos(e0), Math.sin(e0) * Math.sin(ang)], (0.3 + rnd() * 0.1) * H, 3, 0.1, 0.25, rnd);
    tube(a, L.pts, lerpR(0.115 * s, 0.04 * s, 3), tick.far ? 4 : 5, (i, kk) => mix(limbC, grey, i * 0.1 + hash01(kk, i + salt, 41) * 0.25), 0.08, salt + 30 + k);
    const tip = L.pts[3], mid = L.pts[1];
    leaf(a, tick, level, [tip[0], tip[1] + 0.1 * s, tip[2]], (0.75 + rnd() * 0.2) * s, rnd, mix(base, leafC, rnd() * 0.6));
    if (!tick.far && (k === 0 || (rich && k === 1))) leaf(a, tick, level, [mid[0] + Math.cos(ang) * 0.5 * s, mid[1] + 0.35 * s, mid[2] + Math.sin(ang) * 0.5 * s], (0.55 + rnd() * 0.2) * s, rnd, mix(base, leafC, rnd() * 0.6));
  }
  if (index >= 0 && index < 4) { // the koala's fork: a limb running out through the sleeper's spot, a little under it, then up into the crown
    const f = koalaFork(index), dx = f.x - t.x, dz = f.z - t.z, d = Math.hypot(dx, dz) || 1, ang = Math.atan2(dz, dx);
    const from = trunkCentreAt(tp, f.y - 0.55); // starts INSIDE the trunk, on its real centre line at that height, so no blunt butt shows beside the bark
    const out = /** @type {V3} */ ([f.x, f.y - 0.14, f.z]);
    const far = /** @type {V3} */ ([t.x + Math.cos(ang) * 1.7 * s, f.y + 1.3, t.z + Math.sin(ang) * 1.7 * s]);
    tube(a, [from, [(from[0] + out[0]) / 2, (from[1] + out[1]) / 2 + 0.12, (from[2] + out[2]) / 2], out, far], [0.14 * s, 0.12 * s, 0.08 * s, 0.04 * s], 6, (i, kk) => (i === 0 ? stockL : i === 1 ? mix(stockL, limbC, 0.1) : mix(limbC, grey, hash01(kk, i, 42) * 0.4)), 0.06, salt + 50);
    leaf(a, tick, level, [far[0], far[1] + 0.4 * s, far[2]], 0.7 * s, rnd, mix(base, leafC, 0.3));
  }
}

/** The new gums' mesh at `level` (1 all, 0.5 about half the pads and no twigs, 0 none), or null. */
export function makeGums(/** @type {number} */ level) {
  if (level <= 0) return null;
  const a = new Acc();
  for (const t of P.ghostGums()) ghostGum(a, t, level);
  P.groveGums().forEach((t, i) => blueGum(a, t, level, i, P.pathGap(t.x, t.z) < 7));
  const m = new THREE.Mesh(a.geometry(), hollowMaterials().paint);
  m.name = GUMS_NAME;
  m.castShadow = true;
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  return m;
}

/** The tier's share: LITE (bare) none, LOW about half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** Adds the gums to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene) { const m = makeGums(1); if (m) scene.add(m); }

/** Re-draws the gums for the tier (the life hook calls it once, when the walk starts): LOW half the pads, LITE the old simple gums. */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) if (o.name === GUMS_NAME) { scene.remove(o); /** @type {THREE.Mesh} */ (o).geometry.dispose(); }
  const m = makeGums(level);
  if (m) { scene.add(m); return; }
  const base = createKit('wattle-oldgums'), M = hollowMaterials();
  drawOldGums({ put: (_part, mat, geo, { noCast = false } = {}) => base.put('solid', mat, geo, { noCast }), meshes: () => base.meshes() }, M);
  for (const mesh of base.meshes()) scene.add(mesh);
}
