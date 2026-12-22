// VENICE: ROCK AND BARK, second round (a beauty pass: the texture of what stands there). The house fronts along the lane were one flat colour each, the foot of each a plain damp box, the sills thin paper, the
// bridges' parapets a smooth band of brick with a smooth white cap. Here, laid a hair proud of the existing faces: (1) a plaster skin on every lane house front and on the arcade's shop wall, a coarse grid
// whose corner colours drift (soft uneven shading: lime wash gone patchy, damp rising from the foot, soot under the cornice); (2) a continuous stone foot under each front, two courses of cut blocks in a
// running bond under a sloped cap, broken only at the doorway; (3) a real stone step at each door and a real sill (front, sloped top) under the first upper window of each front; (4) every
// bridge parapet, both faces, both sides, end to end, in close-fitting courses of stone that follow the hump, under a coping of cut blocks. True to the place: Istrian stone, lime plaster and brick are what
// a lagoon town is built of, and the damp, the salt line and the green waterline stain are what the lagoon does to them.
// Look only: ONE merged non-casting mesh (one draw), no collider, light, word or random number (hash01 of the place); nothing moves, so reduced motion shows the same frame. LOW lays the plaster, a
// single course of foot, and coarser bridge blocks (at most half); LITE (bare, rung 7 or more) lays nothing. Part of the lazy stage (venicestageb.js life); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './veniceplan.js'; import { bakeLight } from './venicelight.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */
/** @typedef {{ pts: V3[], cols: number[], n: V3, kind: string }} Poly one flat piece: its corners in order, a colour (hex) at each, the way it faces, and what it dresses. */
export const SKIN = Object.freeze({ lift: 0.006, foot: 0.14, footH: 0.78, capH: 0.86, doorGap: 0.85, laneZ: 12 });
const STONES = [0xc2baa8, 0xb4ad9c, 0xcdc6b4, 0xa9a290, 0xbfb29c, 0xc8bfb0], DAMP = 0x7d826c, MORTAR = 0x8d8676, STAIN = 0x6a6a58, SOOT = 0x6f6454, SALT = 0xd9d2c0, WATERLINE = 0x4f5f4c;

/** 'lite' (bare or rung 7+): nothing; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function stoneLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const _a = new THREE.Color(), _b = new THREE.Color();
export const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => _a.setHex(a).lerp(_b.setHex(b), Math.max(0, Math.min(1, t))).getHex();
export const shade = (/** @type {number} */ hex, /** @type {number} */ k) => _a.setHex(hex).multiplyScalar(k).getHex();
export const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const pick = (/** @type {number[]} */ list, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ s) => list[Math.floor(hash01(a, b, s) * list.length)];

/** One face of a house or wall: a point `out` metres out from (x, z) the way `yaw` looks, `u` along it, `y` up. (venicekit.js `on`, with the height in the right place.) */
export const spot = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ out) =>
  /** @type {V3} */ ([x + Math.sin(yaw) * out + Math.cos(yaw) * u, y, z + Math.cos(yaw) * out - Math.sin(yaw) * u]);
export const normal = (/** @type {number} */ yaw) => /** @type {V3} */ ([Math.sin(yaw), 0, Math.cos(yaw)]);

/** @param {Poly[]} out @param {string} kind @param {V3} n @param {V3[]} pts @param {number[]} cols */
export function put(out, kind, n, pts, cols) { out.push({ pts, cols, n, kind }); }

/** Running-bond blocks over a strip. `at(s, t)` maps a point of the strip (s along 0..1 of its length, t up 0..1) to the world; `rows` is how many courses, `len` the block length as a fraction of the strip,
 *  `cuts` places where a block must end (a kink in the strip). Each block is inset by the joint, has its own tone, lighter at its top edge and darker at its bottom, and a few lose a corner. */
export function bond(/** @type {Poly[]} */ out, /** @type {string} */ kind, /** @type {V3} */ n, /** @type {(s: number, t: number) => V3} */ at, /** @type {number} */ rows, /** @type {number} */ len, /** @type {number} */ seed,
  /** @type {number[]} */ pal, /** @type {(s: number, t: number) => number} */ stain, joint = 0.012, cuts = /** @type {number[]} */ ([])) {
  for (let r = 0; r < rows; r++) {
    const stops = [0], t0 = r / rows, t1 = (r + 1) / rows;
    let s = (r % 2 ? 0.5 : 1) * len * (0.7 + 0.5 * hash01(seed, r, 11));
    while (s < 0.98) { stops.push(s); s += len * (0.8 + 0.4 * hash01(seed + s, r, 12)); }
    stops.push(1);
    for (const c of cuts) stops.push(c);
    stops.sort((a, b) => a - b);
    for (let k = 0; k + 1 < stops.length; k++) {
      const s0 = stops[k], s1 = stops[k + 1];
      if (s1 - s0 < 0.02) continue;
      const sd = seed * 31 + r * 7 + k, ds = joint / Math.max(0.3, Math.hypot(...at(1, t0).map((v, i) => v - at(0, t0)[i]))), dt = (t1 - t0) * 0.07;
      let base = pick(pal, sd, 3, 21);
      if (hash01(sd, 4, 22) > 0.8) base = mix(base, STAIN, 0.3);
      else if (hash01(sd, 5, 23) > 0.8) base = shade(base, 1.1);
      const a = at(s0 + ds, t0 + dt), b = at(s1 - ds, t0 + dt), c = at(s1 - ds, t1 - dt), d = at(s0 + ds, t1 - dt);
      const k0 = stain((s0 + s1) / 2, t0), k1 = stain((s0 + s1) / 2, t1);
      const lo = shade(mix(base, DAMP, k0), 0.88), hi = shade(mix(base, DAMP, k1), 1.06);
      put(out, kind, n, [a, b, c, d], [lo, lo, hi, hi]);
    }
  }
}

/** The plaster colour of a house at (u, y): its own wall colour with soft drift in lightness, warmth and saturation, rising damp near the foot, soot under the cornice. */
function plaster(/** @type {{ x: number, z: number, wall: number, h: number }} */ unit, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ yaw, /** @type {number} */ wideHalf) {
  const tone = hash01(unit.x, unit.z, 1) - 0.5, k = unit.x * 7.1 + yaw * 3 + u * 1.7;
  const c = new THREE.Color(unit.wall).offsetHSL(0, 0, tone * 0.05), hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const n1 = hash01(k, y * 1.3, 61), n2 = hash01(k, y * 1.3, 62), n3 = hash01(k, y * 1.3, 63), n4 = hash01(k, y * 1.3, 64);
  c.setHSL(hsl.h + (n3 - 0.5) * 0.03, Math.max(0, hsl.s + (n2 - 0.5) * 0.26), Math.max(0, Math.min(1, hsl.l + (n1 - 0.5) * 0.24 - 0.015 - 0.07 * (1 - smooth(0, 0.9, Math.abs(Math.abs(u) - wideHalf))))));
  const damp = 1 - smooth(0.9, 3.4, y);
  let hex = c.getHex();
  hex = mix(hex, DAMP, damp * (0.3 + 0.5 * n4)); // rising damp: greyer, greener, darker, patchy
  hex = mix(hex, SALT, smooth(1.8, 3.2, y) * damp * 0.25 * n2); // and the pale salt line above it
  hex = mix(hex, SOOT, smooth(unit.h - 1.4, unit.h, y) * (0.12 + 0.18 * n3)); // soot and rain under the cornice
  return bakeLight(hex, yaw, y, unit.h); // the evening's warm and cool sides (venicelight.js)
}

/** The faces of the lane's houses worth dressing: the ones in the lane quarter (z over SKIN.laneZ) and not turned toward a party wall. */
function houseFaces() {
  /** @type {{ unit: ReturnType<typeof P.houseUnits>[number], yaw: number, x: number, z: number, wide: number, cols: number }[]} */ const out = [];
  const units = P.houseUnits();
  for (const unit of units) {
    for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
      if (unit.shared === yaw) continue;
      const across = Math.abs(Math.cos(yaw)) > 0.5, half = (across ? unit.d : unit.w) / 2, wide = across ? unit.w : unit.d;
      const x = unit.x + Math.sin(yaw) * half, z = unit.z + Math.cos(yaw) * half;
      if (z < SKIN.laneZ || Math.abs(x) > 30.4) continue;
      const ox = unit.x + Math.sin(yaw) * (half + 1.2), oz = unit.z + Math.cos(yaw) * (half + 1.2);
      if (units.some((o) => o !== unit && Math.abs(ox - o.x) < o.w / 2 && Math.abs(oz - o.z) < o.d / 2)) continue; // nobody can stand before it
      out.push({ unit, yaw, x, z, wide, cols: Math.max(2, Math.round(wide / 1.55)) });
    }
  }
  return out;
}

/** A skin of coarse cells over a plane, its corner colours from `colour(u, y)`; `rows` are the heights where a row ends, `cell` the widest a cell may be. */
export function skin(/** @type {Poly[]} */ out, /** @type {string} */ kind, /** @type {V3} */ n, /** @type {(u: number, y: number) => V3} */ at, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number[]} */ rows, /** @type {number} */ cell,
  /** @type {(u: number, y: number) => number} */ colour) {
  const cols = Math.max(1, Math.ceil((u1 - u0) / cell));
  for (let i = 0; i < cols; i++) for (let j = 0; j + 1 < rows.length; j++) {
    const ua = u0 + ((u1 - u0) * i) / cols, ub = u0 + ((u1 - u0) * (i + 1)) / cols, ya = rows[j], yb = rows[j + 1];
    put(out, kind, n, [at(ua, ya), at(ub, ya), at(ub, yb), at(ua, yb)], [colour(ua, ya), colour(ub, ya), colour(ub, yb), colour(ua, yb)]);
  }
}

/** The stone foot of one house front, in two pieces about the doorway: courses of blocks under a sloped cap. `level` 'low' lays one course. */
function foot(/** @type {Poly[]} */ out, /** @type {{ unit: { x: number, z: number }, yaw: number, x: number, z: number, wide: number, cols: number }} */ f, /** @type {number} */ doorU, /** @type {boolean} */ low) {
  const { yaw, x, z, wide } = f, n = normal(yaw), F = SKIN.foot, seed = Math.round(x * 13 + z * 7 + yaw * 5);
  const pieces = [[-wide / 2, doorU - SKIN.doorGap], [doorU + SKIN.doorGap, wide / 2]].filter(([a, b]) => b - a > 0.35);
  pieces.forEach(([a, b], p) => {
    const mapAt = (/** @type {number} */ s, /** @type {number} */ t) => spot(x, z, yaw, a + (b - a) * s, SKIN.footH * t, F);
    const len = Math.min(0.5, 1.3 / (b - a));
    bond(out, 'foot', n, mapAt, low ? 1 : 2, len, seed + p, STONES, (s, t) => 0.55 * (1 - smooth(0, 0.55, t)) + 0.1 * hash01(seed, s, 5), 0.02);
    // the cap: a sloped, rain-washed stone from the foot's face back to the wall
    const cap = (/** @type {number} */ s) => [spot(x, z, yaw, a + (b - a) * s, SKIN.footH, F), spot(x, z, yaw, a + (b - a) * s, SKIN.capH, 0.03)];
    const [p0, q0] = cap(0), [p1, q1] = cap(1), top = pick(STONES, seed, p, 31);
    put(out, 'cap', [n[0], 0.7, n[2]], [p0, p1, q1, q0], [shade(top, 1.12), shade(top, 1.12), shade(top, 1.2), shade(top, 1.2)]);
  });
}

/** A stone doorstep: one thick tread, its riser and its two ends, as high as a hand is long. */
function step(/** @type {Poly[]} */ out, /** @type {{ x: number, z: number, yaw: number }} */ f, /** @type {number} */ doorU) {
  const { x, z, yaw } = f, n = normal(yaw), seed = Math.round(x * 3 + z * 5 + doorU * 7), base = pick(STONES, seed, 2, 41);
  const p = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ o) => spot(x, z, yaw, doorU + u, y, o);
  const W = [0.8], O = [0.42], H = [0.14];
  for (let k = 0; k < 1; k++) {
    const lo = 0, tread = shade(base, 1.1 - 0.06 * k), riser = shade(base, 0.8);
    put(out, 'step', [0, 1, 0], [p(-W[k], H[k], 0.03), p(W[k], H[k], 0.03), p(W[k], H[k], O[k]), p(-W[k], H[k], O[k])], [tread, tread, shade(tread, 1.06), shade(tread, 1.06)]);
    put(out, 'step', n, [p(-W[k], lo, O[k]), p(W[k], lo, O[k]), p(W[k], H[k], O[k]), p(-W[k], H[k], O[k])], [shade(riser, 0.8), shade(riser, 0.8), riser, riser]);
    for (const s of [-1, 1]) put(out, 'step', [s, 0, 0], [p(s * W[k], lo, 0.03), p(s * W[k], lo, O[k]), p(s * W[k], H[k], O[k]), p(s * W[k], H[k], 0.03)], [riser, riser, riser, riser]);
  }
}

/** A window sill of real thickness: a front, and a sloped top that sheds the rain, stained where the rain runs off the front. */
function sill(/** @type {Poly[]} */ out, /** @type {{ x: number, z: number, yaw: number }} */ f, /** @type {number} */ u, /** @type {number} */ y) {
  const { x, z, yaw } = f, n = normal(yaw), base = pick(STONES, x + u, z + y, 51), w = 0.53;
  const p = (/** @type {number} */ du, /** @type {number} */ dy, /** @type {number} */ o) => spot(x, z, yaw, u + du, y + dy, o);
  const top = shade(base, 1.18), face = shade(mix(base, STAIN, 0.2), 0.94);
  put(out, 'sill', [n[0], 0.8, n[2]], [p(-w, -0.05, 0.19), p(w, -0.05, 0.19), p(w, -0.01, 0.03), p(-w, -0.01, 0.03)], [top, top, shade(top, 1.08), shade(top, 1.08)]);
  put(out, 'sill', n, [p(-w, -0.17, 0.19), p(w, -0.17, 0.19), p(w, -0.05, 0.19), p(-w, -0.05, 0.19)], [shade(face, 0.82), shade(face, 0.82), face, face]);
}

/** Plaster, foot, doorstep and sills over every lane house front (and the lane's end walls). */
function lanePlan(/** @type {Poly[]} */ out, /** @type {boolean} */ low) {
  for (const f of houseFaces()) {
    const { unit, yaw, x, z, wide, cols } = f, n = normal(yaw), doorU = (((cols >> 1) + 0.5) / cols - 0.5) * wide;
    const rows = low ? [0, SKIN.capH + 0.02, 3.4, unit.h] : [0, SKIN.capH + 0.02, 2.5, 4.9, unit.h];
    skin(out, 'plaster', n, (u, y) => spot(x, z, yaw, u, y, SKIN.lift), -wide / 2, wide / 2, rows, 2.3, (u, y) => plaster(unit, u, y, yaw, wide / 2));
    foot(out, f, doorU, low);
    if (low) continue;
    step(out, f, doorU);
    if (2.35 + 1.55 < unit.h) for (let i = 0; i < cols; i++) sill(out, f, ((i + 0.5) / cols - 0.5) * wide, 2.35);
  }
}

/** The arcade's shop wall (the long house behind its columns): its plaster, in cells two metres wide, uneven. */
function arcadePlan(/** @type {Poly[]} */ out) {
  const A = P.ARCADE, mid = (A.minZ + A.maxZ) / 2, len = A.maxZ - A.minZ, x = A.x - 2, yaw = Math.PI / 2, n = normal(yaw), WALL = 0xd9a96a;
  const colour = (/** @type {number} */ u, /** @type {number} */ y) => {
    const k = u * 3.3, n1 = hash01(k, y, 71), n2 = hash01(k, y, 72), c = new THREE.Color(WALL), hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    c.setHSL(hsl.h + (n2 - 0.5) * 0.025, Math.max(0, hsl.s + (n2 - 0.5) * 0.24), Math.max(0, hsl.l + (n1 - 0.5) * 0.24));
    return bakeLight(mix(mix(mix(c.getHex(), DAMP, (1 - smooth(0.5, 2.6, y)) * (0.25 + 0.45 * n1)), SALT, smooth(1.5, 2.8, y) * (1 - smooth(2.8, 3.6, y)) * 0.18 * n2), SOOT, smooth(2.9, 3.98, y) * 0.3), yaw, y, 3.98);
  };
  skin(out, 'plaster', n, (u, y) => spot(x, mid, yaw, -u, y, SKIN.lift), -len / 2, len / 2, [0, 0.9, 2.0, 3.0, 3.98], 1.9, colour);
}

/** Lines of stone along a parapet (both faces and the coping), end to end. `top(u)` is the height of its top, `deck(u)` of the floor it stands on; the run is along `axis` from -len/2 to len/2. */
function parapets(/** @type {Poly[]} */ out, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ k, /** @type {'x' | 'z'} */ axis, /** @type {{ top: (u: number) => number, under: (u: number) => number, deckAt: (u: number) => number, coping: number, face: number, inner: number, lipH: number, copeH: number, capW: number, seedBase: number, kinks: number[] }} */ s, /** @type {boolean} */ low) {
  const [a0, a1] = axis === 'z' ? [k.minZ, k.maxZ] : [k.minX, k.maxX], [c0, c1] = axis === 'z' ? [k.minX, k.maxX] : [k.minZ, k.maxZ];
  const len = a1 - a0, mid = (a0 + a1) / 2, wide = c1 - c0, cross = (c0 + c1) / 2;
  const pt = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ v) => /** @type {V3} */ (axis === 'z' ? [cross + v, y, mid + u] : [mid + u, y, cross - v]);
  const nv = (/** @type {number} */ side) => /** @type {V3} */ (axis === 'z' ? [side, 0, 0] : [0, 0, -side]);
  const cuts = s.kinks.map((u) => u / len + 0.5);
  const block = (low ? 2.6 : 1.4) / len;
  const wet = (/** @type {number} */ _q, /** @type {number} */ t) => 0.45 * (1 - smooth(0, 0.45, t)); // the waterline's green damp, low on the face
  for (const side of [-1, 1]) {
    const sd = s.seedBase + side * 17;
    // outer face (the arch, the water): from the stone under the arch to the top of the brick's old line
    const outer = s.face + SKIN.lift;
    const lo = (/** @type {number} */ u) => s.under(u), hi = (/** @type {number} */ u) => s.top(u) + s.lipH;
    bond(out, 'parapet', nv(side), (q, t) => { const u = (q - 0.5) * len; return pt(u, lo(u) + (hi(u) - lo(u)) * t, side * outer); }, low ? 2 : 3, block, sd, STONES, wet, 0.015, cuts);
    // inner face (the walk): from the deck to the top
    const wallIn = s.inner - SKIN.lift;
    bond(out, 'parapet', nv(-side), (q, t) => { const u = (q - 0.5) * len; return pt(u, s.deckAt(u) + (hi(u) - s.deckAt(u)) * t, side * wallIn); }, 2, block, sd + 1, STONES, () => 0.05, 0.015, cuts);
    // the coping: its top, a block at a time, pale and rain-washed, and its inner lip
    const cw = s.capW / 2, vc = side * s.coping, ct = (/** @type {number} */ u) => s.top(u) + s.lipH + s.copeH;
    const nb = Math.max(1, Math.round(len / (low ? 2.6 : 1.4))), stops = [...new Set([...Array.from({ length: nb + 1 }, (_, i) => i / nb), ...cuts])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < stops.length; i++) {
      const u0 = (stops[i] - 0.5) * len + 0.012, u1 = (stops[i + 1] - 0.5) * len - 0.012, c = shade(pick([0xe6dfcf, 0xdcd4c2, 0xefe8d8, 0xd2cab8], sd, i, 81), 1);
      if (u1 - u0 < 0.1) continue;
      put(out, 'coping', [0, 1, 0], [pt(u0, ct(u0), vc - cw), pt(u1, ct(u1), vc - cw), pt(u1, ct(u1), vc + cw), pt(u0, ct(u0), vc + cw)], [c, c, shade(c, 1.04), shade(c, 1.04)]);
      if (!low) put(out, 'coping', nv(-side), [pt(u0, ct(u0) - s.copeH, vc - side * cw), pt(u1, ct(u1) - s.copeH, vc - side * cw), pt(u1, ct(u1), vc - side * cw), pt(u0, ct(u0), vc - side * cw)], [shade(c, 0.78), shade(c, 0.78), shade(c, 0.95), shade(c, 0.95)]);
    }
  }
}

/** The three bridges' parapets. The numbers are venicestageb.js's drawBridge and drawHighBridge, read off the same plan. */
function bridgePlan(/** @type {Poly[]} */ out, /** @type {boolean} */ low) {
  // the flat deck's low bridge: parapets rising smoothly to the middle (a brick band 0.2 thick and a coping 0.3 thick)
  const sm = P.DECKS.small, smLen = sm.maxZ - sm.minZ, smWide = sm.maxX - sm.minX;
  const smTop = (/** @type {number} */ u) => 0.3 + 0.6 * Math.cos((Math.PI * u) / smLen);
  parapets(out, sm, 'z', { top: smTop, under: () => 0, deckAt: () => 0.1, coping: smWide / 2 - 0.1, face: smWide / 2, inner: smWide / 2 - 0.2, lipH: 0, copeH: 0.12, capW: 0.3, seedBase: 100, kinks: [] }, low);
  // the two high bridges (a boat goes under them)
  const B = P.BRIDGE;
  P.BRIDGES.forEach(({ deck: k, axis }, i) => {
    const [a0, a1] = axis === 'z' ? [k.minZ, k.maxZ] : [k.minX, k.maxX], [c0, c1] = axis === 'z' ? [k.minX, k.maxX] : [k.minZ, k.maxZ];
    const len = a1 - a0, wide = c1 - c0, w = P.WATERS.find((q) => q.id === (axis === 'z' ? 'grandwater' : 'rio'));
    const half = w ? (axis === 'z' ? w.maxZ - w.minZ : w.maxX - w.minX) / 2 : len / 4;
    const top = (/** @type {number} */ u) => B.h * Math.min(1, (len / 2 - Math.abs(u)) / (len / 2 - B.top / 2));
    const under = (/** @type {number} */ u) => (Math.abs(u) >= half ? 0 : Math.max(0, Math.min(top(u) - B.thick, (B.h - B.thick) * Math.sqrt(1 - (u / half) ** 2))));
    parapets(out, k, axis, { top, under, deckAt: top, coping: wide / 2 + 0.02, face: wide / 2 + 0.1, inner: wide / 2 - 0.06, lipH: 0.34, copeH: 0.12, capW: 0.26, seedBase: 200 + i * 40, kinks: [-half, half, -B.top / 2, B.top / 2] }, low);
  });
}

/** The whole plan: plain numbers, the same every time. `level` 'high', 'low' (about half) or 'lite' (none). */
export function stonePlan(level = 'high') {
  /** @type {Poly[]} */ const polys = [];
  if (level === 'lite') return { polys, level };
  const low = level === 'low';
  lanePlan(polys, low);
  arcadePlan(polys);
  bridgePlan(polys, low);
  return { polys, level };
}

/** One merged, vertex-coloured geometry from a plan (each polygon is cut into triangles, wound to face the way it looks). */
export function stoneGeometry(/** @type {ReturnType<typeof stonePlan>} */ plan) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), c = new THREE.Color();
  const add = (/** @type {Poly} */ q, /** @type {number[]} */ ids) => {
    const [a, b, d] = ids.map((i) => q.pts[i]);
    const cr = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
    const flip = cr[0] * q.n[0] + cr[1] * q.n[1] + cr[2] * q.n[2] < 0, order = flip ? [ids[0], ids[2], ids[1]] : ids;
    for (const i of order) { pos.push(...q.pts[i]); c.setHex(q.cols[i]); col.push(c.r, c.g, c.b); }
  };
  for (const q of plan.polys) {
    add(q, [0, 1, 2]);
    if (q.pts.length > 3) add(q, [0, 2, 3]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  geo.computeVertexNormals();
  return geo;
}

/** Lays the stone into the scene (one mesh, one draw) and gives back what undoes it; null when nothing is to be laid (LITE). */
export function addStone(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier) {
  const level = stoneLevel(tier);
  if (level === 'lite') return null;
  const geo = stoneGeometry(stonePlan(level)), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'venice:rockbark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return { mesh, dispose() { if (done) return; done = true; scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
