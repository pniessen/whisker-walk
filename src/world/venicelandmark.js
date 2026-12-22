// VENICE: LANDMARK AND WALLS (a beauty pass: the build of the big faces). The bell tower's shaft was one flat red box with four ribs, its spire one flat green pyramid; the domed front was one flat pale
// wall 20 m wide; the arcade's rose upper wall a blank band; the front's step a bare grey slab. Here, laid a hair proud of the old faces and under the old doors, windows and ribs:
// (1) the tower: full courses of brick, each brick its own tone (sun-faded, soot at the belfry, damp and salt at the foot, rain streaks), pale cut corner stones that alternate long and short
// on each corner, a pale pointed frame round each slit window with a sloped sill; (2) the spire: rows of copper plates in several greens with thin seams between them (one colour family, no stripes);
// (3) the domed front: courses of cut stone over the whole face and both ends, uneven, with a damp foot and rain stains under the terrace; its step in laid blocks; (4) the arcade's upper wall in
// courses of rose stone. True to the place: a lagoon town's campanile is brick with stone corners and a copper-green spire, and its churches are faced in cut stone; the salt, the damp and the soot are what
// the lagoon does to them. Look only: ONE merged non-casting mesh (one draw), no collider, light, word or random number (hash01 of the place); nothing moves, so reduced motion shows the same frame.
// LOW lays fewer, larger courses and no frames or plates (at most half); LITE (bare, rung 7 or more) lays nothing. Part of the lazy stage (venicestageb.js life); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './veniceplan.js';
import { stoneLevel, stoneGeometry, bond, put, spot, normal, mix, shade, smooth, pick } from './venicestone.js';

/** @typedef {import('./venicestone.js').Poly} Poly */
/** @typedef {import('./venicestone.js').Tier} Tier */
/** @typedef {[number, number, number]} V3 */

const CORNER_TONE = 0.94;
const BRICKS = [0xb4654a, 0xa85a42, 0xc0714f, 0x9c5440, 0xb86b52, 0xc67a58, 0xaa6048];
const ASHLAR = [0xe8e0cf, 0xd6ccb8, 0xf0e9da, 0xc9bfa8, 0xe0d6c2, 0xbfb59f, 0xeee6d4];
const ROSE = [0xdc9f8a, 0xd29582, 0xe3a994, 0xc98c78, 0xd89b86];
const PLATES = [0x6fa596, 0x62998a, 0x7bb0a0, 0x5c8f82, 0x69a090];
const CORNER = [0xf0e9da, 0xe6dfd0, 0xf4efe4, 0xdcd3c0], DAMP = 0x7d826c, SALT = 0xd9d2c0, SOOT = 0x5c5348, STAIN = 0x8a8575, FRAME = 0xf0e9da;
const LIFT = 0.012, QO = 0.022;
/** The tower faces, by the way each looks (venicekit SIDES). */
const FACES = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/** The brick shaft: courses of brick, corner stones, framed slit windows. `low` lays about half. */
function tower(/** @type {Poly[]} */ out, /** @type {boolean} */ low) {
  const { x, z, side, shaft } = P.TOWER, h = side / 2, y0 = 0.7, top = shaft, rows = low ? 11 : 20;
  FACES.forEach((yaw, f) => {
    const n = normal(yaw), seed = 300 + f * 17;
    const stain = (/** @type {number} */ s, /** @type {number} */ t) => {
      const streak = hash01(Math.round(s * 9), f, 91) > 0.72 ? 0.22 * smooth(0.25, 1, t) : 0;
      return 0.5 * (1 - smooth(0, 0.14, t)) + streak + 0.12 * smooth(0.9, 1, t) * hash01(s, f, 92);
    };
    bond(out, 'brick', n, (s, t) => spot(x, z, yaw, -h + side * s, y0 + (top - y0) * t, h + LIFT), rows, low ? 0.5 : 0.36, seed, BRICKS, stain, 0.014);
    if (low) return;
    // the cut corner stones: long on one face, short on the next, turning over at every course
    const q = (13 - y0) / 16;
    for (let r = 0; r < 16; r++) for (const side2 of [-1, 1]) {
      const long = (r + f + (side2 > 0 ? 1 : 0)) % 2 === 0, w = long ? 0.56 : 0.3, ya = y0 + r * q + 0.012, yb = y0 + (r + 1) * q - 0.012;
      const c = shade(pick(CORNER, f * 7 + r, side2, 33), CORNER_TONE), cLo = shade(mix(c, STAIN, r < 2 ? 0.35 : 0.06), 0.9), cHi = shade(c, 1.05);
      const edge = side2 * (h + QO), inner = side2 * (h + QO - w);
      put(out, 'quoin', n, [spot(x, z, yaw, inner, ya, h + QO), spot(x, z, yaw, edge, ya, h + QO), spot(x, z, yaw, edge, yb, h + QO), spot(x, z, yaw, inner, yb, h + QO)], [cLo, cLo, cHi, cHi]);
    }
    // the slit windows: a pale pointed frame round each, a sloped sill under it
    for (const y of [5.4, 8, 10.4]) {
      const p = (/** @type {number} */ u, /** @type {number} */ yy, /** @type {number} */ o) => spot(x, z, yaw, u, yy, o);
      const a = shade(FRAME, 0.94), b = shade(FRAME, 1.04);
      put(out, 'frame', n, [p(-0.3, y - 0.12, h + 0.016), p(0.3, y - 0.12, h + 0.016), p(0.3, y + 0.95, h + 0.016), p(-0.3, y + 0.95, h + 0.016)], [a, a, b, b]);
      put(out, 'frame', n, [p(-0.3, y + 0.95, h + 0.016), p(0.3, y + 0.95, h + 0.016), p(0, y + 1.3, h + 0.016)], [b, b, shade(FRAME, 1.1)]);
      put(out, 'sill', [n[0], 0.8, n[2]], [p(-0.4, y - 0.2, h + 0.2), p(0.4, y - 0.2, h + 0.2), p(0.4, y - 0.1, h + 0.03), p(-0.4, y - 0.1, h + 0.03)], [shade(FRAME, 1.1), shade(FRAME, 1.1), FRAME, FRAME]);
    }
  });
}

/** The spire's plates: rows of copper from the eaves to the point, each plate a green of its own, the seams between them thin. */
function spire(/** @type {Poly[]} */ out) {
  const { x, z, side, shaft } = P.TOWER, half = (side + 0.1) / 2, base = shaft + 5.35, rise = 4.4, rowsN = 7;
  const cols = [3, 3, 2, 2, 2, 1, 1];
  for (const yaw of FACES) {
    const pitch = Math.atan2(half, rise), n = /** @type {V3} */ ([Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]);
    for (let r = 0; r < rowsN; r++) {
      const t0 = r / rowsN, t1 = (r + 1) / rowsN - 0.012, k = cols[r];
      for (let c = 0; c < k; c++) {
        const w0 = half * (1 - t0), w1 = half * (1 - t1), u0 = -w0 + ((2 * w0) * c) / k + 0.014, u1 = -w0 + ((2 * w0) * (c + 1)) / k - 0.014, v0 = -w1 + ((2 * w1) * c) / k + 0.014, v1 = -w1 + ((2 * w1) * (c + 1)) / k - 0.014;
        const o = (/** @type {number} */ t) => half * (1 - t) + 0.02;
        let hex = pick(PLATES, r * 5 + c, yaw * 3, 61);
        hex = mix(hex, 0x3f6f64, (1 - smooth(0, 0.35, t0)) * 0.3 * hash01(c, r, 62)); // darker, wetter at the eaves
        const lo = shade(hex, 0.9), hi = shade(hex, 1.06);
        put(out, 'plate', n, [spot(x, z, yaw, u0, base + rise * t0, o(t0)), spot(x, z, yaw, u1, base + rise * t0, o(t0)), spot(x, z, yaw, v1, base + rise * t1, o(t1)), spot(x, z, yaw, v0, base + rise * t1, o(t1))], [lo, lo, hi, hi]);
      }
    }
  }
}

/** The domed front: courses of cut stone over the face and both ends, a damp foot, rain stains under the terrace; the step in laid blocks. */
function front(/** @type {Poly[]} */ out, /** @type {boolean} */ low) {
  const { x, z, w, d, h } = P.FRONT, rows = low ? 4 : 7, y0 = 0.18;
  const stain = (/** @type {number} */ s, /** @type {number} */ t) => {
    const y = y0 + (h - y0) * t, ledge = y > 4.2 && y < 5.1 ? 0.2 * hash01(Math.round(s * 24), 3, 71) : 0;
    return 0.38 * (1 - smooth(0, 0.16, t)) + ledge + (hash01(Math.round(s * 31), Math.round(t * 5), 72) > 0.85 ? 0.12 : 0);
  };
  const faces = /** @type {[number, number][]} */ ([[0, w], [Math.PI / 2, d], [-Math.PI / 2, d]]);
  faces.forEach(([yaw, wide], f) => {
    const out0 = (f ? w / 2 : d / 2) + LIFT, n = normal(yaw);
    bond(out, 'ashlar', n, (s, t) => spot(x, z, yaw, -wide / 2 + wide * s, y0 + (h - y0) * t, out0), rows, (low ? 3.2 : 2.2) / wide, 400 + f * 13, ASHLAR, stain, 0.016);
  });
  // the step: two courses of laid blocks along its top
  const face = z + d / 2, sx = x - (w + 1.4) / 2, sw = w + 1.4;
  bond(out, 'step', [0, 1, 0], (s, t) => /** @type {V3} */ ([sx + sw * s, 0.182, face + 0.02 + 1.38 * t]), low ? 1 : 2, 1.7 / sw, 450, ASHLAR, () => 0.12, 0.012);
}

/** The arcade's rose upper wall (over the columns): courses of rose stone, a little uneven. */
function arcadeTop(/** @type {Poly[]} */ out, /** @type {boolean} */ low) {
  const A = P.ARCADE, len = A.maxZ - A.minZ, mid = (A.minZ + A.maxZ) / 2, yaw = Math.PI / 2, n = normal(yaw);
  const stain = (/** @type {number} */ s, /** @type {number} */ t) => 0.05 + 0.16 * smooth(0.55, 1, 1 - t) * hash01(Math.round(s * 20), 5, 81);
  bond(out, 'rose', n, (s, t) => spot(A.x, mid, yaw, len / 2 - len * s, 4.33 + 1.74 * t, 0.11), low ? 2 : 3, 1.6 / len, 500, ROSE, stain, 0.012);
}

/** The whole plan: plain numbers, the same every time. `level` 'high', 'low' (about half) or 'lite' (none). */
export function landmarkPlan(level = 'high') {
  /** @type {Poly[]} */ const polys = [];
  if (level === 'lite') return { polys, level };
  const low = level === 'low';
  tower(polys, low);
  if (!low) spire(polys);
  front(polys, low);
  arcadeTop(polys, low);
  return { polys, level };
}

/** Lays the landmark's faces into the scene (one mesh, one draw) and gives back what undoes it; null when nothing is to be laid (LITE). */
export function addLandmark(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier) {
  const level = stoneLevel(tier);
  if (level === 'lite') return null;
  const geo = stoneGeometry(landmarkPlan(level)), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'venice:landmark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return { mesh, dispose() { if (done) return; done = true; scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
