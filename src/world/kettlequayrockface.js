// Kettle Quay beauty pass: rock and bark, the drawing helpers. A wall face is a frame (a start point, the way along it, the way out); everything drawn on it is painted by vertex colour into one
// buffer (no canvas, no texture): ashlar stones that sit in the wall (a dark mortar slab behind, a damp foot, moss on the shaded side, a chipped corner now and then), soft plaster blotches whose
// rim is exactly the wall's own colour (so no edge shows), a rain streak under a window. No Math.random, no clock: every number is hash01 of the piece's own place.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {{ ox: number, oz: number, ux: number, uz: number, nx: number, nz: number, len: number }} Face */
/** @typedef {[number, number, number]} V3 */
const _a = new THREE.Color(), _b = new THREE.Color();

/** A growing triangle soup with a colour at each corner. */
export class Soup {
  constructor() { /** @type {number[]} */ this.p = []; /** @type {number[]} */ this.n = []; /** @type {number[]} */ this.c = []; }
  /** One triangle facing (nx, 0, nz) or up when `up`; wound to face that way whatever order it is given in. */
  tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {THREE.Color} */ ca, /** @type {THREE.Color} */ cb, /** @type {THREE.Color} */ cc, /** @type {V3} */ n) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const flip = cx * n[0] + cy * n[1] + cz * n[2] < 0;
    const vs = flip ? [a, c, b] : [a, b, c], cs = flip ? [ca, cc, cb] : [ca, cb, cc];
    for (let i = 0; i < 3; i++) { this.p.push(...vs[i]); this.n.push(...n); this.c.push(cs[i].r, cs[i].g, cs[i].b); }
  }
  get triangles() { return this.p.length / 9; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.p.length / 3 * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    return g;
  }
}

/** The colour of a plaster wall as paint() in hollowkit.js gives it. */
export function wallColour(/** @type {number} */ hex, /** @type {number} */ jitter) {
  const c = new THREE.Color(hex);
  if (jitter) c.offsetHSL(jitter * 0.012, 0, jitter * 0.05);
  return c;
}
/** A colour scaled (and, with `to`, pulled toward another colour). */
export function shade(/** @type {THREE.Color} */ c, /** @type {number} */ k, to = 0, toward = 0) {
  const o = c.clone().multiplyScalar(k);
  return to ? o.lerp(_b.setHex(to), toward) : o;
}

/** The four outer faces of a block (the way along each runs so the face is on the left), each with its normal. */
export function blockFaces(/** @type {{ x: number, z: number, w: number, d: number }} */ b) {
  const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
  return /** @type {Face[]} */ ([
    { ox: x1, oz: z1, ux: 0, uz: -1, nx: 1, nz: 0, len: b.d }, // east
    { ox: x0, oz: z0, ux: 0, uz: 1, nx: -1, nz: 0, len: b.d }, // west
    { ox: x0, oz: z1, ux: 1, uz: 0, nx: 0, nz: 1, len: b.w }, // south
    { ox: x1, oz: z0, ux: -1, uz: 0, nx: 0, nz: -1, len: b.w }, // north
  ]);
}
export const at = (/** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ out) => /** @type {V3} */ ([f.ox + f.ux * u + f.nx * out, y, f.oz + f.uz * u + f.nz * out]);
const normalOf = (/** @type {Face} */ f) => /** @type {V3} */ ([f.nx, 0, f.nz]);
/** The sun sits to the north-west (src/render/rig.js): a face turned south or east is the shaded one, where the moss is. */
const shaded = (/** @type {Face} */ f) => f.nx > 0 || f.nz > 0;

/**
 * Courses of cut stone on a face from height y0 up by `rows` rows of `rowH`, skipping the given gaps ([u0, u1] along the face). Each stone is its own quad, a little in from its neighbours (the mortar shows
 * behind), its foot damp and dark, moss on the shaded side; one stone in four has a chipped top corner. Returns nothing; the soup grows.
 */
export function stoneCourses(/** @type {Soup} */ s, /** @type {Face} */ f, /** @type {number} */ y0, /** @type {number} */ rows, /** @type {number} */ rowH, /** @type {number} */ out, /** @type {number} */ seed, /** @type {number} */ every, /** @type {number[][]} */ gaps = [], /** @type {number} */ minLen = 1.5, /** @type {number} */ maxLen = 2.5) {
  const n = normalOf(f), moss = shaded(f);
  for (let r = 0; r < rows; r++) {
    let u = -hash01(seed, r, 71) * minLen, k = 0;
    while (u < f.len) {
      const l = minLen + (maxLen - minLen) * hash01(seed + k, r, 72), a = Math.max(u, 0) + 0.025, b = Math.min(u + l, f.len) - 0.025;
      const id = Math.round(u * 10) + r * 977 + seed;
      u += l; k++;
      if (b - a < 0.3 || (k + r) % every || gaps.some(([g0, g1]) => b > g0 && a < g1)) continue;
      const ya = y0 + r * rowH + 0.025, yb = y0 + (r + 1) * rowH - 0.025, t = hash01(id, 1, 73);
      _a.setHex(0xdac8a4).offsetHSL((t - 0.5) * 0.02, 0, (hash01(id, 2, 74) - 0.5) * 0.09);
      const body = _a.clone(), top = shade(body, 1.06), foot = shade(body, r === 0 ? 0.8 : 0.95, moss ? 0x55683a : 0, r === 0 ? 0.55 : 0.22);
      const chip = hash01(id, 3, 75) < 0.25, cu = (hash01(id, 4, 76) < 0.5 ? a : b), cdir = cu === a ? 1 : -1, cs = 0.07 + 0.07 * hash01(id, 5, 77);
      const A = at(f, a, ya, out), B = at(f, b, ya, out), C = at(f, b, yb, out), D = at(f, a, yb, out);
      if (!chip) { s.tri(A, B, C, foot, foot, top, n); s.tri(A, C, D, foot, top, top, n); continue; }
      const E = at(f, cu + cdir * cs, yb, out), F = at(f, cu, yb - cs, out); // the chipped corner: a bite out of the top
      if (cu === a) { s.tri(A, B, C, foot, foot, top, n); s.tri(A, C, E, foot, top, top, n); s.tri(A, E, F, foot, top, top, n); } else { s.tri(A, B, F, foot, foot, top, n); s.tri(A, F, E, foot, top, top, n); s.tri(A, E, D, foot, top, top, n); }
    }
  }
}

/** A soft blotch on a face: a fan whose rim is the wall's own colour and whose centre is `centre`, so it fades into the plaster with no edge. `layer` lifts each a hair so two never fight. */
export function blotch(/** @type {Soup} */ s, /** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ r, /** @type {THREE.Color} */ wall, /** @type {THREE.Color} */ centre, /** @type {number} */ seed, /** @type {number} */ layer) {
  const out = 0.014 + 0.003 * layer, n = normalOf(f), sides = 7, o = at(f, u, y, out);
  const rim = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + hash01(seed, i, 81) * 0.5, rr = r * (0.8 + 0.4 * hash01(seed, i, 82));
    rim.push(at(f, u + Math.cos(a) * rr * 0.9, y + Math.sin(a) * rr, out));
  }
  for (let i = 0; i < sides; i++) s.tri(o, rim[i], rim[(i + 1) % sides], centre, wall, wall, n);
}

/** A rain stain under a window: a long soft oval (a fan whose rim is the wall's own colour), darkest just under the sill and fading as it runs down for `len`. */
export function streak(/** @type {Soup} */ s, /** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ len, /** @type {number} */ wid, /** @type {THREE.Color} */ wall, /** @type {THREE.Color} */ dark, /** @type {number} */ layer, /** @type {number} */ seed) {
  const out = 0.016 + 0.003 * layer, n = normalOf(f), o = at(f, u, y - len * 0.22, out), sides = 6, rim = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + 0.3, j = 0.85 + 0.3 * hash01(seed, i, 83);
    rim.push(at(f, u + Math.cos(a) * wid * j, y - len * 0.5 + Math.sin(a) * len * 0.5 * j, out));
  }
  for (let i = 0; i < sides; i++) s.tri(o, rim[i], rim[(i + 1) % sides], dark, wall, wall, n);
}
