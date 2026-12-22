// =============================================================================
// SUNREED, THE MONUMENTS (a beauty pass: the landmark). The three pyramids and the Sphinx beyond the wall (scenery nobody can reach: no collider, no inside), rebuilt. The pyramids are laid in real courses (each
// course a hair steeper than the whole, so its edge casts a line, every block-width of face its own tone, the lighter smooth casing still on the top fifth, a skirt of drifted sand and fallen blocks at the foot).
// The Sphinx is a lion lying on its rock: a long rounded body with the haunch, two stretched forepaws, a neck, a headcloth with its two lappets, a lighter face with brow, eyes, a broken nose and a worn beard.
// Shapes are inspired, not a survey copy. One merged mesh, no shadow cast (they are far). Replaces the stage's boxes and cones (sunreedlife.js takes those away; LITE keeps them). hash01 only: no clock, no random calls.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';
import { Raw, tone, shade } from './sunreedraw.js';

/** @typedef {import('./sunreedraw.js').V3} V3 */
const STONE = 0xd8bd8a, ROCK = 0xc2a064, CASING = 0xe6d2a6;

/** One pyramid in courses, on the three faces a walker can see (the west one is never in view). */
function pyramid(/** @type {Raw} */ r, /** @type {{ x: number, z: number, base: number, h: number }} */ p, /** @type {boolean} */ lo, /** @type {number} */ id) {
  const y0 = P.SAND_RISE.y, hw0 = p.base / 2, n = Math.max(lo ? 5 : 8, Math.round(p.h / (lo ? 1.3 : 0.8))), dy = p.h / n, cap = Math.floor(n * 0.8);
  for (const [nx, nz] of [[1, 0], [0, -1], [0, 1]]) {
    const tx = -nz, tz = nx; // along the face
    for (let i = 0; i < n; i++) {
      const hwA = hw0 * (1 - i / n) + (i < cap ? 0.035 : 0), hwB = hw0 * (1 - (i + 1) / n), K = lo ? 1 : Math.max(1, Math.ceil(hwA / 3)); // a lip at the foot of each course
      for (let k = 0; k < K; k++) {
        const u0 = -1 + (2 * k) / K, u1 = -1 + (2 * (k + 1)) / K;
        const pt = (/** @type {number} */ hw, /** @type {number} */ y, /** @type {number} */ u) => /** @type {V3} */ ([p.x + nx * hw + tx * hw * u, y, p.z + nz * hw + tz * hw * u]);
        const h = hash01(id * 31 + i, k + nx * 3 + nz * 5, 401), h2 = hash01(i, id, 402);
        const body = i < cap ? tone(STONE, (h - 0.5) * 2.4 + (i % 2 ? -0.3 : 0.3)) : tone(CASING, (h - 0.5) * 0.8);
        const low = shade(body, i < cap ? 0.88 : 0.96), top = shade(body, 1.03 + 0.04 * h2);
        r.quad(pt(hwA, y0 + i * dy, u0), pt(hwA, y0 + i * dy, u1), pt(hwB, y0 + (i + 1) * dy, u1), pt(hwB, y0 + (i + 1) * dy, u0), low, low, top, top, [nx, 0.5, nz]);
      }
    }
    // drifted sand and fallen blocks at the foot
    const sand = tone(0xdfc795), s0 = (/** @type {number} */ u) => /** @type {V3} */ ([p.x + nx * hw0 + tx * hw0 * u, y0 + 0.5, p.z + nz * hw0 + tz * hw0 * u]);
    const s1 = (/** @type {number} */ u) => /** @type {V3} */ ([p.x + nx * (hw0 + 2.2 + hash01(u * 9, id, 403)) + tx * hw0 * u * 1.08, y0 + 0.02, p.z + nz * (hw0 + 2.2 + hash01(u * 9, id, 403)) + tz * hw0 * u * 1.08]);
    for (let k = 0; k < (lo ? 2 : 4); k++) {
      const a = -1 + (2 * k) / (lo ? 2 : 4), b = -1 + (2 * (k + 1)) / (lo ? 2 : 4), c = shade(sand, 0.96 + 0.06 * hash01(k, id, 404));
      r.quad(s0(a), s0(b), s1(b), s1(a), shade(c, 1.04), shade(c, 1.04), c, c, [nx, 1, nz]);
    }
    if (!lo) for (let k = 0; k < 3; k++) {
      const u = (hash01(k, id + nx, 405) - 0.5) * 1.6, d = hw0 + 0.7 + hash01(k, id, 406) * 1.4, s = 0.5 + 0.5 * hash01(k, id, 407);
      r.box(p.x + nx * d + tx * hw0 * u, y0 + s * 0.35, p.z + nz * d + tz * hw0 * u, s, s * 0.7, s * 1.2, tone(STONE, hash01(k, id, 408) - 0.5), '+x-x+y+z-z', { yaw: hash01(k, id, 409) * 3, ao: 0.15 });
    }
  }
}

/** A long rounded form lying along x: rings (x, ry, rz) with the lower edge on the ground, for the lion's body and its paws. */
function loft(/** @type {Raw} */ r, /** @type {number} */ ox, /** @type {number} */ oy, /** @type {number} */ oz, /** @type {number[][]} */ st, /** @type {number} */ segs, /** @type {V3} */ col, /** @type {number} */ j0) {
  const ring = (/** @type {number[]} */ s) => {
    /** @type {V3[]} */ const out = [];
    for (let q = 0; q <= segs; q++) { const th = -Math.PI / 6 + (q / segs) * (Math.PI * 4 / 3); out.push([ox + s[0], oy + s[1] * 0.5 + s[1] * Math.sin(th), oz + s[2] * Math.cos(th)]); }
    return out;
  };
  const rings = st.map(ring);
  for (let a = 0; a + 1 < rings.length; a++) {
    for (let q = 0; q < segs; q++) {
      const th = -Math.PI / 6 + ((q + 0.5) / segs) * (Math.PI * 4 / 3), c = tone(STONE, (hash01(a, q, 411) - 0.5) * 1.2 + j0), n = /** @type {V3} */ ([0.1, Math.sin(th), Math.cos(th)]);
      const lowc = shade(col, 0.9);
      r.quad(rings[a][q], rings[a][q + 1], rings[a + 1][q + 1], rings[a + 1][q], shade(c, 0.93), shade(c, 0.93), shade(c, 1.0), shade(c, 1.0), n);
      void lowc;
    }
  }
  const e = rings[0], m = e[Math.floor(segs / 2)];
  for (let q = 0; q < segs; q++) r.tri(e[q], e[q + 1], [m[0], oy + st[0][1] * 0.5, oz], col, col, col, [-1, 0, 0]);
  const f = rings[rings.length - 1], fm = /** @type {V3} */ ([f[0][0], oy + st[st.length - 1][1] * 0.5, oz]); // the front closed too (a chest, not a hollow)
  for (let q = 0; q < segs; q++) r.tri(f[q], f[q + 1], fm, col, col, col, [1, 0, 0]);
  const bot = shade(col, 0.8); // and the underside, flat on the rock
  for (let a = 0; a + 1 < rings.length; a++) r.quad(rings[a][0], rings[a + 1][0], rings[a + 1][segs], rings[a][segs], bot, bot, bot, bot, [0, -1, 0]);
}

/** The Sphinx at its place, facing east, as a lion lying on a rock. */
function sphinx(/** @type {Raw} */ r, /** @type {boolean} */ lo) {
  const S = P.SPHINX, y0 = P.SAND_RISE.y, x = S.x, z = S.z, stone = tone(STONE), rock = tone(ROCK);
  const segs = lo ? 4 : 6;
  r.box(x - 1, y0 + 0.3, z, 19, 0.6, 8.4, rock, '+x-x+y+z-z', { ao: 0.15 }); // the rock it rests on, in two lifts
  r.box(x + 1.5, y0 + 0.15, z + 0.4, 17, 0.3, 9.6, tone(ROCK, -0.7), '+x+z-z', { yaw: 0.04 });
  const py = y0 + 0.6; // the plinth's top
  loft(r, x, py, z, [[-9.5, 1.2, 1.9], [-8.2, 2.1, 2.5], [-4, 2.2, 2.6], [0, 2.1, 2.5], [2.4, 2.4, 2.2], [3.6, 2.6, 1.9], [4.9, 2.6, 2.3], [5.5, 2.4, 2.0], [6.0, 1.6, 1.4]], segs, stone, 0); // the body and its haunch
  for (const dz of [-1.5, 1.5]) loft(r, x, py, z + dz, [[2.0, 1.2, 0.9], [4.0, 1.1, 0.85], [6.4, 1.0, 0.8], [7.3, 0.7, 0.6]], lo ? 4 : 5, stone, 0.4); // the stretched forepaws
  // the neck and head: rings up the y axis
  const ring = (/** @type {number} */ y, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ dx = 0) => {
    /** @type {V3[]} */ const out = [];
    for (let q = 0; q <= (lo ? 6 : 8); q++) { const th = (q / (lo ? 6 : 8)) * Math.PI * 2; out.push([x + 3.7 + dx + Math.cos(th) * rx, py + y, z + Math.sin(th) * rz]); }
    return out;
  };
  // the neck and the headcloth (the nemes) in one: a wide cloth falling from the crown to the shoulders, the stone neck narrow inside it
  const rs = [ring(1.6, 1.6, 1.7, -0.2), ring(3.2, 1.9, 2.1, -0.2),ring(4.6, 1.3, 1.7), ring(5.8, 1.45, 2.05), ring(7.0, 1.4, 2.0), ring(7.9, 1.1, 1.55), ring(8.15, 0.5, 0.8)], nS = lo ? 6 : 8;
  for (let a = 0; a + 1 < rs.length; a++) for (let q = 0; q < nS; q++) {
    const th = ((q + 0.5) / nS) * Math.PI * 2, c = tone(a >= 1 ? 0xbf9a5c : STONE, (hash01(a, q, 412) - 0.5));
    r.quad(rs[a][q], rs[a][q + 1], rs[a + 1][q + 1], rs[a + 1][q], shade(c, 0.9), shade(c, 0.9), c, c, [Math.cos(th), 0.25, Math.sin(th)]);
  }
  const crown = tone(0xcdaa6c), cap = rs[rs.length - 1], foot = rs[0], fc = tone(STONE, -0.4);
  for (let q = 0; q < nS; q++) r.tri(foot[q], foot[q + 1], [x + 3.5, py + 1.6, z], fc, fc, fc, [0, -1, 0]); // the neck's foot, closed inside the body
  for (let q = 0; q < nS; q++) r.tri(cap[q], cap[q + 1], [x + 3.9, py + 8.2, z], crown, crown, crown, [0, 1, 0]);
  if (lo) return;
  // the face, lighter, on the east side of the head: brow, eyes, a broken nose, a mouth, and a worn beard
  r.box(x + 4.95, py + 6.3, z, 0.5, 2.1, 1.7, tone(0xdcc291), '+x+y-y+z-z');
  r.box(x + 5.25, py + 6.95, z, 0.3, 0.2, 1.9, tone(0xc3a468), '+x+y');
  for (const sd of [-1, 1]) r.box(x + 5.22, py + 6.65, z + sd * 0.5, 0.06, 0.2, 0.36, tone(0x6f5836), '+x');
  r.box(x + 5.42, py + 6.0, z, 0.5, 0.75, 0.42, tone(0xcdb07a), '+x+z-z+y'); // the nose, broken short
  r.box(x + 5.24, py + 5.35, z, 0.06, 0.12, 0.9, tone(0x7a6240), '+x'); // the mouth
  r.box(x + 5.0, py + 4.5, z, 0.5, 1.0, 0.7, tone(0xc3a468), '+x+z-z+y', { ao: 0.1 }); // the beard, worn
}

/**
 * The monuments as one merged mesh (no shadow). `tier`: 'high' | 'low'.
 * @param {{ tier: 'high' | 'low' | 'lite', material: THREE.Material }} o
 */
export function makeSunreedMonument(o) {
  const lo = o.tier === 'low', r = new Raw();
  P.PYRAMID_SHAPES.forEach((p, i) => pyramid(r, p, lo, i));
  sphinx(r, lo);
  const mesh = new THREE.Mesh(r.build(), o.material);
  mesh.name = 'sunreed:monuments';
  return { mesh, triangles: r.triangles };
}
