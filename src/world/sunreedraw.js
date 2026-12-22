// =============================================================================
// SUNREED, the little drawing tool of the landmark-and-walls pass (sunreedbuilt.js, sunreedmonument.js): triangles with their own colour at each corner, wound to face the way the caller says, gathered
// into ONE geometry. Boxes (any turn), lathes (round things with smooth sides) and ready-made three.js shapes all land in it. No random calls, no clock: callers pass hash01 numbers.
// =============================================================================
import * as THREE from 'three';

/** @typedef {[number, number, number]} V3 */
const _c = new THREE.Color();
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _v = new THREE.Vector3();

/** A colour as linear [r, g, b] from a hex number; `j` gives it its own tone (the kit's way). */
export const tone = (/** @type {number} */ hex, j = 0) => { _c.setHex(hex); if (j) _c.offsetHSL(j * 0.012, 0, j * 0.05); return /** @type {V3} */ ([_c.r, _c.g, _c.b]); };
/** A colour scaled lighter (k > 1) or darker (k < 1). */
export const shade = (/** @type {V3} */ c, /** @type {number} */ k) => /** @type {V3} */ ([Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)]);

// the six faces of a box: the corners (bit 0 = +x, bit 1 = +y, bit 2 = +z) in perimeter order, and the way the face looks
const FACES = /** @type {const} */ ({
  '+x': [[1, 3, 7, 5], [1, 0, 0]], '-x': [[0, 2, 6, 4], [-1, 0, 0]], '+y': [[2, 3, 7, 6], [0, 1, 0]], '-y': [[0, 1, 5, 4], [0, -1, 0]], '+z': [[4, 5, 7, 6], [0, 0, 1]], '-z': [[0, 1, 3, 2], [0, 0, -1]],
});

export class Raw {
  /** @type {number[]} */ p = [];
  /** @type {number[]} */ c = [];
  /** @type {number[]} */ n = [];
  get triangles() { return this.p.length / 9; }
  /** One triangle, wound to face `n`; `nn` gives smooth normals (else the face's own). Slivers are dropped. */
  tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ ca, /** @type {V3} */ cb, /** @type {V3} */ cc, /** @type {V3} */ n, /** @type {V3[] | null} */ nn = null) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx, len = Math.hypot(fx, fy, fz);
    if (len < 1e-9) return;
    let sg = 1;
    if (fx * n[0] + fy * n[1] + fz * n[2] < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; sg = -1; if (nn) nn = [nn[0], nn[2], nn[1]]; }
    const f = /** @type {V3} */ ([(sg * fx) / len, (sg * fy) / len, (sg * fz) / len]), ns = nn ?? [f, f, f];
    this.p.push(...a, ...b, ...c);
    this.c.push(...ca, ...cb, ...cc);
    this.n.push(...(nn ? ns[0] : f), ...(nn ? ns[1] : f), ...(nn ? ns[2] : f));
  }
  /** A quad a-b-c-d (perimeter order) with a colour at each corner, facing `n`. */
  quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {V3} */ ca, /** @type {V3} */ cb, /** @type {V3} */ cc, /** @type {V3} */ cd, /** @type {V3} */ n) {
    this.tri(a, b, c, ca, cb, cc, n);
    this.tri(a, c, d, ca, cc, cd, n);
  }
  /** A quad in one colour. */
  flat(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {V3} */ col, /** @type {V3} */ n) { this.quad(a, b, c, d, col, col, col, col, n); }
  /**
   * A box centred at (cx, cy, cz), turned (roll, then pitch, then yaw: the kit's order). `faces` picks the sides drawn ('+x-x+y-y+z-z'); `ao` darkens the lower edge of the sides, `top` is the colour of the +y face.
   */
  box(/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {V3} */ col, faces = '+x-x+y-y+z-z', o = /** @type {{ yaw?: number, pitch?: number, roll?: number, ao?: number, top?: V3 }} */ ({})) {
    _m.makeRotationY(o.yaw ?? 0);
    _m.multiply(_r.makeRotationX(o.pitch ?? 0));
    _m.multiply(_r.makeRotationZ(o.roll ?? 0));
    const cs = /** @type {V3[]} */ ([]);
    for (let i = 0; i < 8; i++) { _v.set(i & 1 ? sx / 2 : -sx / 2, i & 2 ? sy / 2 : -sy / 2, i & 4 ? sz / 2 : -sz / 2).applyMatrix4(_m); cs.push([_v.x + cx, _v.y + cy, _v.z + cz]); }
    const low = o.ao ? shade(col, 1 - o.ao) : col, up = o.top ?? col;
    for (let k = 0; k < faces.length; k += 2) {
      const key = /** @type {keyof typeof FACES} */ (faces.slice(k, k + 2)), [ix, nl] = FACES[key];
      _v.set(nl[0], nl[1], nl[2]).transformDirection(_m);
      const n = /** @type {V3} */ ([_v.x, _v.y, _v.z]);
      const cl = ix.map((i) => (key === '+y' ? up : i & 2 ? col : low));
      this.quad(cs[ix[0]], cs[ix[1]], cs[ix[2]], cs[ix[3]], cl[0], cl[1], cl[2], cl[3], n);
    }
  }
  /**
   * A round thing turned on its own upright: `prof` is [radius, height] from the bottom up; `col(i, s)` the colour of the face between ring i and i + 1 at side s. Sides are smooth round the thing, creased between rings.
   */
  lathe(/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number[][]} */ prof, /** @type {number} */ sides, /** @type {(i: number, s: number) => V3} */ col, turn = 0, sx = 1, sz = 1) {
    for (let i = 0; i + 1 < prof.length; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], dr = r1 - r0, dy = y1 - y0, nl = Math.hypot(dr, dy) || 1;
      for (let s = 0; s < sides; s++) {
        const t0 = turn + (s / sides) * Math.PI * 2, t1 = turn + ((s + 1) / sides) * Math.PI * 2, c = col(i, s);
        const at = (/** @type {number} */ t, /** @type {number} */ r, /** @type {number} */ y) => /** @type {V3} */ ([cx + Math.cos(t) * r * sx, cy + y, cz + Math.sin(t) * r * sz]);
        const nrm = (/** @type {number} */ t) => /** @type {V3} */ ([(Math.cos(t) * dy) / nl, -dr / nl, (Math.sin(t) * dy) / nl]);
        const tm = (t0 + t1) / 2, n0 = nrm(t0), n1 = nrm(t1);
        const hint = nrm(tm);
        this.tri(at(t0, r0, y0), at(t1, r0, y0), at(t1, r1, y1), c, c, c, hint, [n0, n1, n1]);
        this.tri(at(t0, r0, y0), at(t1, r1, y1), at(t0, r1, y1), c, c, c, hint, [n0, n1, n0]);
      }
    }
  }
  /** A ready-made three.js shape (a sphere, a cylinder, a cone), placed and painted; flat-shaded. */
  shape(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {V3} */ col, o = /** @type {{ sx?: number, sy?: number, sz?: number, yaw?: number, pitch?: number, roll?: number }} */ ({})) {
    geo.scale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    if (o.roll) geo.rotateZ(o.roll);
    if (o.pitch) geo.rotateX(o.pitch);
    if (o.yaw) geo.rotateY(o.yaw);
    geo.translate(x, y, z);
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position;
    for (let i = 0; i + 2 < p.count; i += 3) {
      const a = /** @type {V3} */ ([p.getX(i), p.getY(i), p.getZ(i)]), b = /** @type {V3} */ ([p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]), c = /** @type {V3} */ ([p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)]);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      this.tri(a, b, c, col, col, col, [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]); // keeps the shape's own winding
    }
    geo.dispose(); if (g !== geo) g.dispose();
  }
  /** The geometry (position, normal, uv, colour: any two merge). */
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((this.p.length / 3) * 2), 2));
    g.computeBoundingSphere();
    return g;
  }
}
