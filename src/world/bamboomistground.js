// =============================================================================
// BAMBOO MIST (beauty pass: the ground). What a damp bamboo grove floor really holds: a thick litter of fallen narrow leaves (drifted under the stalks), cushions of moss where it stays wet, bare trodden mud along the
// boards and the stream, river stones and pebbles on the banks and the pond's rim. Plus a richer tint of the lawn itself (brown litter, bare soil, lush moss, wet dark), so no stretch is one flat green.
// The plan is pure (no THREE, no clock, no random draw: hash01 only); the drawing is two merged non-moving meshes (flat earth and litter; moss and stones), no light, no collider. Nothing stands above 0.25 m (paw-high: solidprops).
// bamboomistlife.js adds the meshes to the scene (tier: all, about half on the low rung, none on the bare one) and bamboostageb.js re-tints the lawn (free).
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { smoothField, smoothstep } from './dressing.js';
import { POND, HUT, STREAM, PATHS, BAMBOOMIST_BOUNDS as B, BAMBOOMIST_SPAWN, pathGap, streamGap, bambooStalks, bambooMistColliders } from './bamboomistplan.js';

export const GROUND = Object.freeze({ drifts: 18, leavesPer: 14, strays: 90, moss: 8, stones: 18, pebbles: 6, maxTop: 0.25, pathStep: 2.4 });

const rnd = (/** @type {number} */ i, /** @type {number} */ k, /** @type {number} */ salt) => hash01(i, k, salt);
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const COLS = bambooMistColliders();
const STALKS = bambooStalks();

/** May a piece of radius r stand at (x, z)? Inside the rim, off every path (the boards keep their edge), clear of the hut, its feet and the spawn. */
export function groundRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, gap = 0.5) {
  if (x < B.minX + 2 + r || x > B.maxX - 2 - r || z < B.minZ + 2 + r || z > B.maxZ - 2 - r) return false;
  if (pathGap(x, z) < gap + r) return false;
  if (Math.hypot(x - HUT.x, z - HUT.z) < 4.5 + r) return false;
  if (Math.hypot(x - BAMBOOMIST_SPAWN.x, z - BAMBOOMIST_SPAWN.z) < 3 + r) return false;
  return !COLS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3);
}
const pondGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - POND.x, z - POND.z) - POND.r;
const waterGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(streamGap(x, z), pondGap(x, z));

// ---- the lawn's tint: brown litter, bare soil, lush moss, wet and dark (a multiplier on the vertex colours already there) ------------------------------------------------------------------
const _t = [1, 1, 1];
export function groundTint2(/** @type {number} */ x, /** @type {number} */ z) {
  const f1 = smoothField(x, z, 311, 15), f2 = smoothField(x, z, 333, 6.5);
  let brown = Math.max(0, Math.min(1, (f1 - 0.02) * 2.4)), moss = Math.max(0, Math.min(1, (-f1 - 0.08) * 2.2)), soil = Math.max(0, Math.min(1, (f2 - 0.25) * 2.5)) * (0.4 + brown);
  for (const s of STALKS) { const d = Math.hypot(x - s.x, z - s.z); if (d < 2.2) brown = Math.max(brown, 1 - d / 2.2); } // litter piles under the stalks
  const wet = 1 - smoothstep(0, 4.5, waterGap(x, z));
  moss = Math.max(moss, wet * 0.55 * (0.5 + 0.5 * f2)); soil = Math.max(soil, wet * 0.5);
  _t[0] = (1 + 0.32 * brown + 0.14 * soil - 0.1 * moss) * (1 - 0.16 * wet);
  _t[1] = (1 - 0.1 * brown - 0.12 * soil + 0.08 * moss) * (1 - 0.14 * wet);
  _t[2] = (1 - 0.2 * brown - 0.28 * soil - 0.1 * moss) * (1 - 0.1 * wet);
  return _t;
}

// ---- the plan: where each piece lies (pure; hash01 only) --------------------------------------------------------------------------------------------------------------------------------------------
const LOOP = PATHS[1].segs;
/** Litter drifts: under the stalks near the boards, a leaf's length or two off the culm. */
export function driftPlan() {
  const near = STALKS.filter((s) => pathGap(s.x, s.z) < 9);
  /** @type {{ x: number, z: number, r: number, i: number }[]} */ const out = [];
  for (let i = 0; i < 300 && out.length < GROUND.drifts && near.length; i++) {
    const s = near[Math.floor(rnd(i, 1, 401) * near.length)], a = rnd(i, 2, 402) * Math.PI * 2, d = 0.3 + rnd(i, 3, 403) * 1.1, r = 0.55 + rnd(i, 4, 404) * 0.55;
    let x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
    if (i % 2) { // every other drift lies out along the boards, a step or three from their edge
      const [x0, z0, x1, z1] = LOOP[Math.floor(rnd(i, 14, 405) * LOOP.length)], t = rnd(i, 15, 406), len = Math.hypot(x1 - x0, z1 - z0), side = rnd(i, 16, 407) < 0.5 ? -1 : 1, off = 1 + rnd(i, 17, 408) * 3;
      x = x0 + (x1 - x0) * t - ((z1 - z0) / len) * side * off; z = z0 + (z1 - z0) * t + ((x1 - x0) / len) * side * off;
    }
    if (!groundRoom(x, z, r * 0.6, 0.35) || waterGap(x, z) < 0.3 || out.some((p) => Math.hypot(x - p.x, z - p.z) < (r + p.r) * 0.8)) continue;
    out.push({ x: round2(x), z: round2(z), r: round2(r), i: out.length });
  }
  return out;
}
/** Moss: in damp places, a clump of three cushions. */
export function mossPlan() {
  /** @type {{ x: number, z: number, r: number, i: number }[]} */ const out = [];
  for (let i = 0; i < 600 && out.length < GROUND.moss; i++) {
    const x = B.minX + rnd(i, 5, 411) * (B.maxX - B.minX), z = B.minZ + rnd(i, 6, 412) * (B.maxZ - B.minZ), wg = waterGap(x, z), r = 0.5 + rnd(i, 7, 413) * 0.35;
    if (pathGap(x, z) > 8 || wg < 0.5 || wg > 5 || !groundRoom(x, z, r + 0.3, 0.5) || out.some((p) => Math.hypot(x - p.x, z - p.z) < 3.2)) continue;
    out.push({ x: round2(x), z: round2(z), r: round2(r), i: out.length });
  }
  return out;
}
/** River stones: along the stream's banks and the pond's rim, a few beside the boards. */
export function stonePlan() {
  /** @type {{ x: number, z: number, r: number, i: number }[]} */ const out = [];
  for (let i = 0; i < 900 && out.length < GROUND.stones; i++) {
    const x = B.minX + rnd(i, 8, 421) * (B.maxX - B.minX), z = B.minZ + rnd(i, 9, 422) * (B.maxZ - B.minZ), r = 0.16 + rnd(i, 10, 423) * rnd(i, 11, 424) * 0.34;
    const bank = streamGap(x, z) > 0.25 && streamGap(x, z) < 1.6, rim = pondGap(x, z) > 0.55 && pondGap(x, z) < 1.7, side = pathGap(x, z) < 2.6 && waterGap(x, z) > 1.5 && rnd(i, 12, 425) < 0.15;
    if (!(bank || rim || side) || pathGap(x, z) > 9 || !groundRoom(x, z, r, 0.45) || out.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + r + 0.6)) continue;
    out.push({ x: round2(x), z: round2(z), r: round2(r), i: out.length });
  }
  return out;
}
/** Pebble beds on the stream's banks (gravel the water has sorted). */
export function pebblePlan() {
  /** @type {{ x: number, z: number, r: number, i: number }[]} */ const out = [];
  for (let i = 0; i < 400 && out.length < GROUND.pebbles; i++) {
    const x = B.minX + 3 + rnd(i, 13, 431) * (B.maxX - B.minX - 6), z = B.minZ + rnd(i, 14, 432) * (B.maxZ - B.minZ);
    if (streamGap(x, z) < 0.3 || streamGap(x, z) > 1.2 || pathGap(x, z) > 11 || !groundRoom(x, z, 0.5, 0.45) || out.some((p) => Math.hypot(x - p.x, z - p.z) < 3)) continue;
    out.push({ x: round2(x), z: round2(z), r: 0.5, i: out.length });
  }
  return out;
}
/** Single fallen leaves strewn over the plain ground within a few steps of the boards. */
export function strayPlan() {
  /** @type {{ x: number, z: number, r: number, i: number }[]} */ const out = [];
  for (let i = 0; i < 700 && out.length < GROUND.strays; i++) {
    const [x0, z0, x1, z1] = LOOP[Math.floor(rnd(i, 18, 441) * LOOP.length)], t = rnd(i, 19, 442), len = Math.hypot(x1 - x0, z1 - z0), side = rnd(i, 20, 443) < 0.5 ? -1 : 1, off = 0.7 + rnd(i, 21, 444) * rnd(i, 22, 445) * 6;
    const x = x0 + (x1 - x0) * t - ((z1 - z0) / len) * side * off, z = z0 + (z1 - z0) * t + ((x1 - x0) / len) * side * off;
    if (!groundRoom(x, z, 0.2, 0.3) || waterGap(x, z) < 0.2) continue;
    out.push({ x: round2(x), z: round2(z), r: 0.2, i: out.length });
  }
  return out;
}
export const GROUND_PLAN = Object.freeze({ strays: Object.freeze(strayPlan()), drifts: Object.freeze(driftPlan()), moss: Object.freeze(mossPlan()), stones: Object.freeze(stonePlan()), pebbles: Object.freeze(pebblePlan()) });

/** What a tier draws: 'full', 'low' (about half the pieces and every second strip step) or 'none' (the bare rung). */
export function groundKind(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return 'none';
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return 'low';
  return 'full';
}

// ---- the drawing -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const MUD = [0x3e3226, 0x4a3b2b, 0x36302a], LITTER = [0x8a6f3e, 0x73622f, 0x5e4a2c, 0x9a8450, 0x6b5a34], MOSS = [0x55693a, 0x4b5f36, 0x66703f, 0x3f5232], STONE = [0x7c8078, 0x686e66, 0x8a8c80, 0x5c645c], SOIL = [0x5a4836, 0x4b3d30];
const WARM = new THREE.Color(0x55704a); // where a strip fades into the lawn

/** A growing set of triangles with per-vertex colours; `mesh()` makes the one mesh. */
function bucket(/** @type {string} */ name, /** @type {boolean} */ cast) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  return {
    name,
    tris: () => pos.length / 9,
    v(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ c) { pos.push(x, y, z); col.push(c.r, c.g, c.b); },
    /** A triangle that faces up (a flat piece: the order is fixed here). */
    up(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {THREE.Color} */ ca, /** @type {THREE.Color} */ cb, /** @type {THREE.Color} */ cc) {
      const n = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); // y of (b-a) x (c-a)
      const o = n >= 0 ? [a, b, c, ca, cb, cc] : [a, c, b, ca, cc, cb];
      for (let k = 0; k < 3; k++) this.v(/** @type {number[]} */ (o[k])[0], /** @type {number[]} */ (o[k])[1], /** @type {number[]} */ (o[k])[2], /** @type {THREE.Color} */ (o[k + 3]));
    },
    mesh(/** @type {THREE.Material} */ mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.name = name; m.castShadow = cast; m.receiveShadow = true;
      Object.assign(m.userData, { noMerge: true, noCast: !cast, noContactShadow: true });
      return m;
    },
  };
}
const pick = (/** @type {number[]} */ list, /** @type {number} */ k) => list[Math.floor(k * list.length) % list.length];
const shade = (/** @type {THREE.Color} */ c, /** @type {number} */ k) => c.multiplyScalar(k);

/** A strip along a stretch of ground: the inner edge dark and trodden, the outer one ragged and fading into the lawn's own colour. */
function strip(/** @type {ReturnType<typeof bucket>} */ b, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ side, /** @type {number} */ inner, /** @type {number} */ w0, /** @type {number} */ w1, /** @type {number} */ y, /** @type {number} */ seed) {
  const len = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / len) * side, nz = ((x1 - x0) / len) * side;
  const pt = (/** @type {number} */ px, /** @type {number} */ pz, /** @type {number} */ d) => [px + nx * d, y + (d - inner) * 0.004, pz + nz * d];
  const a = new THREE.Color(pick(MUD, rnd(seed, 1, 441))), edge = WARM.clone().lerp(new THREE.Color(pick(LITTER, rnd(seed, 2, 442))), 0.1);
  shade(a, 0.9 + rnd(seed, 3, 443) * 0.2);
  b.up(pt(x0, z0, inner), pt(x1, z1, inner), pt(x0, z0, inner + w0), a, a, edge);
  b.up(pt(x1, z1, inner), pt(x1, z1, inner + w1), pt(x0, z0, inner + w0), a, edge, edge);
}

/** Worn earth along the boards (both sides), the stream's two banks and the pond's rim. `step` is the spacing in metres. */
function wornEdges(/** @type {ReturnType<typeof bucket>} */ earth, /** @type {number} */ step) {
  let n = 0;
  for (const g of PATHS) {
    if (g.w > 2) continue; // the landing is short and wide
    for (const [x0, z0, x1, z1] of g.segs) {
      const len = Math.hypot(x1 - x0, z1 - z0), cnt = Math.max(1, Math.round(len / step));
      for (let k = 0; k < cnt; k++) {
        const ax = x0 + ((x1 - x0) * k) / cnt, az = z0 + ((z1 - z0) * k) / cnt, bx = x0 + ((x1 - x0) * (k + 1)) / cnt, bz = z0 + ((z1 - z0) * (k + 1)) / cnt;
        if (streamGap((ax + bx) / 2, (az + bz) / 2) < 0.4 || pondGap((ax + bx) / 2, (az + bz) / 2) < 1) continue; // over the water the boards are bridge
        for (const side of [-1, 1]) { n++; strip(earth, ax, az, bx, bz, side, g.w / 2 - 0.05, 0.3 + rnd(n, 1, 451) * 0.4, 0.3 + rnd(n, 2, 452) * 0.4, 0.022, n); }
      }
    }
  }
  const P = STREAM.points;
  for (let i = 0; i < P.length - 1; i++) { // the banks: mud at the water's edge, litter beyond
    const [ax, az] = P[i], [bx, bz] = P[i + 1], len = Math.hypot(bx - ax, bz - az), cnt = Math.round(len / (step * 0.8));
    for (let k = 0; k < cnt; k++) {
      const px = ax + ((bx - ax) * k) / cnt, pz = az + ((bz - az) * k) / cnt, qx = ax + ((bx - ax) * (k + 1)) / cnt, qz = az + ((bz - az) * (k + 1)) / cnt;
      if (pathGap((px + qx) / 2, (pz + qz) / 2) < 0.5) continue;
      for (const side of [-1, 1]) { n++; strip(earth, px, pz, qx, qz, side, STREAM.width / 2 - 0.2, 0.5 + rnd(n, 3, 453) * 0.6, 0.5 + rnd(n, 4, 454) * 0.6, 0.03, n + 77); }
    }
  }
  const segs = Math.round(26 / (step / 2.4)); // the pond's rim, a ring of mud
  for (let k = 0; k < segs; k++) {
    const a0 = (k / segs) * Math.PI * 2, a1 = ((k + 1) / segs) * Math.PI * 2, rr = POND.r + 0.3;
    const mx = POND.x + Math.cos((a0 + a1) / 2) * (POND.r + 1);
    if (pathGap(mx, POND.z + Math.sin((a0 + a1) / 2) * (POND.r + 1)) < 0.3) continue;
    const m = new THREE.Color(pick(MUD, rnd(k, 5, 455))), e = WARM.clone().lerp(new THREE.Color(pick(LITTER, rnd(k, 6, 456))), 0.1);
    const w = 0.5 + rnd(k, 7, 457) * 0.6, o = (/** @type {number} */ a, /** @type {number} */ d) => [POND.x + Math.cos(a) * (rr + d), 0.03 + d * 0.004, POND.z + Math.sin(a) * (rr + d)];
    earth.up(o(a0, 0), o(a1, 0), o(a0, w), m, m, e); earth.up(o(a1, 0), o(a1, w), o(a0, w), m, e, e);
  }
}

/** One narrow lance-shaped bamboo leaf lying on the ground: a tip, a base and two shoulders (two triangles). */
function leaf(/** @type {ReturnType<typeof bucket>} */ earth, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y, /** @type {number} */ yaw, /** @type {number} */ len, /** @type {number} */ wd, /** @type {THREE.Color} */ lc) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const tip = [x + sy * len / 2, y + 0.012, z + cy * len / 2], base = [x - sy * len / 2, y, z - cy * len / 2], l = [x + cy * wd - sy * len * 0.1, y + 0.006, z - sy * wd - cy * len * 0.1], r = [x - cy * wd - sy * len * 0.1, y + 0.006, z + sy * wd - cy * len * 0.1];
  earth.up(tip, l, r, lc, lc, lc); earth.up(base, r, l, lc, lc, lc);
}

/** A drift of fallen bamboo leaves: a dark damp bed and narrow lance-shaped leaves lying every way across it. */
function drift(/** @type {ReturnType<typeof bucket>} */ earth, /** @type {{ x: number, z: number, r: number, i: number }} */ d, /** @type {number} */ leaves) {
  const bed = new THREE.Color(pick(LITTER, rnd(d.i, 1, 461))).multiplyScalar(0.42), ring = new THREE.Color(0x5d7d4c).lerp(bed, 0.1);
  const N = 7, pts = [];
  for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2 + rnd(d.i, k, 463) * 0.5, rr = d.r * (0.65 + rnd(d.i, k + 9, 464) * 0.5); pts.push([d.x + Math.cos(a) * rr, 0.026, d.z + Math.sin(a) * rr]); }
  const c = [d.x, 0.034, d.z];
  for (let k = 0; k < N; k++) earth.up(c, pts[k], pts[(k + 1) % N], bed, ring, ring);
  for (let k = 0; k < leaves; k++) {
    const a = rnd(d.i, k + 20, 465) * Math.PI * 2, dist = Math.sqrt(rnd(d.i, k + 40, 466)) * d.r * 0.95, x = d.x + Math.cos(a) * dist, z = d.z + Math.sin(a) * dist;
    const yaw = rnd(d.i, k + 60, 467) * Math.PI * 2, len = 0.2 + rnd(d.i, k + 80, 468) * 0.16, wd = len * (0.07 + rnd(d.i, k + 100, 469) * 0.04), y = 0.04 + rnd(d.i, k + 120, 470) * 0.02;
    leaf(earth, x, z, y, yaw, len, wd, new THREE.Color(pick(LITTER, rnd(d.i, k + 140, 471))).multiplyScalar(0.7 + rnd(d.i, k + 160, 472) * 0.35));
  }
}

/** A squashed, lumpy icosahedron (20 faces): a moss cushion or a river stone. Neighbouring corners move together, so it has no cracks. Colour follows the face's slope: `top` where it looks up, `side` where it does not. */
function lump(/** @type {ReturnType<typeof bucket>} */ b, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ h, /** @type {number} */ yaw, /** @type {number} */ seed, /** @type {number} */ buried, /** @type {number[]} */ tops, /** @type {number[]} */ sides, tet = false) {
  const g = tet ? new THREE.TetrahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const top = new THREE.Color(pick(tops, rnd(seed, 1, 481))), side = new THREE.Color(pick(sides, rnd(seed, 2, 482)));
  const world = (/** @type {number} */ i) => {
    const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i), j = 0.78 + 0.44 * hash01(Math.round(ux * 40), Math.round(uz * 40), seed * 7 + Math.round(uy * 40));
    const lx = ux * j * rx * (0.85 + 0.3 * rnd(seed, 3, 483)), lz = uz * j * rx, ly = Math.max(uy, -0.2) * j * h;
    return [x + lx * cy + lz * sy, ly + h * buried, z - lx * sy + lz * cy];
  };
  for (let f = 0; f < p.count; f += 3) {
    const a = world(f), c1 = world(f + 1), c2 = world(f + 2);
    const ay = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
    const k = Math.max(0, Math.min(1, ay * 1.4 + 0.15)), col = side.clone().lerp(top, k).multiplyScalar(0.8 + 0.4 * hash01(f, seed, 484));
    for (const v of [a, c1, c2]) b.v(v[0], v[1], v[2], col);
  }
  g.dispose();
}

/** @returns {{ meshes: THREE.Mesh[], dispose(): void, tris(): number }} */
export function createGroundDetail(/** @type {'full' | 'low' | 'none'} */ kind) {
  if (kind === 'none') return { meshes: [], dispose() {}, tris: () => 0 };
  const low = kind === 'low', keep = (/** @type {{ i: number }} */ p) => !low || p.i % 2 === 0;
  const earth = bucket('bamboo-ground:earth', false), hard = bucket('bamboo-ground:stones', true);
  wornEdges(earth, GROUND.pathStep * (low ? 2.4 : 1));
  for (const p of GROUND_PLAN.strays) if (keep(p)) leaf(earth, p.x, p.z, 0.03, rnd(p.i, 1, 511) * 6.28, 0.22 + rnd(p.i, 2, 512) * 0.18, 0.022 + rnd(p.i, 3, 513) * 0.012, new THREE.Color(pick(LITTER, rnd(p.i, 4, 514))).multiplyScalar(0.8 + rnd(p.i, 5, 515) * 0.5));
  for (const d of GROUND_PLAN.drifts) if (keep(d)) drift(earth, d, GROUND.leavesPer);
  for (const m of GROUND_PLAN.moss) {
    if (!keep(m)) continue;
    for (let k = 0; k < 2; k++) { // a clump of two cushions
      const a = rnd(m.i, k, 491) * Math.PI * 2, d = k === 0 ? 0 : m.r * (0.7 + rnd(m.i, k + 5, 492) * 0.4), r = m.r * (k === 0 ? 1 : 0.55 + rnd(m.i, k + 9, 493) * 0.25);
      lump(hard, m.x + Math.cos(a) * d, m.z + Math.sin(a) * d, r, 0.07 + rnd(m.i, k + 3, 494) * 0.04, rnd(m.i, k + 1, 495) * 6.28, m.i * 5 + k + 1, 0.15, MOSS, [0x34442a, 0x3b4a2c]);
    }
  }
  for (const s of GROUND_PLAN.stones) if (keep(s)) lump(hard, s.x, s.z, s.r, Math.min(0.17, s.r * (0.5 + rnd(s.i, 1, 496) * 0.25)), rnd(s.i, 2, 497) * 6.28, s.i * 3 + 100, 0.25, rnd(s.i, 3, 498) < 0.4 ? MOSS : STONE, STONE);
  for (const p of GROUND_PLAN.pebbles) {
    if (!keep(p)) continue;
    for (let k = 0; k < 7; k++) { // a bed of small stones
      const a = rnd(p.i, k, 501) * Math.PI * 2, d = rnd(p.i, k + 6, 502) * 0.45;
      lump(hard, p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 0.07 + rnd(p.i, k + 12, 503) * 0.05, 0.05, rnd(p.i, k, 504) * 6.28, p.i * 11 + k + 300, 0.2, STONE, SOIL, true);
    }
  }
  const mats = [litMaterial(0xffffff, { vertexColors: true, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 })];
  const meshes = [earth.mesh(mats[0]), hard.mesh(mats[1])];
  return { meshes, tris: () => earth.tris() + hard.tris(), dispose() { for (const m of meshes) m.geometry.dispose(); for (const m of mats) m.dispose(); } };
}
