// Granite Valley: Bramwell's fur, drawn as layered shingles. Each one is a short, flat, four-sided clump lying along the body (pointing mostly down, as a coat does, only a little out), darker at its root and lighter at its tip,
// set in rows from the chest down so each row overlaps the one above like roof tiles. They replace the old thorn-like tufts: nothing sticks out of the outline. Pure geometry: no random number (a fixed hash), no clock.
// Our own looks: nothing here copies any show's or game's bear.
import * as THREE from 'three';
import * as K from './hollowkit.js';

const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _t = new THREE.Color();
const hash = (/** @type {number} */ i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** One shingle: its root sunk into the coat at (x, y, z), lying along (dx, dy, dz) with its flat side to the surface normal (nx, ny, nz); `len` long, dark at the root and `tip` at the end. */
export function shingle(/** @type {number[]} */ at, /** @type {number[]} */ dir, /** @type {number[]} */ nrm, /** @type {number} */ len, /** @type {number} */ hex, /** @type {number} */ tip, /** @type {number} */ spin = 0) {
  const g = new THREE.ConeGeometry(len * 0.8, len * 0.8, 4, 1, true);
  g.rotateY(spin);
  g.translate(0, len * 0.3, 0); // root a little below the surface
  g.scale(1, 1, 0.3); // flat: a leaf of fur lying on the coat, not a spike
  const p = K.paint(g, hex), pos = p.attributes.position, col = p.attributes.color;
  _t.setHex(tip).lerp(_c.setHex(hex), 0.45); _c.setHex(hex).multiplyScalar(0.9); // the tip is only a little lighter than the root
  for (let i = 0; i < pos.count; i++) { const k = Math.min(1, Math.max(0, pos.getY(i) / (len * 0.8))); col.setXYZ(i, _c.r + (_t.r - _c.r) * k, _c.g + (_t.g - _c.g) * k, _c.b + (_t.b - _c.b) * k); }
  _y.set(dir[0], dir[1], dir[2]).normalize();
  _z.set(nrm[0], nrm[1], nrm[2]);
  _z.addScaledVector(_y, -_z.dot(_y));
  if (_z.lengthSq() < 1e-4) _z.set(0, 0, 1);
  _z.normalize();
  _x.crossVectors(_y, _z);
  p.applyMatrix4(_m.makeBasis(_x, _y, _z));
  p.translate(at[0], at[1], at[2]);
  return p;
}

/** Rows of shingles on an ellipsoid (centre c, radii r). Each row [elevation, count, azimuth from, azimuth to, length, colour, tip colour]: azimuth 0 faces +z, 1.57 is +x. `flow` bends the lie (default straight down). */
export function rows(/** @type {number[]} */ c, /** @type {number[]} */ r, /** @type {(number)[][]} */ list, /** @type {number[]} */ flow = [0, -1, 0], seed = 1) {
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  list.forEach(([ph, n, a0, a1, len, hex, tip], ri) => {
    for (let i = 0; i < n; i++) {
      const j = hash(seed * 31 + ri * 17 + i * 3.7), th = a0 + (a1 - a0) * ((i + (ri % 2 ? 0.5 : 0.1) + (j - 0.5) * 0.3) / n), el = ph + (hash(seed + ri * 5 + i) - 0.5) * 0.12;
      const nx = Math.cos(el) * Math.sin(th), ny = Math.sin(el), nz = Math.cos(el) * Math.cos(th);
      _n.set(nx / r[0], ny / r[1], nz / r[2]).normalize();
      const sink = 0.02;
      out.push(shingle([c[0] + r[0] * nx - _n.x * sink, c[1] + r[1] * ny - _n.y * sink, c[2] + r[2] * nz - _n.z * sink], [flow[0] + _n.x * 0.12, flow[1] + _n.y * 0.12, flow[2] + _n.z * 0.12], [_n.x, _n.y, _n.z], len * (0.88 + j * 0.24), hex, tip, j * 3));
    }
  });
  return out;
}
