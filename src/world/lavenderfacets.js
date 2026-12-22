// LAVENDER VALLEY beauty pass (landmark and walls): a tiny mesher for flat faces with a colour at each corner (a stone, a tile course, a shutter's louvres). One quad is two triangles; the corner
// colours give each its light head and shaded foot with no extra triangle. No random number, no clock. Used by lavenderwalls.js (the courses of the terrace walls) and lavenderhouse.js (the farmhouse).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {[number, number, number]} V3 */
const _c = new THREE.Color();
/** A colour as [r, g, b] (linear working space, as the kit's paint()), scaled by `k` (a tone) and mixed `m` of the way to `to` (a hex). */
export function rgb(/** @type {number} */ hex, k = 1, to = 0, m = 0) {
  _c.setHex(hex);
  if (m > 0) _c.lerp(new THREE.Color(to), m);
  return /** @type {V3} */ ([_c.r * k, _c.g * k, _c.b * k]);
}

export function createFacets() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const col = [];
  const sub = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
  const cross = (/** @type {V3} */ u, /** @type {V3} */ v) => /** @type {V3} */ ([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  /** One triangle, turned to face `hint` (a direction it must look towards). */
  const tri = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ ca, /** @type {V3} */ cb, /** @type {V3} */ cc, /** @type {V3} */ hint) => {
    let n = cross(sub(b, a), sub(c, a));
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / len, n[1] / len, n[2] / len];
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { [b, c, cb, cc] = [c, b, cc, cb]; n = [-n[0], -n[1], -n[2]]; }
    for (const [p, q] of /** @type {[V3, V3][]} */ ([[a, ca], [b, cb], [c, cc]])) { pos.push(...p); nor.push(...n); col.push(...q); }
  };
  /** A quad a-b-c-d (in loop order), a colour at each corner. */
  const quad = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {V3} */ ca, /** @type {V3} */ cb, /** @type {V3} */ cc, /** @type {V3} */ cd, /** @type {V3} */ hint) => {
    tri(a, b, c, ca, cb, cc, hint);
    tri(a, c, d, ca, cc, cd, hint);
  };
  /** A block x0..x1, y0..y1, z0..z1 with only the faces named in `faces` (a string of 'n' north -z, 's' south +z, 'e' +x, 'w' -x, 'u' up, 'd' down), one colour (top lighter by `lift`). */
  const block = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ z1, /** @type {V3} */ c, faces = 'nsewu', lift = 1.12) => {
    const hi = /** @type {V3} */ ([c[0] * lift, c[1] * lift, c[2] * lift]), lo = /** @type {V3} */ ([c[0] * 0.82, c[1] * 0.82, c[2] * 0.82]);
    if (faces.includes('s')) quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], lo, lo, c, c, [0, 0, 1]);
    if (faces.includes('n')) quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], lo, lo, c, c, [0, 0, -1]);
    if (faces.includes('e')) quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], lo, lo, c, c, [1, 0, 0]);
    if (faces.includes('w')) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], lo, lo, c, c, [-1, 0, 0]);
    if (faces.includes('u')) quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], hi, hi, hi, hi, [0, 1, 0]);
    if (faces.includes('d')) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], lo, lo, lo, lo, [0, -1, 0]);
  };
  return {
    tri, quad, block,
    triangles: () => pos.length / 9,
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return g;
    },
  };
}

/** @typedef {{ rows: number, tones: number[], seed: number, level: number, mortar: number, gap?: number, proud?: number, lean?: number, damp?: number[], rag?: number, short?: boolean }} CourseOpts */
/**
 * Lays a face in courses of uneven stones in a running bond. `map(u, v, d)` turns a place on the face (u along it, v up it, d out from it) into the world; `hint` is the way the face looks.
 * Each stone is one quad, a little proud, its head lit and its foot in shade (`damp` greens the lower courses); a dark joint colour shows between them. `rag` lets the top course end unevenly. Returns the stones laid.
 */
export function stoneCourses(/** @type {ReturnType<typeof createFacets>} */ f, /** @type {(u: number, v: number, d: number) => V3} */ map, /** @type {V3} */ hint, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {CourseOpts} */ o) {
  const { rows, tones, seed, level, gap = 0.018, proud = 0.03, lean = 0.025, damp = [], rag = 0 } = o;
  const mortar = rgb(o.mortar);
  const mt = v1 - rag; // the joint colour stops where the ragged top course may stop
  f.quad(map(u0, v0, 0.012), map(u1, v0, 0.012), map(u1, mt, 0.012), map(u0, mt, 0.012), mortar, mortar, mortar, mortar, hint);
  let v = v0, n = 0;
  for (let r = 0; r < rows; r++) {
    const last = r === rows - 1, top = last ? v1 : Math.min(v1 - 0.2, v + ((v1 - v0) / rows) * (0.88 + 0.24 * hash01(seed, r, 91)));
    const through = hash01(seed + r, 3, 92) > 0.82; // a long through-stone in this course
    let u = u0 - hash01(seed, r, 93) * 0.9 * (r % 2 ? 1 : 0.4), k = 0; // each course starts at its own offset: a running bond
    while (u < u1 - 1e-4) {
      const len = ((through && k === 1 ? 2.8 : 1.15) + 1.2 * hash01(seed + k, r, 94)) * (level >= 1 ? 1 : 2.6) * (o.short ? 0.72 : 1);
      let a = u, b = u + len;
      if (u1 - b < 0.7 * (o.short ? 0.72 : 1)) b = u1; // no sliver at the end of a run
      u = b;
      k += 1;
      a = Math.max(a, u0);
      if (b - a < 0.15) continue;
      const j = hash01(Math.floor(a * 7), r + seed, 95), j2 = hash01(r + seed * 3, Math.floor(b * 5), 96);
      const tone = tones[Math.floor(j * tones.length) % tones.length], lift = 0.9 + 0.2 * j2;
      const yb = v + gap, yt = Math.max(yb + 0.12, top - gap - 0.03 * j2 - (last ? rag * hash01(Math.floor(a * 4), seed, 98) : 0)), pr = proud + 0.05 * hash01(Math.floor(a * 3), r, 97);
      const d = damp[r] ?? 0, dm = d * (0.6 + 0.4 * j);
      const head = rgb(tone, lift * 1.1), foot = rgb(tone, lift * 0.68, 0x7d9159, dm);
      f.quad(map(a + gap, yb, pr), map(b - gap, yb, pr), map(b - gap, yt, pr - lean), map(a + gap, yt, pr - lean), foot, foot, head, head, hint);
      n += 1;
    }
    v = top;
  }
  return n;
}
