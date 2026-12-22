// Bamboo Mist nature corners: the small shape helpers (no plan, no scene). Everything is built as plain geometry and painted per vertex, so the moss is IN the surface of a log, not a lump on it.
// Seeded only: the shape jitter is hash01 of a vertex's own place. No random number, no clock.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => THREE.Color} SkinFn */

export const col = (/** @type {number} */ hex) => new THREE.Color(hex);
/** A colour between `a` and `b` (a fresh colour each call). @param {THREE.Color} a @param {THREE.Color} b @param {number} t */
export const mix = (a, b, t) => new THREE.Color().copy(a).lerp(b, t < 0 ? 0 : t > 1 ? 1 : t);
/** Smooth 0..1 step from `a` to `b` (a may be above b). @param {number} a @param {number} b @param {number} x */
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A per-vertex hash of a vertex's own place. @param {number} x @param {number} y @param {number} z @param {number} salt */
export const vh = (x, y, z, salt) => hash01(Math.round(x * 40) + Math.round(y * 40) * 7, Math.round(z * 40), salt);

/** A growing soup of triangles (for the shapes three has no primitive for). */
export class Soup {
  /** @type {number[]} */ pos = [];
  /** @param {number[]} a @param {number[]} b @param {number[]} c */
  tri(a, b, c) { this.pos.push(...a, ...b, ...c); }
  /** @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} d */
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** Paints a geometry per vertex with `fn` (world place and normal in, colour out) and makes it non-indexed with position, normal, uv and colour, so any two merge. @param {THREE.BufferGeometry} geo @param {SkinFn} fn */
export function skin(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const p = g.attributes.position, n = g.attributes.normal, out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const c = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    out[i * 3] = c.r; out[i * 3 + 1] = c.g; out[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

/** Drops the triangles that lie wholly under the ground (a half-sunk log's belly): nobody sees them, and each costs the iPad. Takes a non-indexed painted geometry. @param {THREE.BufferGeometry} g @param {number} y0 */
export function trim(g, y0) {
  const p = g.attributes.position, keepTri = [];
  for (let t = 0; t + 2 < p.count; t += 3) if (p.getY(t) >= y0 || p.getY(t + 1) >= y0 || p.getY(t + 2) >= y0) keepTri.push(t);
  if (keepTri.length * 3 === p.count) return g;
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name], k = a.itemSize, arr = new Float32Array(keepTri.length * 3 * k);
    keepTri.forEach((t, i) => { for (let v = 0; v < 3; v++) for (let c = 0; c < k; c++) arr[(i * 3 + v) * k + c] = a.array[(t + v) * k + c]; });
    out.setAttribute(name, new THREE.BufferAttribute(arr, k));
  }
  g.dispose();
  return out;
}

const Y = new THREE.Vector3(0, 1, 0);
/** @typedef {{ bark: THREE.Color, bark2: THREE.Color, moss: number, wet?: number, cut: THREE.Color, heart: THREE.Color, hollow?: boolean }} WoodLook */

/** The paint of a wooden rod: bark with moss on its upper side, a dark underside, and end grain (pale sapwood out to a heart, or a dark hollow at the far end). `c` the rod's middle, `ax` its unit axis. @param {number[]} c @param {number[]} ax @param {number} L @param {number} r @param {number} seed @param {WoodLook} look @returns {SkinFn} */
export function woodFn(c, ax, L, r, seed, look) {
  const dark = col(0x2c2820), mossA = col(0x3d5f2a), mossB = col(0x66883c), wetC = col(0x3a3128);
  return (x, y, z, nx, ny, nz) => {
    const dx = x - c[0], dy = y - c[1], dz = z - c[2], along = dx * ax[0] + dy * ax[1] + dz * ax[2], u = along / L + 0.5;
    const h = vh(x, y, z, seed);
    if (Math.abs(nx * ax[0] + ny * ax[1] + nz * ax[2]) > 0.85) { // an end face
      const px = dx - ax[0] * along, py = dy - ax[1] * along, pz = dz - ax[2] * along, d = Math.hypot(px, py, pz) / r;
      if (look.hollow && u > 0.5) return mix(col(0x15130e), look.heart, ss(0.2, 1, d));
      return mix(look.heart, look.cut, ss(0.1, 0.9, d) + (h - 0.5) * 0.15);
    }
    const streak = vh(Math.round(x * 6), 0, Math.round(z * 6), seed + 9); // long vertical bark furrows
    let c1 = mix(look.bark, look.bark2, 0.5 * h + 0.5 * streak);
    const wet = look.wet ? look.wet * ss(0.5, 0, u) : 0; // the end that lies in the damp is darker
    if (wet) c1 = mix(c1, wetC, wet);
    const m = look.moss * ss(0.3, 0.72, ny + (h - 0.5) * 0.8) * (0.75 + 0.5 * ss(0.2, 1, u));
    const out = mix(c1, mix(mossA, mossB, h * 0.8 + 0.2 * ny), m);
    return mix(out, dark, 0.65 * ss(0.05, -0.55, ny));
  };
}

/** A rod (a log, a branch, a root) from `a` to `b`, `r0` thick at a and `r1` at b, with a wobbling outline; painted by `look`. @param {number[]} a @param {number[]} b @param {number} r0 @param {number} r1 @param {number} seed @param {WoodLook} look @param {number} [radial] @param {number} [along] */
export function rod(a, b, r0, r1, seed, look, radial = 8, along = 6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), ax = [dx / L, dy / L, dz / L];
  const g = new THREE.CylinderGeometry(r1, r0, L, radial, along);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    if (!x && !z) continue;
    const t = (p.getY(i) + L / 2) / L, ai = Math.round((Math.atan2(z, x) / (Math.PI * 2)) * radial), ti = Math.round(t * along);
    const f = 1 + 0.06 * Math.sin(t * 7 + seed) + 0.09 * (hash01(ai, ti, seed) - 0.5);
    p.setXYZ(i, x * f, p.getY(i), z * f);
  }
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(ax[0], ax[1], ax[2])));
  const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  g.translate(c[0], c[1], c[2]);
  return skin(g, woodFn(c, ax, L, (r0 + r1) / 2, seed, look));
}

/** A bracket fungus: a thick half-disc shelf of radius `rad`, its straight edge in the wood at (x, y, z), standing out along heading `phi` (a heading in the ground plane, as atan2(z, x)), tilted a little down. Rust-brown at the wood, banded to a cream rim, cream underneath. @param {number} x @param {number} y @param {number} z @param {number} phi @param {number} rad @param {number} seed */
export function bracket(x, y, z, phi, rad, seed) {
  const g = new THREE.CylinderGeometry(rad, rad, rad * 0.26, 7, 1, false, 0, Math.PI);
  const brown = col(0x7a4a28), ochre = col(0xc08a48), cream = col(0xeadbb4), under = col(0xf1e9d2);
  const sk = skin(g, (px, py, pz, _nx, ny) => {
    const d = Math.hypot(px, pz) / rad, h = vh(px, py, pz, seed);
    if (ny < -0.5) return mix(under, cream, 0.3 * h);
    if (ny < 0.5) return mix(cream, ochre, 0.15 * h);
    return d > 0.88 ? mix(cream, ochre, d > 0.97 ? 0 : 0.3) : mix(brown, ochre, ss(0.1, 0.8, d) + 0.1 * (h - 0.5));
  });
  sk.scale(1, 1, 1.3);
  sk.rotateZ(-0.16);
  sk.rotateY(-phi);
  sk.translate(x, y, z);
  return sk;
}

/** A little toadstool: a stalk and a domed cap, `r` the cap's radius. @param {number} x @param {number} z @param {number} y @param {number} r @param {number} seed @returns {THREE.BufferGeometry[]} */
export function toadstool(x, z, y, r, seed) {
  const h = r * 1.5 + 0.02, cap = col(0xa86a3c), rim = col(0xd9b98c), stem = col(0xe8e0ca);
  const s = new THREE.CylinderGeometry(r * 0.2, r * 0.26, h, 4);
  s.translate(x, y + h / 2, z);
  const c = new THREE.SphereGeometry(r, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2);
  c.scale(1, 0.7, 1);
  c.rotateZ((hash01(x, z, seed) - 0.5) * 0.3);
  c.translate(x, y + h - 0.004, z);
  return [skin(s, () => stem), skin(c, (_x, py, _z, _nx, ny) => (ny < 0.1 ? stem : mix(rim, cap, ss(0.0, 0.7, (py - y - h) / (r * 0.7) + 0.15))))];
}

/** A snail: a coiled shell on a pale body, `s` the shell's radius, at (x, y, z) heading `phi`. @param {number} x @param {number} y @param {number} z @param {number} phi @param {number} s @returns {THREE.BufferGeometry[]} */
export function snail(x, y, z, phi, s) {
  const shell = new THREE.SphereGeometry(s, 6, 4);
  shell.scale(1, 0.95, 0.8);
  shell.translate(-s * 0.25, s * 0.95, 0);
  const body = new THREE.SphereGeometry(s * 1.5, 5, 3);
  body.scale(1.5, 0.3, 0.42);
  body.translate(s * 0.5, s * 0.3, 0);
  const a = col(0x8b6b44), b = col(0xd3b57c), flesh = col(0xada38b);
  const place = (/** @type {THREE.BufferGeometry} */ g) => { g.rotateY(-phi); g.translate(x, y, z); return g; };
  return [place(skin(shell, (px, py, pz) => mix(a, b, 0.5 + 0.5 * Math.sin(Math.hypot(px, pz) * 90 + py * 40)))), place(skin(body, () => flesh))];
}

/** One flat strand lying at (x, y, z) along heading `phi`, `len` long and `w` wide, painted `hex`. @param {number} x @param {number} y @param {number} z @param {number} phi @param {number} len @param {number} w @param {THREE.Color} c @param {number} tilt */
export function strand(x, y, z, phi, len, w, c, tilt) {
  const g = new THREE.PlaneGeometry(len, w * 1.6); // a flat ribbon (two triangles), lying nearly flat
  g.rotateX(-Math.PI / 2 + tilt);
  g.rotateY(-phi);
  g.translate(x, y, z);
  return skin(g, () => c);
}
