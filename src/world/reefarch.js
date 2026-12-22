// =============================================================================
// THE REEF: THE LANDMARK, THE RETURN ARCH (beauty pass "landmark and walls"). Lives in the lazy story stage (ST.story.drawArch, called by reef.js beside the
// base drawing; the arch's old plain slabs and five cones were taken away from reefparts.js drawSpawn). The arch is a reef-limestone gate: two stacked
// columns of uneven drums of stone (each one a little wider at its lip, so every joint shows a ledge and a shadow), a lintel of three long blocks under a
// second course laid across the joints, rubble at the feet, barnacles on the weather faces, forked branching coral growing from the lintel and two strands of
// weed hanging from it. The door's light, the colliders (two feet of r 0.5) and the arch's footprint (reefplan.js ARCH) are unchanged.
// ONE merged geometry into the existing 'paint' bucket: no new draw call, no new collider, no light. Seeded (hash01), reads no clock and no random number.
// Low rung: the drums are six-sided, no barnacles and no weed, two corals instead of four: about half.
// =============================================================================

import * as THREE from 'three';
import * as P from './reefplan.js';
import { hash01 } from './reefhash.js';
import { STONES, COL } from './reefparts.js';

const SALT = 0x61726368;
const h = (/** @type {number} */ n, /** @type {number} */ k = 0) => hash01(n, SALT + k);
const _c = new THREE.Color();
/** @param {number} hex @returns {number[]} */
const rgb = (hex) => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };
/** @param {number[]} c @param {number} k */
const mul = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
/** @param {number[]} a @param {number[]} b @param {number} t */
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** The layers the columns are laid in: unequal tints, as limestone is (some cooler, some warm). */
const LAYERS = Object.freeze([0x86a29c, 0xb9bba4, 0x7c929a, 0xaea288, 0x93a79c, 0xc4c2a8, 0x8a98a6, 0xa7ad96].map(rgb));
const MOSS = rgb(0x5e9a58);
const DARK = rgb(COL.dark);
const CREAM = rgb(0xece3cc);

/** A triangle bag: every triangle is turned to face away from its `ref` point (a point inside the piece), so no winding can be wrong. */
function bag() {
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  /** @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} ref @param {number[]} ca @param {number[]} cb @param {number[]} cc */
  const tri = (a, b, c, ref, ca, cb, cc) => {
    const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2]; const vx = c[0] - a[0]; const vy = c[1] - a[1]; const vz = c[2] - a[2];
    const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
    const out = nx * ((a[0] + b[0] + c[0]) / 3 - ref[0]) + ny * ((a[1] + b[1] + c[1]) / 3 - ref[1]) + nz * ((a[2] + b[2] + c[2]) / 3 - ref[2]);
    if (out < 0) { pos.push(...a, ...c, ...b); col.push(...ca, ...cc, ...cb); } else { pos.push(...a, ...b, ...c); col.push(...ca, ...cb, ...cc); }
  };
  return {
    tri,
    get tris() { return pos.length / 9; },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.computeVertexNormals(); // (non-indexed: every face its own flat normal)
      return g;
    },
  };
}

/**
 * One drum of stone: a ring of `n` points at the bottom and at the top, each pushed in or out a little, the top leaning, a slightly domed top.
 * @param {ReturnType<typeof bag>} B
 */
function drum(B, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ rb, /** @type {number} */ rt, /** @type {number} */ ht, /** @type {number} */ n, /** @type {number} */ yaw, /** @type {number} */ seed, /** @type {number[]} */ base, /** @type {number} */ moss, /** @type {number} */ lean) {
  const ring = (/** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ ox, /** @type {number} */ oz, /** @type {number} */ s) =>
    Array.from({ length: n }, (_, k) => { const a = yaw + (k / n) * 6.2832; const rr = r * (1 + 0.1 * (h(seed * 31 + k, s) - 0.5)); return [cx + ox + Math.cos(a) * rr, y, cz + oz + Math.sin(a) * rr]; });
  const lx = lean * (h(seed, 7) - 0.5); const lz = lean * (h(seed, 8) - 0.5);
  const lo = ring(cy, rb, 0, 0, 1); const hi = ring(cy + ht, rt, lx, lz, 2);
  const mid = [cx + lx, cy + ht * 0.5, cz + lz];
  const top = [cx + lx, cy + ht + 0.05 * rt, cz + lz];
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n; const v = 0.92 + 0.14 * h(seed * 17 + k, 3);
    const cb = mul(base, 0.74 * v); const ct = mul(mix(base, MOSS, moss * 0.6), v);
    B.tri(lo[k], lo[j], hi[j], mid, cb, cb, ct); B.tri(lo[k], hi[j], hi[k], mid, cb, ct, ct);
    const cap = mul(mix(base, MOSS, moss), 1.1 * v);
    B.tri(hi[k], hi[j], top, mid, cap, cap, mul(cap, 1.05));
  }
}

/**
 * A long block of stone: eight corners, each moved a little, so no two faces are parallel.
 * @param {ReturnType<typeof bag>} B
 */
function block(B, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ w, /** @type {number} */ ht, /** @type {number} */ d, /** @type {number} */ seed, /** @type {number} */ jit, /** @type {number[]} */ base, /** @type {number} */ moss, yaw = 0) {
  const s = Math.sin(yaw); const c = Math.cos(yaw);
  /** @type {number[][]} */ const P8 = [];
  for (let i = 0; i < 8; i++) {
    const sx = i & 1 ? 1 : -1; const sy = i & 2 ? 1 : -1; const sz = i & 4 ? 1 : -1;
    const dx = (w / 2) * sx * (1 + jit * (h(seed * 9 + i, 4) - 0.5)); const dz = (d / 2) * sz * (1 + jit * (h(seed * 9 + i, 5) - 0.5));
    P8.push([cx + dx * c - dz * s, cy + (ht / 2) * sy * (1 + 0.5 * jit * (h(seed * 9 + i, 6) - 0.5)), cz + dx * s + dz * c]);
  }
  const mid = [cx, cy, cz];
  const lowC = mul(base, 0.88); const topC = mul(mix(base, MOSS, moss), 1.12); const sideC = mul(base, 0.95);
  /** @type {number[][]} */ const faces = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
  for (const [a, b, e, f] of faces) {
    const up = (P8[a][1] + P8[b][1] + P8[e][1] + P8[f][1]) / 4 - cy; const col = up > ht * 0.3 ? topC : up < -ht * 0.3 ? lowC : sideC;
    const v = 0.94 + 0.12 * h(seed * 5 + a + b, 9); const cv = mul(col, v);
    B.tri(P8[a], P8[b], P8[e], mid, cv, cv, cv); B.tri(P8[a], P8[e], P8[f], mid, cv, cv, cv);
  }
}

/** A tapered little prism from p0 to p1 (the limbs of the coral and the strands of the weed), with a pointed end. */
function limb(/** @type {ReturnType<typeof bag>} */ B, /** @type {number[]} */ p0, /** @type {number[]} */ p1, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ seg, /** @type {number[]} */ c0, /** @type {number[]} */ c1) {
  let dx = p1[0] - p0[0]; let dy = p1[1] - p0[1]; let dz = p1[2] - p0[2]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
  const ax = Math.abs(dy) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let ux = dy * ax[2] - dz * ax[1]; let uy = dz * ax[0] - dx * ax[2]; let uz = dx * ax[1] - dy * ax[0]; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
  const vx = dy * uz - dz * uy; const vy = dz * ux - dx * uz; const vz = dx * uy - dy * ux;
  const ring = (/** @type {number[]} */ p, /** @type {number} */ r) => Array.from({ length: seg }, (_, k) => { const a = (k / seg) * 6.2832; const ca = Math.cos(a) * r; const sa = Math.sin(a) * r; return [p[0] + ux * ca + vx * sa, p[1] + uy * ca + vy * sa, p[2] + uz * ca + vz * sa]; });
  const a = ring(p0, r0); const b = ring(p1, r1);
  const apex = [p1[0] + dx * r1 * 1.1, p1[1] + dy * r1 * 1.1, p1[2] + dz * r1 * 1.1];
  const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
  for (let k = 0; k < seg; k++) {
    const j = (k + 1) % seg;
    B.tri(a[k], a[j], b[j], mid, c0, c0, c1); B.tri(a[k], b[j], b[k], mid, c0, c1, c1);
    B.tri(b[k], b[j], apex, mid, c1, c1, mul(c1, 1.15));
  }
}

/** A forking coral: a trunk, two or three branches, each forking again, thinner and shorter each time, leaning away from the stone. */
function coral(/** @type {ReturnType<typeof bag>} */ B, /** @type {number[]} */ p, /** @type {number} */ ht, /** @type {number} */ seed, /** @type {number[]} */ c0, /** @type {number[]} */ c1, seg = 4) {
  const grow = (/** @type {number[]} */ at, /** @type {number[]} */ dir, /** @type {number} */ len, /** @type {number} */ r, /** @type {number} */ depth, /** @type {number} */ sd) => {
    const tip = [at[0] + dir[0] * len, at[1] + dir[1] * len, at[2] + dir[2] * len];
    const t0 = 1 - depth / 2; const t1 = 1 - (depth - 1) / 2;
    limb(B, at, tip, r, r * 0.7, seg, mix(c0, c1, t0), mix(c0, c1, t1));
    if (depth <= 0) return;
    const nKids = 3;
    for (let k = 0; k < nKids; k++) {
      const a = (k / nKids) * 6.2832 + h(sd, 11) * 6; const sp = 0.55 + 0.35 * h(sd * 3 + k, 12);
      let nx = dir[0] + Math.cos(a) * sp; let ny = dir[1] + 0.35; let nz = dir[2] + Math.sin(a) * sp; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      grow(tip, [nx, ny, nz], len * (0.78 + 0.16 * h(sd * 7 + k, 13)), r * 0.7, depth - 1, sd * 5 + k + 1);
    }
  };
  grow(p, [0.12 * (h(seed, 14) - 0.5), 1, 0.12 * (h(seed, 15) - 0.5)], ht * 0.34, ht * 0.11, 2, seed);
}

/** A hanging strand of weed: four limbs that bend a little, the second forking into a short second strand. */
function weed(/** @type {ReturnType<typeof bag>} */ B, /** @type {number[]} */ p, /** @type {number} */ len, /** @type {number} */ seed, /** @type {number[]} */ c0, /** @type {number[]} */ c1) {
  let at = p; const sx = h(seed, 20) - 0.5; const sz = h(seed, 21) - 0.5;
  for (let k = 0; k < 4; k++) {
    const nx = [at[0] + sx * 0.14 * (k + 1) * 0.5, at[1] - len / 4, at[2] + sz * 0.12 + 0.05];
    limb(B, at, nx, 0.07 * (1 - k * 0.2), 0.07 * (1 - (k + 1) * 0.2), 3, mix(c0, c1, k / 4), mix(c0, c1, (k + 1) / 4));
    if (k === 1) { const f = [nx[0] + 0.22, nx[1] - len * 0.3, nx[2] + 0.04]; limb(B, nx, f, 0.03, 0.012, 3, mix(c0, c1, 0.5), c1); }
    at = nx;
  }
}

/** A tiny three-sided horn (a barnacle) standing out of the stone at `p`, pointing along `d`. */
function horn(/** @type {ReturnType<typeof bag>} */ B, /** @type {number[]} */ p, /** @type {number[]} */ d, /** @type {number} */ len, /** @type {number} */ r) {
  const ax = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let ux = d[1] * ax[2] - d[2] * ax[1]; let uy = d[2] * ax[0] - d[0] * ax[2]; let uz = d[0] * ax[1] - d[1] * ax[0]; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
  const vx = d[1] * uz - d[2] * uy; const vy = d[2] * ux - d[0] * uz; const vz = d[0] * uy - d[1] * ux;
  const ring = [0, 1, 2].map((k) => { const a = (k / 3) * 6.2832; return [p[0] + (ux * Math.cos(a) + vx * Math.sin(a)) * r, p[1] + (uy * Math.cos(a) + vy * Math.sin(a)) * r, p[2] + (uz * Math.cos(a) + vz * Math.sin(a)) * r]; });
  const apex = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
  const dull = mul(CREAM, 0.8);
  for (let k = 0; k < 3; k++) B.tri(ring[k], ring[(k + 1) % 3], apex, p, dull, dull, CREAM);
}

/**
 * The arch: returns the one merged geometry (world space, position / normal / uv / colour) and what it holds.
 * @param {{ low?: boolean }} [opts]
 */
export function archGeometry({ low = false } = {}) {
  const A = P.ARCH; const B = bag();
  const n = low ? 6 : 8;
  const roofY = P.reefY(A.x, A.z) + A.h - 0.2; // the underside of the lintel
  const px = A.w / 2 - 0.35;
  /** @type {{ cx: number, cz: number, y0: number, y1: number, r: number }[]} */ const faces = [];
  for (const sx of [-1, 1]) {
    const cx = A.x + sx * px; const cz = A.z; const gy = P.reefY(cx, cz) - 0.4;
    const N = 8; const total = roofY + 0.06 - gy;
    const w = Array.from({ length: N }, (_, i) => 0.7 + 0.6 * h(i * 3 + (sx > 0 ? 40 : 0), 30)); const wsum = w.reduce((a, b) => a + b, 0);
    const R = (/** @type {number} */ t) => 0.66 - 0.15 * t + (t > 0.86 ? 0.1 * ((t - 0.86) / 0.14) : 0); // a column, a little waisted, flaring under the lintel
    // a dark core, so a gap between two drums is shadow and not the water behind
    const core = [cx, gy + total / 2, cz];
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * 6.2832; const a1 = ((k + 1) / n) * 6.2832; const r = 0.4;
      const p0 = [cx + Math.cos(a0) * r, gy + 0.2, cz + Math.sin(a0) * r]; const p1 = [cx + Math.cos(a1) * r, gy + 0.2, cz + Math.sin(a1) * r];
      const q0 = [p0[0], gy + total - 0.05, p0[2]]; const q1 = [p1[0], gy + total - 0.05, p1[2]];
      B.tri(p0, p1, q1, core, DARK, DARK, DARK); B.tri(p0, q1, q0, core, DARK, DARK, DARK);
    }
    let y = gy; let acc = 0;
    for (let i = 0; i < N; i++) {
      const t0 = acc / wsum; acc += w[i]; const t1 = acc / wsum; const ht = (w[i] / wsum) * total;
      const li = Math.floor(h(i + (sx > 0 ? 9 : 0), 31) * LAYERS.length); const base = LAYERS[li];
      const moss = Math.max(0, 0.35 - t0) * 0.9 + 0.12 * h(i, 32); // green low down, where the water is stiller
      const rb = R(t0) * 0.96; const rt = R(t1) * 1.05;
      const yaw = h(i + sx * 5, 33) * 6.28;
      drum(B, cx, y, cz, rb, rt, ht + 0.02, n, yaw, i + (sx > 0 ? 100 : 0), base, moss, 0.04);
      faces.push({ cx, cz, y0: y, y1: y + ht, r: (rb + rt) / 2 });
      y += ht;
    }
    // rubble at the foot, outside the collider (r 0.5) and out of the doorway
    for (let k = 0; k < 3; k++) {
      const a = (sx > 0 ? 0 : Math.PI) + (k - 1) * 1.0 + 0.5 * (h(k, 34) - 0.5); const dist = 0.82 + 0.15 * h(k, 35);
      const rx = cx + Math.cos(a) * dist; const rz = cz + Math.sin(a) * dist * 0.9; const s = 0.22 + 0.18 * h(k + sx * 3, 36);
      block(B, rx, P.reefY(rx, rz) + s * 0.28, rz, s * 1.5, s * 0.8, s * 1.2, k + (sx > 0 ? 60 : 50), 0.45, LAYERS[(k * 3 + (sx > 0 ? 1 : 0)) % LAYERS.length], 0.4, h(k, 37) * 3);
    }
  }
  // the lintel: three long blocks, then a second course laid across their joints (and a pale cap stone over the middle)
  const half = A.w / 2 + 0.4; const wlow = (2 * half) / 3;
  for (let i = 0; i < 3; i++) block(B, A.x - half + wlow * (i + 0.5) + 0.04 * (h(i, 40) - 0.5), roofY + 0.22, A.z + 0.03 * (h(i, 41) - 0.5), wlow * (1.02 + 0.06 * h(i, 42)), 0.5, A.depth, 7 + i, 0.07, LAYERS[[0, 3, 1][i]], 0.15, 0.03 * (h(i, 43) - 0.5));
  const upY = roofY + 0.47 + 0.15;
  const wup = [2.45, 2.2]; let xx = A.x - half + 0.12;
  wup.forEach((wd, i) => { block(B, xx + wd / 2, upY, A.z + 0.02, wd, 0.36, A.depth * 0.86, 20 + i, 0.09, LAYERS[(i * 3 + 4) % LAYERS.length], 0.45, 0.04 * (i - 0.5)); xx += wd + 0.03; });
  // the weather faces: barnacles, in clusters, on the columns and under the lintel's front edge (not on the low rung)
  /** @type {number[][]} */ const growth = [];
  if (!low) {
    for (let c = 0; c < 9; c++) {
      const f = faces[Math.floor(h(c, 50) * faces.length)]; const a = (c % 2 ? 1 : -1) * 0 + Math.PI / 2 + (h(c, 51) - 0.5) * 1.6; // (facing the way she arrives, +z, and a little round to both sides)
      const nb = 4 + (c % 3); const yy = f.y0 + (f.y1 - f.y0) * (0.2 + 0.6 * h(c, 52));
      for (let k = 0; k < nb; k++) {
        const aa = a + (h(c * 9 + k, 53) - 0.5) * 0.45; const y2 = yy + (h(c * 9 + k, 54) - 0.5) * 0.22; const rr = f.r * 0.78;
        const d = [Math.cos(aa), 0.15, Math.sin(aa)]; const dl = Math.hypot(d[0], d[1], d[2]); d[0] /= dl; d[1] /= dl; d[2] /= dl;
        horn(B, [f.cx + Math.cos(aa) * rr, y2, f.cz + Math.sin(aa) * rr], d, 0.11 + 0.05 * h(c * 9 + k, 55), 0.07 + 0.03 * h(c * 9 + k, 56));
      }
    }
    // hanging weed from the lintel's front and back edges
    const wc0 = rgb(0x356f48); const wc1 = rgb(0x9cd070);
    const strands = [[-1.7, 1], [-0.5, 1], [0.35, 1], [1.3, 1], [1.9, -1]];
    strands.forEach(([dx, side], i) => weed(B, [A.x + dx, roofY + 0.0, A.z + side * (A.depth / 2 - 0.1)], 0.9 + 0.5 * h(i, 60), 70 + i, wc0, wc1));
  }
  // mats of moss on its top where the coral roots: they break the straight lines
  for (let i = 0; i < (low ? 3 : 7); i++) {
    const dx = -2.2 + 0.7 * i + 0.3 * h(i, 73); const sz = 0.3 + 0.2 * h(i, 74);
    block(B, A.x + dx, upY + 0.2, A.z + 0.25 * (h(i, 75) - 0.5), sz * 1.4, 0.14 + 0.06 * h(i, 76), sz, 110 + i, 0.5, mix(MOSS, LAYERS[i % LAYERS.length], 0.25), 0.9, h(i, 77) * 3);
  }
  // forking coral growing out of the top of the lintel: warm, rose, violet, gold (never the cat's path: the lintel is 3.6 m up)
  const topY = upY + 0.18; const pal = [[0xe8708a, 0xf3b2c0], [0xf08a4b, 0xf7c796], [0xa45fc4, 0xd2a8e4], [0xe8c34a, 0xf4e199]];
  const spots = [[-1.9, 0.05], [-0.4, -0.1], [0.9, 0.12], [2.0, -0.05]];
  const nCoral = low ? 2 : 4;
  for (let i = 0; i < nCoral; i++) {
    const k = low ? i * 2 + 1 : i; const [dx, dz] = spots[k];
    coral(B, [A.x + dx, topY - 0.06, A.z + dz], 0.8 + 0.35 * h(i, 61), 80 + i, rgb(pal[k][0]), rgb(pal[k][1]), low ? 3 : 4);
  }
  return { geometry: B.geo(), triangles: B.tris };
}

/**
 * Draws the arch into the kit's paint bucket. Called once per build by reef.js, after drawSpawn (the glow door, the ladder, the ring buoy).
 * @param {{ put: (key: string, mat: THREE.Material, geo: THREE.BufferGeometry) => void }} kit @param {{ paint: THREE.Material }} M @param {{ low?: boolean }} [opts]
 */
export function drawArch(kit, M, opts) {
  kit.put('paint', M.paint, archGeometry(opts).geometry);
}
