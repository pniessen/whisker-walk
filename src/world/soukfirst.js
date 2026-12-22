// Marrakech Souk beauty pass: the FIRST VIEW (what a child sees from the gate to the first bend). Loaded with the lazy stage (soukstageb.js), never at start-up.
// WHY THESE: the lane's two walls fill nearly half the picture and were bare plaster between the windows. In an old-town lane in a dry warm country the shopkeepers hang dyed wool rugs (kilims: bands of madder red, indigo, ochre and cream, a diamond in the middle, a fringe)
// on a pole against the wall; they stretch striped cloth awnings out over each shop mouth against the sun; they hang brass lanterns from the roof beams; and they stand big terracotta water jars at the foot of the wall.
// That is all this makes: wall rugs, shop awnings, lanterns on chains and wall-foot jars (no word, no script, no pattern copied from a real cloth, nothing sacred, no animal skin).
// ONE merged vertex-coloured mesh (one draw call), no collider, no light, no motion (reduced motion is the same still frame), no random number (hash01 of a piece's own place).
// Everything low stands against a wall (the wall's own colliders keep the cat off it); everything over the walk hangs above 2.3 m. LOW builds about half; LITE builds nothing (this adds, it replaces nothing).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as P from './soukplan.js';
import { groundRung } from './soukground.js';
import { LANE_STRETCH, WINDOWS, pilastersFor } from './soukwalls.js';

export const TRI_CAP = 1500;
const CREAM = 0xefd9b0, MADDER = 0xa8453a, INDIGO = 0x2f4a78, OCHRE = 0xd9a441, BROWN = 0x4a3322, GREEN = 0x56773e, BRASS = 0xc9a23a, DARK = 0x3b2a1e, PANE = 0xe0a040, TERRA = 0xb8763c, TERRA2 = 0xa8683a, WOOD = 0x5a3a20;

const _c = new THREE.Color();
/** @param {number} hex @param {number} k */
const rgb = (hex, k = 1) => { _c.setHex(hex); return [Math.min(1, _c.r * k), Math.min(1, _c.g * k), Math.min(1, _c.b * k)]; };

/** @typedef {{ pos: number[], col: number[] }} Sink */
/** One triangle, wound so it faces away from `from`.
 * @param {Sink} s @param {number[]} a @param {number[]} b @param {number[]} c @param {number[][]} k @param {number[]} from */
function tri(s, a, b, c, k, from) {
  const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  const out = n[0] * (a[0] - from[0]) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2]) >= 0;
  const [q, r, kq, kr] = out ? [b, c, k[1], k[2]] : [c, b, k[2], k[1]];
  s.pos.push(...a, ...q, ...r); s.col.push(...k[0], ...kq, ...kr);
}
/** @param {Sink} s @param {number[][]} p four corners in ring order @param {number[][]} k their colours @param {number[]} from */
function quad(s, p, k, from) { tri(s, p[0], p[1], p[2], [k[0], k[1], k[2]], from); tri(s, p[0], p[2], p[3], [k[0], k[2], k[3]], from); }

/** A world-aligned box, each face its own brightness; `skip` names faces to leave out ('w' toward the wall, 'b' bottom, 't' top, 'l'/'r' the ends along z, 'f' front).
 * @param {Sink} s @param {number} sd which wall (-1 west, 1 east) @param {number[]} X @param {number[]} Y @param {number[]} Z @param {number} hex @param {{ k?: number, skip?: string }} [o] */
function box(s, sd, [x0, x1], [y0, y1], [z0, z1], hex, o = {}) {
  const k = o.k ?? 1, skip = o.skip ?? '', cen = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const wallX = sd < 0 ? x0 : x1, laneX = sd < 0 ? x1 : x0; // the face against the wall and the face toward the lane
  /** @type {[string, number[][], number][]} */
  const faces = [
    ['f', [[laneX, y0, z0], [laneX, y0, z1], [laneX, y1, z1], [laneX, y1, z0]], 1],
    ['w', [[wallX, y0, z0], [wallX, y0, z1], [wallX, y1, z1], [wallX, y1, z0]], 0.8],
    ['t', [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], 1.12],
    ['b', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], 0.6],
    ['l', [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], 0.88],
    ['r', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], 0.82],
  ];
  for (const [role, p, br] of faces) if (!skip.includes(role)) { const c = rgb(hex, k * br); quad(s, p, [c, c, c, c], cen); }
}

const WALL_X = 3.2; // the lane's wall faces stand at x = +-3.2 (the plaster's skin and its footing stand up to 0.15 m in front of that)
/** x at depth `d` in front of the wall on side `sd`. @param {number} sd @param {number} d */
const xAt = (sd, d) => sd * (WALL_X - d);

const RUGS = [
  { border: MADDER, field: INDIGO, band: [CREAM, OCHRE], dia: OCHRE },
  { border: INDIGO, field: MADDER, band: [CREAM, OCHRE], dia: CREAM },
  { border: BROWN, field: OCHRE, band: [MADDER, INDIGO], dia: INDIGO },
  { border: GREEN, field: CREAM, band: [MADDER, INDIGO], dia: MADDER },
];

/** A rug hung on a pole against a lane wall: a thick border, a field, bands, a diamond, a fringe; the pole rests against the wall.
 * @param {Sink} s @param {number} sd @param {number} z @param {number} w @param {number} h @param {number} yTop @param {number} pick @param {boolean} detail */
function rug(s, sd, z, w, h, yTop, pick, detail) {
  const R = RUGS[pick % RUGS.length], d0 = 0.17, d1 = 0.215, xa = xAt(sd, d0), xb = xAt(sd, d1), xf = xAt(sd, d1 + 0.004);
  const lo = z - w / 2, hi = z + w / 2, yb = yTop - h;
  box(s, sd, [Math.min(xa, xb), Math.max(xa, xb)], [yb, yTop], [lo, hi], R.border, { skip: 'w' }); // the cloth, border colour all round
  const inset = 0.09, f0 = lo + inset, f1 = hi - inset, g0 = yb + 0.12, g1 = yTop - 0.1;
  const flat = (/** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ hex, /** @type {number} */ k = 1, /** @type {number} */ dx = 0) => {
    const x = xf - sd * dx, c = rgb(hex, k);
    quad(s, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [c, c, c, c], [sd * 4, (y0 + y1) / 2, (z0 + z1) / 2]);
  };
  flat(f0, f1, g0, g1, R.field, 0.95);
  if (detail) {
    const bandH = (g1 - g0) / 9;
    for (let i = 0; i < 3; i++) flat(f0, f1, g0 + bandH * (1 + i * 3), g0 + bandH * (2 + i * 3), R.band[i % 2], 1, 0.003); // three bands across the field
    const cy = (g0 + g1) / 2, r = Math.min(f1 - f0, g1 - g0) * 0.2, cz = z, x = xf - sd * 0.006, c = rgb(R.dia, 1.05); // the diamond: one quad turned a quarter
    quad(s, [[x, cy - r, cz], [x, cy, cz + r * 0.8], [x, cy + r, cz], [x, cy, cz - r * 0.8]], [c, c, c, c], [sd * 4, cy, cz]);
    for (let i = 0; i < 6; i++) { const zc = lo + 0.07 + (i * (w - 0.14)) / 5; box(s, sd, [Math.min(xa, xb), Math.max(xa, xb)], [yb - 0.13, yb + 0.01], [zc - 0.018, zc + 0.018], R.border, { skip: 'wblr' }); } // the fringe: six tassels
  }
  box(s, sd, [Math.min(xAt(sd, 0.14), xAt(sd, 0.25)), Math.max(xAt(sd, 0.14), xAt(sd, 0.25))], [yTop - 0.02, yTop + 0.03], [lo - 0.07, hi + 0.07], WOOD, { skip: 'w' }); // the pole, resting on the wall (no bracket)
}

/** An awning over a shop mouth: striped cloth slanting out and down from the wall, a straight valance, a rod.
 * @param {Sink} s @param {number} sd @param {number} z @param {number} hex the stripe's colour @param {boolean} detail */
function awning(s, sd, z, hex, detail) {
  const half = 1.2, n = detail ? 6 : 4, step = (2 * half) / n, yBack = 3.08, yFront = 2.58, dFront = 1.25, xb = xAt(sd, 0.2), xf = xAt(sd, dFront);
  for (let i = 0; i < n; i++) {
    const z0 = z - half + i * step, z1 = z0 + step, c = rgb(i % 2 ? CREAM : hex, 1.04);
    quad(s, [[xb, yBack, z0], [xb, yBack, z1], [xf, yFront, z1], [xf, yFront, z0]], [c, c, c, c], [xb, yBack + 3, (z0 + z1) / 2]); // the cloth, seen from below
    if (detail) { const v = rgb(i % 2 ? CREAM : hex, 0.98); quad(s, [[xf, yFront, z0], [xf, yFront, z1], [xf, yFront - 0.2, z1], [xf, yFront - 0.2, z0]], [v, v, v, v], [xf + sd * 3, yFront, (z0 + z1) / 2]); } // the valance, a hand deep
  }
  box(s, sd, [Math.min(xf, xf - sd * 0.05), Math.max(xf, xf - sd * 0.05)], [yFront - 0.03, yFront + 0.02], [z - half - 0.04, z + half + 0.04], WOOD, { skip: '' }); // the front rod
  if (detail) for (const e of [-1, 1]) box(s, sd, [Math.min(xb, xf), Math.max(xb, xf)], [yFront - 0.035, yFront], [z + e * (half + 0.02) - 0.02, z + e * (half + 0.02) + 0.02], WOOD, { skip: 'w' }); // the side arms that carry it
}

/** A brass lantern on a chain from a roof beam: a cap, eight lit panes, a base, a finial.
 * @param {Sink} s @param {number} x @param {number} z @param {boolean} detail */
function lantern(s, x, z, detail) {
  const yTop = 3.6, yCap = 3.34, yA = 3.24, yB = 2.92, yBase = 2.84, rA = 0.115, rB = 0.085, N = 8, mid = [x, (yA + yB) / 2, z];
  const ring = (/** @type {number} */ r, /** @type {number} */ i) => { const a = (i / N) * Math.PI * 2 + 0.39; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; };
  box(s, 1, [x - 0.008, x + 0.008], [yCap, yTop], [z - 0.008, z + 0.008], DARK, { skip: 'b' }); // the chain
  for (let i = 0; i < N; i++) {
    const [ax, az] = ring(rA, i), [bx, bz] = ring(rA, i + 1), [cx, cz] = ring(rB, i), [dx, dz] = ring(rB, i + 1), kb = rgb(BRASS, 1.0), top = rgb(PANE, 1.1), bot = rgb(PANE, 0.85);
    quad(s, [[ax, yA, az], [bx, yA, bz], [dx, yB, dz], [cx, yB, cz]], [top, top, bot, bot], mid); // a pane
    if (detail) { const o = 1.012, rb = rgb(0x7a5a1e, 1); quad(s, [[x + (ax - x) * o - (bx - ax) * 0.07, yA, z + (az - z) * o - (bz - az) * 0.07], [x + (ax - x) * o + (bx - ax) * 0.07, yA, z + (az - z) * o + (bz - az) * 0.07], [x + (cx - x) * o + (dx - cx) * 0.07, yB, z + (cz - z) * o + (dz - cz) * 0.07], [x + (cx - x) * o - (dx - cx) * 0.07, yB, z + (cz - z) * o - (dz - cz) * 0.07]], [rb, rb, rb, rb], mid); } // the brass rib at the pane's corner
    tri(s, [x, yCap, z], [ax, yA, az], [bx, yA, bz], [kb, kb, kb], mid); // the cap
    if (detail) tri(s, [x, yBase, z], [cx, yB, cz], [dx, yB, dz], [kb, kb, kb], mid); // the base
  }
  if (detail) box(s, 1, [x - 0.02, x + 0.02], [yCap, yCap + 0.04], [z - 0.02, z + 0.02], BRASS, { skip: 'b' }); // the ring on the cap
}

/** A water jar of beaten terracotta, a lathe of five rings, a lip on top; round, so it reads round.
 * @param {Sink} s @param {number} x @param {number} z @param {number} h @param {number} hex @param {number} seg */
function jar(s, x, z, h, hex, seg) {
  const prof = [[0.5, 0], [0.92, 0.3], [1, 0.52], [0.7, 0.82], [0.46, 0.96], [0.56, 1]]; // [radius, height] along the belly, in jar units
  const R = 0.2 * h / 0.55, from = [x, h * 0.45, z];
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, r0 = prof[j][0] * R, r1 = prof[j + 1][0] * R, y0 = prof[j][1] * h, y1 = prof[j + 1][1] * h;
    const lo = rgb(hex, 0.8 + 0.1 * j), hi = rgb(hex, 0.8 + 0.1 * (j + 1)), sh = 1 - 0.05 * (i % 2);
    quad(s, [[x + Math.cos(a0) * r0, y0, z + Math.sin(a0) * r0], [x + Math.cos(a1) * r0, y0, z + Math.sin(a1) * r0], [x + Math.cos(a1) * r1, y1, z + Math.sin(a1) * r1], [x + Math.cos(a0) * r1, y1, z + Math.sin(a0) * r1]], [lo.map((v) => v * sh), lo.map((v) => v * sh), hi.map((v) => v * sh), hi.map((v) => v * sh)], from);
  }
  const mouth = rgb(DARK, 1), r = prof[prof.length - 1][0] * R * 0.78;
  for (let i = 0; i < seg; i++) tri(s, [x, h * 0.96, z], [x + Math.cos((i / seg) * Math.PI * 2) * r, h * 0.99, z + Math.sin((i / seg) * Math.PI * 2) * r], [x + Math.cos(((i + 1) / seg) * Math.PI * 2) * r, h * 0.99, z + Math.sin(((i + 1) / seg) * Math.PI * 2) * r], [mouth, mouth, mouth], [x, 9, z]); // the dark mouth
}

/** Where the rugs hang: along each lane wall, clear of the windows, shop mouths and pilasters, in the order a walker meets them from the gate.
 * @returns {{ sd: number, z: number, w: number, h: number, pick: number }[]} */
export function rugSlots() {
  /** @type {{ sd: number, z: number, w: number, h: number, pick: number }[]} */ const out = [];
  for (const [F, u0, u1] of LANE_STRETCH) {
    const pil = pilastersFor(F, u0, u1, false);
    for (let u = Math.min(u1 - 0.9, 24.4); u > u0 + 0.9; u -= 0.45) {
      if (out.some((o) => o.sd === -F.nx && Math.abs(o.z - u) < 2.6)) continue;
      const w = 0.85 + hash01(u, F.id, 61) * 0.3, uu = u;
      if (pil.some((p) => Math.abs(p - uu) < w / 2 + 0.55)) continue;
      if (WINDOWS.some(([f, wz]) => f === F && Math.abs(wz - uu) < w / 2 + 0.95)) continue;
      if (P.SHOPS.some((k) => (k.side === 'W' ? -1 : 1) === -F.nx && Math.abs(k.z - uu) < w / 2 + 1.7)) continue;
      if (-F.nx < 0 && Math.abs(uu - 11) < 2.6) continue; // the side alley's mouth
      out.push({ sd: -F.nx, z: Math.round(uu * 100) / 100, w: Math.round(w * 100) / 100, h: Math.round((1.35 + hash01(u, F.id, 63) * 0.35) * 100) / 100, pick: Math.floor(hash01(u, F.id, 64) * 4) });
    }
  }
  return out.filter((r) => r.z < 24.6 && r.z > -7).sort((a, b) => b.z - a.z).slice(0, 8);
}
/** The lanterns' places: on the roof beams (z = 25.2 - 4k, x off the walk's middle), alternating sides. */
export function lanternSpots() {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  for (let k = 1; k <= 6; k++) out.push({ x: (k % 2 ? -1 : 1) * 0.95, z: 25.2 - k * 4 });
  return out;
}
/** The jars' places: two pairs against the lane's walls near the gate (their centres inside the wall's own colliders). */
export function jarSpots() {
  return [{ x: -2.97, z: 22.9, h: 0.62, hex: TERRA }, { x: -2.95, z: 22.15, h: 0.4, hex: TERRA2 }, { x: 2.97, z: 21.3, h: 0.66, hex: TERRA2 }, { x: 2.95, z: 22.05, h: 0.42, hex: TERRA }];
}
/** The shops' awnings: the lane's four shop mouths, each its own stripe colour. */
export function awningSpots() {
  const hexes = [INDIGO, 0x8f3a2e, GREEN, INDIGO];
  return P.SHOPS.map((k, i) => ({ sd: k.side === 'W' ? -1 : 1, z: k.z, hex: hexes[i % hexes.length] }));
}

/** Every piece for a rung, as `{ pos, col }` flat arrays; `lite` gives nothing. Pure and deterministic.
 * @param {'high' | 'low' | 'lite'} rung */
export function buildFirstView(rung) {
  /** @type {Sink} */ const s = { pos: [], col: [] };
  if (rung === 'lite') return { pos: s.pos, col: s.col, tris: 0 };
  const full = rung === 'high';
  rugSlots().forEach((r, i) => { if (full || i % 2 === 0) rug(s, r.sd, r.z, r.w, r.h, 2.6, r.pick, full); });
  awningSpots().forEach((a, i) => { if (full || i % 2 === 0) awning(s, a.sd, a.z, a.hex, full); });
  lanternSpots().forEach((l, i) => { if (full || i % 2 === 0) lantern(s, l.x, l.z, full); });
  jarSpots().forEach((j, i) => { if (full || i % 2 === 0) jar(s, j.x, j.z, j.h, j.hex, full ? 8 : 6); });
  return { pos: s.pos, col: s.col, tris: s.pos.length / 9 };
}

/** Adds the one mesh to the scene (nothing on LITE) and returns it or null. `tier` is the walk's tier or a rung name.
 * @param {THREE.Scene} scene @param {unknown} tier */
export function addSoukFirstView(scene, tier) {
  const g = buildFirstView(groundRung(tier));
  if (!g.tris) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(g.pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(g.col), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((g.pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, emissive: 0x4a382a, side: THREE.DoubleSide }));
  mesh.name = 'souk:first';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(mesh);
  return mesh;
}
