// Bamboo Mist beauty pass: the first view. Two merged meshes, about 800 triangles, no collider, no light, no motion (so reduced motion is the same still frame).
//   What the arrival view lacked: the child stands on a wide landing of boards in a bare green plain; the boards run off through nothing, and the only things near are bamboo stems. A real lowland bamboo
//   grove has ferns (shield and lady ferns) in its damp shade and a litter of fallen, straw-coloured bamboo leaves on the ground and on the boards. So: (1) arching fern clumps either side of the landing
//   and the first two legs of the boardwalk, which also edge the way in, and (2) fallen bamboo leaves, 12 to 15 cm long, drifting on the ground and lying on the planks.
// Seeded only (hash01 and a mulberry32 stream), clear of the boards, stones, posts and water. Part of the lazy stage: bamboostageb.js calls draw; the life hook calls thin() with the tier level
// (LOW keeps about half, LITE none). No random number, no clock.
import * as THREE from 'three';
import * as P from './bambooplan.js';
import * as RB from './bamboorockbark.js';
import { hash01 } from './hashmath.js';
import { mulberry32 } from '../rng.js';
import { litMaterial } from '../render/materials.js';

export const FV = Object.freeze({ clumps: 12, fronds: 7, litter: 55, ferns: 'bamboofv:ferns', leaves: 'bamboofv:litter' });

const FERN = Object.freeze([0x4f7d41, 0x5f8f48, 0x6b9a4f, 0x7aa856]); // shade-dark to young spring green
const LITTER = Object.freeze([0xb9a965, 0xa38f55, 0x8f7a48, 0xc2b274]); // straw to tan to brown

const _c = new THREE.Color();
/** @type {(hex: number, k?: number) => number[]} */
const rgb = (hex, k = 1) => { _c.setHex(hex); return [_c.r * k, _c.g * k, _c.b * k]; };

/** A growing list of coloured triangles. */
function makeBuf() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  return {
    pos, col,
    tri(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cc) { pos.push(...a, ...b, ...c); col.push(...ca, ...cb, ...cc); },
    get tris() { return pos.length / 9; },
  };
}
/** @typedef {ReturnType<typeof makeBuf>} Buf */

/** One fern frond from `b` outward along heading `a`: it rises, arches and droops, `L` long, and its edge is scalloped (every other pair of points sits nearer the midrib) so it reads as leaflets. Eight triangles. */
function frond(/** @type {Buf} */ buf, /** @type {number[]} */ b, /** @type {number} */ a, /** @type {number} */ L, /** @type {number} */ W, /** @type {number} */ hex, /** @type {number} */ roll) {
  const dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx;
  /** @type {number[][][]} */ const rows = [];
  for (let i = 0; i <= 2; i++) {
    const t = i / 2, y = L * (1.15 * t - 1.0 * t * t) + 0.03, w = (i === 0 ? 0.02 : W * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.08)) * 1) * (i === 2 ? 0.1 : 1);
    const cx = b[0] + dx * L * t, cz = b[2] + dz * L * t, lift = w * roll; // the blade is cupped: its edges sit a little above the midrib
    rows.push([[cx + sx * w, b[1] + y + lift, cz + sz * w], [cx, b[1] + y, cz], [cx - sx * w, b[1] + y + lift, cz - sz * w]]);
  }
  for (let i = 0; i < 2; i++) {
    const k0 = 0.62 + 0.4 * (i / 2), k1 = 0.62 + 0.4 * ((i + 1) / 2);
    const [l0, m0, r0] = rows[i], [l1, m1, r1] = rows[i + 1], c0 = rgb(hex, k0), c1 = rgb(hex, k1), edge0 = rgb(hex, k0 * 0.92), edge1 = rgb(hex, k1 * 0.92);
    buf.tri(l0, l1, m0, edge0, edge1, c0); buf.tri(m0, l1, m1, c0, edge1, c1);
    buf.tri(m0, m1, r0, c0, c1, edge0); buf.tri(r0, m1, r1, edge0, c1, edge1);
  }
}

/** One fallen bamboo leaf lying at `p` (y given), heading `a`, `L` long and `w` wide; two triangles (a pointed blade, paler along its tip). */
function fallen(/** @type {Buf} */ buf, /** @type {number[]} */ p, /** @type {number} */ a, /** @type {number} */ L, /** @type {number} */ w, /** @type {number} */ hex, /** @type {number} */ curl) {
  const dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx;
  const base = [p[0] - dx * L * 0.5, p[1], p[2] - dz * L * 0.5], tip = [p[0] + dx * L * 0.5 + sx * curl, p[1] + 0.004, p[2] + dz * L * 0.5 + sz * curl];
  const m1 = [p[0] - dx * L * 0.1 + sx * w, p[1] + 0.012, p[2] - dz * L * 0.1 + sz * w], m2 = [p[0] - dx * L * 0.1 - sx * w, p[1] + 0.012, p[2] - dz * L * 0.1 - sz * w];
  const lo = rgb(hex, 0.82), hi = rgb(hex, 1.08);
  buf.tri(base, m1, m2, lo, hi, hi); buf.tri(m1, tip, m2, hi, lo, hi);
}

/** Where the first view's plants may stand: clear of the boards, stones, posts, water and the spot the cat spawns on. */
function free(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ gap, /** @type {number} */ r) {
  const B = P.BAMBOO_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (P.pathGap(x, z) < gap || P.inWater(x, z) || P.streamGap(x, z) < 1.2) return false;
  if (P.CHIME_POSTS.some((c) => Math.hypot(x - c.x, z - c.z) < 1 + r)) return false;
  return !RB.stonePlan().some((s) => Math.hypot(x - s.x, z - s.z) < s.r + r + 0.3);
}

/** The first stretch of the walk: the landing and the first two legs of the loop, as [x0, z0, x1, z1]. */
const LEGS = Object.freeze([[-34, 28, -34, 22], [-34, 22, -30, 12], [-30, 12, -22, 6]]);

/** @returns {{ x: number, z: number, n: number, s: number }[]} the fern clumps: alternate sides of the boards, nearest the landing first, `n` fronds and a size `s` each. */
export function clumpPlan() {
  const rnd = mulberry32(0xfe41);
  /** @type {{ x: number, z: number, n: number, s: number }[]} */ const out = [];
  for (let k = 0; k < 400 && out.length < FV.clumps; k++) {
    const [x0, z0, x1, z1] = LEGS[((u) => (u < 0.3 ? 0 : u < 0.8 ? 1 : 2))(rnd())], t = rnd(), side = out.length % 2 ? 1 : -1;
    const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len, off = (k < 200 ? 1.5 : 1.1) + rnd() * 1.8;
    const x = x0 + (x1 - x0) * t + nx * side * off, z = z0 + (z1 - z0) * t + nz * side * off, s = 0.85 + rnd() * 0.4;
    if (!free(x, z, 0.9, 0.9 * s) || Math.hypot(x - P.BAMBOO_SPAWN.x, z - P.BAMBOO_SPAWN.z) < 2.5) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 1.3)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, n: FV.fronds, s });
  }
  return out;
}

/** @returns {{ x: number, y: number, z: number, a: number }[]} the fallen leaves: drifts on the ground beside the boards and a few lying on the planks. */
export function litterPlan() {
  const rnd = mulberry32(0x1ea7);
  /** @type {{ x: number, y: number, z: number, a: number }[]} */ const out = [];
  for (let k = 0; k < 600 && out.length < FV.litter; k++) {
    const [x0, z0, x1, z1] = LEGS[Math.floor(rnd() * 3)], t = rnd(), onBoards = out.length % 4 === 0, len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
    const off = onBoards ? (rnd() - 0.5) * 0.9 : (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 1.6);
    const x = x0 + (x1 - x0) * t + nx * off, z = z0 + (z1 - z0) * t + nz * off;
    if (onBoards ? P.pathGap(x, z) > -0.1 : !free(x, z, 0.65, 0.1)) continue;
    out.push({ x: Math.round(x * 100) / 100, y: onBoards ? P.BOARD_Y + 0.012 : 0.02, z: Math.round(z * 100) / 100, a: rnd() * Math.PI * 2 });
  }
  return out;
}

const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);

/** Builds the two meshes for `level` (1 all, 0.5 about half, 0 none). @param {number} level */
function make(level) {
  if (level <= 0) return [];
  const ferns = makeBuf(), litter = makeBuf();
  clumpPlan().forEach((c, i) => {
    if (!keep(i, level)) return;
    const hex = FERN[Math.floor(hash01(c.x, c.z, 301) * FERN.length)], a0 = hash01(c.x, c.z, 302) * Math.PI * 2;
    for (let j = 0; j < c.n; j++) {
      const a = a0 + (j / c.n) * Math.PI * 2 + (hash01(c.x, c.z, 310 + j) - 0.5) * 0.5, L = (0.75 + hash01(c.x, c.z, 320 + j) * 0.45) * c.s, W = 0.13 * c.s;
      frond(ferns, [c.x + Math.cos(a) * 0.05, 0, c.z + Math.sin(a) * 0.05], a, L, W, j % 3 === 2 ? FERN[3] : hex, 0.1);
    }
  });
  litterPlan().forEach((l, i) => {
    if (!keep(i, level)) return;
    fallen(litter, [l.x, l.y, l.z], l.a, 0.12 + hash01(l.x, l.z, 330) * 0.03, 0.014 + hash01(l.x, l.z, 331) * 0.006, LITTER[Math.floor(hash01(l.x, l.z, 332) * LITTER.length)], (hash01(l.x, l.z, 333) - 0.5) * 0.03);
  });
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  /** @type {THREE.Mesh[]} */ const out = [];
  for (const [name, buf] of /** @type {const} */ ([[FV.ferns, ferns], [FV.leaves, litter]])) {
    if (!buf.tris) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = false; m.receiveShadow = false;
    Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
    out.push(m);
  }
  return out;
}

/** Adds the two meshes to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene) { for (const m of make(1)) scene.add(m); }

/** Re-draws the meshes for the tier (the life hook calls it once, when the walk starts): LITE none, LOW about half. */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {number} */ level) {
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === FV.ferns || o.name === FV.leaves) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
