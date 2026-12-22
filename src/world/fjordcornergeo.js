// FJORD HARBOUR: NATURE CORNERS, the shapes. Smooth-painted pieces for the corners (fjordcorners.js): a half-sunk fallen log, a whaleback boulder, a broken stump, shelf fungi, cones, shells, berries and the
// soft moss mat each one sits in. Every colour is painted per vertex (moss, lichen and bark blend INTO the surface; nothing is a loose lump). No random number (hash01 of the place), no clock.
// Pieces are accumulated with fjordrock.js's createAcc (triangles, one colour a corner) so the whole pass is one merged mesh. Everything stays under 0.3 m high except what is a plain stalk or a fungus.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {number[]} V3 */
/** @typedef {ReturnType<typeof import('./fjordrock.js').createAcc>} Acc */

/** A seeded number in 0..1 from an index and a salt. */
export const hx = (/** @type {number} */ i, /** @type {number} */ s) => hash01(i * 1.37 + 0.21, s * 0.73 + 0.4, 701 + s);
/** Smooth value noise in 0..1 (bilinear over the hash lattice). */
export function vnoise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
  const a = hash01(ix, iy, s), b = hash01(ix + 1, iy, s), c = hash01(ix, iy + 1, s), d = hash01(ix + 1, iy + 1, s), u = sm(fx), v = sm(fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const clamp01 = (/** @type {number} */ t) => Math.max(0, Math.min(1, t));
export const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { const u = clamp01((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const _a = new THREE.Color(), _b = new THREE.Color();
/** Two colours blended: `t` 0 is `a`, 1 is `b`. */
export const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => _a.setHex(a).lerp(_b.setHex(b), clamp01(t)).getHex();

export const BARK = Object.freeze([0x7a6a58, 0x6a5b4c, 0x887765]);
export const MOSS = Object.freeze([0x46692f, 0x547838, 0x3d5f2f, 0x648443]);
export const STONE = Object.freeze([0x70747a, 0x62666c, 0x7c7e82]);
export const LICHEN = 0xb9c3a6, XANTH = 0xd9962b;

/** A shelf fungus on a surface: a half disc standing out from point `p` (embedded a little), `n` the way out, `a` along the surface; a dark core, a coloured band, a pale rim, a pale pored underside. 36 triangles. */
export function bracket(/** @type {Acc} */ A, /** @type {V3} */ p, /** @type {V3} */ n, /** @type {V3} */ a, /** @type {number} */ R, /** @type {number} */ thick, /** @type {{ core: number, band: number, rim: number, under: number }} */ pal) {
  const S = 6, hl = Math.hypot(n[0], n[2]) || 1, h = [n[0] / hl, Math.min(n[1], 0) - 0.12, n[2] / hl];
  const at = (/** @type {number} */ k, /** @type {number} */ f, /** @type {number} */ dy) => {
    const t = (k / S) * Math.PI, w = Math.sin(t) * f * R, l = Math.cos(t) * f * R;
    return [p[0] + h[0] * w + a[0] * l, p[1] + h[1] * w + a[1] * l + dy, p[2] + h[2] * w + a[2] * l];
  };
  const top = [p[0], p[1] + thick * 0.9, p[2]], und = [p[0], p[1] - thick * 0.25, p[2]], up = [h[0] * 0.3, 1, h[2] * 0.3];
  for (let k = 0; k < S; k++) {
    A.tri(top, at(k, 0.8, thick * 0.55), at(k + 1, 0.8, thick * 0.55), pal.core, up);
    A.quad(at(k, 0.8, thick * 0.55), at(k, 1, thick * 0.15), at(k + 1, 1, thick * 0.15), at(k + 1, 0.8, thick * 0.55), pal.band, up);
    A.quad(at(k, 1, thick * 0.15), at(k, 1, -thick * 0.3), at(k + 1, 1, -thick * 0.3), at(k + 1, 1, thick * 0.15), pal.rim, h);
    A.tri(und, at(k + 1, 1, -thick * 0.3), at(k, 1, -thick * 0.3), pal.under, [0, -1, 0]);
  }
}

/** A spruce cone lying on the ground: a tapered five-sided body, scale bands light and dark. 30 triangles. */
export function cone(/** @type {Acc} */ A, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ len, /** @type {number} */ rad, /** @type {number} */ seed) {
  const sides = 5, d = [Math.sin(yaw), 0, Math.cos(yaw)], s = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const rings = [[0, 0.3], [0.5, 1], [1, 0.7]].map(([u, f]) => Array.from({ length: sides }, (_, k) => {
    const t = (k / sides) * Math.PI * 2, r = rad * f * (0.92 + 0.16 * hx(k, seed));
    return [x + d[0] * (u - 0.5) * len + s[0] * Math.cos(t) * r, rad * 0.8 + Math.sin(t) * r * 0.8, z + d[2] * (u - 0.5) * len + s[2] * Math.cos(t) * r];
  }));
  const tip = [x - d[0] * len * 0.5, rad * 0.55, z - d[2] * len * 0.5], end = [x + d[0] * len * 0.5, rad * 0.7, z + d[2] * len * 0.5];
  for (let k = 0; k < sides; k++) {
    const j = (k + 1) % sides, shade = k % 2 ? 0x6a4a2e : 0x8a6a42;
    A.tri(tip, rings[0][j], rings[0][k], shade, [-d[0], 0.3, -d[2]]);
    A.quad(rings[0][k], rings[0][j], rings[1][j], rings[1][k], shade, [s[0] * Math.cos((k / sides) * 6.283), 1, s[2] * Math.cos((k / sides) * 6.283)]);
    A.quad(rings[1][k], rings[1][j], rings[2][j], rings[2][k], mix(shade, 0x4a3420, 0.3), [0, 1, 0]);
    A.tri(end, rings[2][k], rings[2][j], 0x5a4228, d);
  }
}

/** A mussel shell, shut and lying: a flattened half egg, blue-black outside, a pearl rim. 18 triangles. */
export function shell(/** @type {Acc} */ A, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ len) {
  const d = [Math.sin(yaw), Math.cos(yaw)], w = len * 0.42, hgt = len * 0.3;
  const P = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ y) => [x + d[0] * u * len + d[1] * v * w, y, z + d[1] * u * len - d[0] * v * w];
  const ring = [[-0.5, 0], [-0.25, 0.8], [0.25, 0.95], [0.5, 0.1], [0.25, -0.95], [-0.25, -0.8]].map(([u, v]) => P(u, v, 0.004)), apex = P(0.05, 0, hgt), nose = P(-0.46, 0, hgt * 0.4);
  for (let k = 0; k < 6; k++) {
    const j = (k + 1) % 6;
    A.tri(apex, ring[k], ring[j], k % 2 ? 0x2a3350 : 0x384468, [0, 1, 0]);
    if (k < 2 || k === 5) A.tri(nose, ring[k], ring[j], 0xaab4c8, [0, 1, 0]); // the pale, worn beak end
    else A.tri(apex, ring[j], ring[k], 0x1f2640, [0, 1, 0]);
  }
}

/** A small dull stone, six-sided and lying. 8 triangles. */
export function pebble(/** @type {Acc} */ A, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed) {
  const ring = Array.from({ length: 5 }, (_, k) => { const t = (k / 5) * 6.283 + seed, q = r * (0.8 + 0.4 * hx(k, seed)); return [x + Math.cos(t) * q, 0.004, z + Math.sin(t) * q * 0.8]; }), apex = [x, r * 0.7, z];
  for (let k = 0; k < 5; k++) A.tri(apex, ring[k], ring[(k + 1) % 5], mix(0x8a8a82, 0x6a6e74, hx(k, seed + 5)), [0, 1, 0]);
}

/** A red berry (a four-sided bead): 8 triangles. */
export function berry(/** @type {Acc} */ A, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex) {
  const e = [[x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r]], top = [x, y + r * 0.9, z], bot = [x, y - r * 0.9, z];
  for (let k = 0; k < 4; k++) { A.tri(top, e[k], e[(k + 1) % 4], mix(hex, 0xf08060, 0.15 * (k % 2)), [e[k][0] - x, 0.8, e[k][2] - z]); A.tri(bot, e[(k + 1) % 4], e[k], mix(hex, 0x501810, 0.4), [0, -1, 0]); }
}
