// THE GREAT WALL: NATURE CORNERS (a beauty pass). Four small natural scenes beside the first stretch of the shoulder path, each one group a child can name, two of them in the arrival view:
//   1. a FALLEN PINE LOG north of the path (ridged bark, moss painted into its top and shaded side, a broken end, turkey-tail brackets on the path side, a fern at each end, two pine cones);
//   2. a felled OAK STUMP south of the path (ring-faced top, moss, brackets, a banded land snail on the rim, acorns at its foot, a fern behind);
//   3. a LIMESTONE BOULDER and a smaller one north of the path (lichen and moss painted on) with a partridge's scrape at its foot (a bowl of dry grass and five eggs) and a fern leaning over.
// True to the place: a northern-China ridge of Chinese pine and Mongolian oak, where a fallen pine carries turkey-tail brackets, a snail (Bradybaena) rests on a damp stump, oak acorns drop where the oaks
// stand, and a hill partridge scrapes its nest in the lee of a limestone boulder. The shared nature kit (docs/nature-kit/plants.md) grows the ferns (one draw); the rest is ONE merged, non-casting mesh of
// painted vertices (moss and lichen are colour on the surface, never separate lumps). Seeded by hash01 of the place; no collider, no light, nothing see-through. LOW draws a plainer, lighter version of
// each corner (about half the triangles), LITE nothing. Only the ferns move (the kit's wind; reduced motion holds its still frame). Part of the lazy life stage (greatwallstagelife.js).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { makeFern } from './natureplant.js';
import * as P from './greatwallplan.js';
import { stoneLevel } from './greatwallstone.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */

/** The strip these corners keep to (the shoulder's first stretch), and what each one is: plain numbers, the same every time. Every corner is 1.9 to 3 m from the trail's middle. */
export const ZONE = Object.freeze({ minX: -47.5, maxX: -31.5, minZ: 11.8, maxZ: 19.8 });
export const LOG = Object.freeze({ x0: -45.2, z0: 12.3, x1: -42.6, z1: 14.3, r0: 0.3, r1: 0.22 });
export const STUMP = Object.freeze({ x: -43.4, z: 18.75, r: 0.38, h: 0.55 });
export const BOULDERS = Object.freeze([Object.freeze({ x: -34.6, z: 13.4, r: 0.62, h: 0.8 }), Object.freeze({ x: -33.4, z: 13.0, r: 0.3, h: 0.38 })]);
export const NEST = Object.freeze({ x: -35.5, z: 14.45, r: 0.22 });
/** The kit's ferns (scale 1 or less, never enlarged): at the log's two ends, behind the stump, over the boulder's lee. */
export const FERNS = Object.freeze([[-45.8, 12.6, 0.95], [-42.1, 14.45, 0.85], [-42.7, 19.4, 0.9], [-35.9, 13.3, 0.9]].map(([x, z, scale]) => Object.freeze({ x, z, scale })));

const gy = (/** @type {number} */ x) => P.shoulderY(x);
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
/** Smooth value noise on a lattice (0..1). */
const vn = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = sm(x - ix), fz = sm(z - iz), h = (/** @type {number} */ i, /** @type {number} */ j) => hash01(i, j, salt);
  return (h(ix, iz) * (1 - fx) + h(ix + 1, iz) * fx) * (1 - fz) + (h(ix, iz + 1) * (1 - fx) + h(ix + 1, iz + 1) * fx) * fz;
};
const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, clamp01(t));

/** A soup of flat or smooth triangles with a colour at each corner. */
function soup() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const rgb = [];
  const cr = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  return {
    /** @param {V3} a @param {V3} b @param {V3} c @param {THREE.Color} ca @param {THREE.Color} [cb] @param {THREE.Color} [cc] @param {V3[]} [n] corner normals (else the face's) */
    tri(a, b, c, ca, cb = ca, cc = ca, n) {
      e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); cr.crossVectors(e1, e2).normalize();
      if (!(cr.lengthSq() > 0)) return;
      pos.push(...a, ...b, ...c);
      for (let k = 0; k < 3; k++) nor.push(...(n ? n[k] : [cr.x, cr.y, cr.z]));
      rgb.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
    },
    count() { return pos.length / 9; },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
      return g;
    },
  };
}

const BARK_DARK = col(0x9a876f), BARK_LIGHT = col(0xc4b59c), SILVER = col(0xbdb6a6), WOOD_PALE = col(0xcdb78e), WOOD_DARK = col(0x8d7048), MOSS_A = col(0x5f8a2e), MOSS_B = col(0x8db048), EARTH = col(0x5a4a34);

/**
 * How mossy a spot of a surface is (0..1): the top and the shaded north face carry it, patchy by noise, none underneath. This is colour on the surface, never a lump.
 * @param {number} x @param {number} y @param {number} z @param {V3} n the surface normal @param {number} salt @param {number} amount
 */
function mossAt(x, y, z, n, salt, amount) {
  const patch = vn(x * 4.1 + y * 2.3, z * 4.1 - y * 2.9, salt), cover = 0.55 * Math.max(0, n[1]) + 0.4 * Math.max(0, -n[2]) + 0.1 + (patch - 0.5) * 0.9;
  return clamp01((cover - (1 - amount) * 0.7) * 2.6) * (n[1] > -0.35 ? 1 : 0);
}

/**
 * A rounded, ridged bark tube along a line of points with a radius for each, closed at both ends. The ridges alternate dark fissure and light plate, the top weathers silver, moss is painted in.
 * @param {ReturnType<typeof soup>} S
 * @param {{ pts: V3[], radius: number[], sides: number, salt: number, moss: number, ridge: number, brokenEnd?: boolean, dark?: THREE.Color, light?: THREE.Color }} o
 */
function barkTube(S, o) {
  const { pts, radius, sides, salt, moss } = o, rows = pts.length;
  /** @type {V3[][]} */ const ring = [];
  /** @type {V3[][]} */ const nrm = [];
  const d0 = (/** @type {number} */ k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(rows - 1, k + 1)], v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); return v; };
  for (let k = 0; k < rows; k++) {
    const d = d0(k), side0 = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d), side = (side0.lengthSq() < 1e-6 ? side0.set(1, 0, 0) : side0).normalize(), up = new THREE.Vector3().crossVectors(d, side).normalize();
    ring.push([]); nrm.push([]);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2, ridge = 1 + o.ridge * ((s % 2 ? 1 : -1) * 0.5 + (hash01(k, s, salt) - 0.5) * 0.8), cx = Math.cos(a), cy = Math.sin(a);
      const nx = side.x * cx + up.x * cy, ny = side.y * cx + up.y * cy, nz = side.z * cx + up.z * cy, r = radius[k] * ridge;
      ring[k].push([pts[k][0] + nx * r, pts[k][1] + ny * r, pts[k][2] + nz * r]);
      nrm[k].push([nx, ny, nz]);
    }
  }
  /** Colour of one vertex of the tube. */
  const paint = (/** @type {V3} */ p, /** @type {V3} */ n, /** @type {number} */ s, /** @type {number} */ k) => {
    const c = mix(s % 2 ? (o.dark ?? BARK_DARK) : (o.light ?? BARK_LIGHT), SILVER, clamp01(n[1]) * 0.7 * (0.5 + 0.5 * vn(p[0] * 2, p[2] * 2, salt + 3)));
    const dark = clamp01(1 - (p[1] - gy(p[0])) / 0.1); // the foot of the log, where it lies in the damp
    c.lerp(EARTH, dark * 0.45);
    const m = mossAt(p[0], p[1], p[2], n, salt + 7, moss) * (k > 0 && k < rows - 1 ? 1 : 0.6);
    return m > 0 ? c.lerp(mix(MOSS_A, MOSS_B, vn(p[0] * 7, p[2] * 7, salt + 9)), m * 0.92) : c;
  };
  for (let k = 0; k < rows - 1; k++) {
    for (let s = 0; s < sides; s++) {
      const s2 = (s + 1) % sides, a = ring[k][s], b = ring[k][s2], c = ring[k + 1][s2], d = ring[k + 1][s];
      const ca = paint(a, nrm[k][s], s, k), cb = paint(b, nrm[k][s2], s2, k), cc = paint(c, nrm[k + 1][s2], s2, k + 1), cd = paint(d, nrm[k + 1][s], s, k + 1);
      S.tri(a, c, b, ca, cc, cb, [nrm[k][s], nrm[k + 1][s2], nrm[k][s2]]);
      S.tri(a, d, c, ca, cd, cc, [nrm[k][s], nrm[k + 1][s], nrm[k + 1][s2]]);
    }
  }
  for (const [k, sign] of /** @type {[number, number][]} */ ([[0, -1], [rows - 1, 1]])) { // the two ends: a cut face of pale wood with darker rings; the far end splintered
    const c = pts[k], d = d0(k), ends = o.brokenEnd && k === rows - 1;
    const hub = /** @type {V3} */ ([c[0] + d.x * sign * (ends ? 0.05 : 0.0), c[1] + d.y * sign * 0 + (ends ? 0.02 : 0), c[2] + d.z * sign * (ends ? 0.05 : 0.0)]);
    for (let s = 0; s < sides; s++) {
      const s2 = (s + 1) % sides, jag = ends ? 0.04 * (hash01(s, k, salt + 5) - 0.3) : 0, inner = mix(WOOD_PALE, WOOD_DARK, 0.35 + (hash01(s, 2, salt) * 0.2));
      const a = /** @type {V3} */ ([ring[k][s][0] + d.x * sign * jag, ring[k][s][1], ring[k][s][2] + d.z * sign * jag]), b = ring[k][s2];
      const bark = mix(BARK_DARK, EARTH, 0.4);
      if (sign > 0) S.tri(a, b, hub, bark, bark, inner); else S.tri(b, a, hub, bark, bark, inner);
    }
  }
}

/** Turkey-tail and bracket fungi: half-discs growing out of a surface, banded (a dark brown heart, a rust band, a cream edge), thin and a little cupped.
 * @param {ReturnType<typeof soup>} S @param {V3} at where it grows @param {V3} out unit, away from the surface @param {V3} along unit, the way its straight edge runs @param {number} w its radius @param {number} salt */
function bracket(S, at, out, along, w, salt) {
  const heart = col(0x5e4636), band = mix(col(0xa5663a), col(0x8a7a5a), hash01(salt, 1, 3) * 0.6), edge = mix(col(0xe6d8b4), col(0xcbb98e), hash01(salt, 2, 3)), under = col(0xd8c9a0);
  const N = 5, drop = 0.4 * w, th = 0.02;
  /** @type {V3[]} */ const r1 = [];
  /** @type {V3[]} */ const r2 = [];
  for (let i = 0; i <= N; i++) {
    const a = -Math.PI / 2 + (i / N) * Math.PI, ca = Math.cos(a), sa = Math.sin(a), wob = 0.9 + 0.2 * hash01(salt, i, 5);
    for (const [ring, rr, dy] of /** @type {[V3[], number, number][]} */ ([[r1, 0.55, drop * 0.25], [r2, 1, drop]])) {
      const rad = w * rr * (rr === 1 ? wob : 1);
      ring.push([at[0] + out[0] * rad * ca + along[0] * rad * sa * 1.25, at[1] + out[1] * rad * ca + along[1] * rad * sa * 1.25 - dy * ca, at[2] + out[2] * rad * ca + along[2] * rad * sa * 1.25]);
    }
  }
  for (let i = 0; i < N; i++) {
    S.tri(at, r1[i], r1[i + 1], heart); S.tri(r1[i], r2[i], r2[i + 1], band, edge, edge); S.tri(r1[i], r2[i + 1], r1[i + 1], band, edge, band); // the top, a band each
    const lo2 = /** @type {V3} */ ([r2[i][0], r2[i][1] - th, r2[i][2]]), lo3 = /** @type {V3} */ ([r2[i + 1][0], r2[i + 1][1] - th, r2[i + 1][2]]);
    S.tri(r2[i], lo2, r2[i + 1], edge, under, edge); S.tri(r2[i + 1], lo2, lo3, edge, under, under); // the rim
    S.tri(at, lo2, lo3, under); // the pale underside (a fan, seen from below)
  }
}

/** An egg, pine cone or acorn: a stretched ico-sphere in its own colours (flat-shaded).
 * @param {ReturnType<typeof soup>} S @param {V3} c centre @param {V3} size half-sizes @param {number} turn @param {(y: number, i: number) => THREE.Color} colourOf */
function lump(S, c, size, turn, colourOf, detail = 0) {
  const g = new THREE.IcosahedronGeometry(1, detail).toNonIndexed(), p = g.attributes.position, ct = Math.cos(turn), st = Math.sin(turn);
  /** @param {number} i @returns {V3} */
  const at = (i) => { const x = p.getX(i) * size[0], y = p.getY(i) * size[1], z = p.getZ(i) * size[2]; return [c[0] + x * ct - z * st, c[1] + y, c[2] + x * st + z * ct]; };
  for (let i = 0; i < p.count; i += 3) { const ys = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; S.tri(at(i), at(i + 1), at(i + 2), colourOf(ys, i / 3)); }
  g.dispose();
}

/** A boulder: a deformed ico-sphere sunk in the ground, grey limestone with lichen and moss painted into its surface.
 * @param {ReturnType<typeof soup>} S @param {{ x: number, z: number, r: number, h: number }} b @param {number} salt @param {number} detail */
function boulder(S, b, salt, detail) {
  const g = new THREE.IcosahedronGeometry(1, detail).toNonIndexed(), p = g.attributes.position, base = gy(b.x);
  /** @param {number} i @returns {V3} */
  const at = (i) => {
    const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i), j = 0.88 + 0.24 * vn(ux * 2.6 + salt, uz * 2.6 + uy * 2, salt), flat = uy < 0 ? 0.55 : 1;
    return [b.x + ux * b.r * j * 1.12, base + 0.08 * b.h + Math.max(-0.14, uy * b.h * 0.92 * j * flat), b.z + uz * b.r * j * 0.9];
  };
  const stone = col(0x8a8472), stoneWarm = col(0x9a8c72), lichenY = col(0xc2bb62), lichenO = col(0xd9a244), lichenG = col(0xa6b79c), n0 = new THREE.Vector3();
  /** The colour of one corner: weathered limestone, warmer in patches, lichen in small crusts, damp moss on the top and the shaded north side, earth at the foot. Smooth across a face. */
  const paintAt = (/** @type {V3} */ q, /** @type {number} */ i) => {
    const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i), up = clamp01(uy);
    const k = mix(stone, stoneWarm, vn(q[0] * 2.2, q[2] * 2.2 + q[1], salt + 1)).multiplyScalar(0.88 + 0.16 * up);
    const lic = vn(q[0] * 7 + q[1] * 3, q[2] * 7, salt + 2);
    if (lic > 0.66) k.lerp(lic > 0.82 ? lichenO : lichenY, clamp01((lic - 0.66) * 6) * 0.7); else if (lic < 0.2) k.lerp(lichenG, 0.35);
    n0.set(ux, uy, uz).normalize();
    const m = mossAt(q[0], q[1], q[2], [n0.x, n0.y, n0.z], salt + 4, 0.62) * clamp01((q[1] - base) * 7);
    if (m > 0) k.lerp(mix(MOSS_A, MOSS_B, vn(q[0] * 5, q[2] * 5, salt)), m * 0.9);
    return k.lerp(EARTH, clamp01(1 - (q[1] - base) / 0.12) * 0.55);
  };
  for (let i = 0; i < p.count; i += 3) {
    const a = at(i), bb = at(i + 1), c = at(i + 2);
    if (a[1] > base - 0.12 || bb[1] > base - 0.12 || c[1] > base - 0.12) S.tri(a, bb, c, paintAt(a, i), paintAt(bb, i + 1), paintAt(c, i + 2));
  }
  g.dispose();
}

/** A felled oak's stump: a flared, ridged trunk base with a ring-faced, uneven top, moss and a few brackets on the side that looks at the path.
 * @param {ReturnType<typeof soup>} S @param {number} level 0 low, 1 high */
function stump(S, level) {
  const { x, z, r, h } = STUMP, base = gy(x), prof = [[-0.06, 1.28], [0.06, 1.14], [0.2, 1.02], [h * 0.8, 0.97]], sides = level ? 12 : 7;
  const pts = prof.map(([y]) => /** @type {V3} */ ([x, base + y, z])), radius = prof.map(([, f]) => r * f);
  barkTube(S, { pts, radius, sides, salt: 31, moss: 0.4, ridge: 0.1, dark: col(0x4c3d30), light: col(0x84725f) });
  // the top face, cut once by a saw and then weathered: uneven, with growth rings (heart darkest, a pale ring, a dark one, a pale rim)
  const top = base + h * 0.8, heart = col(0x7a5a38), mid = col(0xbf9f6a), ringDark = col(0x9b7a4c), rim = col(0xcdb88c);
  const rt = r * 0.97, n = sides * 2;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const jag = (/** @type {number} */ a) => 0.03 * (vn(Math.cos(a) * 3 + 20, Math.sin(a) * 3 + 20, 33) - 0.5);
    /** @param {number} a @param {number} f @returns {V3} */
    const q = (a, f) => [x + Math.cos(a) * rt * f, top + jag(a) * (0.4 + f), z + Math.sin(a) * rt * f];
    const rimC = (/** @type {number} */ a) => mix(mossAt(x + Math.cos(a) * rt, top, z + Math.sin(a) * rt, [0, 1, 0], 37, 0.9) > 0.4 ? MOSS_B : rim, rim, 0.2);
    const m1 = q(a0, 0.5), m2 = q(a1, 0.5), o1 = q(a0, 1), o2 = q(a1, 1);
    S.tri([x, top - 0.01, z], m2, m1, heart, mid, mid);
    S.tri(m1, m2, o2, ringDark, mid, rimC(a1)); S.tri(m1, o2, o1, ringDark, rimC(a1), rimC(a0));
  }
  if (!level) return;
  for (const [i, ang, hh, w] of [[0, 0.5, 0.18, 0.14], [1, 0.54, 0.31, 0.105], [2, 0.47, 0.42, 0.075], [3, 0.7, 0.12, 0.09]]) { // brackets, on the path side (north, -z)
    const a = Math.PI * (1 + ang), out = /** @type {V3} */ ([Math.cos(a), 0, Math.sin(a)]);
    bracket(S, [x + out[0] * r * 0.99, base + hh, z + out[2] * r * 0.99], out, [-out[2], 0, out[0]], w, 40 + i);
  }
}

/** The snail on the stump's rim: a banded brown shell, a pale body and two feelers. A shape a child can name.
 * @param {ReturnType<typeof soup>} S */
function snail(S) {
  const { x, z, r, h } = STUMP, top = gy(x) + h * 0.8 + 0.012, a = Math.PI * 1.32, sx = x + Math.cos(a) * r * 0.62, sz = z + Math.sin(a) * r * 0.62, dirA = a + 1.9;
  const fx = Math.cos(dirA), fz = Math.sin(dirA), body = col(0xc4b698), bodyDark = col(0x9a8c70), shellA = col(0x9a7448), shellB = col(0xe0c68c);
  /** @type {V3[]} */ const spine = [];
  for (let i = 0; i <= 4; i++) { const t = i / 4; spine.push([sx + fx * (t - 0.4) * 0.14, top + 0.012 * Math.sin(Math.PI * t) + 0.004, sz + fz * (t - 0.4) * 0.14]); }
  const px = -fz, pz = fx;
  for (let i = 0; i < 4; i++) { // the foot, a flat tapering ribbon with a raised head
    const w0 = 0.017 * (1 - i * 0.15), w1 = 0.017 * (1 - (i + 1) * 0.15), A = spine[i], B = spine[i + 1], hi = i === 3 ? 0.018 : 0.008;
    S.tri([A[0] - px * w0, A[1], A[2] - pz * w0], [B[0] - px * w1, B[1] + (i === 3 ? 0.01 : 0), B[2] - pz * w1], [B[0], B[1] + hi, B[2]], bodyDark, bodyDark, body);
    S.tri([A[0] + px * w0, A[1], A[2] + pz * w0], [B[0], B[1] + hi, B[2]], [B[0] + px * w1, B[1] + (i === 3 ? 0.01 : 0), B[2] + pz * w1], bodyDark, body, bodyDark);
    S.tri([A[0] - px * w0, A[1], A[2] - pz * w0], [B[0], B[1] + hi, B[2]], [A[0], A[1] + 0.01, A[2]], bodyDark, body, body);
    S.tri([A[0] + px * w0, A[1], A[2] + pz * w0], [A[0], A[1] + 0.01, A[2]], [B[0], B[1] + hi, B[2]], bodyDark, body, body);
  }
  const head = spine[4];
  for (const s of [-1, 1]) S.tri([head[0] + px * s * 0.004, head[1] + 0.016, head[2] + pz * s * 0.004], [head[0] + px * s * 0.012 + fx * 0.004, head[1] + 0.034, head[2] + pz * s * 0.012 + fz * 0.004], [head[0] + px * s * 0.009, head[1] + 0.016, head[2] + pz * s * 0.009], body, bodyDark, body);
  // the shell: a squashed sphere on the back, its bands (a spiral) painted by the angle and height of each face
  const g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), p = g.attributes.position, c = spine[1], R = 0.034;
  /** @param {number} i @returns {V3} */
  const at = (i) => { const ux = p.getX(i), uy = Math.max(p.getY(i), -0.3), uz = p.getZ(i); return [c[0] + (ux * fx - uz * fz) * R * 1.05, c[1] + R * 0.8 + uy * R * 0.95, c[2] + (ux * fz + uz * fx) * R * 1.05]; };
  for (let i = 0; i < p.count; i += 3) {
    const ang = Math.atan2(p.getZ(i), p.getX(i)) + p.getY(i) * 2.4, k = Math.sin(ang * 3 + (p.getY(i) + p.getY(i + 1)) * 4) > 0.15 ? shellB : shellA;
    S.tri(at(i), at(i + 1), at(i + 2), k);
  }
  g.dispose();
}

/** The fallen pine: a long tapered ridged log lying on the slope, its far end splintered, brackets on the path side, a few cones.
 * @param {ReturnType<typeof soup>} S @param {number} level 0 low, 1 high */
function log(S, level) {
  const rows = level ? 20 : 8, pts = /** @type {V3[]} */ ([]), radius = /** @type {number[]} */ ([]);
  for (let k = 0; k < rows; k++) {
    const t = k / (rows - 1), x = LOG.x0 + (LOG.x1 - LOG.x0) * t, z = LOG.z0 + (LOG.z1 - LOG.z0) * t, r = LOG.r0 + (LOG.r1 - LOG.r0) * t;
    radius.push(r * (1 + 0.05 * Math.sin(t * 9) + 0.04 * (hash01(k, 3, 9) - 0.5)));
    pts.push([x, gy(x) + r * 0.74 + 0.02 * Math.sin(t * 7), z]);
  }
  barkTube(S, { pts, radius, sides: level ? 12 : 7, salt: 21, moss: 0.95, ridge: 0.075, brokenEnd: true });
  if (!level) return;
  // brackets on the path side (south and east of the log): clusters stepping up the bark, shelves of turkey-tail
  const d = new THREE.Vector3(LOG.x1 - LOG.x0, 0, LOG.z1 - LOG.z0).normalize(), px = -d.z, pz = d.x;
  for (const [i, t, up, w] of [[0, 0.22, 0.0, 0.15], [1, 0.22, 0.45, 0.11], [2, 0.24, 0.85, 0.085], [3, 0.55, 0.12, 0.13], [4, 0.57, 0.55, 0.095], [5, 0.84, 0.1, 0.11]]) {
    const x = LOG.x0 + (LOG.x1 - LOG.x0) * t, z = LOG.z0 + (LOG.z1 - LOG.z0) * t, r = LOG.r0 + (LOG.r1 - LOG.r0) * t, a = up * 1.1, ca = Math.cos(a), un = /** @type {V3} */ ([px * ca, Math.sin(a), pz * ca]);
    bracket(S, [x + un[0] * r * 0.98, gy(x) + r * 0.74 + un[1] * r * 0.98, z + un[2] * r * 0.98], un, [d.x, 0, d.z], w, 50 + i);
  }
  // a pine cone fallen at the log's foot (Chinese pine: a long egg, scales in rings)
  lump(S, [-43.9 + px * 0.42, gy(-43.9) + 0.035, 13.3 + pz * 0.42], [0.085, 0.036, 0.036], 0.7, (_y, n) => (n % 2 ? col(0x6a4b32) : col(0x8d6a47)), 0);
}

/** Acorns at the stump's foot (a pale nut under a dark scaly cup) and the felled oak's scatter. @param {ReturnType<typeof soup>} S */
function acorns(S) {
  for (const [i, dx, dz, tilt] of [[0, 0.1, -0.6, 0.4], [1, 0.32, -0.55, 2.1], [2, -0.2, -0.57, 3.5], [3, 0.18, -0.7, 5.2]]) {
    const x = STUMP.x + dx, z = STUMP.z + dz;
    lump(S, [x, gy(x) + 0.016, z], [0.03, 0.02, 0.02], tilt, (y) => (y > 0.25 ? col(0x5e4630) : col(0xb88c52)), 0);
    void i;
  }
}

/** The partridge's scrape at the boulder's foot: a bowl of dry grass and twigs, and five cream eggs with brown freckles. @param {ReturnType<typeof soup>} S @param {number} level */
function nest(S, level) {
  const { x, z, r } = NEST, base = gy(x), sides = level ? 9 : 6, straw = [col(0x8a7242), col(0x6f5a36), col(0x9c8650)], twig = col(0x45331f), lining = col(0xb4a070);
  const prof = [[1.25, 0.0], [1.25, 0.07], [1.0, 0.105], [0.72, 0.05], [0.5, 0.012]]; // [radius factor, height]: the rim, its top, the bowl's inside, the floor
  for (let k = 0; k < prof.length - 1; k++) for (let s = 0; s < sides; s++) {
    const a0 = (s / sides) * Math.PI * 2, a1 = ((s + 1) / sides) * Math.PI * 2, [r0, h0] = prof[k], [r1, h1] = prof[k + 1];
    const P0 = /** @type {V3} */ ([x + Math.cos(a0) * r * r0, base + h0 - 0.012, z + Math.sin(a0) * r * r0 * 0.9]), P1 = /** @type {V3} */ ([x + Math.cos(a1) * r * r0, base + h0 - 0.012, z + Math.sin(a1) * r * r0 * 0.9]);
    const Q0 = /** @type {V3} */ ([x + Math.cos(a0) * r * r1, base + h1 - 0.012, z + Math.sin(a0) * r * r1 * 0.9]), Q1 = /** @type {V3} */ ([x + Math.cos(a1) * r * r1, base + h1 - 0.012, z + Math.sin(a1) * r * r1 * 0.9]);
    const c = k >= 3 ? lining : (s + k) % 4 === 0 ? twig : straw[(s + k * 2) % 3];
    S.tri(P0, Q1, P1, c); S.tri(P0, Q0, Q1, c);
  }
  S.tri([x, base + 0.0, z], [x + Math.cos(0) * r * 0.6, base + 0.0, z], [x, base + 0.0, z + r * 0.5], straw[1]);
  const n = level ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.5, rr = i === 0 && n > 3 ? 0 : r * 0.28;
    lump(S, [x + Math.cos(a) * rr, base + 0.038, z + Math.sin(a) * rr * 0.9], [0.04, 0.032, 0.03], a * 2, (_y, f) => (hash01(i, f, 61) > 0.55 ? col(0x8a5e34) : col(0xf0e6c6)), 0);
  }
}

/** All the corners as one soup, at a level (1 high, 0 low). Plain function of the level: the same every time. */
export function cornerSoup(/** @type {number} */ level) {
  const S = soup();
  log(S, level);
  stump(S, level);
  if (level) { snail(S); acorns(S); }
  boulder(S, BOULDERS[0], 71, level ? 2 : 1);
  if (level) boulder(S, BOULDERS[1], 83, 0);
  nest(S, level);
  return S;
}

/** The fern placements one tier keeps: all on HIGH, two on LOW (the log's west end and the stump's), none on LITE (the kit thins them too). */
export const fernSpots = (/** @type {'high' | 'low' | 'lite'} */ level) => (level === 'lite' ? [] : FERNS.map((f) => ({ x: f.x, z: f.z, y: gy(f.x) - 0.02, scale: f.scale })));

/** Adds the corners to a scene; returns null when LITE draws none. @param {import('three').Scene} scene @param {Tier} tier */
export function addCorners(scene, tier, reducedMotion = false) {
  const level = stoneLevel(tier);
  if (level === 'lite') return null;
  const S = cornerSoup(level === 'high' ? 1 : 0), geo = S.geometry();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'greatwall:corners';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const ferns = makeFern({ placements: fernSpots(level), colours: [0x4d7f3a, 0x5b8c3e, 0x437236], frond: 0x4d7f3a, seed: 43, tier, reducedMotion });
  ferns.object.name = 'greatwall:cornerferns';
  scene.add(mesh, ferns.object);
  let done = false;
  return {
    mesh, ferns,
    info: Object.freeze({ triangles: S.count() + ferns.stats.count * ferns.stats.trianglesEach, drawCalls: 2 }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { ferns.update(t, cat ?? undefined); },
    dispose() { if (done) return; done = true; scene.remove(mesh, ferns.object); geo.dispose(); mat.dispose(); ferns.dispose(); },
  };
}
