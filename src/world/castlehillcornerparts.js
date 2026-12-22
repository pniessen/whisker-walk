// CASTLE HILL NATURE CORNERS, the pieces (pure geometry, no clock, no Math.random): a fallen oak log with moss painted into its bark, bracket fungi, a snail and acorns; a hollow stump with a robin's nest and
// three eggs; a few tumbled blocks of the old masonry gone green on top; little toadstools. Every piece is a closed skin of vertex-coloured triangles (moss, damp and lichen are COLOUR on the surface, never extra
// lumps), pushed into one buffer by `Buf.add`, which turns every triangle to face outward (round things by their centre, flat things by a hint), so no piece can show its inside. Frames are { x, y, z, yaw, s }.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {{ x: number, y: number, z: number, yaw: number, s: number }} Frame */
/** @typedef {[number, number, number]} V3 */
const TAU = Math.PI * 2;
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
const clamp = (/** @type {number} */ v, /** @type {number} */ a = 0, /** @type {number} */ b = 1) => (v < a ? a : v > b ? b : v);
const mix = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ t) => /** @type {V3} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
/** 0xRRGGBB as a vertex colour in the renderer's linear space (the way every other vertex-coloured mesh here is written). */
export const rgb = (/** @type {number} */ h) => { const c = new THREE.Color(h); return /** @type {V3} */ ([c.r, c.g, c.b]); };
/** Smooth value noise in 2 d, 0..1. */
export function vn(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
  const a = hash01(xi, yi, s), b = hash01(xi + 1, yi, s), c = hash01(xi, yi + 1, s), d = hash01(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export const BARK = [rgb(0x3d2f21), rgb(0x4e3c2a), rgb(0x45362a)], FURROW = rgb(0x21180f);
export const MOSS = [rgb(0x4f7a2c), rgb(0x68903a), rgb(0x42692a)], WOOD = [rgb(0xd6b77f), rgb(0xbf9a5c), rgb(0xa27d46)];
export const STONE = [rgb(0x8d8470), rgb(0x7f7662), rgb(0x978d78)], LICHEN = rgb(0x9a9552), DAMP = rgb(0x5a5648);

/** A piece in its own (local) space: points, colours and triangles, turned outward when it is added. */
export class Prim {
  constructor(/** @type {V3} */ centre = [0, 0, 0]) { this.centre = centre; this.raw = false; /** @type {V3[]} */ this.p = []; /** @type {V3[]} */ this.c = []; /** @type {number[][]} */ this.t = []; /** @type {(V3 | null)[]} */ this.h = []; }
  vert(/** @type {V3} */ p, /** @type {V3} */ c) { this.p.push(p); this.c.push(c); return this.p.length - 1; }
  tri(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {V3 | null} */ hint = null) { this.t.push([a, b, c]); this.h.push(hint); }
  /**
   * A skin of `nu` points round (wrapping) by `nv + 1` rows: `f(i, j)` gives the point and colour. `hint` (a direction) turns every face that way instead of away from the centre.
   * Returns the first vertex index. Triangles with no area (the poles) are dropped.
   */
  skin(/** @type {number} */ nu, /** @type {number} */ nv, /** @type {(i: number, j: number) => [V3, V3]} */ f, /** @type {V3 | null} */ hint = null, wrap = true) {
    const base = this.p.length, cols = wrap ? nu : nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) { const [p, c] = f(i, j); this.vert(p, c); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < (wrap ? nu : nu); i++) {
      const i1 = wrap ? (i + 1) % nu : i + 1, a = base + j * cols + i, b = base + j * cols + i1, c = base + (j + 1) * cols + i1, d = base + (j + 1) * cols + i;
      if (area(this.p[a], this.p[b], this.p[c]) > 1e-9) this.tri(a, b, c, hint);
      if (area(this.p[a], this.p[c], this.p[d]) > 1e-9) this.tri(a, c, d, hint);
    }
    return base;
  }
}
const area = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
};

/** The merged buffer of every piece. */
export class Buf {
  constructor() { /** @type {number[]} */ this.pos = []; /** @type {number[]} */ this.col = []; /** @type {number[]} */ this.idx = []; }
  get triangles() { return this.idx.length / 3; }
  add(/** @type {Prim} */ prim, /** @type {Frame} */ f) {
    const base = this.pos.length / 3, cy = Math.cos(f.yaw), sy = Math.sin(f.yaw);
    for (let i = 0; i < prim.p.length; i++) {
      const [x, y, z] = prim.p[i];
      this.pos.push(f.x + f.s * (x * cy + z * sy), f.y + f.s * y, f.z + f.s * (-x * sy + z * cy));
      this.col.push(...prim.c[i]);
    }
    for (let k = 0; k < prim.t.length; k++) {
      let [a, b, c] = prim.t[k];
      const A = prim.p[a], B = prim.p[b], C = prim.p[c];
      const nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      const h = prim.h[k] ?? /** @type {V3} */ ([(A[0] + B[0] + C[0]) / 3 - prim.centre[0], (A[1] + B[1] + C[1]) / 3 - prim.centre[1], (A[2] + B[2] + C[2]) / 3 - prim.centre[2]]);
      if (!prim.raw && nx * h[0] + ny * h[1] + nz * h[2] < 0) [b, c] = [c, b];
      this.idx.push(base + a, base + b, base + c);
    }
  }
}
/** A frame inside a frame. */
export const child = (/** @type {Frame} */ f, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0, s = 1) => {
  const cy = Math.cos(f.yaw), sy = Math.sin(f.yaw);
  return /** @type {Frame} */ ({ x: f.x + f.s * (x * cy + z * sy), y: f.y + f.s * y, z: f.z + f.s * (-x * sy + z * cy), yaw: f.yaw + yaw, s: f.s * s });
};

// ---- the fallen log ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The log's centre line and radius at `s` (0 root end .. 1 broken end), in its own space: it lies along x, its path side is +z. */
export function logAt(/** @type {number} */ s, /** @type {{ L: number, r: number, seed: number }} */ o) {
  const r = o.r * (1.12 - 0.26 * s + 0.1 * Math.exp(-s * 12)), zc = 0.1 * Math.sin(s * 2.6 + o.seed), yc = r * 0.84 + 0.012 * Math.sin(s * 5 + o.seed);
  return { x: (s - 0.5) * o.L, y: yc, z: zc, r };
}
/** Where on the log's skin the angle `a` (0 the top, +pi/2 the path side) at `s` is: point and outward direction. */
export function logSkin(/** @type {number} */ s, /** @type {number} */ a, /** @type {{ L: number, r: number, seed: number }} */ o) {
  const c = logAt(s, o);
  return { p: /** @type {V3} */ ([c.x, c.y + c.r * Math.cos(a), c.z + c.r * Math.sin(a)]), n: /** @type {V3} */ ([0, Math.cos(a), Math.sin(a)]) };
}
/** The log: ridged bark, moss painted over its top and its root end, a pale broken end with growth rings, a short broken bough. `nu` round, `nl` along. */
export function logPiece(/** @type {{ L: number, r: number, seed: number }} */ o, nu = 11, nl = 12) {
  const P = new Prim([0, o.r * 0.7, 0]);
  const rad = (/** @type {number} */ i, /** @type {number} */ s) => { const a = (i / nu) * TAU; return 1 + 0.1 * Math.pow(Math.abs(Math.sin(a * 2.5 + s * 3 + o.seed)), 0.7) - 0.05 + 0.05 * (vn(i * 0.9, s * 6, o.seed + 3) - 0.5) * 2; };
  const colAt = (/** @type {number} */ i, /** @type {number} */ s) => {
    const a = (i / nu) * TAU, up = Math.cos(a), ridge = Math.abs(Math.sin(a * 2.5 + s * 3 + o.seed));
    let c = mix(BARK[Math.floor(hash01(i, s * 9, o.seed) * 3)], FURROW, ridge < 0.35 ? 0.7 : 0.05);
    const patch = vn(s * 4.2 + 3, a * 0.8 + 1, o.seed + 9), m = sm(clamp((patch + 0.32 * up + 0.3 * Math.exp(-s * 6) - 0.74) / 0.16));
    c = mix(c, mix(MOSS[0], MOSS[1], vn(s * 9, a * 2, o.seed + 5)), clamp(m));
    return c;
  };
  P.skin(nu, nl, (i, j) => {
    const s = j / nl, c = logAt(s, o), a = (i / nu) * TAU, R = c.r * rad(i, s);
    return [[c.x, c.y + R * Math.cos(a), c.z + R * Math.sin(a)], colAt(i, s)];
  });
  // the root end: closed with a rounded, mossy dome of old roots
  const c0 = logAt(0, o);
  P.skin(nu, 3, (i, j) => {
    const a = (i / nu) * TAU, k = (j / 3) * Math.PI * 0.5, R = c0.r * rad(i, 0) * Math.cos(k), x = c0.x - 0.14 * Math.sin(k) * (1 + 0.4 * vn(i, 1, o.seed + 2));
    return [[x, c0.y + R * Math.cos(a), c0.z + R * Math.sin(a)], colAt(i, 0)];
  });
  // the broken end: bark's rim, then pale wood in rings (jagged, domed a little)
  const c1 = logAt(1, o);
  P.skin(nu, 3, (i, j) => {
    const a = (i / nu) * TAU, k = j / 3, R = c1.r * rad(i, 1) * (1 - 0.93 * k), jag = 0.05 * (vn(i * 1.3 + j, 4, o.seed + 6) - 0.4) * (0.4 + k), ring = j === 0 ? mix(WOOD[2], BARK[0], 0.5) : WOOD[(j + 1) % 3];
    return [[c1.x + jag - 0.02 * j, c1.y + R * Math.cos(a), c1.z + R * Math.sin(a)], ring];
  }, [1, 0, 0]);
  return P;
}
/** A broken bough standing out of the log's top and the path side, `len` long: tapering, pale at its broken tip. */
export function boughPiece(/** @type {number} */ len, /** @type {number} */ r, /** @type {number} */ seed, nu = 6) {
  const P = new Prim([0, len * 0.5, 0]);
  P.skin(nu, 3, (i, j) => {
    const t = j / 3, a = (i / nu) * TAU, R = r * (1.35 - 0.55 * t) * (1 + 0.1 * Math.sin(a * 3 + seed)), bend = 0.06 * t * t;
    return [[R * Math.cos(a) + bend, t * len, R * Math.sin(a)], j === 3 ? WOOD[1] : mix(BARK[1], MOSS[0], 0.35 * (1 - t) * (0.5 + Math.cos(a) * 0.5))];
  });
  P.skin(nu, 1, (i, j) => { const a = (i / nu) * TAU, R = r * 0.8 * (1 - j * 0.9); return [[R * Math.cos(a) + 0.06, len - 0.01 * j, R * Math.sin(a)], WOOD[j === 0 ? 1 : 2]]; }, [0, 1, 0]);
  return P;
}

// ---- the stump and the nest ----------------------------------------------------------------------------------------------------------------------------------------------------------
/** A hollow oak stump: root flare, ragged top rim, a sunken rotten middle with moss over the rim; `H` high, `R` wide. The hollow's floor is at y = H - 0.13. */
export function stumpPiece(/** @type {number} */ R, /** @type {number} */ H, /** @type {number} */ seed, nu = 12, nv = 5) {
  const P = new Prim([0, H * 0.4, 0]);
  const rimH = (/** @type {number} */ i) => H * (0.88 + 0.24 * vn(i * 0.7, 2, seed + 4) + 0.1 * Math.sin((i / nu) * TAU * 2 + seed));
  const flare = (/** @type {number} */ i, /** @type {number} */ v) => 1 + (0.38 * Math.pow(Math.max(0, Math.cos((i / nu) * TAU * 3 + seed)), 2) + 0.12) * Math.exp(-v * 5.5);
  const stuff = (/** @type {number} */ i, /** @type {number} */ v) => {
    const a = (i / nu) * TAU, north = 0.5 + 0.5 * Math.cos(a - 1.2), wet = vn(i * 1.9 + v * 2, v * 2.2, seed + 8);
    let c = mix(BARK[Math.floor(hash01(i, v, seed) * 3)], FURROW, Math.sin(a * 4 + seed) < -0.5 ? 0.4 : 0);
    const m = sm(clamp((wet * (0.4 + 0.8 * north) + 0.12 * v - 0.55) / 0.14));
    c = mix(c, mix(MOSS[0], MOSS[2], wet), clamp(m));
    return c;
  };
  P.skin(nu, nv, (i, j) => {
    const v = j / nv, a = (i / nu) * TAU, rr = R * flare(i, v) * (1 + 0.05 * (vn(i * 0.8, v * 4, seed + 1) - 0.5) * 2);
    return [[rr * Math.cos(a), -0.04 + (rimH(i) + 0.04) * v, rr * Math.sin(a)], stuff(i, v)];
  });
  // the top: a rim of moss over rotten, darker wood that dips into the hollow
  P.skin(nu, 4, (i, j) => {
    const a = (i / nu) * TAU, k = j / 4, rr = R * (j === 4 ? 0 : 1 - 0.14 * Math.min(1, k * 4) - 0.4 * Math.max(0, k - 0.25) / 0.75) * (1 + 0.05 * Math.sin(a * 3 + seed));
    const y = rimH(i) + (H - 0.04 - rimH(i)) * sm(clamp(k / 0.5)) - 0.11 * sm(clamp((k - 0.22) / 0.4)) + 0.02 * (1 - k);
    const rim = clamp(1 - k * 3), rot = mix(rgb(0x5a4630), rgb(0x2f241a), clamp(k * 1.3));
    return [[rr * Math.cos(a), y, rr * Math.sin(a)], mix(rot, mix(MOSS[1], MOSS[0], vn(i, 3, seed)), sm(rim) * (0.4 + 0.6 * vn(i * 0.6, 1, seed + 2)))];
  }, [0, 1, 0]);
  return P;
}
/** A robin's nest: a cup of woven straw with a feathery lining, `r` wide. Local origin the cup's floor. */
export function nestPiece(/** @type {number} */ r, /** @type {number} */ seed, nu = 9) {
  const P = new Prim([0, r * 0.3, 0]);
  const prof = [[0.0, 0.0], [0.72, 0.01], [1.0, 0.22], [1.12, 0.52], [1.02, 0.78], [0.82, 0.62], [0.55, 0.3], [0.0, 0.18]];
  P.skin(nu, prof.length - 1, (i, j) => {
    const a = (i / nu) * TAU, [k, h] = prof[j], wob = 1 + 0.08 * Math.sin(a * 4 + seed) + 0.06 * (hash01(i, j, seed) - 0.5);
    const straw = mix(rgb(0xa98a4f), rgb(0x7d6234), hash01(i * 3 + j, seed, 7)), lining = rgb(0xcbb98f);
    return [[r * k * wob * Math.cos(a), r * h, r * k * wob * Math.sin(a)], j >= 5 ? lining : straw];
  });
  P.t = P.t.map(([a, b, c]) => [a, c, b]); P.raw = true; // a cup: the whole profile is wound one way (outside down and out, inside up and in), so no turning by the centre
  return P;
}
/** One egg: pale blue-green with a few brown freckles, about 2.2 cm. */
export function eggPiece(/** @type {number} */ seed, nu = 6) {
  const P = new Prim([0, 0, 0]);
  P.skin(nu, 4, (i, j) => {
    const t = j / 4, a = (i / nu) * TAU, ph = Math.PI * t, rr = 0.014 * Math.sin(ph) * (1 + 0.18 * Math.cos(ph));
    const freckle = hash01(i, j, seed) > 0.8 ? rgb(0x8a7452) : rgb(0xa6d1c8);
    return [[rr * Math.cos(a), -0.011 * Math.cos(ph) * 1.25, rr * Math.sin(a)], freckle];
  });
  return P;
}

// ---- finds: bracket fungi, little toadstools, a snail, acorns ----------------------------------------------------------------------------------------------------------------------
/** A bracket of sulphur-yellow fungus, a half-disc shelf sticking out along +x from where it grows, `R` deep. Pale underneath, an orange crown, a thin pale lip. */
export function bracketPiece(/** @type {number} */ R, /** @type {number} */ seed, nu = 6) {
  const P = new Prim();
  const top = (/** @type {number} */ i, /** @type {number} */ j) => {
    const k = j / 2, a = -Math.PI / 2 + (i / nu) * Math.PI, rr = R * k * (1 + 0.1 * Math.sin(i * 2.3 + seed));
    const lip = k > 0.9 ? 1 : 0;
    return /** @type {[V3, V3]} */ ([[rr * Math.cos(a), 0.36 * R * (1 - k * k) - 0.08 * R * k, rr * Math.sin(a)], lip ? rgb(0xf4d86c) : mix(rgb(0xd9731c), rgb(0xe9a02e), k * 0.8)]);
  };
  P.skin(nu, 2, (i, j) => top(i, j), [0, 1, 0], false);
  P.skin(nu, 1, (i, j) => { const a = -Math.PI / 2 + (i / nu) * Math.PI, rr = R * (j === 0 ? 0 : 1) * (1 + 0.1 * Math.sin(i * 2.3 + seed)); return [[rr * Math.cos(a), j === 0 ? 0.0 : -0.08 * R, rr * Math.sin(a)], rgb(0xe9dfae)]; }, [0, -1, 0], false);
  return P;
}
/** A toadstool: a domed cap and a slim stalk, `h` tall in all; `cap` and `gill` colours. */
export function toadstoolPiece(/** @type {number} */ h, /** @type {number} */ cap, /** @type {number} */ seed, nu = 6) {
  const P = new Prim([0, h * 0.5, 0]);
  const st = h * 0.62, cr = h * 0.42, C = rgb(cap);
  P.skin(nu, 1, (i, j) => { const a = (i / nu) * TAU, R = h * 0.075 * (1 + 0.5 * j * 0.3); return [[R * Math.cos(a), j * st, R * Math.sin(a)], rgb(0xe9e0c8)]; });
  P.skin(nu, 2, (i, j) => {
    const a = (i / nu) * TAU, t = j / 2, ph = (Math.PI / 2) * t, rr = cr * Math.sin(ph + 0.12) * 1, y = st + h * 0.38 * Math.cos(ph) * (1 - 0.25 * t) - h * 0.03;
    return [[rr * Math.cos(a), y, rr * Math.sin(a)], j === 2 ? mix(C, rgb(0xf1e8d2), 0.25) : mix(C, rgb(0xfff4dd), 0.3 * hash01(i, seed, 2))];
  });
  P.skin(nu, 1, (i, j) => { const a = (i / nu) * TAU; return [[cr * (j === 0 ? 1 : 0.15) * Math.cos(a), st - h * 0.03 + 0.01 * j, cr * (j === 0 ? 1 : 0.15) * Math.sin(a)], rgb(0xd9c9a3)]; }, [0, -1, 0]);
  return P;
}
/** A garden snail: a round banded shell on a soft grey-brown body with two eye stalks; about 4.5 cm long. Faces +x. */
export function snailPiece(/** @type {number} */ seed) {
  const P = new Prim([0.0, 0.015, 0]);
  P.skin(8, 4, (i, j) => {
    const t = j / 4, a = (i / 8) * TAU, ph = Math.PI * t, rr = 0.0165 * Math.sin(ph);
    const band = Math.sin(a * 2 + t * 6 + seed) > 0.55 ? rgb(0x6b4a24) : mix(rgb(0xc59a54), rgb(0xa97a3e), t);
    return [[-0.006 + rr * Math.cos(a) * 0.9, 0.012 + 0.0165 * (1 - Math.cos(ph)) * 1.1, rr * Math.sin(a)], band];
  });
  P.skin(5, 3, (i, j) => {
    const t = j / 3, a = (i / 5) * TAU, rr = 0.0055 * (1 - 0.55 * t) * (j === 3 ? 0.4 : 1);
    return [[-0.012 + t * 0.042, 0.0045 + 0.004 * (1 - t) + 0.006 * t * t, rr * Math.sin(a)], mix(rgb(0xb5a98f), rgb(0x8a7e68), 0.4 * t)];
  });
  return P;
}
/** An acorn on its side: nut and a rough little cup, about 2.5 cm. */
export function acornPiece(/** @type {number} */ seed) {
  const P = new Prim([0, 0.008, 0]);
  P.skin(6, 3, (i, j) => { const t = j / 3, a = (i / 6) * TAU, ph = Math.PI * t, rr = 0.0085 * Math.sin(ph); return [[0.022 * (t - 0.4) + 0.0, 0.008 + rr * Math.cos(a), rr * Math.sin(a)], mix(rgb(0xa57f3c), rgb(0x7d5a28), hash01(i, seed, 4) * 0.5)]; });
  P.skin(6, 1, (i, j) => { const a = (i / 6) * TAU, rr = 0.0092 * (j === 0 ? 1 : 0.75); return [[-0.0085 - 0.006 * j, 0.008 + rr * Math.cos(a), rr * Math.sin(a)], rgb(0x6a5030)]; });
  return P;
}

// ---- a tumbled block of the old masonry ---------------------------------------------------------------------------------------------------------------------------------------------
/** A rounded block (a super-ellipsoid, `w` x `h` x `d`), weathered stone with moss painted over its top and damp at its foot; half sunk in the ground. */
export function blockPiece(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ seed, nu = 8, nv = 4) {
  const P = new Prim([0, h * 0.4, 0]), e = 0.3;
  const pw = (/** @type {number} */ v) => Math.sign(v) * Math.pow(Math.abs(v), e);
  P.skin(nu, nv, (i, j) => {
    const a = (i / nu) * TAU + 0.39, ph = (Math.PI * j) / nv, sy = Math.cos(ph), sr = Math.sin(ph), jit = 1 + 0.07 * (hash01(i, j, seed) - 0.5) * 2;
    const x = pw(Math.cos(a)) * pw(sr) * w * jit, z = pw(Math.sin(a)) * pw(sr) * d * jit, y = h * 0.5 * (1 + pw(sy) * (j === 0 ? 1 : jit));
    const wet = vn(i * 1.1, j * 1.2, seed + 3);
    let c = mix(STONE[Math.floor(hash01(i, j, seed + 1) * 3)], DAMP, clamp(0.6 * Math.exp(-y * 6)));
    if (hash01(i, j, seed + 6) > 0.86) c = mix(c, LICHEN, 0.5);
    c = mix(c, mix(MOSS[0], MOSS[1], wet), sm(clamp((wet * 0.9 + 0.45 * sy - 0.62) / 0.12)));
    return [[x, y, z], c];
  });
  return P;
}
