// =============================================================================
// SUNSET SAVANNA beauty pass: the landmark (the kopje). A kopje is a granite tor: round, sheeted boulders heaped on one another, each skin peeling in horizontal sheets (a ledge where one
// sheet overhangs the next), split by vertical joints, streaked dark where rain runs off the top, whitewashed where birds perch, crusted with orange and grey lichen on the sunny side, and
// pale with dust at the foot. Each rock is a solid of revolution whose rings step in and out; colours are painted per vertex so the lichen and the stains blend over the faces (no square patches).
// This file REBUILDS the three rock tops, the big boulder behind them, the two big stones and Zuri's den (same footprints and heights: no collider moves, no perch moves) and ADDS a capstone on
// the boulder, a whaleback joining it to the dark stone, a rock frame round the den and a little scree at the foot. All of it goes into the kit's existing 'rock' and 'den' buckets: no new draw call.
// Seeded by hash01 of each rock's own place: no random number, no clock. LOW: a plainer rebuild and half of the additions; LITE: the plain rebuild, none of the additions.
// Nature: East and southern African granite inselbergs (kopjes): rounded tors, exfoliation sheets, crustose lichen, hyrax and bird whitewash, a skirt of dust and fallen blocks.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './savannaplan.js';

/** @typedef {import('./savannakit.js').Kit} Kit */
/** @typedef {import('./savannakit.js').Mats} Mats */
/** @typedef {'high' | 'low' | 'lite'} Rung */
const TAU = Math.PI * 2;
const _a = new THREE.Color(); const _b = new THREE.Color();
const C = Object.freeze({ tan: 0xa88f72, dark: 0x86694d, lichen: 0xc4935a, lichenGrey: 0xa9ab8c, stain: 0x65523e, white: 0xe6dec9, dust: 0xcdb48a, soil: 0xb89a62, void: 0x1a120c });

/** The rung ('high', 'low' or 'lite') from what the walk passes as quality (a name, or a tier record). */
export function kopjeRung(/** @type {unknown} */ q) {
  const name = typeof q === 'string' ? q : /** @type {{ name?: string, shadows?: boolean } | null | undefined} */ (q)?.name;
  if (name === 'lite' || (typeof q === 'object' && q !== null && /** @type {{ shadows?: boolean }} */ (q).shadows === false)) return /** @type {Rung} */ ('lite');
  return /** @type {Rung} */ (name === 'low' ? 'low' : 'high');
}

/** Rock profiles: [height 0..1, radius x base radius]. A shared height with a bigger radius is an overhanging sheet edge. */
const DOME_HI = /** @type {[number, number][]} */ ([[0, 0.94], [0.12, 1], [0.3, 0.99], [0.5, 0.93], [0.7, 0.84], [0.88, 0.72], [1, 0.58]]);
const DOME_LO = /** @type {[number, number][]} */ ([[0, 0.94], [0.2, 1], [0.6, 0.9], [1, 0.58]]);
const BALL = /** @type {[number, number][]} */ ([[0, 0.45], [0.25, 0.95], [0.55, 1], [0.8, 0.8], [1, 0.4]]);
const lerpHex = (/** @type {THREE.Color} */ c, /** @type {number} */ hex, /** @type {number} */ k) => c.lerp(_b.setHex(hex), Math.max(0, Math.min(1, k)));

/**
 * One granite rock: sheeted, jointed, stained and lichened, standing from y0 up to y0 + H, painted per vertex. `ball` closes the bottom too (a capstone, a jamb).
 * @param {number} x @param {number} z @param {number} R @param {number} H
 * @param {{ y0?: number, salt?: number, base?: number, n?: number, prof?: [number, number][], ax?: number, az?: number, yaw?: number, ball?: boolean, joints?: number, rough?: number, plain?: boolean, lean?: number }} [o]
 */
export function tor(x, z, R, H, o = {}) {
  const { y0 = -0.15, salt = 1, base = C.tan, n = 14, prof = DOME_HI, ball = false } = o;
  const ax = o.ax ?? 0.92 + hash01(x, z, salt) * 0.16, az = o.az ?? 0.92 + hash01(x, z, salt + 1) * 0.16, yaw = o.yaw ?? hash01(x, z, salt + 2) * TAU;
  const rows = prof.length, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const seg = Array.from({ length: n }, (_, j) => hash01(salt, j, 3));
  const joint = Array.from({ length: n }, (_, j) => seg[j] > 1 - (o.joints ?? 0.12));
  const hv = (/** @type {number} */ k, /** @type {number} */ j) => hash01(salt + 7, (((j % n) + n) % n) * 5 + 1, Math.max(0, k) + 11);
  const lich = (/** @type {number} */ k, /** @type {number} */ j) => (hv(k, j) * 2 + hv(k - 1, j) + hv(k + 1, j) + hv(k, j - 1) + hv(k, j + 1)) / 6; // soft blotches, smooth both ways round
  const lean = [(hash01(x, z, salt + 3) - 0.5) * (o.lean ?? 0.5) * R, (hash01(x, z, salt + 4) - 0.5) * (o.lean ?? 0.5) * R];
  const vp = /** @type {number[][]} */ ([]);
  const vc = /** @type {number[][]} */ ([]);
  for (let k = 0; k < rows; k++) {
    const [t, rr] = prof[k]; vp.push([]); vc.push([]);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU + k * 0.04, edge = k > 0 && k < rows - 2;
      let f = rr * (1 + (o.rough ?? 0.2) * (seg[j] - 0.5) * 2 + 0.08 * (hash01(salt + k, j, 9) - 0.5));
      if (edge && joint[j]) f *= 0.87; // a joint: a dark V-groove running up the face
      const lx = Math.cos(a) * R * f * ax + lean[0] * t, lz = Math.sin(a) * R * f * az + lean[1] * t;
      vp[k].push(...[x + lx * cy - lz * sy, y0 + t * H, z + lx * sy + lz * cy]);
      _a.setHex(base).multiplyScalar((o.plain ? 0.8 : 0.93) + (o.plain ? 0.36 : 0.14) * hash01(salt + k, j, 5));
      if (k <= 1) lerpHex(_a, C.dust, 0.34 - 0.2 * k); // dust gathers at the foot
      if (k === 0) lerpHex(_a, C.dust, 0.2);
      const l = lich(k, j);
      if (!o.plain && k >= 2 && t < 0.99 && l > 0.52) lerpHex(_a, hash01(salt, j >> 2, 12) > 0.5 ? C.lichen : C.lichenGrey, Math.min(0.72, (l - 0.52) * 4 * (0.4 + t))); // lichen, thicker up top
      if (!o.plain && seg[j] > 0.7 && k >= 2) lerpHex(_a, C.stain, 0.6 * (1 - t * 0.4)); // rain streak running down from the crown
      if (edge && joint[j]) _a.multiplyScalar(0.5);
      if (j === 3 && k >= rows - 3 && !ball && !o.plain) lerpHex(_a, C.white, 0.7); // whitewash where birds perch
      vc[k].push(_a.r, _a.g, _a.b);
    }
  }
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  /** @param {number} k @param {number} j */ const V = (k, j) => [vp[k][(j % n) * 3], vp[k][(j % n) * 3 + 1], vp[k][(j % n) * 3 + 2], vc[k][(j % n) * 3], vc[k][(j % n) * 3 + 1], vc[k][(j % n) * 3 + 2]];
  /** @param {number[][]} vs */ const tri = (vs) => { for (const v of vs) { pos.push(v[0], v[1], v[2]); col.push(v[3], v[4], v[5]); } };
  for (let k = 0; k < rows - 1; k++) {
    for (let j = 0; j < n; j++) {
      const a = V(k, j), b = V(k, j + 1), c = V(k + 1, j + 1), d = V(k + 1, j);
      tri([a, c, b]); tri([a, d, c]);
    }
  }
  /** @param {number} k @param {number} dy @param {boolean} up */
  const cap = (k, dy, up) => {
    let mx = 0, mz = 0; for (let j = 0; j < n; j++) { mx += vp[k][j * 3] / n; mz += vp[k][j * 3 + 2] / n; }
    const top = [mx, vp[k][1] + dy, mz, ...vc[k].slice(0, 3).map((v) => Math.min(1, v * 1.08))];
    for (let j = 0; j < n; j++) tri(up ? [V(k, j), top, V(k, j + 1)] : [V(k, j), V(k, j + 1), top]);
  };
  cap(rows - 1, 0.03 * H, true);
  if (ball) cap(0, -0.03 * H, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  return g;
}

const MOUND = /** @type {[number, number][]} */ ([[0, 1], [0.08, 0.8], [0.25, 0.7], [0.5, 0.64], [0.75, 0.53], [0.92, 0.38], [1, 0.16]]);
/** A termite mound (a cathedral of dust-brown earth: a broad skirt, then ribs and flutes tapering to a blunt chimney) of size `s` (0.6 s across at the foot, about 1.15 s tall). */
export function termiteMound(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ base) {
  return tor(x, z, 0.55 * s, 1.15 * s + 0.1, { y0: -0.1, salt: 83, n: 12, prof: MOUND, base, rough: 0.34, lean: 0.1, plain: true, joints: 0.35, ax: 1, az: 1 });
}

/** Fallen blocks at the kopje's foot: [dx from the middle of the rocks, dz, radius, height]. Paw-high (under 0.3 m): the cat walks over them, no collider. */
const SCREE = Object.freeze([[-27.5, -20.2, 0.42, 0.24], [-31.6, -21.4, 0.4, 0.23], [-29.5, -34.8, 0.45, 0.26], [-24, -22.8, 0.36, 0.2]]);

/** Draws the kopje (the rebuilt rocks and the additions) into the kit. */
export function addKopje(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Rung} */ rung) {
  const hi = rung === 'high';
  const opt = { n: hi ? 12 : 10, prof: hi ? DOME_HI : DOME_LO };
  /** @param {THREE.BufferGeometry} g */
  const rock = (g) => kit.put('rock', M.paint, g);
  P.KOPJE.tiers.forEach((t, i) => rock(tor(t.x, t.z, t.r * 1.03, t.y + 0.15, { ...opt, salt: 11 + i * 5 })));
  const B = P.KOPJE.back;
  rock(tor(B.x, B.z, B.r, B.h + 0.15, { ...opt, salt: 31 }));
  const [big, lintel] = P.STONES;
  rock(tor(big.x, big.z, big.r * 0.98, big.h + 0.15, { ...opt, salt: 33, base: C.dark }));
  rock(tor(lintel.x, lintel.z, lintel.r, lintel.h + 0.15, { ...opt, salt: 34, base: C.dark }));
  // Zuri's den: a dark mouth in the rock's foot (kept on every rung)
  const D = P.KOPJE_DEN;
  const mouth = new THREE.SphereGeometry(0.8, hi ? 8 : 6, hi ? 5 : 4); mouth.scale(1, 0.78, 0.9); mouth.translate(D.x, 0.3, D.z);
  const mp = mouth.index ? mouth.toNonIndexed() : mouth; mouth.dispose();
  mp.computeVertexNormals(); mp.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(mp.attributes.position.count * 2), 2));
  mp.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: mp.attributes.position.count * 3 }, (_, i) => [0.1, 0.07, 0.05][i % 3])), 3));
  kit.put('den', M.paint, mp);
  if (rung === 'lite') return;
  // the additions
  const frame = { n: hi ? 8 : 7, prof: BALL };
  const s2 = Math.SQRT1_2;
  for (const k of [-1, 1]) rock(tor(D.x + k * 0.55 * s2, D.z - k * 0.55 * s2, 0.4, 1.0, { ...frame, salt: 41 + k, y0: -0.1 })); // the jamb stones
  rock(tor(D.x - 0.05, D.z - 0.05, 0.95, 0.5, { ...frame, salt: 44, y0: 0.62, ax: 1.25, az: 0.9, yaw: -Math.PI / 4, base: C.dark })); // the lintel slab over the mouth
  rock(tor(B.x - 0.2, B.z - 0.1, 1.1, 1.05, { ...frame, salt: 46, y0: B.h - 0.4 })); // the capstone on the boulder
  if (!hi) return;
  const mx = (B.x + big.x) / 2, mz = (B.z + big.z) / 2;
  rock(tor(mx + 1.4, mz - 0.5, 0.9, 1.8, { n: 10, prof: DOME_LO, salt: 51, ax: 1.2, az: 0.85, yaw: Math.atan2(big.z - B.z, big.x - B.x), base: C.dark })); // the whaleback joining the two
  SCREE.forEach(([x, z, r, h], i) => rock(tor(x, z, r, h + 0.1, { n: 6, prof: DOME_LO, salt: 61 + i })));
}
