// =============================================================================
// DUNE OASIS: THE PIECES. Palms, the pool, tents, the fire, jars, the ruined gate, rocks, tufts and the far buttes, painted one colour each and merged into two buckets
// (src/world/hollowkit.js: 'solid' casts a shadow, 'soft' does not). Every number is dunesplan.js's; the little shape jitter is hash01 of the piece's own place, so a palm is the
// same palm every walk. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './dunesplan.js';

/** @typedef {K.Kit} Kit */
/** @typedef {K.Mats} Mats */
const TAU = Math.PI * 2;
const SAND = Object.freeze({ stone: 0xbd9a68, stoneDark: 0x9c7a50, stoneLight: 0xcdae7d, rock: [0xc79a68, 0xb8845a, 0xd3ad7c] });
const ground = (/** @type {number} */ x, /** @type {number} */ z) => P.duneY(x, z);
/** @param {Kit} kit @param {Mats} M @param {THREE.BufferGeometry} geo @param {number} hex @param {number} [jit] */
const solid = (kit, M, geo, hex, jit = 0) => kit.put('solid', M.paint, K.paint(geo, hex, jit));
/** @param {Kit} kit @param {Mats} M @param {THREE.BufferGeometry} geo @param {number} hex @param {number} [jit] */
const soft = (kit, M, geo, hex, jit = 0) => kit.put('soft', M.paint, K.paint(geo, hex, jit), { noCast: true });

/** A geometry's copy facing the other way, so a thin leaf or cloth is seen from both sides (the kit's material is one-sided). */
/** @param {THREE.BufferGeometry} g */
function twoSided(g) {
  const src = g.index ? g.toNonIndexed() : g;
  const pos = src.attributes.position.array;
  const n = src.attributes.position.count;
  const out = new Float32Array(n * 3 * 2);
  out.set(pos, 0);
  for (let i = 0; i < n; i += 3) {
    for (let k = 0; k < 3; k++) { const s = (i + (k === 1 ? 2 : k === 2 ? 1 : 0)) * 3; const d = (n + i + k) * 3; out[d] = pos[s]; out[d + 1] = pos[s + 1]; out[d + 2] = pos[s + 2]; }
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(out, 3));
  r.computeVertexNormals();
  return r;
}
/** A strip through a list of [x, y, z, halfWidth] points (width across x of the local frame), turned to face `yaw`. */
/** @param {number[][]} pts @param {number} yaw */
function strip(pts, yaw) {
  const pos = /** @type {number[]} */ ([]);
  const c = Math.cos(yaw); const s = Math.sin(yaw);
  /** @param {number[]} p @param {number} side */
  const at = (p, side) => { const wx = side * p[3]; return [p[0] + wx * c, p[1] + (p[3] > 0.01 ? 0.1 * p[3] : 0), p[2] - wx * s]; };
  for (let i = 0; i < pts.length - 1; i++) {
    const a = at(pts[i], -1); const b = at(pts[i], 1); const d = at(pts[i + 1], -1); const e = at(pts[i + 1], 1);
    pos.push(...a, ...d, ...b, ...b, ...d, ...e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  return twoSided(g);
}

// ---- palms -----------------------------------------------------------------------------------------------------------------
/** @param {Kit} kit @param {Mats} M @param {{ x: number, z: number, h: number, lean: number, dir: number }} p */
export function drawPalm(kit, M, p) {
  const y0 = ground(p.x, p.z) - 0.1;
  const dx = Math.cos(p.dir); const dz = Math.sin(p.dir);
  const segs = 8;
  const up = new THREE.Vector3(0, 1, 0);
  /** @type {number[][]} */ const spine = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs; const off = p.lean * p.h * t * t * P.LEAN_K; spine.push([p.x + dx * off, y0 + p.h * t, p.z + dz * off]); }
  for (let i = 0; i < segs; i++) {
    const a = spine[i]; const b = spine[i + 1];
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = v.length();
    const g = new THREE.CylinderGeometry(0.17 - 0.05 * ((i + 1) / segs), 0.22 - 0.05 * (i / segs), len, 6, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    solid(kit, M, g, i % 2 ? 0x7d5f40 : 0x8d6c48, hash01(p.x, p.z, i));
  }
  const top = spine[segs];
  // a swelling of dead frond bases under the crown, and a bunch of dates
  solid(kit, M, K.blob(top[0], top[1] - 0.15, top[2], 0.34, 51, { detail: 0, squash: 0.9 }), 0x6e5438);
  for (let k = 0; k < 3; k++) soft(kit, M, K.blob(top[0] + Math.cos(k * 2.1) * 0.28, top[1] - 0.42, top[2] + Math.sin(k * 2.1) * 0.28, 0.1, 60 + k, { detail: 0, squash: 1 }), 0xc9741f);
  const n = 11;
  for (let f = 0; f < n; f++) {
    const a = (f / n) * TAU + hash01(p.x, p.z, 80 + f) * 0.4;
    const L = (0.55 + 0.1 * hash01(p.x, p.z, 90 + f)) * (2.3 + 0.12 * p.h) * (f % 2 ? 0.9 : 1.05);
    const lift = f % 3 === 0 ? 0.9 : f % 3 === 1 ? 0.45 : 0.1; // some fronds still stand up, some arch over, some hang
    /** @type {number[][]} */ const pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const run = L * t; const rise = L * (lift * t * 0.9 - 0.75 * t * t + 0.1 * t);
      pts.push([top[0] + Math.cos(a) * run, top[1] + 0.1 + rise, top[2] + Math.sin(a) * run, 0.5 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) * (1 - 0.25 * t)]);
    }
    const dry = f === 4 && hash01(p.x, p.z, 7) > 0.4;
    // the strip's width runs across the direction the frond points
    soft(kit, M, strip(pts.map((q) => [q[0], q[1], q[2], q[3]]), -a + Math.PI / 2), dry ? 0x9a9a46 : f % 2 ? 0x4f8c3c : 0x5f9c46, hash01(p.x + f, p.z, 3) * 1.5);
  }
}

// ---- the pool ---------------------------------------------------------------------------------------------------------------
/** A flat ellipse of the pool, grown by `k`, at height y. */
/** @param {number} k @param {number} y @param {number} hex */
function poolDisc(k, y, hex) {
  const g = new THREE.CircleGeometry(1, 34);
  return K.paint(K.place(g, P.POOL.x, y, P.POOL.z, { sx: P.POOL.rx * k, sy: P.POOL.rz * k, pitch: -Math.PI / 2, yaw: -P.POOL.yaw }), hex);
}
/** @param {Kit} kit @param {Mats} M */
export function drawPool(kit, M) {
  kit.put('water', M.paint, poolDisc(1.1, 0.04, 0xb8e6dc), { noCast: true }); // the pale shallows at the rim
  kit.put('water', M.paint, poolDisc(0.94, 0.05, P.LOOK.shallow), { noCast: true });
  kit.put('water', M.paint, poolDisc(0.72, 0.056, P.LOOK.water), { noCast: true });
  kit.put('water', M.paint, poolDisc(0.38, 0.062, 0x1d92ae), { noCast: true }); // the deep middle
}

// ---- the camp ---------------------------------------------------------------------------------------------------------------
/** A bell tent: a short striped wall and a striped roof to one point, a dark door and a finial. */
/** @param {Kit} kit @param {Mats} M @param {typeof P.TENTS[number]} t */
function drawTent(kit, M, t) {
  const y0 = ground(t.x, t.z);
  const segs = 8; const wallH = t.h * 0.34;
  for (let k = 0; k < segs; k++) {
    const a0 = (k / segs) * TAU; const a1 = ((k + 1) / segs) * TAU;
    const hex = k % 2 ? t.b : t.a;
    const p = (/** @type {number} */ a, /** @type {number} */ r, /** @type {number} */ y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    const wall = [p(a0, t.r, 0), p(a1, t.r, 0), p(a0, t.r, wallH), p(a1, t.r, 0), p(a1, t.r, wallH), p(a0, t.r, wallH)];
    const roof = [p(a0, t.r * 1.06, wallH), p(a1, t.r * 1.06, wallH), [0, t.h, 0]];
    for (const [tri, color] of /** @type {[number[][], number][]} */ ([[wall.slice(0, 3), hex], [wall.slice(3), hex], [roof, hex]])) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tri.flat()), 3));
      K.place(g, t.x, y0, t.z, { yaw: t.yaw });
      solid(kit, M, twoSided(g), color, hash01(t.x, t.z, k));
    }
  }
  // (the door is drawn by drawTentDoor, already turned)
  solid(kit, M, K.blob(t.x, y0 + t.h + 0.1, t.z, 0.13, 21, { detail: 0, squash: 1 }), 0x6e4a2a);
  solid(kit, M, K.place(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), t.x, y0 + t.h + 0.35, t.z), 0x4e3722);
}
/** Local-frame door pieces cannot go through K.place twice: build the tent's door parts already turned. */
/** @param {Kit} kit @param {Mats} M @param {typeof P.TENTS[number]} t */
function drawTentDoor(kit, M, t) {
  const y0 = ground(t.x, t.z);
  const c = Math.cos(t.yaw); const s = Math.sin(t.yaw);
  const at = (/** @type {number} */ lx, /** @type {number} */ lz) => [t.x + lx * c + lz * s, t.z - lx * s + lz * c];
  const [dx, dz] = at(0, t.r * 0.95); const [fx, fz] = at(0.68, t.r * 0.95);
  solid(kit, M, K.place(new THREE.BoxGeometry(0.95, 1.5, 0.08), dx, y0 + 0.75, dz, { yaw: t.yaw }), 0x3a2a22);
  solid(kit, M, K.place(new THREE.BoxGeometry(0.42, 1.45, 0.07), fx, y0 + 0.75, fz, { yaw: t.yaw }), t.b);
}

/** @param {Kit} kit @param {Mats} M */
function drawAwning(kit, M) {
  const A = P.AWNING; const y0 = ground(A.x, A.z);
  const c = Math.cos(A.yaw); const s = Math.sin(A.yaw);
  const at = (/** @type {number} */ lx, /** @type {number} */ lz) => [A.x + lx * c + lz * s, A.z - lx * s + lz * c];
  for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const [px, pz] = at(i * (A.w / 2 - 0.2), j * (A.d / 2 - 0.2));
    solid(kit, M, K.place(new THREE.CylinderGeometry(0.07, 0.09, j < 0 ? 2.7 : 2.1, 6), px, y0 + (j < 0 ? 1.35 : 1.05), pz), 0x5d4228);
  }
  const stripes = 7; const cols = [0xc2563a, 0xf1e4c6];
  for (let k = 0; k < stripes; k++) {
    const x0 = -A.w / 2 + (A.w * k) / stripes; const x1 = -A.w / 2 + (A.w * (k + 1)) / stripes;
    const q = [[x0, 2.72, -A.d / 2 - 0.1], [x1, 2.72, -A.d / 2 - 0.1], [x0, 2.12, A.d / 2 + 0.1], [x1, 2.12, A.d / 2 + 0.1]].map(([lx, ly, lz]) => { const [wx, wz] = at(lx, lz); return [wx, y0 + ly, wz]; });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...q[0], ...q[2], ...q[1], ...q[1], ...q[2], ...q[3]]), 3));
    solid(kit, M, twoSided(g), cols[k % 2]);
  }
  // rugs under it and about the fire: a flat rectangle with a paler border; cushions on them
  const rug = (/** @type {number} */ lx, /** @type {number} */ lz, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ hex, /** @type {number} */ trim) => {
    const [wx, wz] = at(lx, lz);
    soft(kit, M, K.place(new THREE.PlaneGeometry(w + 0.3, d + 0.3), wx, y0 + 0.022, wz, { pitch: -Math.PI / 2, yaw: A.yaw }), trim);
    soft(kit, M, K.place(new THREE.PlaneGeometry(w, d), wx, y0 + 0.03, wz, { pitch: -Math.PI / 2, yaw: A.yaw }), hex);
  };
  rug(-1.2, 0.1, 2.6, 1.9, 0xa8452f, 0xe8d6a8); rug(1.5, -0.2, 1.8, 2.3, 0x35507f, 0xe8d6a8);
  const cush = [[-1.9, -0.2, 0xd8a13a], [-0.5, 0.5, 0xb83f52], [1.0, -0.8, 0xe8d6a8], [2.1, 0.4, 0xd8a13a]];
  for (const [lx, lz, hex] of cush) { const [wx, wz] = at(lx, lz); solid(kit, M, K.blob(wx, y0 + 0.1, wz, 0.34, 70 + Math.round(lx * 3), { detail: 0, squash: 0.45 }), hex); }
}

/** @param {Kit} kit @param {Mats} M */
function drawFire(kit, M) {
  const F = P.FIRE; const y0 = ground(F.x, F.z);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; solid(kit, M, K.blob(F.x + Math.cos(a) * 0.72, y0 + 0.1, F.z + Math.sin(a) * 0.72, 0.17 + 0.05 * hash01(i, 1, 4), 33 + i, { detail: 0, squash: 0.8 }), i % 2 ? 0x8d8070 : 0xa89a86); }
  soft(kit, M, K.place(new THREE.CircleGeometry(0.62, 12), F.x, y0 + 0.035, F.z, { pitch: -Math.PI / 2 }), 0x2d2622);
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; solid(kit, M, K.place(new THREE.CylinderGeometry(0.06, 0.07, 0.95, 5), F.x + Math.cos(a) * 0.2, y0 + 0.14, F.z + Math.sin(a) * 0.2, { roll: Math.PI / 2 - 0.15, yaw: -a }), 0x4a3524); }
  soft(kit, M, K.place(new THREE.ConeGeometry(0.3, 0.8, 6), F.x, y0 + 0.5, F.z), 0xe9792b);
  soft(kit, M, K.place(new THREE.ConeGeometry(0.17, 0.55, 5), F.x + 0.03, y0 + 0.42, F.z), 0xffd24a);
  // a tripod and a hanging pot over it
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; const g = new THREE.CylinderGeometry(0.03, 0.04, 1.9, 5); g.rotateZ(0.32); g.translate(0, 0.95, 0); g.rotateY(-a); solid(kit, M, K.place(g, F.x + Math.cos(a) * 0.1, y0, F.z + Math.sin(a) * 0.1), 0x4a3524); }
  solid(kit, M, K.blob(F.x, y0 + 1.0, F.z, 0.28, 5, { detail: 1, squash: 0.85 }), 0x2f2c2a);
}

/** Water jars: a lathe of a rounded clay pot with a neck and a lip. */
/** @param {Kit} kit @param {Mats} M */
function drawJars(kit, M) {
  const prof = [[0.001, 0], [0.34, 0.02], [0.5, 0.28], [0.52, 0.5], [0.4, 0.82], [0.22, 1.0], [0.27, 1.1], [0.001, 1.1]].map(([x, y]) => new THREE.Vector2(x, y));
  P.JARS.forEach((j, i) => solid(kit, M, K.place(new THREE.LatheGeometry(prof, 10), j.x, ground(j.x, j.z), j.z, { sx: j.s * 1.7, sy: j.s * 1.7, sz: j.s * 1.7 }), i % 2 ? 0xb9653a : 0xc9784a, hash01(j.x, j.z, 2)));
  P.CRATES.forEach((k, i) => solid(kit, M, K.place(new THREE.BoxGeometry(k.s * 1.8, k.s * 1.2, k.s * 1.4), k.x, ground(k.x, k.z) + k.s * 0.6, k.z, { yaw: k.yaw }), 0x8a6a45, i));
  solid(kit, M, K.blob(-23.2, ground(-23.2, 26.6) + 0.1, 26.6, 0.34, 91, { detail: 1, squash: 0.5 }), 0xd8c8a0); // a sack
  // the camel's trough and straw (slice 3's camel will come to it)
  const T = P.TROUGH; const ty = ground(T.x, T.z);
  solid(kit, M, K.place(new THREE.BoxGeometry(0.8, 0.45, 2.4), T.x, ty + 0.22, T.z, { yaw: T.yaw }), 0x7d5a38);
  soft(kit, M, K.place(new THREE.PlaneGeometry(0.58, 2.1), T.x, ty + 0.4, T.z, { pitch: -Math.PI / 2, yaw: T.yaw }), P.LOOK.shallow);
  solid(kit, M, K.blob(T.x - 1.3, ty + 0.2, T.z + 0.3, 0.55, 11, { detail: 1, squash: 0.45 }), 0xd9bd5a);
}

// ---- the ruined gate ---------------------------------------------------------------------------------------------------------
/** @param {Kit} kit @param {Mats} M */
function drawGate(kit, M) {
  const G = P.GATE; const Pf = P.GATE_PLATFORM; const St = P.GATE_STEPS;
  const [cx, cz] = P.gateToWorld(0, 0); const y0 = ground(cx, cz);
  /** A box in the gate's frame: centre (lx, ly above the sand, lz), size, extra roll/pitch. */
  const box = (/** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, /** @type {number} */ jit = 0, /** @type {{ roll?: number, pitch?: number, yaw?: number }} */ o = {}) => {
    const [wx, wz] = P.gateToWorld(lx, lz);
    solid(kit, M, K.place(new THREE.BoxGeometry(w, h, d), wx, y0 + ly, wz, { yaw: G.yaw + (o.yaw ?? 0), roll: o.roll ?? 0, pitch: o.pitch ?? 0 }), hex, ((jit * 7) % 5) / 5 - 0.4);
  };
  box(0, Pf.h / 2 - 0.1, 0, Pf.w + 0.5, Pf.h + 0.2, Pf.d + 0.5, SAND.stoneDark, 1); // the foundation course, a little wider
  box(0, Pf.h - 0.05, 0, Pf.w, 0.12, Pf.d, SAND.stoneLight, 2); // the paved top
  for (let i = 0; i < 3; i++) box(-Pf.w / 2 + 1.1 + i * 2.1, Pf.h + 0.04, -0.2, 0.05, 0.05, Pf.d - 0.4, SAND.stoneDark, 0); // flagstone seams
  // the broken stair: 0.25 m risers from the sand to the platform, the third tread cracked and tilted, a tread's corner gone
  for (let i = 0; i < St.n; i++) {
    const h = Pf.h - St.rise * (i + 1);
    const lz = Pf.d / 2 + 0.25 + St.tread * (i + 0.5);
    const w = i === 2 ? St.w * 0.62 : St.w;
    box(i === 2 ? -0.6 : 0, h / 2, lz, w, h, St.tread, i % 2 ? SAND.stone : SAND.stoneLight, i, i === 1 ? { roll: 0.05 } : {});
  }
  box(1.3, 0.2, Pf.d / 2 + 0.25 + St.tread * 2.5, 0.8, 0.4, 0.6, SAND.stoneDark, 5, { yaw: 0.6, roll: 0.2 }); // the third tread's fallen corner
  // the tall pillar (west) with a capital and a short lintel still on it; the broken pillar (east)
  const pillar = (/** @type {number} */ lx, /** @type {number} */ h, /** @type {number} */ k) => {
    box(lx, Pf.h + 0.2, -0.9, 1.6, 0.4, 1.6, SAND.stoneDark, k);
    box(lx, Pf.h + 0.4 + (h - 0.4) / 2, -0.9, 1.1, h - 0.4, 1.1, SAND.stone, k + 1);
  };
  pillar(-2.3, 4.2, 10);
  box(-2.3, Pf.h + 4.4, -0.9, 1.7, 0.4, 1.7, SAND.stoneLight, 12); // the capital
  box(-1.0, Pf.h + 4.85, -0.9, 2.8, 0.55, 1.0, SAND.stone, 13); // a lintel stub reaching out, snapped at its end
  for (let i = 0; i < 3; i++) box(-2.3, Pf.h + 1 + i * 1.1, -0.9, 1.18, 0.1, 1.18, SAND.stoneDark, 14 + i); // carved bands
  pillar(2.3, 2.1, 20);
  box(2.3, Pf.h + 2.5, -0.9, 1.1, 0.5, 1.1, SAND.stone, 22, { roll: 0.28 }); // the jagged break
  box(3.3, Pf.h + 0.4, 0.5, 0.9, 0.55, 0.7, SAND.stone, 23, { yaw: 0.7 }); // rubble on the platform
  box(1.0, Pf.h + 0.25, 0.7, 1.4, 0.4, 0.8, SAND.stoneLight, 24, { yaw: -0.4 }); // the lintel's other half, fallen
  box(-5.2, 0.35, 3.6, 1.7, 0.7, 0.9, SAND.stone, 25, { yaw: 0.9, roll: 0.1 }); // a fallen stone out on the sand
  box(-4.4, 0.13, 4.6, 0.7, 0.26, 0.6, SAND.stoneDark, 26, { yaw: 0.2 });
}

// ---- rocks, tufts, reeds, the far buttes, the arrival ---------------------------------------------------------------------------
/** @param {Kit} kit @param {Mats} M */
function drawRocks(kit, M) {
  P.ROCKS.forEach((r, i) => {
    const y0 = ground(r.x, r.z);
    const tiers = [[0, 0, 0.9, 0.55], [0.15, 0.05, 0.7, 0.5], [-0.1, 0.1, 0.5, 0.4]];
    tiers.forEach(([dx, dz, k, sq], t) => {
      const yy = y0 + r.s * (0.2 + 0.32 * t);
      solid(kit, M, K.blob(r.x + dx * r.s * Math.cos(r.yaw), yy, r.z + dz * r.s * Math.sin(r.yaw) + dx * 0.2, r.s * 0.8 * k, 100 + i * 3 + t, { detail: 1, squash: sq }), SAND.rock[(i + t) % 3], 0.3 * t - 0.3);
    });
  });
  // the waymark cairns at the arrival, stacked flat stones, and a line of pennants between them
  P.CAIRNS.forEach((c, i) => {
    const y0 = ground(c.x, c.z);
    for (let t = 0; t < 5; t++) solid(kit, M, K.blob(c.x + 0.05 * Math.sin(t * 3 + i), y0 + 0.14 + t * 0.2, c.z, 0.62 - t * 0.09, 120 + t + i * 9, { detail: 1, squash: 0.35 }), t % 2 ? 0xb3a083 : 0xc2b093, 0.2 * t - 0.4);
    solid(kit, M, K.place(new THREE.CylinderGeometry(0.035, 0.045, 1.3, 5), c.x, y0 + 1.5, c.z), 0x5d4228);
  });
  const [a, b] = P.CAIRNS; const cols = [0xc2563a, 0xf1e4c6, 0x2f4f86, 0xd9a13a];
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9; const x = a.x + (b.x - a.x) * t; const y = ground(a.x, a.z) + 2.1 - 0.45 * (1 - (2 * t - 1) ** 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x - 0.14, y, a.z, x + 0.14, y, a.z, x, y - 0.32, a.z]), 3));
    soft(kit, M, twoSided(g), cols[i % 4]);
  }
}

/** @param {Kit} kit @param {Mats} M */
function drawFlora(kit, M) {
  for (const t of P.tufts()) {
    const y0 = ground(t.x, t.z);
    for (let k = 0; k < 4; k++) {
      const a = t.yaw + k * 1.6;
      const g = new THREE.ConeGeometry(0.05 * t.s, 0.65 * t.s, 3); g.translate(0, 0.32 * t.s, 0); g.rotateZ(0.14 + 0.05 * k); g.rotateY(a);
      soft(kit, M, K.place(g, t.x, y0 - 0.02, t.z), k % 2 ? 0xb4a458 : 0x9d9248, k);
    }
  }
  for (const r of P.reeds()) {
    const y0 = ground(r.x, r.z);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.3 + r.x;
      const g = new THREE.ConeGeometry(0.045 * r.s, 1.2 * r.s, 3); g.translate(0, 0.6 * r.s, 0); g.rotateZ(0.03 + 0.02 * k); g.rotateY(a);
      soft(kit, M, K.place(g, r.x, y0 - 0.02, r.z), k % 2 ? 0x5c8f45 : 0x6fa04f, k);
    }
  }
}

/** The horizon's flat-topped buttes: three tiers of banded sandstone, their feet buried in the far dunes. */
/** @param {Kit} kit @param {Mats} M */
function drawButtes(kit, M) {
  P.BUTTES.forEach((b, i) => {
    const y0 = ground(b.x, b.z) - 2;
    const tiers = [[1.0, 0.82, 0.42, 0xb97b52], [0.82, 0.74, 0.28, 0xc98e5e], [0.92, 0.92, 0.3, 0xd7a672]];
    soft(kit, M, K.place(new THREE.CylinderGeometry(b.r * 0.95, b.r * 1.7, b.h * 0.3, 9, 1), b.x, y0 + b.h * 0.12, b.z, { yaw: i }), 0xd2a679); // the scree skirt
    let y = y0 + b.h * 0.1;
    tiers.forEach(([rb, rt, hk, hex], t) => {
      const h = b.h * hk;
      soft(kit, M, K.place(new THREE.CylinderGeometry(b.r * rt, b.r * rb, h, 9, 1), b.x, y + h / 2, b.z, { yaw: i + t * 0.4 }), hex, t);
      y += h;
    });
    soft(kit, M, K.place(new THREE.CylinderGeometry(b.r * 0.9, b.r * 0.9, 0.2, 9), b.x, y + 0.1, b.z, { yaw: i }), 0xe3bd88); // the sunlit top
  });
}

/** Everything the stage draws: the palms, the camp, the gate, the rocks and cairns, the flora, the buttes. */
/** @param {Kit} kit @param {Mats} M */
export function drawStage(kit, M) {
  for (const p of P.PALMS) drawPalm(kit, M, p);
  for (const t of P.TENTS) { drawTent(kit, M, t); drawTentDoor(kit, M, t); }
  drawAwning(kit, M);
  drawFire(kit, M);
  drawJars(kit, M);
  drawGate(kit, M);
  drawRocks(kit, M);
  drawFlora(kit, M);
  drawButtes(kit, M);
}
