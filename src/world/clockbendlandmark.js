// CLOCKBEND, beauty pass "landmark and walls": the clock tower built the way a real one is (corner quoins in long and short stones, lancet windows with sills and pointed hoods and louvres,
// a corbel table under the belfry, a bezel and hour ticks round each dial, a moulded cornice, four pinnacles and slate courses with lead hips on the roof), the terrace's roofs made real
// pitched slate roofs (they replace the flat slabs, so they cost fewer triangles and stay on every tier), and plank joints of uneven width across the two iron footbridges' decks.
// The dressing is one merged mesh in the paint material (one draw call, no shadow cast, no light, no collider), laid on the faces the place already draws, seeded by hash01 only: no clock,
// no random number. LOW draws about half, LITE none (the pitched roofs are the plain structure and stay). Reduced motion changes nothing: nothing here moves.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { roofShape } from './clockbendroof.js';
import { quad, frame, pt, plate, tone, mul, rockLevel } from './clockbendrock.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {{ pos: number[], nor: number[], col: number[], parts: Record<string, number> }} Sheet */
/** @typedef {import('./clockbendrock.js').Frame} Frame */

const CREAM = 0xd9d3bf, QUOIN = 0xd2c8aa, QUOIN_SHORT = 0xc6bca2, SLATE_A = 0x4f5a62, SLATE_B = 0x626d74, LEAD = 0x8d979b, IRON = 0x2f3a40;
const LEVEL = rockLevel;
export { LEVEL as landmarkLevel };

/** A box standing out from a face: its front, its top, and (above eye height) its underside and both ends, `d0` to `d1` out of the face. */
function fbox(/** @type {Sheet} */ s, /** @type {Frame} */ F, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ d0, /** @type {number} */ d1, /** @type {THREE.Color} */ c, ends = true, under = true) {
  plate(s, F, u0, u1, y0, y1, d1, c, mul(c, 1.04));
  const top = mul(c, 1.14), low = mul(c, 1.4);
  quad(s, [pt(F, u0, y1, d0), pt(F, u1, y1, d0), pt(F, u1, y1, d1), pt(F, u0, y1, d1)], [top, top, top, top], [0, 1, 0]);
  if (under && y0 > 1.5) quad(s, [pt(F, u0, y0, d0), pt(F, u1, y0, d0), pt(F, u1, y0, d1), pt(F, u0, y0, d1)], [low, low, low, low], [0, -1, 0]);
  if (ends) for (const [u, sg] of [[u0, -1], [u1, 1]]) {
    const e = mul(c, 0.8);
    quad(s, [pt(F, u, y0, d0), pt(F, u, y0, d1), pt(F, u, y1, d1), pt(F, u, y1, d0)], [e, e, e, e], [F.tx * sg, 0, F.tz * sg]);
  }
}

/** The four faces of the shaft: the frame of face k looks out along (sin, cos) of k quarter turns. */
const faces = () => [0, 1, 2, 3].map((k) => { const yaw = (k * Math.PI) / 2; return frame(P.TOWER.x, P.TOWER.z, Math.round(Math.sin(yaw)), Math.round(Math.cos(yaw))); });

// ---- the tower ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function tower(/** @type {Sheet} */ s, /** @type {number} */ lvl) {
  const { x, z, side } = P.TOWER, h = side / 2, fine = lvl >= 1, B = h + 0.3;
  const Fs = faces();
  Fs.forEach((F, k) => {
    // corner quoins up the shaft: long stones that wrap the corner alternate with short flush ones, a course every 0.8 m
    const rows = 14, ch = (12.2 - 0.9) / rows;
    for (const sg of [-1, 1]) { const a = sg * (h - 0.62), b = sg * (h + 0.07), c = mul(tone(QUOIN_SHORT), 0.7); plate(s, F, Math.min(a, b), Math.max(a, b), 0.9, 12.2, h + 0.07, mul(c, 0.8), c); } // the corner column the stones sit in: its joints stay dark
    for (let r = 0; r < rows; r++) {
      if (!fine && r % 4) continue;
      const ya = 0.9 + r * ch + 0.03, yb = 0.9 + (r + 1) * ch - 0.03, long = (r + k) % 2 === 0;
      for (const sg of [-1, 1]) {
        const j = hash01(r, k * 2 + (sg > 0 ? 1 : 0), 1100) - 0.5, c = tone(long ? QUOIN : QUOIN_SHORT, j * 3);
        if (long) {
          const a = sg * (h - 0.6 - hash01(r, k, 1101) * 0.02), b = sg * (h + 0.07);
          fbox(s, F, Math.min(a, b), Math.max(a, b), ya, yb, h + 0.07, h + 0.11, c, false, false);
        } else {
          const a = sg * (h - 0.3), b = sg * h;
          plate(s, F, Math.min(a, b), Math.max(a, b), ya, yb, h + 0.085, mul(c, 0.9), c);
        }
      }
    }
    // a lancet window in each of the two upper stages: a dark opening with a pointed head, louvres, jambs, a sill and a hood
    for (const [y0, y1] of fine ? [[1.9, 3.5], [5.0, 7.3], [8.6, 11.0]] : [[5.0, 7.3], [8.6, 11.0]]) {
      const w = 0.3, hb = y1 - 0.5, dk = tone(IRON);
      plate(s, F, -w, w, y0, hb, h + 0.07, mul(dk, 0.9), mul(dk, 1.2));
      quad(s, [pt(F, -w, hb, h + 0.07), pt(F, w, hb, h + 0.07), pt(F, 0.02, y1, h + 0.07), pt(F, -0.02, y1, h + 0.07)], [dk, dk, dk, dk], [F.nx, 0, F.nz]);
      const slats = fine && y0 > 4 ? 4 : 0;
      for (let q = 0; q < slats; q++) { const yy = y0 + 0.25 + (q * (hb - y0 - 0.4)) / slats; plate(s, F, -w + 0.02, w - 0.02, yy, yy + 0.07, h + 0.095, tone(0xb9b29c), tone(0xcfc8b2)); }
      const jc = tone(QUOIN);
      for (const sg of [-1, 1]) fbox(s, F, sg > 0 ? w : -w - 0.13, sg > 0 ? w + 0.13 : -w, y0 - 0.05, y1 - 0.45, h, h + 0.1, mul(jc, 0.95), false);
      fbox(s, F, -w - 0.3, w + 0.3, y0 - 0.2, y0 - 0.05, h, h + 0.2, mul(tone(CREAM), 0.92)); // the sill, standing out
      if (fine) for (const sg of [-1, 1]) quad(s, [pt(F, sg * (w + 0.13), y1 - 0.45, h + 0.1), pt(F, sg * w, y1 - 0.45, h + 0.1), pt(F, 0, y1 + 0.18, h + 0.1), pt(F, sg * 0.1, y1 + 0.18, h + 0.1)], [mul(jc, 0.95), mul(jc, 0.95), jc, jc], [F.nx, 0, F.nz]); // the hood
      if (fine && y0 > 4) plate(s, F, -w - 0.22, w + 0.22, y0 - 1.1, y0 - 0.2, h + 0.05, mul(tone(CREAM), 0.8), mul(tone(CREAM), 0.93)); // rain stain below the sill
    }
    // the corbel table under the belfry
    const nc = fine ? 7 : 3;
    for (let q = 0; q < nc; q++) {
      const u = -h + 0.18 + (q * (2 * h - 0.36)) / (nc - 1);
      fbox(s, F, u - 0.13, u + 0.13, 11.4, 11.9, h, h + 0.4, tone(0xd0c9b3, hash01(q, k, 1110) * 2 - 1), false);
    }
    // the cornice above the belfry
    fbox(s, F, -B - 0.28, B + 0.28, 14.72, 15.0, B, B + 0.28, tone(0xcfc8b2));
    // the dial: a dark bezel ring and twelve hour ticks (the dial and the hands are the town's own)
    const off = h + 0.32 + 0.11, ring = fine ? 16 : 6, ro = 1.27, ri = 1.04;
    const bez = tone(0x4d4538);
    for (let q = 0; q < ring; q++) {
      const a0 = (q / ring) * Math.PI * 2, a1 = ((q + 1) / ring) * Math.PI * 2;
      quad(s, [pt(F, Math.sin(a0) * ri, 13.45 + Math.cos(a0) * ri, off), pt(F, Math.sin(a1) * ri, 13.45 + Math.cos(a1) * ri, off), pt(F, Math.sin(a1) * ro, 13.45 + Math.cos(a1) * ro, off), pt(F, Math.sin(a0) * ro, 13.45 + Math.cos(a0) * ro, off)], [bez, bez, mul(bez, 1.25), mul(bez, 1.25)], [F.nx, 0, F.nz]);
    }
    for (let q = 0; q < 12; q += fine ? 1 : 3) {
      const a = (q / 12) * Math.PI * 2, big = q % 3 === 0, r0 = big ? 0.74 : 0.84, r1 = 1.0, hw = big ? 0.055 : 0.035, sa = Math.sin(a), ca = Math.cos(a);
      const tk = tone(IRON);
      quad(s, [pt(F, sa * r0 - ca * hw, 13.45 + ca * r0 + sa * hw, off - 0.005), pt(F, sa * r0 + ca * hw, 13.45 + ca * r0 - sa * hw, off - 0.005), pt(F, sa * r1 + ca * hw, 13.45 + ca * r1 - sa * hw, off - 0.005), pt(F, sa * r1 - ca * hw, 13.45 + ca * r1 + sa * hw, off - 0.005)], [tk, tk, tk, tk], [F.nx, 0, F.nz]);
    }
    // soot from under the cornice and rain-stained streaks down the belfry
    if (fine) for (let q = 0; q < 3; q++) { const u = -B + 0.5 + q * ((2 * B - 1) / 2) + hash01(q, k, 1120) * 0.3; plate(s, F, u, u + 0.12 + hash01(q, k, 1121) * 0.12, 12.4, 14.7, B + 0.025, mul(tone(0xd2ccb6), 0.8), mul(tone(0xd2ccb6), 0.62)); }
  });
  // the belfry's corner piers
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const c = tone(QUOIN), xo = x + sx * (B + 0.1), zo = z + sz * (B + 0.1), xi = x + sx * (B - 0.3), zi = z + sz * (B - 0.3);
    if (fine) quad(s, [[xo, 12.2, zi], [xo, 12.2, zo], [xo, 14.72, zo], [xo, 14.72, zi]], [mul(c, 0.85), mul(c, 0.85), c, c], [sx, 0, 0]);
    if (fine) quad(s, [[xi, 12.2, zo], [xo, 12.2, zo], [xo, 14.72, zo], [xi, 14.72, zo]], [mul(c, 0.85), mul(c, 0.85), c, c], [0, 0, sz]);
    // a pinnacle on the cornice's corner: a small square shaft and a pyramid cap
    const px = x + sx * (B + 0.1), pz = z + sz * (B + 0.1), r = 0.25, pc = tone(0xd6cfb8);
    const sh = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let q = 0; q < 4; q++) {
      const [ax, az] = sh[q], [bx2, bz2] = sh[(q + 1) % 4], nx = (ax + bx2) / 2, nz = (az + bz2) / 2;
      quad(s, [[px + ax * r, 14.9, pz + az * r], [px + bx2 * r, 14.9, pz + bz2 * r], [px + bx2 * r, 16.0, pz + bz2 * r], [px + ax * r, 16.0, pz + az * r]], [mul(pc, 0.8), mul(pc, 0.8), pc, pc], [nx, 0, nz]);
      const nrm = /** @type {V3} */ ([nx * 0.7, 0.7, nz * 0.7]);
      quad(s, [[px + ax * r, 16.0, pz + az * r], [px + bx2 * r, 16.0, pz + bz2 * r], [px, 16.9, pz], [px, 16.9, pz]], [pc, pc, mul(pc, 1.1), mul(pc, 1.1)], nrm);
    }
  }
  // the roof: slate courses and four lead hips, laid just off the pyramid's faces (its base half-width is the belfry's, its height 3.4)
  const hw = (side + 0.6) * 0.72 * Math.SQRT1_2, rh = 3.4, bands = fine ? 6 : 3, y0 = 15;
  for (let k = 0; k < 4; k++) {
    const yaw = (k * Math.PI) / 2, sx = Math.round(Math.sin(yaw)), sz = Math.round(Math.cos(yaw)), tx = sz, tz = -sx;
    const nl = Math.hypot(rh, hw), nn = /** @type {V3} */ ([(sx * rh) / nl, hw / nl, (sz * rh) / nl]), off = 0.035;
    const at = (/** @type {number} */ t, /** @type {number} */ u) => /** @type {V3} */ ([x + sx * hw * (1 - t) + tx * u * (1 - t) + nn[0] * off, y0 + rh * t + nn[1] * off, z + sz * hw * (1 - t) + tz * u * (1 - t) + nn[2] * off]);
    for (let q = 0; q < bands; q++) {
      const t0 = (q / bands) * 0.96 + 0.02, t1 = ((q + 0.9) / bands) * 0.96 + 0.02, c = tone(q % 2 ? SLATE_B : SLATE_A, (hash01(q, k, 1130) - 0.5) * 2);
      quad(s, [at(t0, -hw), at(t0, hw), at(t1, hw), at(t1, -hw)], [mul(c, 0.8), mul(c, 0.8), mul(c, 1.05), mul(c, 1.05)], nn);
    }
    for (const sg of [-1, 1]) { // the hip: a lead strip from the eaves corner to the point
      const lc = tone(LEAD);
      quad(s, [at(0, sg * hw), at(0, sg * (hw - 0.14)), at(0.97, sg * (hw - 0.14)), at(0.97, sg * hw)], [lc, lc, mul(lc, 1.1), mul(lc, 1.1)], nn);
    }
  }
}

/** Slate courses on every terrace roof's front slope, and a ridge cap. */
function terraceSlates(/** @type {Sheet} */ s, /** @type {number} */ lvl) {
  const T = P.TERRACE, w = (T.maxX - T.minX) / T.houses;
  for (let i = 0; i < T.houses; i++) {
    const x0 = T.minX + i * w - 0.1, x1 = T.minX + i * w + w - 0.12 + 0.1, g = roofShape(i), nl = Math.hypot(g.run, g.rise), nn = /** @type {V3} */ ([0, g.run / nl, g.rise / nl]);
    const n = lvl >= 1 ? 4 : 2;
    for (let q = 0; q < n; q++) {
      const t0 = ((q + 0.55) / n) * 0.88, t1 = t0 + 0.3 / n, at = (/** @type {number} */ t, /** @type {number} */ x) => /** @type {V3} */ ([x, g.ht + g.rise * (1 - t) + 0.03, g.zm + g.run * t]);
      const c = tone(q % 2 ? SLATE_A : SLATE_B, hash01(i, q, 1140) - 0.5);
      quad(s, [at(t0, x0 + 0.05), at(t0, x1 - 0.05), at(t1, x1 - 0.05), at(t1, x0 + 0.05)], [mul(c, 0.78), mul(c, 0.78), mul(c, 0.95), mul(c, 0.95)], nn);
    }
    const lc = tone(LEAD), rz = g.zm;
    quad(s, [[x0, g.ht + g.rise + 0.05, rz - 0.07], [x1, g.ht + g.rise + 0.05, rz - 0.07], [x1, g.ht + g.rise + 0.05, rz + 0.07], [x0, g.ht + g.rise + 0.05, rz + 0.07]], [lc, lc, lc, lc], [0, 1, 0]);
  }
}

const PARTS = { tower, terraceSlates };
/** The dressing as one sheet's arrays: pure and seeded (the same every time). Exported for the contract test. */
export function landmarkSheet(/** @type {number} */ lvl) {
  /** @type {Sheet} */
  const s = { pos: [], nor: [], col: [], parts: {} };
  if (lvl <= 0) return s;
  for (const [name, part] of Object.entries(PARTS)) { const n = s.pos.length; part(s, lvl); s.parts[name] = (s.pos.length - n) / 9; }
  return s;
}
export const landmarkTriangles = (/** @type {number} */ lvl) => landmarkSheet(lvl).pos.length / 9;

/** Adds the dressing to the scene: one mesh, or nothing on a LITE tier. */
export function drawLandmark(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality) {
  const lvl = LEVEL(quality);
  if (lvl <= 0) return null;
  const s = landmarkSheet(lvl), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((s.pos.length / 3) * 2), 2));
  const mat = K.hollowMaterials().paint.clone();
  mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -2;
  const m = new THREE.Mesh(g, mat);
  m.name = 'clockbendlandmark';
  m.castShadow = false;
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  scene.add(m);
  return m;
}
