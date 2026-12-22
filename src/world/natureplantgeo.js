// NATURE KIT, PLANTS: THE SHAPE MAKER. A tiny mesher the plant builders share: ribbons (blades, leaves, petals), tapering tubes (stems, trunks, branches) and lumpy blobs (leaf masses), each vertex
// carrying its colour, a BEND weight (0 = rigid root or trunk, 1 = the free tip) and a TINT flag (1 = takes the instance's own colour: a petal, a berry). Pure: three and hash01 only, no clock,
// no random number; a builder's same seed always makes the same geometry. Build-time only (it allocates freely); nothing here runs per frame.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {number | ((x: number, y: number, z: number) => number)} Bend */

/** A seeded stream of numbers in [0, 1) (mulberry32): the same seed, the same numbers. @param {number} seed */
export function stream(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const _c = new THREE.Color();
/** A hex colour as linear r, g, b, times k (a shade). @param {number} hex @param {number} [k] @returns {V3} */
export function rgb(hex, k = 1) {
  _c.setHex(hex);
  return [_c.r * k, _c.g * k, _c.b * k];
}
/** Blend two colours. @param {V3} a @param {V3} b @param {number} t @returns {V3} */
export const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A vector made one long. @param {V3} a @returns {V3} */
export const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** The cross product a x b. @param {V3} a @param {V3} b @returns {V3} */
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** a + b k. @param {V3} a @param {V3} b @param {number} k @returns {V3} */
export const madd = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/**
 * Seeded spots along a set of lines (stems): `n` of them, spread by each stretch's length times `weight(midpoint, line index)` (stratified, so none bunch), each with its line, its point ON the line, the line's
 * direction there and its share of the way along. Build-time only. @param {V3[][]} lines @param {number} n @param {(p: V3, i: number) => number} weight @param {() => number} rnd
 * @returns {{ line: number, p: V3, dir: V3, u: number }[]}
 */
export function along(lines, n, weight, rnd) {
  /** @type {{ line: number, k: number, w: number }[]} */ const segs = [];
  let total = 0;
  lines.forEach((pts, line) => { for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * Math.max(0, weight([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], line)); total += w; segs.push({ line, k, w }); } });
  const out = [];
  let s = 0, acc = segs.length ? segs[0].w : 0;
  for (let i = 0; i < n && total > 0; i++) {
    const want = ((i + 0.2 + rnd() * 0.6) / n) * total;
    while (acc < want && s < segs.length - 1) acc += segs[++s].w;
    const { line, k, w } = segs[s], a = lines[line][k], b = lines[line][k + 1], f = w > 0 ? clamp(1 - (acc - want) / w, 0, 1) : 0.5;
    out.push({ line, p: /** @type {V3} */ ([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]), dir: unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u: (k + f) / (lines[line].length - 1) });
  }
  return out;
}
/** @param {number} v @param {number} lo @param {number} hi */
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** The default bend: the plant's height as a share of `h`, so the root holds and the tip leads. @param {number} h @returns {Bend} */
export const byHeight = (h) => (/** @type {number} */ _x, /** @type {number} */ y) => clamp(y / h, 0, 1);

/** @type {THREE.BufferGeometry[]} */ const ICO = []; // made on first use: building a geometry draws an id, and loading a module must draw none (test/areaimport.test.js)

export function createMesher() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const bnd = [];
  /** @type {number[]} */ const tnt = [];
  const self = {
    /** 1 = the pieces made next take the instance colour. */
    tint: 0,
    tris: () => pos.length / 9,
    /** One flat-shaded triangle (any winding: the material is double-sided). @param {V3} a @param {V3} b @param {V3} c @param {V3} ca @param {V3} [cb] @param {V3} [cc] @param {Bend} [bend] */
    tri(a, b, c, ca, cb = ca, cc = ca, bend = 0) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9) return; // a collapsed tip
      nx /= len; ny /= len; nz /= len;
      const ps = [a, b, c], cs = [ca, cb, cc];
      for (let i = 0; i < 3; i++) {
        const p = ps[i];
        pos.push(p[0], p[1], p[2]);
        nor.push(nx, ny, nz);
        col.push(cs[i][0], cs[i][1], cs[i][2]);
        bnd.push(typeof bend === 'number' ? bend : bend(p[0], p[1], p[2]));
        tnt.push(self.tint);
      }
    },
    /**
     * A ribbon along a bent line (a blade, a leaf, a petal), `width(t)` wide at t = 0..1, lying across `side` (a horizontal unit vector x, z). `fold` raises the centre line by that share of the width
     * (a V-shaped blade that catches light on one side).
     * @param {V3[]} pts @param {(t: number) => number} width @param {[number, number]} side @param {V3} c0 @param {V3} c1 @param {Bend} bend @param {number} [fold]
     */
    ribbon(pts, width, side, c0, c1, bend, fold = 0) {
      const n = pts.length;
      /** @type {{ l: V3, m: V3, r: V3, c: V3 }[]} */ const rows = [];
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : i / (n - 1), w = width(t) / 2, p = pts[i];
        rows.push({ l: [p[0] - side[0] * w, p[1], p[2] - side[1] * w], m: [p[0], p[1] + fold * w * 2, p[2]], r: [p[0] + side[0] * w, p[1], p[2] + side[1] * w], c: lerp3(c0, c1, t) });
      }
      for (let i = 0; i < n - 1; i++) {
        const a = rows[i], b = rows[i + 1];
        if (fold > 0) {
          self.tri(a.l, a.m, b.l, a.c, a.c, b.c, bend); self.tri(a.m, b.m, b.l, a.c, b.c, b.c, bend);
          self.tri(a.m, a.r, b.m, a.c, a.c, b.c, bend); self.tri(a.r, b.r, b.m, a.c, b.c, b.c, bend);
        } else {
          self.tri(a.l, a.r, b.l, a.c, a.c, b.c, bend); self.tri(a.r, b.r, b.l, a.c, b.c, b.c, bend);
        }
      }
    },
    /**
     * A tapering tube along a line (a stem, a trunk, a branch), `radius(t)` thick at t = 0..1; a radius of 0 at the end makes a point.
     * @param {V3[]} pts @param {(t: number) => number} radius @param {number} sides @param {V3} c0 @param {V3} c1 @param {Bend} bend
     */
    tube(pts, radius, sides, c0, c1, bend) {
      const n = pts.length;
      /** @type {V3[][]} */ const rings = [];
      for (let i = 0; i < n; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)];
        let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
        const tl = Math.hypot(tx, ty, tz) || 1;
        tx /= tl; ty /= tl; tz /= tl;
        const [rx, ry, rz] = Math.abs(tx) < 0.9 ? [1, 0, 0] : [0, 0, 1];
        let ax = ty * rz - tz * ry, ay = tz * rx - tx * rz, az = tx * ry - ty * rx;
        const al = Math.hypot(ax, ay, az) || 1;
        ax /= al; ay /= al; az /= al;
        const bx = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax;
        const r = radius(n === 1 ? 0 : i / (n - 1)), p = pts[i];
        /** @type {V3[]} */ const ring = [];
        for (let k = 0; k < sides; k++) {
          const a = (k / sides) * Math.PI * 2 + 0.4, cs = Math.cos(a) * r, sn = Math.sin(a) * r;
          ring.push([p[0] + ax * cs + bx * sn, p[1] + ay * cs + by * sn, p[2] + az * cs + bz * sn]);
        }
        rings.push(ring);
      }
      for (let i = 0; i < n - 1; i++) {
        const ca = lerp3(c0, c1, i / (n - 1)), cb = lerp3(c0, c1, (i + 1) / (n - 1));
        for (let k = 0; k < sides; k++) {
          const k2 = (k + 1) % sides, a = rings[i][k], b = rings[i][k2], c = rings[i + 1][k], d = rings[i + 1][k2];
          self.tri(a, b, c, ca, ca, cb, bend); self.tri(b, d, c, ca, cb, cb, bend);
        }
      }
    },
    /**
     * A lumpy leaf mass: a low-poly icosahedron whose points are pushed in and out by hash01 of the blob's own place, lit from above (`top`) to shaded below (`under`).
     * `hollow` turns every corner's normal straight down: a mass no light reaches, with no facets and no lit top (a bush's dark inside).
     * @param {V3} at @param {V3} radii @param {number} salt @param {V3} top @param {V3} under @param {Bend} bend @param {{ detail?: number, jitter?: number, lowest?: number, hollow?: boolean }} [opts]
     */
    blob(at, radii, salt, top, under, bend, { detail = 0, jitter = 0.24, lowest = 0.45, hollow = false } = {}) {
      const d = detail === 1 ? 1 : 0, g = (ICO[d] ??= new THREE.IcosahedronGeometry(1, d)), p = g.attributes.position;
      /** @type {V3[]} */ const v = [];
      const yaw = hash01(at[0], at[2], salt) * 6.283, cy = Math.cos(yaw), sy = Math.sin(yaw);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = 1 - jitter / 2 + jitter * hash01(Math.round(x * 31) * 0.37 + at[0] * 7, Math.round(z * 31) * 0.41 + at[2] * 7, salt + Math.round(y * 29));
        const yy = y < 0 ? y * lowest : y; // a flatter belly
        v.push([at[0] + (x * cy - z * sy) * k * radii[0], at[1] + yy * k * radii[1], at[2] + (x * sy + z * cy) * k * radii[2]]);
      }
      for (let i = 0; i < p.count; i += 3) {
        const cs = [0, 1, 2].map((j) => lerp3(under, top, clamp(p.getY(i + j) * 0.5 + 0.5, 0, 1)));
        const before = nor.length;
        self.tri(v[i], v[i + 1], v[i + 2], cs[0], cs[1], cs[2], bend);
        if (hollow && nor.length > before) for (let j = 0; j < 3; j++) nor.splice(before + j * 3, 3, 0, -1, 0);
      }
    },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('aBend', new THREE.Float32BufferAttribute(bnd, 1));
      g.setAttribute('aTint', new THREE.Float32BufferAttribute(tnt, 1));
      g.computeBoundingSphere();
      g.computeBoundingBox();
      return g;
    },
  };
  return self;
}

/** A curved line from the root: `n` points rising `h`, leaning `lean` metres toward (dx, dz) by the top, bowing as a quadratic. @param {number} h @param {number} lean @param {number} dx @param {number} dz @param {number} n @param {number} [x0] @param {number} [z0] @param {number} [y0] @returns {V3[]} */
export function arc(h, lean, dx, dz, n, x0 = 0, z0 = 0, y0 = 0) {
  /** @type {V3[]} */ const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), b = lean * t * t;
    out.push([x0 + dx * b, y0 + h * (t - 0.18 * t * t * (lean / (h || 1))), z0 + dz * b]);
  }
  return out;
}
