// =============================================================================
// DUNE OASIS, BEAUTY PASS (big plants): THE DATE PALMS. The oasis's one big plant, drawn fuller: a trunk that is one smooth round tube (a flared, root-bulged foot, a slim neck, leaf-base scars as ridges
// of the tube itself and as bands of tone, a dark crown shaft), and a crown of long feathered fronds (a midrib with a pair of leaflets at every step, arching over and hanging, the old ones dead and brown
// beneath), with the dates in heavy bunches. Young palms (the short ones) have fewer, more upright fronds; old ones carry a skirt of dead leaves. The kit has no palm (docs/nature-kit/plants.md), so this
// is the one shape written here; everything is the same palm every walk (hash01 of its place). Same spine, same lean and same colliders as dunesplan.js (the trunk stays inside its circles).
// The fronds are in the soft bucket (dunessway.js leans them in the wind). No random number, no clock.
// =============================================================================
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './dunesplan.js';

/** @typedef {K.Kit} Kit */
const TAU = Math.PI * 2;
const SIDES = 8;
const RINGS = 10;
const _c = new THREE.Color();

/** A geometry made non-indexed with a colour, a normal and a uv, the way the kit's merge wants (its own `paint` writes one colour; this one has a colour per vertex). */
/** @param {THREE.BufferGeometry} g @param {number[]} col */
function dressed(g, col) {
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.attributes.normal) out.computeVertexNormals();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  out.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  return out;
}

/** The trunk: a smooth tube along the spine, with a colour a vertex. `p` is the palm, `spine` its points (nine, foot to top). */
/** @param {{ x: number, z: number, h: number }} p @param {number[][]} spine */
export function palmTrunk(p, spine) {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]); const idx = /** @type {number[]} */ ([]);
  const n = spine.length - 1;
  const bark = 0.8 + 0.4 * hash01(p.x, p.z, 41); // one palm is greyer, another browner
  for (let k = 0; k <= RINGS; k++) {
    const t = k / RINGS; const f = t * n; const i = Math.min(n - 1, Math.floor(f)); const u = f - i;
    const a = spine[i]; const b = spine[i + 1];
    const cx = a[0] + (b[0] - a[0]) * u; const cy = a[1] + (b[1] - a[1]) * u; const cz = a[2] + (b[2] - a[2]) * u;
    // the way the trunk runs here (for the ring's plane)
    const tx = b[0] - a[0]; const ty = b[1] - a[1]; const tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz);
    const ux = tx / tl; const uy = ty / tl; const uz = tz / tl;
    // two axes across the trunk (one is horizontal)
    let vx = uz; let vz = -ux; const vl = Math.hypot(vx, vz) || 1; vx /= vl; vz /= vl;
    const wx = uy * vz; const wy = uz * vx - ux * vz; const wz = -uy * vx;
    const scar = k % 2 ? 0.9 : 1.05; // the ridges of the old leaf bases are the tube's own, not a collar stuck on
    const r = (0.235 - 0.05 * t) * scar * (1 + 0.55 * Math.exp(-t * 16)) * (t > 0.93 ? 1.18 : 1); // flared foot, slim neck, a fuller crown shaft
    for (let s = 0; s < SIDES; s++) {
      const ang = (s / SIDES) * TAU + k * 0.4; // the rings are turned a little each step: the scars do not stack in lines
      const ca = Math.cos(ang); const sa = Math.sin(ang);
      pos.push(cx + (vx * ca + wx * sa) * r, cy + (wy * sa) * r, cz + (vz * ca + wz * sa) * r);
      const diamond = (s + k) % 2 ? 0.8 : 1.06; // the pattern of the leaf bases
      const foot = 0.74 + 0.26 * Math.min(1, t * 8); // sand-worn at the foot
      const crown = t > 0.93 ? 0.62 : 1;
      _c.setHex(k % 2 ? 0xb89462 : 0x74532f).multiplyScalar(bark * diamond * foot * crown);
      col.push(_c.r, _c.g, _c.b);
    }
  }
  for (let k = 0; k < RINGS; k++) for (let s = 0; s < SIDES; s++) {
    const a = k * SIDES + s; const b = k * SIDES + ((s + 1) % SIDES); const c = a + SIDES; const d = b + SIDES;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals(); // smooth: the trunk reads round
  // the lit side of every ring's colour is already in `col`; the index is dropped by `dressed`, the vertex normals stay
  const flat = g.toNonIndexed();
  const colFlat = /** @type {number[]} */ ([]);
  for (const v of idx) colFlat.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]);
  return dressed(flat, colFlat);
}

/**
 * One frond: a midrib that arches out and over, a pair of leaflets at each of its steps (a triangle each, hanging a little below the rib), the whole thing both-sided.
 * `lift` is how upright it grows (1 stands, 0 hangs). Returns the geometry, coloured from a dark base to a pale tip.
 */
/** @param {number[]} top @param {number} az @param {number} len @param {number} lift @param {number} hexA @param {number} hexB @param {number} steps @param {number} wide */
export function frondGeo(top, az, len, lift, hexA, hexB, steps, wide) {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const ca = Math.cos(az); const sa = Math.sin(az);
  const rib = /** @type {number[][]} */ ([]);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; const run = len * t; const rise = len * (lift * 0.95 * t - 0.8 * t * t + 0.08 * t);
    rib.push([top[0] + ca * run, top[1] + 0.12 + rise, top[2] + sa * run]);
  }
  const base = new THREE.Color(hexA); const tip = new THREE.Color(hexB);
  /** @param {number[]} q @param {number} t */
  const push = (q, t) => { pos.push(q[0], q[1], q[2]); _c.copy(base).lerp(tip, t); col.push(_c.r, _c.g, _c.b); };
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps; const t1 = (i + 1) / steps; const a = rib[i]; const b = rib[i + 1];
    const w = wide * Math.sin(Math.PI * Math.min(1, 0.2 + 0.85 * t0 + 0.1)) * (1 - 0.35 * t0) * (0.9 + 0.2 * hash01(top[0] + i, top[2], az * 7)); // the leaflets shorten toward the tip
    const mx = (a[0] + b[0]) / 2 + ca * w * 0.8; const my = (a[1] + b[1]) / 2; const mz = (a[2] + b[2]) / 2 + sa * w * 0.8; // swept toward the frond's tip
    for (const side of [-1, 1]) {
      const tipP = [mx - sa * side * w * 0.7, my - w * 0.42 - 0.1 * w * t1, mz + ca * side * w * 0.7]; // out sideways and hanging (a V along the rib)
      push(a, t0 * 0.6); push(b, t1 * 0.6); push(tipP, Math.min(1, t1 + 0.25));
      push(a, t0 * 0.6); push(tipP, Math.min(1, t1 + 0.25)); push(b, t1 * 0.6); // and the other face
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return dressed(g, col);
}

/** A palm, whole: the trunk, a crown, the dead skirt and the dates. `kit`'s buckets are the same two the old palm used ('solid' trunk, 'soft' leaves and dates). */
/** @param {Kit} kit @param {K.Mats} M @param {{ x: number, z: number, h: number, lean: number, dir: number }} p */
export function drawPalmBig(kit, M, p) {
  const y0 = P.duneY(p.x, p.z) - 0.1;
  const dx = Math.cos(p.dir); const dz = Math.sin(p.dir);
  const segs = 8;
  /** @type {number[][]} */ const spine = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs; const off = p.lean * p.h * t * t * P.LEAN_K; spine.push([p.x + dx * off, y0 + p.h * t, p.z + dz * off]); }
  kit.put('solid', M.paint, palmTrunk(p, spine));
  const top = spine[segs];
  const young = p.h < 5.2;
  // the crown shaft's swelling and the date bunches (heavy, hanging in a cluster, not three dots)
  kit.put('solid', M.paint, K.paint(K.blob(top[0], top[1] - 0.12, top[2], 0.34, 51, { detail: 0, squash: 0.85 }), 0x5f4630));
  const bunches = young ? 1 : 1 + (hash01(p.x, p.z, 6) > 0.5 ? 1 : 0);
  for (let k = 0; k < bunches; k++) {
    const a = hash01(p.x, p.z, 20 + k) * TAU;
    for (let d = 0; d < 2; d++) kit.put('soft', M.paint, K.paint(K.blob(top[0] + Math.cos(a) * 0.34 + Math.cos(a + d * 2.1) * 0.08, top[1] - 0.5 - d * 0.1, top[2] + Math.sin(a) * 0.34 + Math.sin(a + d * 2.1) * 0.08, 0.1, 60 + k * 3 + d, { detail: 0, squash: 1.2 }), young ? 0xc9a23c : 0xb85a1c, d), { noCast: true });
  }
  const n = young ? 10 : 14;
  const reach = (3.7 + 0.1 * p.h) * (young ? 0.8 : 1);
  for (let f = 0; f < n; f++) {
    const a = (f / n) * TAU + hash01(p.x, p.z, 80 + f) * 0.5;
    const L = reach * (0.85 + 0.3 * hash01(p.x, p.z, 90 + f));
    const lift = young ? [0.8, 0.6, 0.4][f % 3] : [0.65, 0.45, 0.2, 0.05][f % 4]; // the young stand up; the old arch and hang
    const dry = f === 5 && hash01(p.x, p.z, 7) > 0.35;
    kit.put('soft', M.paint, frondGeo(top, a, L, lift, dry ? 0x7c7a3a : f % 2 ? 0x2f6a34 : 0x3a7a3a, dry ? 0xb4ad5c : f % 2 ? 0x7cb258 : 0x8cc062, 8, 1.05), { noCast: true });
  }
  if (!young) { // the dead skirt: four old fronds hanging straight down round the shaft, brown
    for (let f = 0; f < 3; f++) {
      const a = f * 1.57 + hash01(p.x, p.z, 120 + f) * 1.2;
      kit.put('soft', M.paint, frondGeo([top[0], top[1] - 0.4, top[2]], a, 1.2 + 0.4 * hash01(p.x, p.z, 130 + f), -0.2, 0x5a4529, 0x8a7348, 4, 0.55), { noCast: true });
    }
  }
}
