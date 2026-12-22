// ALPINE VILLAGE, NATURE CORNERS: the little turning-lathe the corners are drawn with. One profile of (height along the axis, radius) rows is swept round an axis (a log lies along a slanted one, a stump, a mushroom or a stone stands on an upright one),
// every vertex gets its own colour from a `tone` function (so moss, bark, lichen and growth rings are PAINTED into the one surface, never lumps stuck on), and a `bump` function pushes single vertices in and out so nothing is a perfect cone.
// Pure arithmetic: no THREE scene, no clock, no random draw (hash01 of the vertex's own place). The result is one plain triangle soup that merges with every other corner piece into a single mesh.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {{ p: number[], n: number[], c: number[] }} Soup */
/** @typedef {{ n: V3, i: number, j: number, f: number, a: number, at: { x: number, y: number, z: number } }} Spot where `f` runs 0..1 along the profile and `a` is the angle round the axis */

/** A hex colour as the linear rgb triple the vertex colours want (the same conversion hollowkit.paint does, so the colours match every other painted piece). */
export const rgb = (/** @type {number} */ hex) => { const c = new THREE.Color().setHex(hex); return /** @type {V3} */ ([c.r, c.g, c.b]); };
/** Mixes two colours (as rgb triples) by k, 0 to 1. */
export const mix = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ k) => /** @type {V3} */ ([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
export const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** A value 0..1 that belongs to a place and a salt, smooth enough to read as patches (two octaves of hash01 on a coarse lattice). */
export function patch(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ salt, scale = 6) {
  const f = (/** @type {number} */ s) => {
    const X = x * s, Y = y * s, Z = z * s, ix = Math.floor(X), iy = Math.floor(Y), iz = Math.floor(Z), fx = X - ix, fy = Y - iy, fz = Z - iz;
    const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t), h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(ix + a + (iy + b) * 3.1, iz + c + (iy + b) * 5.7, salt);
    const l = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * sm(k);
    return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 0, 1), h(1, 0, 1), fx), fz), l(l(h(0, 1, 0), h(1, 1, 0), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fz), fy);
  };
  return f(scale) * 0.65 + f(scale * 2.3) * 0.35;
}

export const soup = () => /** @type {Soup} */ ({ p: [], n: [], c: [] });
const sub = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
const cross = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
const unit = (/** @type {V3} */ a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return /** @type {V3} */ ([a[0] / l, a[1] / l, a[2] / l]); };
const dot = (/** @type {V3} */ a, /** @type {V3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The two sideways axes of an axis U (right-handed: V x W = U). */
export function basis(/** @type {V3} */ U) {
  const ref = /** @type {V3} */ (Math.abs(U[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
  const V = unit(cross(U, ref)), W = cross(U, V);
  return { V, W };
}
/** The angle round axis U at which the sideways direction d points (so a shelf or a face can be turned toward the path). */
export function angleToward(/** @type {V3} */ U, /** @type {V3} */ d) {
  const { V, W } = basis(U);
  return Math.atan2(dot(d, W), dot(d, V));
}

/**
 * Sweeps `rows` ([along-axis, radius] pairs) round the axis `up` from `at`, `seg` columns over the angles `from` to `to` (a whole turn by default), into `S`.
 * A row of radius 0 is a point (the tip of a cone: one triangle a column). `tone` paints each vertex, `bump` scales its radius, `flat` gives every face its own normal (a stone).
 * @param {Soup} S
 * @param {{ at: V3, up?: V3, rows: number[][], seg: number, from?: number, to?: number, flat?: boolean, bump?: (i: number, j: number) => number, tone: (s: Spot) => V3 }} o
 */
export function lathe(S, o) {
  const U = unit(o.up ?? [0, 1, 0]), { V, W } = basis(U), from = o.from ?? 0, to = o.to ?? Math.PI * 2, R = o.rows, last = R.length - 1;
  const whole = Math.abs(to - from - Math.PI * 2) < 1e-6;
  /** @type {{ p: V3, n: V3, c: V3 }[][]} */ const grid = [];
  for (let i = 0; i <= last; i++) {
    const a0 = R[Math.max(0, i - 1)], a1 = R[Math.min(last, i + 1)], dt = a1[0] - a0[0], dr = a1[1] - a0[1];
    const row = [];
    for (let j = 0; j <= o.seg; j++) {
      const a = from + ((to - from) * j) / o.seg, k = o.bump && R[i][1] > 0 ? o.bump(i, whole && j === o.seg ? 0 : j) : 1;
      const rad = /** @type {V3} */ ([V[0] * Math.cos(a) + W[0] * Math.sin(a), V[1] * Math.cos(a) + W[1] * Math.sin(a), V[2] * Math.cos(a) + W[2] * Math.sin(a)]);
      const p = /** @type {V3} */ ([o.at[0] + U[0] * R[i][0] + rad[0] * R[i][1] * k, o.at[1] + U[1] * R[i][0] + rad[1] * R[i][1] * k, o.at[2] + U[2] * R[i][0] + rad[2] * R[i][1] * k]);
      const n = unit([rad[0] * dt - U[0] * dr, rad[1] * dt - U[1] * dr, rad[2] * dt - U[2] * dr]);
      row.push({ p, n, c: o.tone({ n, i, j, f: i / last, a, at: { x: p[0], y: p[1], z: p[2] } }) });
    }
    grid.push(row);
  }
  const push = (/** @type {{ p: V3, n: V3, c: V3 }} */ a, /** @type {{ p: V3, n: V3, c: V3 }} */ b, /** @type {{ p: V3, n: V3, c: V3 }} */ c) => {
    const fn = unit(cross(sub(b.p, a.p), sub(c.p, a.p)));
    for (const v of [a, b, c]) { S.p.push(...v.p); S.n.push(...(o.flat ? fn : v.n)); S.c.push(...v.c); }
  };
  for (let i = 0; i < last; i++) {
    for (let j = 0; j < o.seg; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], d = grid[i + 1][j];
      if (R[i][1] === 0 && R[i + 1][1] === 0) continue;
      if (R[i][1] === 0) push(b, c, d);
      else if (R[i + 1][1] === 0) push(a, b, d);
      else { push(a, b, d); push(b, c, d); }
    }
  }
}

/** The soup as one BufferGeometry (position, normal, uv, colour: the same attributes as every other painted piece, so it merges). */
export function soupGeometry(/** @type {Soup} */ S) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((S.p.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3));
  return g;
}
