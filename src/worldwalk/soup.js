// A heap of coloured triangles, poured into one BufferGeometry: the walkable world map's one merged mesh is built of these (a few
// draw calls for the whole map). Each triangle carries its own normal (flat: the low-poly style), unless it is given smooth ones
// (the land, the roads on it). (Only the three.js classes start-up already uses: see scene.js's header.)
import { BufferGeometry, Float32BufferAttribute } from 'three';

const TAU = Math.PI * 2;
/** @typedef {number[]} V A point [x, y, z] (or [x, z, h] on a path). */
/** @typedef {number[]} C A colour [r, g, b]. */
/** @type {(c: C, k: number) => C} */
export const shade = (c, k) => c.map((v) => Math.min(1, v * k));

export class Soup {
  constructor() {
    /** @type {number[]} */ this.p = [];
    /** @type {number[]} */ this.c = [];
    /** @type {number[]} */ this.n = [];
  }
  get tris() { return this.p.length / 9; }
  /** A triangle (front face counter-clockwise seen from outside); na..nc are its corners' normals, else its face's own. */
  /** @param {V} a @param {V} b @param {V} c @param {C} col */
  tri(a, b, c, col, na = /** @type {number[] | null} */ (null), nb = /** @type {number[] | null} */ (null), nc = /** @type {number[] | null} */ (null)) {
    if (!na) {
      const ux = c[0] - b[0], uy = c[1] - b[1], uz = c[2] - b[2], vx = a[0] - b[0], vy = a[1] - b[1], vz = a[2] - b[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      na = nb = nc = [nx / l, ny / l, nz / l];
    }
    for (const [v, n] of /** @type {V[][]} */ ([[a, na], [b, nb], [c, nc]])) { this.p.push(v[0], v[1], v[2]); this.c.push(col[0], col[1], col[2]); this.n.push(n[0], n[1], n[2]); }
  }
  /** @param {V} a @param {V} b @param {V} c @param {V} d @param {C} col */
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  /** Both faces of a thin quad (a flag, a frond, a sail). */
  /** @param {V} a @param {V} b @param {V} c @param {V} d @param {C} col */
  sheet(a, b, c, d, col) { this.quad(a, b, c, d, col); this.quad(d, c, b, a, shade(col, 0.85)); }
  /** @param {number} x @param {number} y @param {number} z @param {number} r @param {C} col */
  disc(x, y, z, r, col, segs = 24) {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * TAU, a1 = ((i + 1) / segs) * TAU;
      this.tri([x, y, z], [x + Math.sin(a0) * r, y, z + Math.cos(a0) * r], [x + Math.sin(a1) * r, y, z + Math.cos(a1) * r], col);
    }
  }
  /** @param {number} x @param {number} y @param {number} z @param {number} r0 @param {number} r1 @param {C} col */
  ring(x, y, z, r0, r1, col, segs = 28) {
    /** @type {(r: number, a: number) => V} */
    const P = (r, a) => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
    for (let i = 0; i < segs; i++) { const a0 = (i / segs) * TAU, a1 = ((i + 1) / segs) * TAU; this.quad(P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1), col); }
  }
  /** A short drum: top face and side (r1: a tapered top). */
  /** @param {number} x @param {number} y0 @param {number} y1 @param {number} z @param {number} r @param {C | null} top @param {C} side */
  drum(x, y0, y1, z, r, top, side, segs = 20, r1 = r) {
    if (top) this.disc(x, y1, z, r1, top, segs);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * TAU, a1 = ((i + 1) / segs) * TAU, s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1);
      this.quad([x + s0 * r, y0, z + c0 * r], [x + s1 * r, y0, z + c1 * r], [x + s1 * r1, y1, z + c1 * r1], [x + s0 * r1, y1, z + c0 * r1], side);
    }
  }
  /** @param {number} x @param {number} y @param {number} z @param {number} r @param {number} h @param {C} col */
  cone(x, y, z, r, h, col, segs = 10) {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * TAU, a1 = ((i + 1) / segs) * TAU;
      this.tri([x + Math.sin(a0) * r, y, z + Math.cos(a0) * r], [x + Math.sin(a1) * r, y, z + Math.cos(a1) * r], [x, y + h, z], col);
    }
  }
  /** A box standing on (x, y, z), turned by yaw; `bottom` shades its lower edge darker (a baked contact shadow). */
  /** @param {number} x @param {number} y @param {number} z @param {number} sx @param {number} sy @param {number} sz @param {C} col */
  box(x, y, z, sx, sy, sz, col, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    /** @type {(i: number, j: number, k: number) => V} */
    const V = (i, j, k) => { const lx = (i - 0.5) * sx, lz = (k - 0.5) * sz; return [x + lx * c + lz * s, y + j * sy, z - lx * s + lz * c]; };
    /** @type {(a: V, b: V, c2: V, d: V, k: number) => void} */
    const f = (a, b, c2, d, k) => this.quad(a, b, c2, d, shade(col, k));
    f(V(0, 1, 0), V(0, 1, 1), V(1, 1, 1), V(1, 1, 0), 1.08); // top
    f(V(0, 0, 1), V(1, 0, 1), V(1, 1, 1), V(0, 1, 1), 1); // +z
    f(V(1, 0, 0), V(0, 0, 0), V(0, 1, 0), V(1, 1, 0), 0.92); // -z
    f(V(1, 0, 1), V(1, 0, 0), V(1, 1, 0), V(1, 1, 1), 0.84); // +x
    f(V(0, 0, 0), V(0, 0, 1), V(0, 1, 1), V(0, 1, 0), 0.8); // -x
  }
  /** A ball (its underside left open when `open`: nobody sees it from above). */
  /** @param {number} cx @param {number} cy @param {number} cz @param {number} r @param {C} col */
  ball(cx, cy, cz, r, col, rows = 5, segs = 8, open = false, sy = 1) {
    for (let j = open ? Math.floor(rows / 2) : 0; j < rows; j++) {
      const p0 = -Math.PI / 2 + (j / rows) * Math.PI, p1 = -Math.PI / 2 + ((j + 1) / rows) * Math.PI;
      const k = shade(col, 0.82 + 0.28 * (j / rows));
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * TAU, a1 = ((i + 1) / segs) * TAU;
        /** @type {(p: number, a: number) => V} */
        const P = (p, a) => [cx + Math.cos(p) * Math.sin(a) * r, cy + Math.sin(p) * r * sy, cz + Math.cos(p) * Math.cos(a) * r];
        if (j === rows - 1) this.tri(P(p0, a0), P(p0, a1), P(p1, a0), k);
        else if (j === 0) this.tri(P(p0, a0), P(p1, a1), P(p1, a0), k);
        else this.quad(P(p0, a0), P(p0, a1), P(p1, a1), P(p1, a0), k);
      }
    }
  }
  /**
   * A band along a polyline of [x, z, h], width w, lifted `lift` over the heights it carries; its corners mitred so it has no
   * gaps at the bends. With `hAt` (the land's height) and `nAt` (its normal), its edges lie on the land (not cutting into a
   * hillside) and it takes the land's smooth normals.
   */
  /** @param {V[]} pts @param {number} w @param {number} lift @param {C} col */
  band(pts, w, lift, col, hAt = /** @type {((x: number, z: number) => number) | null} */ (null), nAt = /** @type {((x: number, z: number) => number[]) | null} */ (null)) {
    /** @type {V[]} */ const L = [], R = [];
    /** @type {(V | null)[]} */ const N = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1;
      const px = (-dz / n) * (w / 2), pz = (dx / n) * (w / 2);
      const [x, z, h = 0] = pts[i];
      const gc = hAt ? hAt(x, z) : h;
      /** @type {(ex: number, ez: number) => V} */
      const edge = (ex, ez) => { // (a deck above the land keeps its rise over the land)
        if (!hAt) return [ex, h + lift, ez];
        const g = hAt(ex, ez);
        return [ex, Math.max(g, h - Math.max(0, gc - g)) + lift, ez];
      };
      L.push(edge(x - px, z - pz)); R.push(edge(x + px, z + pz)); N.push(nAt ? nAt(x, z) : null);
    }
    for (let i = 1; i < pts.length; i++) {
      if (nAt) { this.tri(L[i - 1], R[i - 1], R[i], col, N[i - 1], N[i - 1], N[i]); this.tri(L[i - 1], R[i], L[i], col, N[i - 1], N[i], N[i]); }
      else this.quad(L[i - 1], R[i - 1], R[i], L[i], col);
    }
  }
  /** The geometry; `at`: an origin to subtract (a part drawn in place, turned later about its own pivot). */
  geometry(at = /** @type {number[] | null} */ (null)) {
    const g = new BufferGeometry();
    const p = at ? this.p.map((v, i) => v - at[i % 3]) : this.p;
    g.setAttribute('position', new Float32BufferAttribute(p, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.n, 3));
    return g;
  }
}
