// Marrakech Souk beauty pass: the GROUND. Loaded with the lazy stage (soukstageb.js), never at start-up.
// WHY THESE: an old-town lane in a dry warm country is paved in laid courses of flat limestone and sandstone flags, worn pale and smooth down the middle where feet go and darker and dusty at the wall feet, with a little
// blown sand banked against the walls, a few chips of fallen plaster and stone in the corners, and, in a courtyard with potted orange trees, the leaves the trees drop. That is all this makes (no plants that need water, nothing sacred, no
// word, no brand): the lane's flags in courses that follow the sun-and-shade bands, the courtyard's square flags, the side alley's flags, sand drifts, stone chips and orange leaves.
// ONE merged vertex-coloured mesh (one draw call), no collider, no light, no motion (so reduced motion is the same still frame), no random number (hash01 of the piece's own place). Flat-faced "pillow" flags: each is four
// triangles, its corners darker and a hair lower than its middle, so the joint between two flags reads dark without a second layer. LOW builds about half (wider flags, fewer chips); LITE builds nothing.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as P from './soukplan.js';

/** The rung a tier asks for: 'high', 'low' or 'lite' (no shadows at all). A tier may be the name or the walk's tier object.
 * @param {unknown} tier */
export function groundRung(tier) {
  if (typeof tier === 'string') return tier === 'lite' || tier === 'low' ? tier : 'high';
  const t = /** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ (tier);
  if (!t) return 'high';
  if (t.shadows === false || t.name === 'lite') return 'lite';
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 'low' : 'high';
}

const BED_Y = 0.0485, TOP_Y = 0.052; // just over the lane's painted bands (0.046), so nothing flickers
const STONE = [0xd8c9aa, 0xd0c0a0, 0xcab99c, 0xc6bca6, 0xd3c2a0, 0xc8b490]; // limestone, a little honey sandstone, rosy and grey flags: close in tone, so the lane reads as one pavement
const BED = 0x6e5b44; // the dark joint bed under the flags
const DUST = [0xb59a6c, 0xa88f64]; // wind-blown dust, darker where it lies thick at the wall foot // blown sand
const CHIP = [0x9c8c74, 0xb0a088, 0x8d8068, 0xa8967a]; // fallen plaster and stone: darker than the flags, so a chip reads as a lump, not a scrap of paper
const LEAF = [0x5f7f3a, 0x7a8f3c, 0x8a7a3a, 0x9a7a3c];

const _c = new THREE.Color();
/** @param {number} hex @param {number} k @param {number[]} out @param {number} [tint] warm (+) or cool (-) */
function rgbOf(hex, k, out, tint = 0) { _c.setHex(hex); out[0] = Math.min(1, _c.r * k * (1 + tint)); out[1] = Math.min(1, _c.g * k); out[2] = Math.min(1, _c.b * k * (1 - tint)); return out; }

/** The geometry being gathered: flat triangles with a colour at each corner. */
function sink() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const n = [0, 0, 0];
  /** @type {number[][]} */ const rects = [];
  return {
    pos, col, rects,
    /** One triangle, wound so its face looks up (`up`) or away from `from`.
     * @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} ca @param {number[]} cb @param {number[]} cc @param {number[] | null} [from] */
    tri(a, b, c, ca, cb, cc, from = null) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      n[0] = uy * vz - uz * vy; n[1] = uz * vx - ux * vz; n[2] = ux * vy - uy * vx;
      const facing = from ? n[0] * (a[0] - from[0]) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2]) : n[1];
      const [q, r, cq, cr] = facing >= 0 ? [b, c, cb, cc] : [c, b, cc, cb];
      pos.push(a[0], a[1], a[2], q[0], q[1], q[2], r[0], r[1], r[2]);
      col.push(ca[0], ca[1], ca[2], cq[0], cq[1], cq[2], cr[0], cr[1], cr[2]);
    },
  };
}

/** A slow tint across the place, a bilinear blend of a hash on a 4 m grid: -1..1. Sun-bleached here, damp and dark there, so no two stretches of paving match.
 * @param {number} x @param {number} z */
function macro(x, z) {
  const gx = Math.floor(x / 4), gz = Math.floor(z / 4), fx = x / 4 - gx, fz = z / 4 - gz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const v = (/** @type {number} */ i, /** @type {number} */ j) => hash01(gx + i, gz + j, 7) * 2 - 1;
  return (v(0, 0) * (1 - sx) + v(1, 0) * sx) * (1 - sz) + (v(0, 1) * (1 - sx) + v(1, 1) * sx) * sz;
}

/** One flag from (x0, z0) to (x1, z1): four triangles, the middle a hair higher and lighter than the corners, each corner its own small tone and height (a worn, uneven slab).
 * @param {ReturnType<typeof sink>} s @param {number} x0 @param {number} x1 @param {number} z0 @param {number} z1 @param {number} hex @param {number} k brightness @param {number} tint @param {number} salt */
function flag(s, x0, x1, z0, z1, hex, k, tint, salt) {
  const h = (/** @type {number} */ i) => TOP_Y + hash01(x0 + i, z0, salt) * 0.005;
  const lift = hash01(x0, z1, salt + 3) < 0.07 ? 0.003 : 0; // the odd flag has settled a little: one edge lower (never below the joint bed)
  const A = [x0, h(1) - lift, z0], B = [x1, h(2), z0], C = [x1, h(3), z1], D = [x0, h(4) - lift, z1];
  const M = [(x0 + x1) / 2, TOP_Y + 0.007 + hash01(x1, z0, salt + 5) * 0.004, (z0 + z1) / 2];
  const m = macro((x0 + x1) / 2, (z0 + z1) / 2), kk = k * (1 + m * 0.07), tt = tint + m * 0.03;
  const ec = (/** @type {number} */ i) => rgbOf(hex, kk * (0.74 + hash01(x0, z0 + i, salt + 8) * 0.12), [0, 0, 0], tt);
  const mid = rgbOf(hex, kk * (1 + hash01(x1, z1, salt + 9) * 0.07), [0, 0, 0], tt);
  const [ca, cb, cc, cd] = [ec(1), ec(2), ec(3), ec(4)];
  s.tri(A, B, M, ca, cb, mid); s.tri(B, C, M, cb, cc, mid); s.tri(C, D, M, cc, cd, mid); s.tri(D, A, M, cd, ca, mid);
}

/** The lane: courses 0.95 m apart, a sunny course (the painted band) and a shaded one, flags of random length in each; the middle worn pale, the wall feet dark and dusty.
 * @param {ReturnType<typeof sink>} s @param {number} cut how long a flag is, in metres, at its shortest */
function lane(s, cut) {
  const W = 3.18, zTop = 25.75, zEnd = -8;
  for (let k = 0; k < 40; k++) {
    for (let half = 0; half < 2; half++) {
      const sunny = half === 0;
      const zA = sunny ? 26 - k * 0.95 + 0.0185 : 26 - (k + 1) * 0.95 + 0.0185, zB = sunny ? 26 - k * 0.95 - 0.4185 : 26 - k * 0.95 - 0.4185;
      const z0 = Math.max(Math.min(zA, zB) + 0.02, zEnd), z1 = Math.min(Math.max(zA, zB) - 0.02, zTop);
      if (z1 - z0 < 0.1) continue;
      let x = -W, i = 0;
      while (x < W - 0.05) {
        let len = cut + hash01(k * 2 + half, i, 11) * cut * 0.9;
        if (W - (x + len) < cut * 0.7) len = W - x;
        const x0 = x + 0.02, x1 = Math.min(x + len, W) - 0.02, xc = (x0 + x1) / 2;
        const r = hash01(k, i + half * 9, 21);
        const worn = Math.abs(xc) < 1.3 ? 1.07 : Math.abs(xc) > 2.5 ? 0.88 : 1; // pale and smooth where feet go, dusty at the wall feet
        const stain = r < 0.09 ? 0.86 : r > 0.93 ? 1.07 : 1;
        const light = sunny ? 1.06 : 0.8;
        flag(s, x0, x1, z0, z1, STONE[Math.floor(hash01(k, i, 31 + half) * STONE.length)], light * worn * stain * (0.95 + hash01(i, k, 41) * 0.1), sunny ? 0.03 : -0.04, 51 + half);
        x += len; i++;
      }
    }
  }
}

const INLAY = 5.5; // the fountain's tiled floor and star tiles reach 5.3 m: paving starts past it
/** Square flags over a rectangle. Round the fountain's inlay a flag that straddles the edge is cut into quarters, so the paving closes up to the inlay with only a joint between.
 * @param {ReturnType<typeof sink>} s @param {number} x0 @param {number} x1 @param {number} z0 @param {number} z1 @param {number} cell @param {number} salt @param {boolean} [skipRing] */
function squares(s, x0, x1, z0, z1, cell, salt, skipRing = false) {
  const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, F = P.FOUNTAIN;
  const put = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d) => {
    const xc = (a + b) / 2, zc = (c + d) / 2, r = hash01(xc, zc, salt), rf = Math.hypot(xc - F.x, zc - F.z), damp = rf < 8 ? 0.93 : 1; // the paving near the basin is a little damp-dark
    const trodden = P.pathGap(xc, zc) < 0 ? 1.05 : 1; // the courtyard's walk is paler: it is where feet go
    flag(s, a, b, c, d, STONE[Math.floor(hash01(zc, xc, salt + 1) * STONE.length)], damp * trodden * (r < 0.08 ? 0.86 : r > 0.93 ? 1.07 : 1) * (0.95 + hash01(xc, zc, salt + 2) * 0.1), 0.01, salt + 3);
  };
  const corners = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d) => [Math.hypot(a - F.x, c - F.z), Math.hypot(b - F.x, c - F.z), Math.hypot(a - F.x, d - F.z), Math.hypot(b - F.x, d - F.z)];
  for (let j = 0; j < nz; j++) {
    /** @type {number[] | null} */ let run = null;
    for (let i = 0; i < nx; i++) {
      const a = x0 + i * dx + 0.02, b = x0 + (i + 1) * dx - 0.02, c = z0 + j * dz + 0.02, d = z0 + (j + 1) * dz - 0.02;
      const dd = skipRing ? corners(a, b, c, d) : null, near = dd ? Math.min(...dd) : 99;
      if (near >= INLAY) { if (run) run[1] = b + 0.02; else run = [a - 0.02, b + 0.02, c - 0.02, d + 0.02]; put(a, b, c, d); continue; }
      if (run) s.rects.push(run);
      run = null;
      if (!dd || Math.max(...dd) < INLAY) continue; // wholly on the inlay: left as it is
      const mx = (a + b) / 2, mz = (c + d) / 2; // straddling: four quarters, each kept if clear of the inlay
      for (const [qa, qb, qc, qd] of [[a, mx - 0.02, c, mz - 0.02], [mx + 0.02, b, c, mz - 0.02], [a, mx - 0.02, mz + 0.02, d], [mx + 0.02, b, mz + 0.02, d]]) {
        if (Math.min(...corners(qa, qb, qc, qd)) < INLAY) continue;
        s.rects.push([qa - 0.02, qb + 0.02, qc - 0.02, qd + 0.02]);
        put(qa, qb, qc, qd);
      }
    }
    if (run) s.rects.push(run);
  }
}

/** Dust lying against a wall: a flat tongue from the wall's foot (p0 to p1) out along (dx, dz) by `wide` metres, dark at the wall and fading to the flags' own tone at its edge (nothing tall to see edge-on).
 * @param {ReturnType<typeof sink>} s @param {number[]} p0 @param {number[]} p1 @param {number} dx @param {number} dz @param {number} wide @param {number} salt */
function drift(s, p0, p1, dx, dz, wide, salt) {
  const near = rgbOf(DUST[Math.floor(hash01(p0[0], p0[1], salt) * DUST.length)], 1, [0, 0, 0]), far = rgbOf(STONE[1], 0.95, [0, 0, 0]);
  const y = TOP_Y + 0.009, yf = TOP_Y + 0.004, j = (hash01(p1[0], p1[1], salt + 2) - 0.5) * 0.4;
  const A = [p0[0], y, p0[1]], B = [p1[0], y, p1[1]];
  const C = [p1[0] + dx * wide * (1 + j), yf, p1[1] + dz * wide * (1 + j)], D = [p0[0] + dx * wide * 0.8, yf, p0[1] + dz * wide * 0.8];
  const M = [(A[0] + B[0]) / 2 + dx * wide * 0.25, y + 0.003, (A[2] + B[2]) / 2 + dz * wide * 0.25]; // a soft mound in the middle of the heap
  const mid = rgbOf(DUST[0], 1.08, [0, 0, 0]);
  s.tri(A, B, M, near, near, mid); s.tri(B, C, M, near, far, mid); s.tri(C, D, M, far, far, mid); s.tri(D, A, M, far, near, mid);
}

/** A chip of stone or plaster: an eight-sided lump (an octahedron), squashed and turned.
 * @param {ReturnType<typeof sink>} s @param {number} x @param {number} z @param {number} r @param {number} salt */
function chip(s, x, z, r, salt) {
  const hex = CHIP[Math.floor(hash01(x, z, salt) * CHIP.length)], top = rgbOf(hex, 1.05, [0, 0, 0]), side = rgbOf(hex, 0.72, [0, 0, 0]);
  const a = hash01(z, x, salt + 1) * 6.283, ca = Math.cos(a), sa = Math.sin(a), ry = Math.min(0.045, r * (0.5 + hash01(x, x + z, salt + 2) * 0.3)), rx = r * (1 + hash01(z, z + x, salt + 3) * 0.3), rz = r * 0.8;
  const ring = [];
  for (let i = 0; i < 6; i++) { const t = (i / 6) * 6.283, u = Math.cos(t) * rx * (0.85 + hash01(x, i, salt + 6) * 0.3), v = Math.sin(t) * rz * (0.85 + hash01(z, i, salt + 7) * 0.3); ring.push([x + u * ca - v * sa, TOP_Y + 0.002, z + u * sa + v * ca]); }
  const T = [x, TOP_Y + ry, z], cen = [x, TOP_Y + ry * 0.3, z];
  for (let i = 0; i < 6; i++) s.tri(T, ring[i], ring[(i + 1) % 6], top, side, side, cen);
}

/** A fallen orange leaf: a pointed oval lying nearly flat. `hex` its colour.
 * @param {ReturnType<typeof sink>} s @param {number} x @param {number} z @param {number} salt */
function leaf(s, x, z, salt) {
  const a = hash01(x, z, salt) * 6.283, ca = Math.cos(a), sa = Math.sin(a), len = 0.12 + hash01(z, x, salt + 1) * 0.05, wid = len * 0.45;
  const hex = LEAF[Math.floor(hash01(x + 1, z, salt + 2) * LEAF.length)], y = TOP_Y + 0.012, lift = 0.02 + hash01(x, z, salt + 4) * 0.02;
  const tip = [x + ca * len, y, z + sa * len], tail = [x - ca * len, y, z - sa * len];
  const l = [x - sa * wid, y + lift, z + ca * wid], r = [x + sa * wid, y, z - ca * wid];
  const mid = rgbOf(hex, 1.1, [0, 0, 0]), edge = rgbOf(hex, 0.8, [0, 0, 0]);
  s.tri(tip, l, tail, edge, mid, edge); s.tri(tip, tail, r, edge, edge, mid);
}

/** Every flag, drift, chip and leaf for a rung, as a list of triangles: `{ pos, col }` flat arrays. 'lite' gives none. Pure and deterministic.
 * @param {'high' | 'low' | 'lite'} rung */
export function buildGround(rung) {
  const s = sink();
  if (rung === 'lite') return { pos: s.pos, col: s.col, tris: 0, spots: [], rects: [] };
  const low = rung === 'low', walls = new Set(P.wallCircles().map((c) => `${c.x},${c.z}`)), solid = P.marrakechSoukColliders().filter((c) => !walls.has(`${c.x},${c.z}`)); // solid: everything but the wall circles (a chip may lie against a wall)
  lane(s, low ? 2.4 : 1.15);
  squares(s, -11.4, 11.4, -29.1, -8, low ? 2.35 : 1.5, 61, true); // the courtyard, with its arcade walks
  squares(s, -14.2, -3.2, 9.8, 12.2, low ? 2.2 : 1.1, 71); // the side alley's floor up to the foot of the stair
  for (let z = 25.4; z > -7.6; z -= low ? 1.5 : 0.75) { // blown sand along both lane walls, wide in some places and not at all in others
    const r = hash01(z, 1, 81);
    if (r < 0.35) continue;
    for (const side of [-1, 1]) if (hash01(z, side, 82) > 0.4 && !(side < 0 && z < 13 && z > 9) && !(side < 0 && Math.abs(z + 2) < 1.2)) drift(s, [side * 3.18, z], [side * 3.18, z - 0.62], -side, 0, 0.12 + hash01(z, side, 83) * 0.3, 84);
  }
  for (const [x, z, dx, dz] of [[-11.65, -8.1, 1, 0], [11.65, -8.1, -1, 0], [-11.65, -29, 1, 0], [11.65, -29, -1, 0]]) drift(s, [x, z], [x, z + (z > -20 ? -1 : 1) * 1.6], dx, dz, 0.6, 85); // the courtyard's corners, deeper
  for (const [x, z] of [[-3.18, 25.7], [3.18, 25.7]]) drift(s, [x, z], [x, z - 1.4], -Math.sign(x), 0, 0.55, 86); // and the lane's gate end
  /** @type {number[][]} */ const spots = []; // where every chip and leaf lies (the tests ask these of the paths and colliders)
  for (let i = 0; i < (low ? 14 : 32); i++) { // stone chips at the wall feet (the lane's sides, the courtyard's walls), never on the walk
    const lanePart = i % 3 !== 0, side = hash01(i, 1, 91) < 0.5 ? -1 : 1;
    const x = lanePart ? side * (2.7 + hash01(i, 2, 92) * 0.45) : side * (9.4 + hash01(i, 2, 92) * 2), z = lanePart ? 25 - hash01(i, 3, 93) * 32 : -9 - hash01(i, 3, 93) * 19.5;
    if (P.pathGap(x, z) < 0.15 || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.25) || Math.hypot(x - P.FOUNTAIN.x, z - P.FOUNTAIN.z) < 6) continue;
    spots.push([x, z]); chip(s, x, z, 0.05 + hash01(i, 4, 94) * 0.06, 95);
  }
  for (const t of P.orangeTrees()) { // the orange trees drop leaves round their pots
    for (let i = 0; i < (low ? 7 : 16); i++) {
      const a = hash01(t.x, i, 101) * 6.283, d = 0.7 * t.s + hash01(i, t.z, 102) * 1.5, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (P.pathGap(x, z) < 0.2 || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.15 && c.r < 0.9 && Math.hypot(x - t.x, z - t.z) > 0.01 && (c.x !== t.x || c.z !== t.z)) || Math.hypot(x - P.FOUNTAIN.x, z - P.FOUNTAIN.z) < 5.6 || Math.abs(x) > 10.5 || z > -8.5 || z < -28.5) continue;
      spots.push([x, z]); leaf(s, x, z, 103 + i);
    }
  }
  return { pos: s.pos, col: s.col, tris: s.pos.length / 9, spots, rects: s.rects };
}

/** The joint bed under the flags: the lane's whole floor, the alley's, and the courtyard's rows of flags (a run of cells at a time), so no bed shows where a flag was left out.
 * @param {number[][]} rects */
function bed(rects) {
  const b = sink(), cc = rgbOf(BED, 1, [0, 0, 0]);
  for (const [x0, x1, z0, z1] of [[-3.2, 3.2, -8, 25.8], [-14.4, -3.2, 9.8, 12.2], ...rects]) {
    const A = [x0, BED_Y, z0], B = [x1, BED_Y, z0], C = [x1, BED_Y, z1], D = [x0, BED_Y, z1];
    b.tri(A, B, C, cc, cc, cc); b.tri(A, C, D, cc, cc, cc);
  }
  return b;
}

/** Adds the one mesh to the scene (none on lite) and returns it (or null). `tier` is the walk's tier or a rung name.
 * @param {THREE.Scene} scene @param {unknown} tier */
export function addSoukGround(scene, tier) {
  const rung = groundRung(tier);
  if (rung === 'lite') return null;
  const g = buildGround(rung), b = bed(g.rects);
  const pos = Float32Array.from([...b.pos, ...g.pos]), col = Float32Array.from([...b.col, ...g.col]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, emissive: 0x4a382a }));
  mesh.name = 'souk:ground';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(mesh);
  return mesh;
}
