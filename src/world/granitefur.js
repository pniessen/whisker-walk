// Granite Valley: fur for Bramwell, made of flat locks. Each lock is a small six-cornered shingle (four triangles) whose root is sunk into the body and whose far end lies along it, lifted a little so the next
// row overlaps it like roof tiles: the coat lies ALONG the body (down the arms and legs, back from the crown, forward along the cheeks), and only where `lift` is raised (cheeks, elbows, nape, belly edge, seat) does a tip
// stand free. Colour is by vertex (root dark, tip light, all shades of his one brown). Our own coat; no random number (hash01), no clock.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const _c = new THREE.Color(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _s = new THREE.Vector3(), _f = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const DOWN = [0, -1, 0], SINK = 0.025; // a lock's root is sunk this far, so the flat facets of the body under it never show through

/** @typedef {{ rows: [number, number], az?: [number, number], len: number, wid: number, lift: number, dir?: number[], drift?: number[], cols: number[], seed: number, gap?: number, liftTop?: number }} Coat */

/** One lock: root at p (sunk), lying along `flow` on a surface with normal n. Returns a non-indexed geometry with position, normal, uv and colour. */
function lock(/** @type {number[]} */ c, /** @type {number[]} */ r, /** @type {THREE.Vector3} */ p, /** @type {THREE.Vector3} */ n, /** @type {THREE.Vector3} */ flow, len, wid, lift, hex, shade) {
  _t.copy(flow).addScaledVector(n, -flow.dot(n));
  if (_t.lengthSq() < 1e-6) _t.set(0, -1, 0).addScaledVector(n, n.y);
  _t.normalize();
  _s.crossVectors(n, _t).normalize(); // sideways across the lock
  // each corner is laid flat, then pressed back onto the ellipsoid and raised by its height h along the surface normal there: a lock follows the curve of the body instead of sticking out of it
  const at = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ h) => {
    _a.copy(p).addScaledVector(_t, u * len).addScaledVector(_s, v * wid);
    const dx = (_a.x - c[0]) / r[0], dy = (_a.y - c[1]) / r[1], dz = (_a.z - c[2]) / r[2], l = Math.hypot(dx, dy, dz) || 1;
    _b.set(dx / l, dy / l, dz / l);
    _a.set(c[0] + r[0] * _b.x, c[1] + r[1] * _b.y, c[2] + r[2] * _b.z);
    _b.set(_b.x / r[0], _b.y / r[1], _b.z / r[2]).normalize();
    return _a.addScaledVector(_b, h - SINK).toArray();
  };
  // root pair, widest pair, the blunt end pair: a six-cornered shingle
  const P = [at(0, -0.3, 0), at(0, 0.3, 0), at(0.45, 0.5, lift * 0.55), at(0.95, 0.24, lift), at(0.95, -0.24, lift), at(0.45, -0.5, lift * 0.55)];
  const shadeAt = [0.78, 0.78, 0.92, 1, 1, 0.92];
  const T = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]];
  const pos = new Float32Array(T.length * 9), nor = new Float32Array(T.length * 9), col = new Float32Array(T.length * 9);
  _c.setHex(hex);
  T.forEach((tri, i) => {
    _a.fromArray(P[tri[0]]); _b.fromArray(P[tri[1]]); _f.fromArray(P[tri[2]]);
    const fn = new THREE.Vector3().subVectors(_b, _a).cross(_f.clone().sub(_a)).normalize();
    if (fn.dot(n) < 0) fn.negate();
    const vn = fn.multiplyScalar(0.1).addScaledVector(n, 0.9).normalize();
    tri.forEach((k, j) => {
      const o = i * 9 + j * 3, w = shadeAt[k] * shade;
      pos.set(P[k], o); nor.set(vn.toArray(), o);
      col[o] = Math.min(1, _c.r * w); col[o + 1] = Math.min(1, _c.g * w); col[o + 2] = Math.min(1, _c.b * w);
    });
  });
  // the winding must face outward: flip any triangle whose geometric normal opposes n
  for (let i = 0; i < T.length; i++) {
    _a.fromArray(pos, i * 9); _b.fromArray(pos, i * 9 + 3); _f.fromArray(pos, i * 9 + 6);
    if (new THREE.Vector3().subVectors(_b, _a).cross(_f.sub(_a)).dot(n) < 0) { for (let k = 0; k < 3; k++) { const x = pos[i * 9 + 3 + k]; pos[i * 9 + 3 + k] = pos[i * 9 + 6 + k]; pos[i * 9 + 6 + k] = x; } }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(T.length * 6), 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A coat of locks over an ellipsoid (centre c, radii r): rows from elevation rows[0] to rows[1] (rad), round the azimuth range az (0 faces +z, 1.57 is +x), flowing along `dir` (default down) with an optional `drift`.
 *  The rows are spaced by 0.55 of a lock's length, so each row overlaps the next. */
export function coat(/** @type {number[]} */ c, /** @type {number[]} */ r, /** @type {Coat} */ o) {
  const out = [], [e0, e1] = o.rows, [a0, a1] = o.az ?? [-Math.PI, Math.PI], rm = (r[0] + r[1] + r[2]) / 3;
  const rowStep = (o.len * 0.5) / rm, flow = new THREE.Vector3(...(o.dir ?? DOWN)), drift = o.drift ?? [0, 0, 0];
  let row = 0;
  for (let el = e0; el <= e1 + 1e-6; el += rowStep, row++) {
    const ring = Math.sqrt((r[0] * r[0] + r[2] * r[2]) / 2) * Math.max(0.25, Math.cos(el)) * Math.abs(a1 - a0);
    const count = Math.max(1, Math.round(ring / (o.wid * (o.gap ?? 0.72)))), da = (a1 - a0) / count, stag = (row % 2) * 0.5;
    for (let i = 0; i < count; i++) {
      const jx = hash01(row + o.seed, i, 1), jy = hash01(row, i + o.seed, 2), jz = hash01(i, row + o.seed * 3, 3);
      const az = a0 + (i + stag + (jx - 0.5) * 0.5) * da, ph = el + (jy - 0.5) * rowStep * 0.5;
      const nx = Math.cos(ph) * Math.sin(az), ny = Math.sin(ph), nz = Math.cos(ph) * Math.cos(az);
      _n.set(nx / r[0], ny / r[1], nz / r[2]).normalize();
      const f = _t.set(flow.x + drift[0], flow.y + drift[1], flow.z + drift[2]).clone();
      const top = e1 > e0 ? (ph - e0) / (e1 - e0) : 0;
      const sz = 0.85 + jz * 0.35;
      out.push(lock(c, r, new THREE.Vector3(c[0] + r[0] * nx, c[1] + r[1] * ny, c[2] + r[2] * nz), _n.clone(), f, o.len * sz, o.wid * (0.9 + jx * 0.25), Math.max(0.012, o.lift * (0.7 + jy * 0.6) + (o.liftTop ?? 0) * top), o.cols[Math.floor(jz * 7.7 + jx * 3) % o.cols.length], 0.92 + jy * 0.14));
    }
  }
  return out;
}
