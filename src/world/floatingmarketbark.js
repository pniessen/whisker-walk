// FLOATING MARKET: ROCK AND BARK (the texture of what stands there). The big wooden things get worn: the plank walks are laid board by board in sun-bleached, grey, honey and damp-dark tones with a seam, grain,
// knots and green damp at the rail side; the bridge deck gets its board joints and grain; the boats get a green waterline, a dark strake and salt-pale weathering (the grey roofs get seams, rust runs and moss); the stilt
// houses get board lines, tone patches, rain streaks, green at the foot and a ribbed roof; the far trees get dark bark ribs and moss on the shaded (canal) side; the palms get their rings. Plain wood and bark of a
// warm wet-season riverbank (the design's kind of place), no stone: the market has none. Look only: ONE merged non-casting mesh (one draw call), no collider, no light, no words, no random draw (hash01 of the
// place), nothing moves, so reduced motion shows the same frame. LOW keeps every other piece (half), LITE (bare, rung 7 or more) none. Part of the lazy stage (floatingmarketstageb.js wraps the life slot with
// addBark); nothing here runs at start-up. Every piece lies within 2 cm of a surface that is already drawn (or on a trunk's skin), so no path, collider, perch or door moves.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as P from './floatingmarketplan.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */
export const BARK = Object.freeze({ maxTriangles: 2500 });
const PI = Math.PI;
const BOARD = [0x93724e, 0xa48059, 0x9a8264, 0xa38c68, 0x866a48, 0x8f7a60, 0x9f7b53, 0xa69272]; // sun-bleached, grey, honey, damp-dark: close to the plank's own 0x9c7a52, so the lane still reads as one walk
const GRAIN = [0x7a5e3e, 0x80623f, 0xb09468]; // dark and pale streaks
const MOSS = [0x657f45, 0x587a3c, 0x6f8a4c];
const DAMP = 0x846848; // a wet board is darker, but only a little

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function barkLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const sub = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
const cross = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
const dot = (/** @type {V3} */ a, /** @type {V3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Triangles `[a, b, c]` (each wound to face `hintOf(tri)`), moved by `tf`, painted `hex`. */
function shape(/** @type {V3[][]} */ tris, /** @type {(t: V3[]) => V3} */ hintOf, /** @type {number} */ hex, /** @type {(v: V3) => V3} */ tf = (v) => v) {
  const pos = /** @type {number[]} */ ([]);
  for (const t of tris) {
    let [a, b, c] = t;
    if (dot(cross(sub(b, a), sub(c, a)), hintOf(t)) < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) pos.push(...tf(v));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return K.paint(g, hex, 0);
}
const UP = () => /** @type {V3} */ ([0, 1, 0]);
/** A ragged flat patch (a fan of `n` triangles with their own radii), lying at height y, `up` facing. */
function patch(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ y, /** @type {number} */ hex, /** @type {number} */ salt, n = 5) {
  const ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + hash01(cx, cz, salt) * 6, k = 0.65 + hash01(cx + i, cz, salt + 3) * 0.55; return /** @type {V3} */ ([cx + Math.cos(a) * rx * k, y, cz + Math.sin(a) * rz * k]); });
  return shape(ring.map((p, i) => [[cx, y, cz], p, ring[(i + 1) % n]]), UP, hex);
}
/** A flat quad lying up: centre, size along x and z, height y. */
const flat = (/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ y, /** @type {number} */ hex) => K.paint(K.place(new THREE.PlaneGeometry(w, d), cx, y, cz, { pitch: -PI / 2 }), hex, 0);
/** An upright quad on the plane z = zc, facing `sg` (+1 or -1). */
const wallZ = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ zc, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ sg, /** @type {number} */ hex) => K.paint(K.place(new THREE.PlaneGeometry(w, h), cx, cy, zc, { yaw: sg > 0 ? 0 : PI }), hex, 0);
/** An upright quad on the plane x = xc, facing `sg`. */
const wallX = (/** @type {number} */ xc, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ d, /** @type {number} */ h, /** @type {number} */ sg, /** @type {number} */ hex) => K.paint(K.place(new THREE.PlaneGeometry(d, h), xc, cy, cz, { yaw: sg > 0 ? PI / 2 : -PI / 2 }), hex, 0);
/** A flat quad drawn in a pitched piece's own frame (lying up, at local height y), then pitched and moved like the piece. */
function onPitched(/** @type {number} */ lx, /** @type {number} */ lz, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ y, /** @type {number} */ hex, /** @type {number} */ pitch, /** @type {V3} */ at) {
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-PI / 2); g.translate(lx, y, lz);
  return K.paint(K.place(g, at[0], at[1], at[2], { pitch }), hex, 0);
}

/** The plank walks, board by board (the plan's own lanes). `keep(i)` says which pieces a LOW tier keeps. */
function walks(/** @type {THREE.BufferGeometry[]} */ out, /** @type {(i: number) => boolean} */ keep) {
  const lanes = [{ lane: P.NEAR_WALK, segs: 2, grain: 0.55, knots: 6, moss: 10, damp: 3 }, { lane: P.FAR_WALK, segs: 1, grain: 0.2, knots: 2, moss: 4, damp: 2 }];
  lanes.forEach(({ lane, segs, grain, knots, moss, damp }, li) => {
    const { z, w, minX, maxX } = lane, y = 0.0615;
    let n = 0;
    for (let x = minX + 0.6, i = 0; x < maxX; x += 0.75, i++) {
      const x0 = i === 0 ? minX : x - 0.75, x1 = Math.min(x, maxX), cx = (x0 + x1) / 2, bw = x1 - x0 - 0.06;
      if (bw < 0.1 || !keep(n++)) continue;
      const cut = segs === 2 ? (hash01(i, li, 41) - 0.5) * 1.2 : 0, parts = segs === 2 ? [[z - w / 2 + 0.03, z + cut - 0.02], [z + cut + 0.02, z + w / 2 - 0.03]] : [[z - w / 2 + 0.03, z + w / 2 - 0.03]];
      parts.forEach(([za, zb], s) => {
        const tone = BOARD[Math.floor(hash01(i, s + li * 3, 43) * BOARD.length)];
        out.push(flat(cx, (za + zb) / 2, bw, zb - za, y, tone));
        if (hash01(i, s + li * 3, 45) < grain) out.push(flat(cx + (hash01(i, s, 47) - 0.5) * (bw - 0.12), (za + zb) / 2 + (hash01(i, s, 49) - 0.5) * 0.3, 0.02 + hash01(i, s, 51) * 0.025, (zb - za) * (0.5 + hash01(i, s, 53) * 0.4), y + 0.0008, GRAIN[Math.floor(hash01(i, s, 55) * GRAIN.length)]));
      });
    }
    for (let k = 0; k < knots; k++) if (keep(k)) { // knots: dark six-sided eyes
      const kx = minX + 1 + hash01(k, li, 61) * (maxX - minX - 2), kz = z + (hash01(k, li, 63) - 0.5) * (w - 0.4);
      out.push(patch(kx, kz, 0.07 + hash01(k, li, 65) * 0.04, 0.05 + hash01(k, li, 67) * 0.03, y + 0.0015, 0x4a3524, 69, 6));
    }
    for (let k = 0; k < moss; k++) if (keep(k)) { // green damp where the boards stay shaded: along the rail side and in the joints
      const kx = minX + 1 + hash01(k, li, 71) * (maxX - minX - 2), rail = hash01(k, li, 73) < 0.75;
      const kz = (li === 0 ? (rail ? 9.15 : 11.8) : (rail ? -10.15 : -11.85)) + (hash01(k, li, 75) - 0.5) * 0.25;
      out.push(patch(kx, kz, 0.3 + hash01(k, li, 77) * 0.35, 0.1 + hash01(k, li, 79) * 0.08, y + 0.002, MOSS[k % MOSS.length], 81));
    }
    for (let k = 0; k < damp; k++) if (keep(k)) { // dark wet stains
      out.push(patch(minX + 2 + hash01(k, li, 83) * (maxX - minX - 4), z + (hash01(k, li, 85) - 0.5) * (w - 0.6), 0.2 + hash01(k, li, 87) * 0.2, 0.1 + hash01(k, li, 89) * 0.12, y + 0.0012, DAMP, 91, 9));
    }
  });
}

/** The bridge deck: a board joint across each metre slab and two grain streaks along it, following the arch. */
function deck(/** @type {THREE.BufferGeometry[]} */ out, /** @type {(i: number) => boolean} */ keep) {
  const B = P.BRIDGE, h = P.CANAL.maxZ;
  for (let z = -h, n = 0; z < h; z++, n++) {
    if (!keep(n)) continue;
    const y0 = P.bridgeY(z), y1 = P.bridgeY(z + 1), pitch = -Math.atan2(y1 - y0, 1), my = (y0 + y1) / 2 + 0.0125, mz = z + 0.5, len = Math.hypot(1, y1 - y0) - 0.04;
    out.push(onPitched(0, 0.28, B.w - 0.2, 0.025, 0, 0x4e3a26, pitch, [B.x, my, mz]));
    for (let k = 0; k < 1; k++) out.push(onPitched((hash01(z, k, 93) - 0.5) * (B.w - 0.5), (hash01(z, k, 95) - 0.5) * 0.3, 0.03 + hash01(z, k, 97) * 0.03, len * (0.5 + hash01(z, k, 99) * 0.4), 0.0008, GRAIN[(z + k + 40) % 3], pitch, [B.x, my, mz]));
  }
}

/** A boat's hull sides (both): a green waterline, a dark strake, a salt-pale patch and a chipped dark patch; the grey roofs (scenery boats) get seams, rust and moss. */
function boat(/** @type {THREE.BufferGeometry[]} */ out, /** @type {{ x: number, z: number, w: number, d: number, roof: boolean }} */ b, /** @type {number} */ i) {
  const { x, z, w, d } = b, top = P.BOAT.deck;
  for (const sg of [-1, 1]) {
    const zf = z + sg * (d / 2 + 0.006), sx = x + (hash01(i, sg, 101) - 0.5) * 0.3;
    out.push(wallZ(x, 0.1, zf, w - 0.06, 0.12, sg, 0x3f4d30)); // the green waterline
    out.push(wallZ(x, top - 0.1, zf + sg * 0.001, w - 0.06, 0.03, sg, 0x4a3524)); // a dark strake
    out.push(wallZ(sx, top - 0.05, zf + sg * 0.002, 0.8 + hash01(i, sg, 103) * 0.9, 0.09, sg, 0x9a8366)); // salt-pale weathering along the top
  }
  if (!b.roof) return;
  for (const s of [-1, 1]) {
    const at = /** @type {V3} */ ([x, top + 1.2, z + s * d / 4]), pitch = s * 0.22, L = d / 2 + 0.1;
    const rx = (hash01(i, s, 109) - 0.5) * (w - 1);
    const g = new THREE.CircleGeometry(0.3, 5); g.rotateX(-PI / 2); g.scale(1, 1, 0.5); g.translate(rx, 0.028, (hash01(i, s, 111) - 0.5) * 0.3);
    out.push(K.paint(K.place(g, at[0], at[1], at[2], { pitch }), s > 0 ? 0x9a6a48 : 0x6f8a4f, 0)); // rust on the lit slope, moss on the other
  }
}

/** A stilt house's wear (front is +z, towards the canal). */
function house(/** @type {THREE.BufferGeometry[]} */ out, /** @type {{ x: number, z: number, s: number }} */ t, /** @type {number} */ i) {
  const { x, z, s } = t, up = 1.3 * s, y0 = up + 0.06, zf = z + 0.9 * s + 0.006, cy = y0 + 0.75 * s;
  const wall = [0xb08a5c, 0xa87c52, 0xbf9a6a][i % 3], line = 0x6e5236, w2 = 1.1 * s;
  for (let k = 1; k < 6; k++) out.push(wallZ(x - w2 + (k * 2 * w2) / 6, cy, zf, 0.016, 1.46 * s, 1, line)); // the boards, edge to edge
  for (let k = 0; k < 1; k++) out.push(wallZ(x + (hash01(i, k, 113) - 0.5) * 1.4 * s, y0 + (0.25 + hash01(i, k, 115) * 0.9) * s, zf + 0.001, (0.45 + hash01(i, k, 117) * 0.35) * s, (0.3 + hash01(i, k, 119) * 0.3) * s, 1, k ? 0xc9a878 : 0x93704a)); // tone patches
  out.push(wallZ(x + 0.6 * s, y0 + 0.4 * s, zf + 0.001, 0.2 * s, 0.7 * s, 1, 0x7d5e3c)); // rain running down from the window
  out.push(wallZ(x, y0 + 0.07 * s, zf + 0.002, 2.1 * s, 0.14 * s, 1, 0x5a7440)); // green at the foot, where the damp stays
  for (const sg of [-1, 1]) for (let k = 1; k < 2; k++) out.push(wallX(x + sg * (1.1 * s + 0.006), cy, z - 0.9 * s + (k * 1.8 * s) / 2, 0.016, 1.46 * s, sg, line)); // the side boards
  for (const sg of [-1, 1]) {
    const at = /** @type {V3} */ ([x, up + 0.06 + 1.5 * s + 0.35 * s, z + sg * 0.5 * s]), pitch = sg * 0.6;
    for (let k = -1; k <= 1; k++) out.push(onPitched(0, k * 0.3 * s, 2.7 * s, 0.03, 0.037, 0x5a3e28, pitch, at)); // the roof's courses
    if (sg > 0) { const g = new THREE.CircleGeometry(0.4 * s, 6); g.rotateX(-PI / 2); g.scale(1.4, 1, 0.8); g.translate((hash01(i, 5, 121) - 0.5) * 1.6 * s, 0.037, 0.1); out.push(K.paint(K.place(g, at[0], at[1], at[2], { pitch }), 0x7d5a3c, 0)); }
  }
}

/** A trunk's skin in its own frame (the cylinder's centre is the origin, its axis is y): the radius at height ly. */
const skin = (/** @type {number} */ rTop, /** @type {number} */ rBot, /** @type {number} */ H, /** @type {number} */ ly) => rBot + (rTop - rBot) * (ly / H + 0.5);

/** A far tree's bark: dark ribs up the corners and moss on the canal side (+z). Same cylinder as hollowkit's autumnTree (7 sides, 0.2s top, 0.32s bottom, 2.4s tall). */
function bark(/** @type {THREE.BufferGeometry[]} */ out, /** @type {{ x: number, z: number, s: number }} */ t) {
  const s = t.s * 1.5, rT = 0.2 * s, rB = 0.32 * s, H = 2.4 * s, lean = (hash01(t.x, t.z, 7) - 0.5) * 0.12;
  const tf = (/** @type {V3} */ v) => /** @type {V3} */ ([t.x + v[0] * Math.cos(lean) - v[1] * Math.sin(lean), 1.2 * s + v[0] * Math.sin(lean) + v[1] * Math.cos(lean), t.z + v[2]]);
  const corner = (/** @type {number} */ j, /** @type {number} */ ly, /** @type {number} */ push) => { const r = skin(rT, rB, H, ly) + push, a = (j / 7) * PI * 2; return /** @type {V3} */ ([Math.sin(a) * r, ly, Math.cos(a) * r]); };
  /** A point on the skin at a fractional corner j (between two corners it lies on the flat face between them). */
  const surf = (/** @type {number} */ j, /** @type {number} */ ly, /** @type {number} */ push) => { const j0 = Math.floor(j), f = j - j0, p = corner(j0, ly, 0), q = corner(j0 + 1, ly, 0), m = /** @type {V3} */ ([p[0] + (q[0] - p[0]) * f, ly, p[2] + (q[2] - p[2]) * f]), n = Math.hypot(m[0], m[2]); return /** @type {V3} */ ([m[0] * (1 + push / n), ly, m[2] * (1 + push / n)]); };
  const outward = (/** @type {V3[]} */ tr) => /** @type {V3} */ ([(tr[0][0] + tr[1][0] + tr[2][0]), 0, (tr[0][2] + tr[1][2] + tr[2][2])]);
  const tris = /** @type {V3[][]} */ ([]);
  for (let k = 0; k < 14; k++) { // furrows: tapering ridges of bark on the flat faces (never on a corner: the outline stays clean), wide where they rise from the ground and pointed at the top
    if (hash01(t.x + k, t.z, 123) < 0.5) continue;
    const j = Math.floor(k / 2) + 0.25 + (k % 2) * 0.5, a = -H / 2 + 0.05 + hash01(t.x, t.z + k, 125) * H * 0.35, b = a + H * (0.3 + hash01(t.x + k, t.z, 127) * 0.35), d = 0.022 * s, w = 0.1;
    tris.push([surf(j - w, a, 0.004), surf(j, a, d), surf(j, b, 0.004)], [surf(j, a, d), surf(j + w, a, 0.004), surf(j, b, 0.004)]);
  }
  if (tris.length) out.push(shape(tris, outward, 0x5a3f28, tf));
  const cols = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], top = cols.map((j) => -H / 2 + H * (0.03 + hash01(t.x + j * 3, t.z, 131) * 0.2 * (1 - Math.abs(j) / 2))), mt = /** @type {V3[][]} */ ([]); // moss on the shaded (canal) side, ragged at the top
  for (let c = 0; c < 6; c++) { const a = surf(cols[c], -H / 2 + 0.04, 0.012), b = surf(cols[c + 1], -H / 2 + 0.04, 0.012); mt.push([a, b, surf(cols[c], top[c], 0.012)], [b, surf(cols[c + 1], top[c + 1], 0.012), surf(cols[c], top[c], 0.012)]); }
  out.push(shape(mt, outward, MOSS[Math.floor(hash01(t.x, t.z, 133) * 3)], tf));
}

/** A palm's trunk rings (the same cylinder as the stage's: 6 sides, 0.13s top, 0.2s bottom, 3.6s tall, leaning). */
function rings(/** @type {THREE.BufferGeometry[]} */ out, /** @type {{ x: number, z: number, s: number }} */ t, /** @type {number} */ n) {
  const s = t.s, rT = 0.13 * s, rB = 0.2 * s, H = 3.6 * s, lean = (hash01(t.x, t.z, 17) - 0.5) * 0.2;
  const tf = (/** @type {V3} */ v) => /** @type {V3} */ ([t.x + Math.sin(lean) * H * 0.4 + v[0] * Math.cos(lean) + v[1] * Math.sin(lean), H / 2 + -v[0] * Math.sin(lean) + v[1] * Math.cos(lean), t.z + v[2]]);
  const at = (/** @type {number} */ j, /** @type {number} */ ly) => { const r = skin(rT, rB, H, ly) + 0.014, a = (j / 6) * PI * 2; return /** @type {V3} */ ([Math.sin(a) * r, ly, Math.cos(a) * r]); };
  const tris = /** @type {V3[][]} */ ([]);
  for (let k = 0; k < n; k++) {
    const ly = -H / 2 + H * (0.18 + (k / n) * 0.7) + (hash01(t.x, t.z, 135 + k) - 0.5) * 0.1;
    for (let j = 0; j < 6; j++) tris.push([at(j, ly), at(j + 1, ly), at(j, ly + 0.06)], [at(j + 1, ly), at(j + 1, ly + 0.06), at(j, ly + 0.06)]);
  }
  out.push(shape(tris, (tr) => [tr[0][0] + tr[1][0] + tr[2][0], 0, tr[0][2] + tr[1][2] + tr[2][2]], 0x5a4630, tf));
}

/** All the worn pieces, merged into one geometry (vertex colours). */
export function barkGeometry(/** @type {'high' | 'low' | 'lite'} */ level = 'high') {
  if (level === 'lite') return new THREE.BufferGeometry();
  const keep = level === 'low' ? (/** @type {number} */ i) => i % 2 === 1 : () => true;
  const parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  walks(parts, keep);
  deck(parts, keep);
  const boats = [...P.routeBoats().map((p) => ({ ...p, w: P.BOAT.w, d: P.BOAT.d, roof: false })), ...P.SIDE_BOATS.map((p) => ({ x: p.x, z: p.z, w: P.BOAT.w, d: P.BOAT.d, roof: false })), ...P.sceneryBoats().map((p) => ({ x: p.x, z: p.z, w: p.w, d: p.d, roof: true }))];
  boats.forEach((b, i) => { if (keep(i)) boat(parts, b, i); });
  P.stiltHouses().forEach((h, i) => { if (keep(i)) house(parts, h, i); });
  P.farTrees().forEach((t, i) => { if (keep(i)) bark(parts, t); });
  P.palms().forEach((t, i) => { if (i % 2 === 0 && keep(i / 2)) rings(parts, t, 2); });
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return g;
}

/** Adds the worn look to a life object (floatingmarketlife.js's) by chaining dispose onto it. LITE adds nothing. */
export function addBark(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const level = barkLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const geo = barkGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'floatingmarket:bark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    bark: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
