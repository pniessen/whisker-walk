// SUNSET SAVANNA: THE GROUND, UP CLOSE (beauty pass: ground texture). What the walking cat sees most is earth, so the ground gets its own skin:
//   * cracked mud: curled plates of dried clay on the dry bank round the watering hole (pale and curled at the rim, dark and small by the water);
//   * trail-edge gravel: small clusters of ironstone, granite and quartz pebbles washed out along both edges of the safari trail, and scree about the kopje's foot;
//   * soft patches (one see-through layer, each fading out at its edge): trampled pale dust, olive flushes of fresh sward, bleached straw, and the dark leaf-and-pod litter under every acacia.
// Savanna plants and stones that really occur together: flat-topped acacias drop small leaflets and pods in a dark pool under the crown; ironstone (laterite), granite and white quartz pebbles
// are what an African plain's trails and kopje feet are strewn with; a waterhole's dried bank cracks into curled plates. Nothing sacred, no words, no brand.
// Look only: no collider, no light, no clock, no random draw (hash01 of the place), nothing moves, so reduced motion shows the same frame. TWO draws: one opaque mesh (plates and pebbles), one soft layer.
// LOW keeps every other piece (half), LITE (bare, rung 7 or more) none. Part of the lazy stage (savannastageb.js wraps the life slot with addGround); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './savannaplan.js';
import { decorColliders } from './savannadecor.js';
import { addSavannaKit } from './savannagroundkit.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, r: number, hex: number, rim: number, wet: number }} Plate */
/** @typedef {{ x: number, z: number, r: number, hex: number, yaw: number }} Pebble */
/** @typedef {{ x: number, z: number, r: number, hex: number, a: number, yaw: number, sx: number, core: boolean, sides?: number }} Patch */

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function groundLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const PEBBLE_HEX = [0xb39a78, 0x8f7658, 0x7a4a34, 0xd6cdb8, 0x9c8a74, 0x6e5a48]; // granite, dark granite, ironstone, quartz, dust-grey, shale
const CAPS = Object.freeze({ plates: 130, pebbles: 40, patches: 96 });
const solids = () => [...P.savannaColliders(), ...decorColliders()];
const clearOfSolids = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => solids().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + r + 0.25);
/** @param {number} x @param {number} z */
const inBounds = (x, z, m = 1.5) => x > P.SAVANNA_BOUNDS.minX + m && x < P.SAVANNA_BOUNDS.maxX - m && z > P.SAVANNA_BOUNDS.minZ + m && z < P.SAVANNA_BOUNDS.maxZ - m;
const near = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ c, /** @type {number} */ d) => Math.hypot(x - c.x, z - c.z) < d;
const trailHalf = (/** @type {number} */ x, /** @type {number} */ z) => { // the half width of the nearest trail piece
  let best = Infinity, w = 3.2;
  for (const g of P.TRAIL_PATHS) for (const s of g.segs) {
    const [ax, az, bx, bz] = s, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (((bx - ax) ** 2 + (bz - az) ** 2) || 1)));
    const d = Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
    if (d < best) { best = d; w = g.w; }
  }
  return w / 2;
};
/** How far outside the trail's own width (x, z) is (negative: on the trail). */
export const offTrail = (/** @type {number} */ x, /** @type {number} */ z) => P.trailDistance(x, z) - trailHalf(x, z);
/** @template T @param {readonly T[]} a @returns {T[]} */ const even = (a) => a.slice(0, a.length - (a.length % 2));

/** The cracked-mud plates: a jittered ring-and-spoke grid on the bank (9.5 to 13.6 m from the middle), plates smaller and darker near the water, thinning out toward the grass. */
export function platePlan() {
  /** @type {Plate[]} */ const out = [];
  const { cx, cz } = P.HOLE, step = 1.2;
  for (let ring = 0, rr = P.HOLE.r + 0.8; rr < P.HOLE.mudR + 0.9; ring++, rr += step * 0.9) {
    const n = Math.floor((Math.PI * 2 * rr) / step);
    for (let k = 0; k < n; k++) {
      const a = ((k + hash01(ring, k, 3) * 0.7) / n) * Math.PI * 2, d = rr + (hash01(k, ring, 4) - 0.5) * 0.35;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      const dry = Math.max(0, Math.min(1, (d - P.HOLE.r - 0.4) / 3.4)); // 0 by the water, 1 on the dry bank
      const thin = d > P.HOLE.mudR - 0.2 ? 0.45 : d > P.HOLE.mudR - 1.2 ? 0.75 : 1; // the outermost ring thins into the grass
      if (hash01(ring, k, 5) > thin * (0.55 + 0.45 * dry)) continue;
      if (P.trailDistance(x, z) < 2.1 || !clearOfSolids(x, z, 0.45)) continue;
      const r = (0.36 + 0.26 * dry) * (0.85 + 0.3 * hash01(k, ring, 6));
      out.push({ x, z, r, hex: [0xa98c60, 0xb39770, 0x9e8258][Math.floor(hash01(k, ring, 7) * 3)], rim: 0.02 + 0.045 * dry * (0.6 + 0.8 * hash01(k, ring, 8)), wet: 1 - dry });
    }
  }
  return even(out.slice(0, CAPS.plates));
}

/** The pebbles: clusters just outside the trail's two edges, and scree about the kopje's foot. */
export function pebblePlan() {
  /** @type {Pebble[]} */ const out = [];
  const loop = P.TRAIL_LOOP, N = loop.length;
  const cluster = (/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ seed, /** @type {number} */ n) => {
    for (let j = 0; j < n; j++) {
      const a = hash01(seed, j, 11) * 6.28, d = Math.sqrt(hash01(seed, j, 12)) * 0.75, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      const r = (0.07 + 0.14 * hash01(seed, j, 13)) * (j === 0 ? 1.5 : 1);
      if (offTrail(x, z) < 0.05 || !inBounds(x, z) || near(x, z, { x: P.HOLE.cx, z: P.HOLE.cz }, P.HOLE.r + 1.2) || !clearOfSolids(x, z, r)) continue;
      out.push({ x, z, r, hex: PEBBLE_HEX[Math.floor(hash01(seed, j, 14) * PEBBLE_HEX.length)], yaw: hash01(seed, j, 15) * 6.28 });
    }
  };
  for (let i = 0; i < 12; i++) { // the trail's edges: a cluster on a seeded side of a seeded stretch
    const p = loop[(i * 5 + 1) % N], q = loop[(i * 5 + 2) % N], t = hash01(i, 1, 21), x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t;
    const len = Math.hypot(q.x - p.x, q.z - p.z) || 1, nx = -(q.z - p.z) / len, nz = (q.x - p.x) / len, side = hash01(i, 2, 22) > 0.5 ? 1 : -1, off = 1.6 + 0.35 + hash01(i, 3, 23) * 0.8;
    cluster(x + nx * side * off, z + nz * side * off, 100 + i, 6);
  }
  for (let i = 0; i < 3; i++) { // the arrival spur
    const s = P.SAVANNA_SPAWN, t = 0.25 + i * 0.3, x = s.x + (P.TRAIL_LOOP[0].x - s.x) * t, z = s.z + (P.TRAIL_LOOP[0].z - s.z) * t;
    cluster(x + (i % 2 ? 1 : -1) * 1.9, z + (i % 2 ? -1 : 1) * 1.9, 140 + i, 5);
  }
  for (let i = 0; i < 6; i++) { // scree about the kopje's foot
    const a = 0.3 + i * 1.05 + hash01(i, 4, 24) * 0.4, d = 6 + hash01(i, 5, 25) * 3.5;
    cluster(P.KOPJE.baseX + Math.cos(a) * d, P.KOPJE.baseZ + Math.sin(a) * d, 160 + i, 5);
  }
  return even(out.slice(0, CAPS.pebbles));
}

/** The soft patches: a dark litter pool under every acacia, and pale dust, olive sward and bleached straw scattered across the plain. */
export function patchPlan() {
  /** @type {Patch[]} */ const out = [];
  const hole = { x: P.HOLE.cx, z: P.HOLE.cz };
  // the pools under the acacias nearest the trail first (they are the ones a walker sees), 20 of them
  const trees = [...P.ACACIAS].filter((a) => inBounds(a.x, a.z, 2)).sort((p, q) => P.trailDistance(p.x, p.z) - P.trailDistance(q.x, q.z)).slice(0, 20);
  for (const a of trees) {
    const r = Math.min(3.1 * a.s, offTrail(a.x, a.z) * 0.9);
    out.push({ x: a.x, z: a.z, r, sx: 1.15, core: false, hex: 0xa97f4e, a: 0.72, yaw: hash01(a.x, a.z, 31) * 6.28, sides: 10 }); // light brown leaf litter, fading smoothly out from the middle
  }
  // trampled dust along the trail's two edges: long pale smudges just outside its width (the herds and the walkers' own wear)
  for (let i = 0; i < 12; i++) {
    const j = (i * 3 + 2) % P.TRAIL_LOOP.length, p = P.TRAIL_LOOP[j], q = P.TRAIL_LOOP[(j + 1) % P.TRAIL_LOOP.length];
    const t = hash01(i, 7, 61), len = Math.hypot(q.x - p.x, q.z - p.z) || 1, side = i % 2 ? 1 : -1, off = 1.6 + 1.3;
    const x = p.x + (q.x - p.x) * t + (-(q.z - p.z) / len) * side * off, z = p.z + (q.z - p.z) * t + ((q.x - p.x) / len) * side * off;
    if (!inBounds(x, z, 3) || offTrail(x, z) < 0.9 || near(x, z, hole, P.HOLE.mudR + 4) || !clearOfSolids(x, z, 1.5)) continue;
    out.push({ x, z, r: 1.5, sx: 2.2, core: true, hex: 0xdcc58e, a: 0.45, yaw: Math.atan2(q.z - p.z, q.x - p.x) });
  }
  // the arrival: the first ground a child sees gets a ring of patches round the gate, so the foreground is never bare
  const gate = P.SAVANNA_SPAWN, ringKinds = [[0xdcc58e, 0.4], [0x7c8238, 0.34], [0xe6d6a6, 0.38], [0xa8703e, 0.34]];
  for (let i = 0, tries = 0; i < 8 && tries < 160; tries++) {
    const ang = i * 0.79 + hash01(tries, 51, 1) * 0.5, d = 3.6 + hash01(tries, 52, 2) * 6, x = gate.x + Math.cos(ang) * d, z = gate.z + Math.sin(ang) * d, r = 1.7 + hash01(tries, 53, 3) * 0.9;
    if (!inBounds(x, z, 3) || offTrail(x, z) < r * 0.6 || !clearOfSolids(x, z, r * 0.6) || out.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r * o.sx + r) * 0.8)) continue;
    const [hex, a] = ringKinds[i % ringKinds.length];
    out.push({ x, z, r, sx: 1.5, core: false, hex, a, yaw: hash01(tries, 54, 4) * 6.28 });
    i++;
  }
  // dust, olive sward, straw and red earth, most of them within a few strides of the trail (where a walker looks)
  const kinds = [[0xdcc58e, 0.4, 1.9], [0x7c8238, 0.34, 2.6], [0xe6d6a6, 0.38, 2.1], [0xa8703e, 0.34, 1.8]]; // [hex, alpha, radius] (see-through enough for the painted grass grain to show)
  for (let i = 0, tries = 0; out.length < CAPS.patches && tries < 2500; tries++) {
    const j = Math.floor(hash01(tries, 41, 1) * P.TRAIL_LOOP.length), p = P.TRAIL_LOOP[j], q = P.TRAIL_LOOP[(j + 1) % P.TRAIL_LOOP.length], t = hash01(tries, 45, 5);
    const len = Math.hypot(q.x - p.x, q.z - p.z) || 1, off = (hash01(tries, 46, 6) > 0.5 ? 1 : -1) * (3 + hash01(tries, 42, 2) * 13);
    const x = p.x + (q.x - p.x) * t - ((q.z - p.z) / len) * off, z = p.z + (q.z - p.z) * t + ((q.x - p.x) / len) * off;
    const [hex, a, base] = kinds[i % kinds.length], r = base * (0.8 + 0.5 * hash01(tries, 43, 3));
    if (!inBounds(x, z, 3) || offTrail(x, z) < r + 0.8 || near(x, z, hole, P.HOLE.mudR + 3 + r) || near(x, z, P.SAVANNA_SPAWN, 2.5) || !clearOfSolids(x, z, r * 0.6)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r * o.sx + r) * 0.8)) continue; // never two layers over one spot
    out.push({ x, z, r, sx: 1.4, core: false, hex, a, yaw: hash01(tries, 44, 4) * 6.28 });
    i++;
  }
  return even(out.slice(0, CAPS.patches));
}

const col = new THREE.Color();
const shade = (/** @type {number} */ hex, /** @type {number} */ k) => col.set(hex).multiplyScalar(k).toArray();
/** @param {number[]} pos @param {number[]} nor @param {number[]} colr  one flat-shaded triangle (the winding is turned so its normal faces up) */
function tri(pos, nor, colr, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[][]} */ cs) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const flip = n[1] < 0, A = a, B = flip ? c : b, C = flip ? b : c, cB = flip ? cs[2] : cs[1], cC = flip ? cs[1] : cs[2];
  if (flip) n = n.map((q) => -q);
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  for (const [p, cc] of [[A, cs[0]], [B, cB], [C, cC]]) { pos.push(p[0], p[1], p[2]); nor.push(n[0] / l, n[1] / l, n[2] / l); colr.push(cc[0], cc[1], cc[2]); }
}

/** The opaque geometry (plates and pebbles), non-indexed with vertex colours. */
export function solidGeometry(/** @type {Plate[]} */ plates, /** @type {Pebble[]} */ pebbles) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const colr = [];
  if (plates.length) { // the dark of the cracks: a dried-mud floor under the plates (dark by the water, fading out to the bank's own earth); its segments follow the plate count
    const seg = Math.max(8, Math.round(plates.length * 0.3)), radii = [P.HOLE.r, P.HOLE.mudR - 0.6, P.HOLE.mudR + 0.9], y = 0.024;
    const base = [shade(P.LOOK.mudWet, 0.85), shade(0x8a6e48, 1), shade(P.LOOK.mud, 1)];
    for (let b = 0; b < 1; b++) for (let k = 0; k < seg; k++) { // (only the inner band is opaque: the outer band is the soft layer's fade, so no hard ring shows)
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2, pt = (/** @type {number} */ i, /** @type {number} */ a) => [P.HOLE.cx + Math.cos(a) * radii[i], y, P.HOLE.cz + Math.sin(a) * radii[i]];
      tri(pos, nor, colr, pt(b, a0), pt(b + 1, a0), pt(b, a1), [base[b], base[b + 1], base[b]]);
      tri(pos, nor, colr, pt(b, a1), pt(b + 1, a0), pt(b + 1, a1), [base[b], base[b + 1], base[b + 1]]);
    }
  }
  for (const p of plates) {
    const base = 0.032 + 0.01 * hash01(p.x, p.z, 51), n = 5, ring = [];
    for (let k = 0; k < n; k++) {
      const a = ((k + (hash01(p.x, p.z, 52 + k) - 0.5) * 0.6) / n) * Math.PI * 2, rr = p.r * (0.8 + 0.4 * hash01(p.x, p.z, 60 + k));
      ring.push([p.x + Math.cos(a) * rr, base + p.rim * (0.6 + 0.8 * hash01(p.x, p.z, 70 + k)), p.z + Math.sin(a) * rr]);
    }
    const dark = 0.62 + 0.38 * (1 - p.wet), mid = shade(p.hex, 0.84 * dark), edge = shade(p.hex, 1.08 * dark);
    for (let k = 0; k < n; k++) tri(pos, nor, colr, [p.x, base - 0.004, p.z], ring[k], ring[(k + 1) % n], [mid, edge, edge]);
  }
  for (const s of pebbles) {
    // a chunky half-buried stone with real thickness: a sunk base ring, a shouldered middle ring, a lopsided crown; flat facets, darker at the foot and pale on top
    const ry = s.r * (1.0 + 0.55 * hash01(s.x, s.z, 83)), top = [s.x + (hash01(s.x, s.z, 84) - 0.5) * s.r * 0.3, ry, s.z + (hash01(s.x, s.z, 85) - 0.5) * s.r * 0.3];
    /** @type {number[][]} */ const lo = [], mid = [];
    for (let k = 0; k < 6; k++) {
      const a = s.yaw + (k / 6) * Math.PI * 2, rr = s.r * 1.2 * (0.82 + 0.36 * hash01(s.x, s.z, 90 + k)), ca = Math.cos(a), sa = Math.sin(a), m = 0.9 + 0.12 * hash01(s.x, s.z, 100 + k);
      lo.push([s.x + ca * rr, -0.02, s.z + sa * rr]);
      mid.push([s.x + ca * rr * m * 0.9, ry * (0.5 + 0.2 * hash01(s.x, s.z, 110 + k)), s.z + sa * rr * m * 0.9]);
    }
    const foot = shade(s.hex, 0.66), body = shade(s.hex, 0.92), crown = shade(s.hex, 1.18);
    for (let k = 0; k < 6; k++) {
      const k1 = (k + 1) % 6;
      tri(pos, nor, colr, lo[k], lo[k1], mid[k], [foot, foot, body]);
      tri(pos, nor, colr, lo[k1], mid[k1], mid[k], [foot, body, body]);
      tri(pos, nor, colr, mid[k], mid[k1], top, [body, body, crown]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  return g;
}

/** The soft layer: 10-sided blobs, opaque-ish in the middle and clear at the rim (vertex alpha), a hand's breadth over the ground. */
export function softGeometry(/** @type {Patch[]} */ patches, /** @type {number} */ muddy = 0) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const colr = [];
  const push =(/** @type {number[]} */ q, /** @type {number[]} */ cc) => { pos.push(q[0], q[1], q[2]); nor.push(0, 1, 0); colr.push(cc[0], cc[1], cc[2], cc[3]); };
  if (muddy) { // the cracked bank's outer band: dark mud solid at its inner edge, clear at its outer one (smooth, so the bank melts into the grass)
    const r0 = P.HOLE.mudR - 0.6, r1 = P.HOLE.mudR + 0.9, y = 0.021, inC = new THREE.Color(0x8a6e48), outC = new THREE.Color(P.LOOK.mud);
    const at = (/** @type {number} */ k, /** @type {number} */ r) => [P.HOLE.cx + Math.cos((k / muddy) * Math.PI * 2) * r, y, P.HOLE.cz + Math.sin((k / muddy) * Math.PI * 2) * r];
    for (let k = 0; k < muddy; k++) {
      const a = at(k, r0), b = at(k + 1, r0), c = at(k, r1), d = at(k + 1, r1), i4 = [inC.r, inC.g, inC.b, 1], o4 = [outC.r, outC.g, outC.b, 0];
      push(a, i4); push(c, o4); push(b, i4); push(b, i4); push(c, o4); push(d, o4);
    }
  }
  for (const p of patches) { // two rings: a solid core out to 0.55 of the radius, then a fade to clear at the rim
    const n = p.sides ?? 8, y = 0.02 + 0.004 * hash01(p.x, p.z, 101), /** @type {number[][]} */ inner = [], ca = Math.cos(p.yaw), sa = Math.sin(p.yaw);
    /** @type {number[][]} */ const outer = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, rr = p.r * (0.75 + 0.45 * hash01(p.x, p.z, 110 + k));
      for (const [ring, f] of /** @type {const} */ ([[inner, 0.55], [outer, 1]])) {
        const lx = Math.cos(a) * rr * f * p.sx, lz = Math.sin(a) * rr * f; // (stretched along the patch's yaw)
        ring.push([p.x + lx * ca - lz * sa, y, p.z + lx * sa + lz * ca]);
      }
    }
    const c = new THREE.Color(p.hex), mid = [c.r, c.g, c.b, p.a], edge = [c.r, c.g, c.b, 0], mid0 = [p.x, y + 0.002, p.z];
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n;
      if (!p.core) { push(mid0, mid); push(outer[k1], edge); push(outer[k], edge); continue; } // a small patch is one fan, fading from its middle
      push(mid0, mid); push(inner[k1], mid); push(inner[k], mid);
      push(inner[k], mid); push(inner[k1], mid); push(outer[k1], edge);
      push(inner[k], mid); push(outer[k1], edge); push(outer[k], edge);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 4));
  return g;
}

/** The whole plan for a level: LITE none, LOW every other piece, HIGH all. */
export function groundPlan(level = 'high') {
  if (level === 'lite') return { plates: [], pebbles: [], patches: [] };
  const all = { plates: platePlan(), pebbles: pebblePlan(), patches: patchPlan() };
  if (level === 'high') return all;
  /** @template T @param {T[]} a @returns {T[]} */ const half = (a) => a.filter((_, i) => i % 2 === 0);
  return { plates: half(all.plates), pebbles: half(all.pebbles), patches: half(all.patches) };
}

/** Adds the ground skin to a life object by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addGround(/** @type {ReturnType<typeof import('./savannalife.js').createSavannaLife> & { ground?: THREE.Group }} */ life, /** @type {{ tier?: Tier, scene?: THREE.Scene, reducedMotion?: boolean } | undefined} */ ctx) {
  const grass = ctx?.scene ? addSavannaKit(ctx.scene, ctx) : null; // round two: the whole plain's painted grain (the colours only on LITE)
  const withGrass = (/** @type {typeof life} */ l) => { if (!grass) return l; const d = l.dispose; return { ...l, grass, dispose() { grass.dispose(); d.call(l); } }; };
  const plan = groundPlan(groundLevel(ctx?.tier));
  if (!life.group || !(plan.plates.length + plan.pebbles.length + plan.patches.length)) return withGrass(life);
  const group = new THREE.Group();
  group.name = 'savanna:ground';
  const solidGeo = solidGeometry(plan.plates, plan.pebbles), softGeo = softGeometry(plan.patches, plan.plates.length ? 48 : 0);
  const solidMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
  const softMat = litMaterial(0xffffff, { vertexColors: true, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const solid = new THREE.Mesh(solidGeo, solidMat), soft = new THREE.Mesh(softGeo, softMat);
  solid.name = 'savanna:ground-solid'; soft.name = 'savanna:ground-soft'; soft.renderOrder = 1;
  for (const m of [solid, soft]) { m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); group.add(m); }
  life.group.add(group);
  let done = false;
  return withGrass({
    ...life,
    ground: group,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(group);
      for (const o of [solidGeo, softGeo, solidMat, softMat]) o.dispose();
    },
  });
}
