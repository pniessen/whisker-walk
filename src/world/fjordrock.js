// FJORD HARBOUR: ROCK AND BARK. The texture of what stands there, as ONE merged non-casting mesh (one draw call), no collider, no light, no words, no random draw (hash01 of the place):
//   the cliffs: pale and dark beds of the gneiss (flat bands, a hair proud of the face), a few jutting ledges, cracks, orange and grey lichen, dark moss low down and wet streaks under the ledges;
//   the same dressing on the niche's rock and Thread Fall's bluff; moss crowns on the shore's boulders; driftwood logs on the strand;
//   the houses and the boathouse: a stone plinth, pale corner boards, lap lines in the boards, sills, slate courses on the roofs, a damp stain at the foot; board-and-batten on the barn.
// Rock like this (grey gneiss and granite, orange Xanthoria and grey crustose lichen, Racomitrium moss where it stays wet, birch-pale driftwood) is what a Nordic fjord's walls really carry.
// Everything sits ON a drawn piece's own surface (a 3 to 8 cm lift for flat marks, up to 0.8 m for ledges, never below 2.4 m on the walkable edge), so no path, collider, perch or door moves.
// Part of the lazy stage (fjordstageb.js wraps the life slot with addRockBark); nothing here runs at start-up. Nothing moves, so reduced motion shows the same frame. LOW keeps every other piece, LITE (bare, rung 7 or more) none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './fjordharbourplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {number[]} V3 */
export const CAP = 2500; // the triangle ceiling for the whole mesh (HIGH)

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function rockBarkLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const h1 = (/** @type {number} */ i, /** @type {number} */ salt) => hash01(i * 1.618 + 0.31, salt * 0.713, 311 + salt);
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
const pick = (/** @type {readonly number[]} */ arr, /** @type {number} */ t) => arr[Math.min(arr.length - 1, Math.floor(t * arr.length))];

/** The pieces' accumulator: triangles with a colour each, wound to face the way `out` points. */
function createAcc() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const c = new THREE.Color();
  return {
    pos,
    col,
    tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {number} */ hex, /** @type {V3} */ out) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      if (n[0] * n[0] + n[1] * n[1] + n[2] * n[2] < 1e-12) return;
      const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0;
      pos.push(...a, ...(flip ? d : b), ...(flip ? b : d));
      c.setHex(hex);
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    },
    quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {V3} */ e, /** @type {number} */ hex, /** @type {V3} */ out) { this.tri(a, b, d, hex, out); this.tri(a, d, e, hex, out); },
    count: () => pos.length / 9,
  };
}

// ---- the rock faces ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** A drawn rock face: `map(u, v, w)` gives the world point u along the face, v up and w out from it (into the open air); `out` is the outward direction. */
function face(/** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {number} */ dir, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ y0, /** @type {number} */ y1, o = {}) {
  const map = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ w) => /** @type {V3} */ (axis === 'x' ? [at + dir * w, v, u] : [u, v, at + dir * w]);
  return { axis, at, dir, map, out: /** @type {V3} */ (axis === 'x' ? [dir, 0, 0] : [0, 0, dir]), u0, u1, y0, y1, ledgeY: y0 + 2.4, pscale: 1, skip: /** @type {number[][]} */ ([]), facetStep: 6, facetRows: 3, n: { beds: 10, ledges: 6, cracks: 5, lichen: 14, moss: 5, streaks: 6 }, salt: 1, ...o };
}
/** @typedef {ReturnType<typeof face>} Face */

const clear = (/** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ r) => !f.skip.some(([a, b]) => u + r > a && u - r < b);
const TONE = [0x636c7a, 0x5a6371, 0x6b707a, 0x555d6a, 0x666b72, 0x5d6672]; // the wall's own rock (0x6a7280, 0x565e6c) a few per cent either way: the eye reads beds and fracture planes, never patches
const LICHEN = [0xb87a2a, 0xa88a34, 0x9aa592, 0xb4b8ac, 0xc08a32, 0x8f9d86]; // rust-orange and ochre (Xanthoria and its cousins), grey-green and pale crust
const MOSS = [0x45583f, 0x516243, 0x3d5040]; // Racomitrium and its kin: muted olive, never a lawn green

/** An irregular flat blot (lichen, moss, a stain) lying `w` proud of the face at (u, v): a fan of `n` triangles, `r` wide and `r * asp` high. */
function blot(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ r, /** @type {number} */ asp, /** @type {number} */ w, /** @type {number} */ hex, /** @type {number} */ seed, n = 5) {
  const ring = Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2, q = 0.4 + 0.6 * h1(k, seed); return f.map(u + Math.cos(a) * r * q, Math.max(f.y0 + 0.02, v + Math.sin(a) * r * q * asp), w); });
  const mid = f.map(u, v, w + 0.012);
  for (let k = 0; k < n; k++) A.tri(mid, ring[k], ring[(k + 1) % n], hex, f.out);
}

/** Broad tones: big uneven patches of paler or darker rock, tilted a few degrees, a hair proud of the face (the eye reads them as the beds of the rock). Two triangles each. */
function tones(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {Face} */ f, /** @type {(i: number) => boolean} */ keep) {
  for (let i = 0; i < f.n.beds; i++) {
    if (!keep(i)) continue;
    const len = Math.min(lerp(5, 14, h1(i, f.salt + 1)), (f.u1 - f.u0) * 0.9), ua = lerp(f.u0, f.u1 - len, h1(i, f.salt + 2)), ub = ua + len;
    if (!clear(f, (ua + ub) / 2, len / 2)) continue;
    const hh = lerp(1.6, 5.5, h1(i, f.salt + 4)), v = lerp(f.y0 + 1, f.y1 - hh - 0.4, h1(i, f.salt + 3)), dip = (h1(i, f.salt + 5) - 0.5) * 0.12 * len, hex = pick(TONE, h1(i, f.salt + 6));
    A.quad(f.map(ua, v, 0.03), f.map(ub, v + dip, 0.03), f.map(ub - len * 0.12 * h1(i, f.salt + 7), v + dip + hh * 0.9, 0.03), f.map(ua + len * 0.1 * h1(i, f.salt + 8), v + hh, 0.03), hex, f.out);
  }
}

/** Leaning facets: big tilted planes of rock (one edge out of the face by up to a metre, the rest flush), in rows up the wall, so the light breaks across the cliff as it does across real fracture planes. Two triangles each. */
function facets(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {Face} */ f, /** @type {(i: number) => boolean} */ keep) {
  const cols = Math.floor((f.u1 - f.u0) / f.facetStep);
  let i = 0;
  for (let k = 0; k < cols; k++) {
    for (let j = 0; j < f.facetRows; j++, i++) {
      if (!keep(i)) continue;
      const wv = Math.min(lerp(3.4, f.facetStep - 0.6, h1(i, f.salt + 61)), (f.u1 - f.u0) * 0.95), u = f.u0 + (k + 0.5) * f.facetStep + (h1(i, f.salt + 62) - 0.5) * 1.2, ua = u - wv / 2, ub = u + wv / 2;
      if (!clear(f, u, wv / 2)) continue;
      const rowH = (f.y1 - f.ledgeY) / f.facetRows, hh = lerp(0.55, 0.95, h1(i, f.salt + 63)) * rowH, v0 = f.ledgeY + j * rowH + (h1(i, f.salt + 64) * 0.3) * rowH, v1 = Math.min(f.y1, v0 + hh);
      const p = lerp(0.35, 1.0, h1(i, f.salt + 65)) * f.pscale, mode = Math.floor(h1(i, f.salt + 66) * 4), q = [[1, 0, 0, 1], [0, 1, 1, 0], [1, 1, 0, 0], [0, 0, 1, 1]][mode];
      const jit = (/** @type {number} */ k) => (h1(i, f.salt + 70 + k) - 0.5) * wv * 0.4, hex = pick(TONE, h1(i, f.salt + 67)), pw = (/** @type {number} */ c) => 0.03 + p * q[c];
      const c0 = f.map(ua + jit(0), v0, pw(0)), c1 = f.map(ub + jit(1), Math.max(f.ledgeY, v0 + jit(2) * 0.5), pw(1)), c2 = f.map(ub + jit(3), v1, pw(2)), c3 = f.map(ua + jit(4), v1 + jit(5) * 0.5, pw(3));
      if (h1(i, f.salt + 68) < 0.6) { A.tri(c0, f.map(ub + jit(1), v0 + hh * (0.15 + 0.4 * h1(i, f.salt + 69)), pw(1)), f.map(u + (h1(i, f.salt + 77) - 0.5) * wv * 1.1, v0 + hh * (0.5 + 0.4 * h1(i, f.salt + 78)), pw(2)), hex, f.out); continue; } // a single angular slab
      A.tri(c0, c1, c2, hex, f.out); A.tri(c0, c2, c3, hex, f.out);
    }
  }
}

/** A chunk of rock standing out of the face: its back in the rock, its front a smaller rectangle (`t` in from each side), the top paler, the belly darker. Ten triangles. */
function chunk(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {Face} */ f, /** @type {number} */ ua, /** @type {number} */ ub, /** @type {number} */ va, /** @type {number} */ vb, /** @type {number} */ p, /** @type {number} */ t, /** @type {number} */ hex) {
  const c = new THREE.Color(hex), shade = (/** @type {number} */ k) => c.clone().multiplyScalar(k).getHex();
  const b0 = f.map(ua, va, -0.12), b1 = f.map(ub, va, -0.12), b2 = f.map(ub, vb, -0.12), b3 = f.map(ua, vb, -0.12);
  const f0 = f.map(ua + t, va + t * 0.6, p), f1 = f.map(ub - t, va + t * 0.6, p), f2 = f.map(ub - t * 1.4, vb - t * 0.7, p), f3 = f.map(ua + t * 0.8, vb - t * 0.5, p);
  const mid = f.map((ua + ub) / 2, (va + vb) / 2, p * 0.4), away = (/** @type {V3} */ a, /** @type {V3} */ b) => [(a[0] + b[0]) / 2 - mid[0], (a[1] + b[1]) / 2 - mid[1], (a[2] + b[2]) / 2 - mid[2]];
  A.quad(f0, f1, f2, f3, hex, f.out);
  A.quad(b3, b2, f2, f3, shade(1.22), away(b3, f2)); // top
  A.quad(b0, b1, f1, f0, shade(0.6), away(b0, f1)); // belly
  A.quad(b0, b3, f3, f0, shade(0.82), away(b0, f3));
  A.quad(b1, b2, f2, f1, shade(0.88), away(b1, f2));
}

/** The chunks: wide ledges (even numbers) and tall buttresses (odd). */
function ledges(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {Face} */ f, /** @type {(i: number) => boolean} */ keep) {
  for (let i = 0; i < f.n.ledges; i++) {
    if (!keep(i)) continue;
    const tall = i % 2 === 1, len = Math.min(tall ? lerp(1.8, 3.4, h1(i, f.salt + 11)) : lerp(3, 6.5, h1(i, f.salt + 11)), (f.u1 - f.u0) - 1.2), ua = lerp(f.u0 + 0.5, f.u1 - len - 0.5, h1(i, f.salt + 12)), um = ua + len / 2;
    const hh = tall ? lerp(3, 6, h1(i, f.salt + 14)) : lerp(0.7, 1.3, h1(i, f.salt + 14)), v = lerp(f.ledgeY, Math.max(f.ledgeY, f.y1 - hh - 0.5), h1(i, f.salt + 13)), p = lerp(0.45, 1.0, h1(i, f.salt + 15)) * f.pscale;
    if (!clear(f, um, len / 2 + 0.3)) continue;
    chunk(A, f, ua, ua + len, v, v + hh, p, Math.min(0.5, len * 0.14), pick(TONE, h1(i, f.salt + 16)));
  }
}

/** The cracks (a dark zig-zag seam from a bed down), the lichen blots (orange, yellow, grey crust, more of them nearer the ground where the spray reaches) and the moss low down. */
function marks(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {Face} */ f, /** @type {(i: number) => boolean} */ keep) {
  for (let i = 0; i < f.n.cracks; i++) {
    if (!keep(i)) continue;
    let u = lerp(f.u0 + 1, f.u1 - 1, h1(i, f.salt + 21)), v = lerp(f.y0 + 6, f.y1 - 0.5, h1(i, f.salt + 22));
    if (!clear(f, u, 1.5)) continue;
    const L = lerp(4, 9, h1(i, f.salt + 23));
    for (let k = 0; k < 3; k++) {
      const nu = u + (h1(i * 5 + k, f.salt + 24) - 0.5) * 1.4, nv = Math.max(f.y0, v - L / 3);
      A.quad(f.map(u - 0.1, v, 0.045), f.map(u + 0.1, v, 0.045), f.map(nu + 0.04, nv, 0.045), f.map(nu - 0.04, nv, 0.045), 0x2a2f38, f.out);
      u = nu; v = nv;
    }
  }
  for (let i = 0; i < f.n.lichen; i++) {
    if (!keep(i)) continue;
    const u = lerp(f.u0 + 0.5, f.u1 - 0.5, h1(i, f.salt + 31)), low = h1(i, f.salt + 32) ** 1.7, v = lerp(f.y0 + 1.5, f.y1 - 1, low);
    const r = lerp(0.2, 0.6, h1(i, f.salt + 33)) * (low < 0.5 ? 1.2 : 0.9);
    if (clear(f, u, r)) blot(A, f, u, v, r, lerp(0.55, 0.9, h1(i, f.salt + 34)), 0.05, pick(LICHEN, h1(i, f.salt + 35)), i, 6);
  }
  for (let i = 0; i < f.n.moss; i++) {
    if (!keep(i)) continue;
    const u = lerp(f.u0 + 0.5, f.u1 - 0.5, h1(i, f.salt + 41)), v = lerp(f.y0 + 0.4, f.y0 + 5, h1(i, f.salt + 42) ** 1.4), r = lerp(0.6, 1.5, h1(i, f.salt + 43));
    if (clear(f, u, r)) blot(A, f, u, v, r, lerp(0.5, 0.8, h1(i, f.salt + 44)), 0.055, pick(MOSS, h1(i, f.salt + 45)), i + 9, 7);
  }
}

/** The rock faces dressed: the two long walls, the head's wall beside the Great Fall, the niche's rock, and Thread Fall's bluff. */
function drawFaces(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {(i: number) => boolean} */ keep) {
  const B = P.FJORDHARBOUR_BOUNDS, N = P.NICHE, K = P.BLUFF;
  const wall = { beds: 12, ledges: 8, cracks: 7, lichen: 30, moss: 5, streaks: 0 }, none = { beds: 0, ledges: 0, cracks: 0, lichen: 0, moss: 0, streaks: 0 };
  /** @type {Face[]} */ const faces = [
    face('x', -B.maxX, 1, B.minZ - 0.5, B.maxZ - 0.2, 0, 17, { salt: 100, n: wall }),
    face('x', B.maxX, -1, B.minZ - 0.5, B.maxZ - 0.2, 0, 17, { salt: 200, n: wall, }),
    face('z', B.minZ - 0.3, 1, -34, 34, 0, 17, { salt: 300, skip: [[-14, 14]], n: { beds: 5, ledges: 4, cracks: 3, lichen: 10, moss: 3, streaks: 0 } }),
    face('z', N.maxZ + 0.8, 1, -23.8, -15.7, 0, 13, { salt: 400, n: { ...none, beds: 3, cracks: 2, lichen: 8, moss: 2 }, pscale: 0.3, facetStep: 4, facetRows: 3 }),
    face('x', N.backX, 1, N.minZ + 0.6, N.maxZ - 0.6, 5.2, 13, { salt: 500, ledgeY: 7, n: { ...none, beds: 2, cracks: 2, lichen: 6, moss: 2 }, pscale: 0.3, facetStep: 4, facetRows: 2 }),
    face('x', K.faceX + 0.1, -1, K.minZ + 0.2, K.maxZ - 0.2, 0, 15, { salt: 600, skip: [[P.THREAD_FALL.z - 1.1, P.THREAD_FALL.z + 1.1]], pscale: 0.3, n: { ...none, beds: 2, cracks: 2, lichen: 5, moss: 2 }, facetStep: 4, facetRows: 2 }),
    face('z', K.maxZ + 0.0, 1, K.faceX + 0.1 + 0.15, K.faceX + 3.3 + 0.1 - 0.15, 0, 15, { salt: 700, pscale: 0.35, n: { ...none, beds: 2, cracks: 3, lichen: 9, moss: 1 }, facetStep: 3, facetRows: 3 }),
  ];
  for (const f of faces) { facets(A, f, keep); tones(A, f, keep); ledges(A, f, keep); marks(A, f, keep); }
}

// ---- the buildings ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const PAINT = /** @type {Record<string, number>} */ ({ ochre: 0xd6a54a, paleblue: 0x8fb0d4, barnred: 0xa94a3c, palegreen: 0x9cc08a });
const darker = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();
const box = (/** @type {ReturnType<typeof createAcc>} */ A, /** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ z1, /** @type {number} */ hex, /** @type {number} */ hexTop = hex) => {
  const P8 = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
  const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const q = (/** @type {number[]} */ ids, /** @type {number} */ hex2) => A.quad(P8[ids[0]], P8[ids[1]], P8[ids[2]], P8[ids[3]], hex2, [(P8[ids[0]][0] + P8[ids[2]][0]) / 2 - c[0], (P8[ids[0]][1] + P8[ids[2]][1]) / 2 - c[1], (P8[ids[0]][2] + P8[ids[2]][2]) / 2 - c[2]]);
  q([4, 5, 6, 7], hexTop); q([0, 1, 5, 4], hex); q([1, 2, 6, 5], hex); q([2, 3, 7, 6], hex); q([3, 0, 4, 7], hex);
};

/** One roof's slate courses: lighter and darker bands, each a four-sided frustum a hair outside the pyramid roof (the roof is a cone of 4 sides, corner radius r0, base y 3.0, apex y 5.2). */
function roofCourses(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r0, /** @type {number} */ sz, /** @type {number} */ seed) {
  const apex = 5.2, base = 3.0, at = (/** @type {number} */ y) => r0 * ((apex - y) / (apex - base)) * 1.035 + 0.04;
  const ys = [3.12, 3.62, 4.12, 4.6], cols = [0x4f5868, 0x2c313b, 0x565f70, 0x353b47];
  ys.forEach((y1, k) => {
    const y2 = y1 + 0.26, g = new THREE.CylinderGeometry(at(y2), at(y1), y2 - y1, 4, 1, true);
    g.scale(1, 1, sz); g.rotateY(Math.PI / 4); g.translate(x, (y1 + y2) / 2, z);
    const ni = g.toNonIndexed(), p = ni.attributes.position;
    for (let t = 0; t < p.count; t += 3) A.tri([p.getX(t), p.getY(t), p.getZ(t)], [p.getX(t + 1), p.getY(t + 1), p.getZ(t + 1)], [p.getX(t + 2), p.getY(t + 2), p.getZ(t + 2)], cols[(k + seed) % 4], [(p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3 - x, 0.5, (p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2)) / 3 - z]);
    g.dispose(); ni.dispose();
  });
}

/** The painted houses: plinth, corner boards, lap lines, sills, a damp stain at the foot, the slate courses. Windows face north and south (z). */
function drawHouses(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {(i: number) => boolean} */ keep) {
  P.HOUSES.forEach((h, i) => {
    if (!keep(i)) return;
    const body = PAINT[h.colour] ?? 0xd6c8a8, hw = h.w / 2, line = darker(body, 0.66), trim = 0xe3d8bd, foot = 0x75746d;
    box(A, h.x - hw - 0.09, 0, h.z - hw - 0.09, h.x + hw + 0.09, 0.5, h.z + hw + 0.09, foot, 0x8b8a82); // the stone plinth
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(A, h.x + sx * hw - 0.09 + (sx > 0 ? 0.05 : -0.05), 0.5, h.z + sz * hw - 0.09 + (sz > 0 ? 0.05 : -0.05), h.x + sx * hw + 0.09 + (sx > 0 ? 0.05 : -0.05), 3.0, h.z + sz * hw + 0.09 + (sz > 0 ? 0.05 : -0.05), trim);
    for (const s of [-1, 1]) { // the two long faces (north and south): lap lines, with the window sills
      const zf = h.z + s * (hw + 0.03);
      for (let k = 0; k < 5; k++) { const y = 0.9 + k * 0.45; A.quad([h.x - hw + 0.1, y, zf], [h.x + hw - 0.1, y, zf], [h.x + hw - 0.1, y + 0.06, zf], [h.x - hw + 0.1, y + 0.06, zf], line, [0, 0, s]); }
      for (const dx of [-0.25, 0.25]) box(A, h.x + dx * h.w - 0.5, 1.22, zf - 0.02, h.x + dx * h.w + 0.5, 1.3, zf + s * 0.12 - 0.02 + (s < 0 ? -0.0 : 0), trim);
      A.quad([h.x - hw + 0.1, 0.5, zf], [h.x + hw - 0.1, 0.5, zf], [h.x + hw - 0.1, 0.95, zf + 0.0], [h.x - hw + 0.1, 0.85, zf], darker(body, 0.55), [0, 0, s]); // the damp stain at the foot
    }
    roofCourses(A, h.x, h.z, h.w * 0.78, 1, i);
  });
}

/** The boathouse: board and batten (dark battens over a weathered red), the plinth, pale corners, the slate courses; the door's east face and its opening are left alone. */
function drawBoathouse(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {(i: number) => boolean} */ keep) {
  if (!keep(0)) return;
  const B = P.BOATHOUSE, hw = B.w / 2, hd = B.d / 2, bat = 0x5a362c, trim = 0xcfc4a8;
  box(A, B.x - hw - 0.09, 0, B.z - hd - 0.09, B.x + hw + 0.09, 0.45, B.z + hd + 0.09, 0x75746d, 0x8b8a82);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(A, B.x + sx * hw - 0.08 + sx * 0.04, 0.45, B.z + sz * hd - 0.08 + sz * 0.04, B.x + sx * hw + 0.08 + sx * 0.04, 3.0, B.z + sz * hd + 0.08 + sz * 0.04, trim);
  for (const s of [-1, 1]) {
    const zf = B.z + s * (hd + 0.03);
    for (let x = B.x - hw + 0.5; x < B.x + hw - 0.3; x += 0.75) A.quad([x, 0.45, zf], [x + 0.1, 0.45, zf], [x + 0.1, 3.0, zf], [x, 3.0, zf], bat, [0, 0, s]);
    A.quad([B.x - hw + 0.1, 0.45, zf], [B.x + hw - 0.1, 0.45, zf], [B.x + hw - 0.1, 0.95, zf], [B.x - hw + 0.1, 0.8, zf], 0x4e2c26, [0, 0, s]);
  }
  roofCourses(A, B.x, B.z, B.w * 0.72, (B.d / B.w) * 1.15, 1);
}

// ---- the shore: moss crowns on the boulders, driftwood on the strand ----------------------------------------------------------------------------------------------------------------
/** Where the moss crowns sit: the drawn shore boulders (fjordstageb.js draws every other rock of the chain, not under the jetty), a third of them. */
export function mossRocks() {
  return P.shoreChain().flatMap((c, i) => (i % 2 || (Math.abs(c.x) < 2.6 && c.z > 40) || h1(i, 7) > 0.4 ? [] : [{ x: c.x, z: c.z, i }]));
}
/** The driftwood: where each log lies (centre, yaw, length, radius), on the dry strand, clear of the paths, the water, every collider and every drawn piece. Seeded, a fixed count. */
export function driftwoodPlan() {
  const cols = P.fjordHarbourColliders();
  /** @type {{ x: number, z: number, yaw: number, len: number, r: number }[]} */ const out = [];
  for (let t = 0; t < 600 && out.length < 6; t++) {
    const side = h1(t, 51) < 0.5 ? -1 : 1, z = lerp(-60, 36, h1(t, 52)), x = side * (P.halfWidth(z) + lerp(1.8, 4.5, h1(t, 53))), len = lerp(1.6, 3.0, h1(t, 54)), r = lerp(0.12, 0.2, h1(t, 55)), yaw = h1(t, 56) * Math.PI;
    const reach = len / 2 + 0.4;
    if (Math.abs(x) > 32 || P.pathGap(x, z) < reach || P.inWater(x, z)) continue;
    if (cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + reach)) continue;
    if (P.zoneAt(x, z) === 'cove' || (x > 7 && x < 28 && z > -47 && z < -30) || (x > -24 && x < -13 && z > -31 && z < -17) || (x > 19 && x < 32 && z > 9 && z < 25)) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 6)) continue;
    out.push({ x, z, yaw, len, r });
  }
  return out;
}

function drawShore(/** @type {ReturnType<typeof createAcc>} */ A, /** @type {(i: number) => boolean} */ keep) {
  mossRocks().forEach((c, k) => {
    if (!keep(k)) return;
    const hex = pick([...MOSS, ...MOSS, 0x9aa592, 0xb87a2a], h1(c.i, 61)), n = 4, ring = Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2 + c.i, q = 0.42 + 0.16 * h1(j, c.i); return [c.x + Math.cos(a) * q, 0.3, c.z + Math.sin(a) * q * 0.9]; });
    for (let j = 0; j < n; j++) A.tri([c.x, 0.49, c.z], ring[j], ring[(j + 1) % n], hex, [ring[j][0] - c.x, 0.6, ring[j][2] - c.z]);
  });
  driftwoodPlan().forEach((d, k) => {
    if (!keep(k)) return;
    const g = new THREE.CylinderGeometry(d.r * 0.9, d.r, d.len, 6, 1, false);
    g.rotateZ(Math.PI / 2); g.rotateY(d.yaw); g.translate(d.x, d.r * 0.85, d.z);
    const ni = g.toNonIndexed(), p = ni.attributes.position;
    for (let t = 0; t < p.count; t += 3) {
      const a = [p.getX(t), p.getY(t), p.getZ(t)], b = [p.getX(t + 1), p.getY(t + 1), p.getZ(t + 1)], e = [p.getX(t + 2), p.getY(t + 2), p.getZ(t + 2)];
      const ex = Math.abs((a[0] + b[0] + e[0]) / 3 - d.x) > d.len * 0.32 || Math.abs((a[2] + b[2] + e[2]) / 3 - d.z) > d.len * 0.32;
      A.tri(a, b, e, ex ? 0xd8cdb4 : t % 6 ? 0x8d8070 : 0x6e6256, [(a[0] + b[0] + e[0]) / 3 - d.x, (a[1] + b[1] + e[1]) / 3 - d.r, (a[2] + b[2] + e[2]) / 3 - d.z]);
    }
    g.dispose(); ni.dispose();
  });
}

/** Everything as one merged geometry (position, normal, uv, colour). `level` 'high' every piece, 'low' every other piece, 'lite' none. */
/** The triangle counts of the last geometry made, by group (a test and the picture sheet read it). */
export const counts = { faces: 0, buildings: 0, shore: 0 };
export function rockBarkGeometry(level = 'high') {
  const A = createAcc(), geo = new THREE.BufferGeometry();
  if (level === 'lite') return geo;
  const keep = (/** @type {number} */ i) => level !== 'low' || i % 2 === 0;
  drawFaces(A, keep); counts.faces = A.count();
  drawHouses(A, keep); drawBoathouse(A, keep); counts.buildings = A.count() - counts.faces;
  drawShore(A, keep); counts.shore = A.count() - counts.faces - counts.buildings;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((A.pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  return geo;
}

/** Draws the place's mesh (every piece, HIGH) into the scene: the stage's draw calls it, so the scene's shape is fixed before any life exists. */
export function drawRockBark(/** @type {THREE.Scene} */ scene) {
  const mesh = new THREE.Mesh(rockBarkGeometry('high'), litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 }));
  mesh.name = 'fjord:rockbark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  return mesh;
}

/** Settles the mesh to the tier the life is made for (the life slot calls it with the same context): LOW swaps in the half set, LITE takes the mesh out. Returns the life unchanged. */
/** @template T @param {T} life @param {{ scene?: THREE.Scene, tier?: Tier } | undefined} ctx @returns {T} */
export function settleRockBark(life, ctx) {
  const level = rockBarkLevel(ctx?.tier), mesh = /** @type {THREE.Mesh | undefined} */ (ctx?.scene?.getObjectByName('fjord:rockbark'));
  if (!mesh || level === 'high') return life;
  if (level === 'lite') {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    /** @type {THREE.Material} */ (mesh.material).dispose();
  } else {
    mesh.geometry.dispose();
    mesh.geometry = rockBarkGeometry('low');
  }
  return life;
}
