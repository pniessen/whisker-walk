import * as THREE from 'three';
import { hash01 } from './builder.js';
import { litMaterial, surfaceProps } from '../render/materials.js';

// The River's two rock chains, drawn as what they are: bedded sandstone and
// siltstone, laid down in layers, split along its joints and worn so each
// layer overhangs or sits back from the one below (a ledge for the moss and
// the grit to gather on). The Sun-warmed Rocks above the lake and the mossy
// boulders at the Old Willow's foot and beside the Rocks' first step.
//
// One mesh a rock, flat-shaded, vertex colours only: no collider, no light
// and no perch of its own (river.js still owns those). Each rock keeps the
// footprint and the walked top of the plain shape it replaced: the tall one
// stands 1.9 m with its flat top 0.75 m across, the low ones top out at 0.72,
// so the cat's hops and the golden mice are where they were. All of it is
// still, and seeded from the rock's own place (hash01, never Math.random).

/** @typedef {{ x: number, z: number, rBase: number, rTop: number, top: number, strata: number, sides: number, salt: number }} RockSpec */

const SAND = [0x84755c, 0x756d60, 0x86704f, 0x716a5f, 0x8f7c59];
const DAMP = 0x756d5e;
const UNDER = 0x4d473d; // the shaded underside of a ledge
const MOSS = [0x6b8a34, 0x587a2f, 0x7a9638];
const GRIT = 0xc9bd9c; // dust and bird lime on the sunny ledges
const C = new THREE.Color();

/** @param {number} a @param {number} b @param {number} t */
const lerp = (a, b, t) => a + (b - a) * t;
/** @param {number} hex @returns {number[]} */
const rgb = (hex) => { C.setHex(hex); return [C.r, C.g, C.b]; };
/** @param {number[]} a @param {number[]} b @param {number} t */
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/**
 * @param {RockSpec} spec
 * @returns {THREE.BufferGeometry}
 */
export function rockGeometry(spec) {
  const { x, z, rBase, rTop, top, strata, sides, salt } = spec;
  const h = (/** @type {number} */ a, /** @type {number} */ b = 0) => hash01(x * 3.1 + a, z * 2.7 + b, salt);
  const pos = /** @type {number[]} */ ([]);
  const nor = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  /** @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} hint @param {number[]} ca @param {number[]} cb @param {number[]} cc */
  const tri = (a, b, c, hint, ca, cb, cc) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) return;
    nx /= len; ny /= len; nz /= len;
    let p = [a, b, c], k = [ca, cb, cc];
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { p = [a, c, b]; k = [ca, cc, cb]; nx = -nx; ny = -ny; nz = -nz; }
    for (let i = 0; i < 3; i++) { pos.push(p[i][0], p[i][1], p[i][2]); nor.push(nx, ny, nz); col.push(k[i][0], k[i][1], k[i][2]); }
  };

  // layer thicknesses: uneven, the thin ones the harder beds
  const weights = Array.from({ length: strata }, (_, i) => 0.55 + h(10 + i));
  const wsum = weights.reduce((s, v) => s + v, 0);
  const sunk = 0.12;
  const total = top + sunk;
  let y = -sunk;
  const radius = (/** @type {number} */ yy) => lerp(rBase, rTop, Math.min(1, Math.max(0, yy / top)) ** 0.85);
  // a ring: sides points round (cx, cz), radius r, lobed and jittered
  const ring = (/** @type {number} */ yy, /** @type {number} */ r, /** @type {number} */ phase, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ k) => {
    const pts = [];
    for (let j = 0; j < sides; j++) {
      const th = ((j + (h(100 + j) - 0.5) * 0.3) / sides) * Math.PI * 2;
      const lobe = 1 + 0.13 * Math.sin(2 * th + phase) + 0.09 * Math.sin(3 * th + phase * 1.7) + (hash01(j + k * 7, yy * 11, salt + 5) - 0.5) * 0.07;
      pts.push([cx + Math.cos(th) * r * lobe, yy, cz + Math.sin(th) * r * lobe, th]);
    }
    return pts;
  };

  let prevTop = /** @type {number[][] | null} */ (null);
  let prevCol = rgb(SAND[0]);
  for (let i = 0; i < strata; i++) {
    const y0 = y, y1 = i === strata - 1 ? top : y + (weights[i] / wsum) * total;
    const ym = (y0 + y1) / 2;
    const recess = 0.975 + 0.05 * h(20 + i); // this bed sits back or overhangs
    const phase = h(30 + i) * 6.28;
    const cx = (h(40 + i) - 0.5) * 0.07, cz = (h(50 + i) - 0.5) * 0.07;
    const last = i === strata - 1;
    const bot = ring(y0, radius(y0) * recess * 0.985, phase, cx, cz, i);
    const mid = ring(ym, radius(ym) * recess * 1.0, phase, cx, cz, i + 20);
    const tp = ring(y1, radius(y1) * recess * (last ? 0.97 : 0.975), phase, cx, cz, i + 40);
    const bed = rgb(SAND[Math.floor(h(60 + i) * SAND.length) % SAND.length]);
    const damp = Math.max(0, 1 - (ym + sunk) / 1.0); // the lowest bed is wet and dark
    const base = mix(bed, rgb(DAMP), damp * 0.7);
    const under = mix(base, rgb(UNDER), 0.55);
    const mossAt = (/** @type {number} */ j, /** @type {number} */ yy, /** @type {number} */ k) => {
      const m = rgb(MOSS[Math.floor(hash01(j, i + k, salt + 9) * MOSS.length) % MOSS.length]);
      const low = Math.max(0, 1 - (yy + sunk) / 0.8);
      const patch = hash01(j >> 1, i, salt + 13) > 0.35 ? 1 : 0.3;
      return mix(base, m, Math.min(0.9, (0.2 + low * 0.9) * patch));
    };
    // the tilted pad on the layer's own band, so each bed reads as one slab
    const bandCol = (/** @type {number} */ j, /** @type {number} */ yy) => {
      const s = 0.93 + 0.12 * hash01(j, i, salt + 17);
      const m = mossAt(j, yy, 0);
      return [m[0] * s, m[1] * s, m[2] * s];
    };
    for (let j = 0; j < sides; j++) {
      const n = (j + 1) % sides;
      for (let row = 0; row < 2; row++) {
        const lo = row ? mid : bot, hi = row ? tp : mid, y2 = row ? 0.7 : 0.3;
        const out = [(lo[j][0] + lo[n][0]) / 2 - cx, 0.1 + 0.2 * (y2 - 0.5), (lo[j][2] + lo[n][2]) / 2 - cz];
        const cLoJ = bandCol(j, lo[j][1]), cLoN = bandCol(n, lo[n][1]), cHiJ = bandCol(j, hi[j][1]), cHiN = bandCol(n, hi[n][1]);
        tri(lo[j], lo[n], hi[n], out, cLoJ, cLoN, cHiN);
        tri(lo[j], hi[n], hi[j], out, cLoJ, cHiN, cHiJ);
      }
    }
    // the ledge where the bed below ends and this one starts: up where this bed sits back, down where it overhangs
    if (prevTop) {
      for (let j = 0; j < sides; j++) {
        const n = (j + 1) % sides;
        const rj = Math.hypot(prevTop[j][0] - cx, prevTop[j][2] - cz), bj = Math.hypot(bot[j][0] - cx, bot[j][2] - cz);
        const upward = bj < rj;
        const hint = [0, upward ? 1 : -1, 0];
        const lit = upward
          ? mix(mix(prevCol, rgb(GRIT), 0.12 * hash01(j, i, salt + 21)), rgb(MOSS[i % MOSS.length]), 0.35 + 0.5 * hash01(j, i, salt + 22))
          : under;
        tri(prevTop[j], prevTop[n], bot[n], hint, lit, lit, lit);
        tri(prevTop[j], bot[n], bot[j], hint, lit, lit, lit);
      }
    }
    if (last) {
      // the walked top: flat, bleached by sun, a little moss in the corners
      const centre = [cx, y1, cz];
      for (let j = 0; j < sides; j++) {
        const n = (j + 1) % sides;
        const t = mix(mix(base, rgb(GRIT), 0.5), rgb(MOSS[0]), 0.28 * hash01(j, 3, salt + 31));
        tri(centre, tp[n], tp[j], [0, 1, 0], mix(t, rgb(GRIT), 0.2), t, t);
      }
    }
    prevTop = tp;
    prevCol = base;
    y = y1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.computeBoundingSphere();
  return g;
}

/** The tall rock of the Sun-warmed Rocks: 1.9 m, footprint inside its 0.9 m collider. */
export const WARM_ROCK = Object.freeze({ x: 33, z: -27, rBase: 0.84, rTop: 0.62, top: 1.9, strata: 5, sides: 11, salt: 4101 });
/** The low rocks: one beside the Warm Rocks' foot, one at the Old Willow's, both 0.72 m. */
export const LOW_ROCKS = Object.freeze([
  Object.freeze({ x: -14, z: -24.5, rBase: 0.64, rTop: 0.52, top: 0.72, strata: 3, sides: 10, salt: 4102 }),
  Object.freeze({ x: 34, z: -26, rBase: 0.64, rTop: 0.52, top: 0.72, strata: 3, sides: 10, salt: 4103 }),
]);

/**
 * The three rocks, built once and added to the scene root (the name says
 * which). They share one material.
 * @param {THREE.Scene} scene
 */
export function addRiverRocks(scene) {
  const material = litMaterial(0xffffff, { ...surfaceProps('cobble'), vertexColors: true });
  /** @param {RockSpec} spec @param {string} name */
  const one = (spec, name) => {
    const m = new THREE.Mesh(rockGeometry(spec), material);
    m.name = name;
    if (spec.top < 1) m.userData.noCast = true; // the low rocks cast no shadow of their own, as the boulders they replace did not
    m.position.set(spec.x, 0, spec.z);
    scene.add(m);
    return m;
  };
  return [one(WARM_ROCK, 'warmRock'), ...LOW_ROCKS.map((s, i) => one(s, i ? 'warmStepRock' : 'willowRock'))];
}
