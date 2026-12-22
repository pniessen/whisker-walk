// ARCHES beauty pass: THE FIRST VIEW (lazy: loaded with the life, never at start-up). What a child sees in the first ten seconds, landing to the first bend, was a wide bare red plain with flat
// pizza-like potholes. Sandstone that has weathered off the ledges lies where the rock sheds it: flat flagstone fragments (a pale cap, a darker edge) in small drifts along the first routes and
// the island between the two ways out of the landing, and each dry pothole (a real basin of baked silt) gets its curled mud plates and a few rim stones. All seeded by position (hash01), static
// (so reduced motion is the same still frame), ONE merged draw, no collider (every piece is a low flagstone, never taller than a paw), no light. LOW keeps half, LITE none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as P from './archesplan.js';

/** @typedef {{ kind: 'slab' | 'plate', x: number, z: number, r: number, h: number, yaw: number, seed: number, tilt: number }} FirstViewPiece */
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const freeze = Object.freeze;

/** The zone the first view covers: the landing shelf, the first route and the pothole flats, to the first bend and the maze's west side. */
export const ZONE = freeze({ minX: -46, maxX: -1, minZ: -2, maxZ: 34 });
/** The island between the two ways out of the landing (the wide west slope and the first route): a drift of flagstone that makes it a place, not a fork in nothing. */
const ISLAND = freeze([[-35, 20], [-35.8, 16.5], [-34.2, 23], [-37, 26.5], [-43.5, 21], [-44, 16], [-32.5, 26.5], [-30, 22], [-41.5, 12], [-37, 31.5], [-43, 30], [-33.5, 30.5]]);

/** Whether a piece of radius `r` may lie at (x, z): in the zone, off every path, clear of colliders, spawn, landing cairn and potholes. */
function free(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {readonly { x: number, z: number, r: number }[]} */ solids, /** @type {readonly { x: number, z: number, across: number }[]} */ holes, gap = 0.7) {
  if (x < ZONE.minX || x > ZONE.maxX || z < ZONE.minZ || z > ZONE.maxZ) return false;
  if (P.pathGap(x, z) < gap + r) return false;
  if (Math.hypot(x - P.ARCHES_SPAWN.x, z - P.ARCHES_SPAWN.z) < 3) return false;
  if (Math.hypot(x - P.LANDING.x, z - P.LANDING.z) < 3) return false;
  for (const c of solids) if (Math.hypot(x - c.x, z - c.z) < c.r + r + 0.35) return false;
  for (const h of holes) if (Math.hypot(x - h.x, z - h.z) < h.across / 2 + 0.2 + r) return false;
  for (const p of P.ARCHES_POIS) if (Math.hypot(x - p.x, z - p.z) < 1.2 + r) return false;
  return true;
}

/** Every piece of the first view: flagstone drifts (one larger stone and its smaller neighbours) and, in each pothole, curled mud plates and rim stones. Pure: the same pieces every time. */
export function firstViewPieces() {
  const solids = P.archesColliders(), holes = P.potholes();
  /** @type {FirstViewPiece[]} */ const out = [];
  const add = (/** @type {FirstViewPiece['kind']} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ tilt = 0) =>
    out.push(freeze({ kind, x: round2(x), z: round2(z), r: round2(r), h: round2(h), yaw: round2(hash01(x, z, 5) * 6.283), seed: Math.floor(hash01(x, z, 6) * 9999), tilt }));
  /** One drift: a big flagstone at (cx, cz) and `n` smaller ones round it, each only if it has room. */
  const drift = (/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ big, /** @type {number} */ n, /** @type {number} */ salt) => {
    if (!free(cx, cz, big, solids, holes)) return false;
    add('slab', cx, cz, big, 0.1 + big * 0.28);
    for (let k = 0; k < n; k++) {
      const a = hash01(cx, cz, salt + k) * 6.283, d = big + 0.2 + hash01(cz, cx, salt + k) * 0.5, r = big * (0.3 + hash01(cx, k, salt) * 0.3);
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (free(x, z, r, solids, holes)) add('slab', x, z, r, 0.05 + r * 0.3);
    }
    return true;
  };
  for (const [x, z] of ISLAND) drift(x, z, 0.5, 3, 20);
  // drifts along the routes: walk each route's first stretch, a seeded side and distance off its edge
  const routes = [[-40, 28, -22, 12], [-22, 12, 0, 16], [0, 16, 0, 2]];
  routes.forEach(([ax, az, bx, bz], ri) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.floor(len / 2.6);
    for (let i = 1; i < n; i++) {
      const t = (i + hash01(ri, i, 31) * 0.8) / n, side = hash01(ri, i, 32) < 0.5 ? -1 : 1, off = 1.3 + hash01(ri, i, 33) * 3.4;
      const nx = -(bz - az) / len, nz = (bx - ax) / len;
      drift(ax + (bx - ax) * t + nx * side * off, az + (bz - az) * t + nz * side * off, 0.28 + hash01(ri, i, 34) * 0.3, 2 + (i % 2), 40 + i);
    }
  });
  // the open flats: a few drifts further out so the middle distance is not bare
  for (let i = 0; i < 40; i++) {
    const x = ZONE.minX + hash01(i, 1, 51) * (ZONE.maxX - ZONE.minX), z = ZONE.minZ + hash01(i, 2, 51) * (ZONE.maxZ - ZONE.minZ);
    if (P.pathGap(x, z) < 9 && out.length < 46) drift(x, z, 0.26 + hash01(i, 3, 51) * 0.3, 1 + (i % 3), 60 + i);
  }
  // the dry potholes: curled plates of baked silt across the floor, and a few stones lying on the lip
  holes.forEach((p, i) => {
    for (let k = 0; k < 6; k++) {
      const a = hash01(i, k, 71) * 6.283, d = Math.sqrt(hash01(i, k, 72)) * (p.across / 2 - 0.25);
      add('plate', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 0.16 + hash01(i, k, 73) * 0.12, 0.05, 0.25 + hash01(i, k, 74) * 0.3);
    }
    for (let k = 0; k < 3; k++) {
      const a = hash01(i, k, 75) * 6.283, d = p.across / 2 + 0.28;
      const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      if (P.pathGap(x, z) > 0.8) add('slab', x, z, 0.14 + hash01(i, k, 76) * 0.1, 0.1);
    }
  });
  return out;
}

/** Which pieces a tier keeps: HIGH all, LOW the half with the lowest hash of their place, LITE none. */
export function firstViewForTier(/** @type {FirstViewPiece[]} */ pieces, /** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'lite') return [];
  if (tier === 'high') return pieces;
  const order = pieces.map((s, i) => ({ i, h: hash01(s.x, s.z, 91) })).sort((a, b) => a.h - b.h || a.i - b.i);
  const keep = new Set(order.slice(0, Math.floor(pieces.length / 2)).map((o) => o.i));
  return pieces.filter((_s, i) => keep.has(i));
}

const CAP = [0xcb8458, 0xc27a50, 0xd48e62], EDGE = [0x9f5534, 0x934c32, 0xa95a3a], PLATE = [0xb07048, 0xa46444], CURL = 0x703f2a;
const _k = new THREE.Color();
const col = (/** @type {number} */ hex, /** @type {number} */ k) => { _k.setHex(hex); return [_k.r * k, _k.g * k, _k.b * k]; }; // linear working colour, like every other vertex colour

/** Appends one piece's triangles (positions and colours) to the arrays: a flagstone is a five-sided slab (13 triangles), a mud plate a tilted pentagon (3). */
function mesh(/** @type {FirstViewPiece} */ s, /** @type {number[]} */ pos, /** @type {number[]} */ clr) {
  const rim = [], N = 5;
  for (let i = 0; i < N; i++) rim.push([(i / N) * 6.283 + hash01(s.seed, i, 1) * 0.5, s.r * (0.72 + hash01(s.seed, i, 2) * 0.4)]);
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  const at = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz) => [s.x + c * px + n * pz, py, s.z - n * px + c * pz];
  const put = (/** @type {number[][]} */ tri, /** @type {number[][]} */ k) => { for (let j = 0; j < 3; j++) { pos.push(...tri[j]); clr.push(...k[j]); } };
  const tintK = 0.92 + hash01(s.seed, 3, 3) * 0.16;
  if (s.kind === 'plate') {
    const base = col(PLATE[s.seed % 2], tintK), dark = col(CURL, 1);
    const top = rim.map(([a, d], i) => at(Math.cos(a) * d, 0.03 + (i === 0 || i === 1 ? s.tilt * s.r : 0.0), Math.sin(a) * d)); // one edge curled up
    const k = rim.map((_r, i) => (i === 0 || i === 1 ? dark : base));
    for (let i = 1; i < N - 1; i++) put([top[0], top[i], top[i + 1]], [k[0], k[i], k[i + 1]]);
    return;
  }
  const cap = col(CAP[s.seed % 3], tintK), edge = col(EDGE[s.seed % 3], tintK);
  const tilt = (hash01(s.seed, 4, 4) - 0.5) * 0.3;
  const top = rim.map(([a, d]) => at(Math.cos(a) * d * 0.9, s.h + Math.cos(a) * d * tilt, Math.sin(a) * d * 0.9));
  const foot = rim.map(([a, d]) => at(Math.cos(a) * d * 1.12, -0.05, Math.sin(a) * d * 1.12)); // the foot sits in the ground
  for (let i = 1; i < N - 1; i++) put([top[0], top[i], top[i + 1]], [cap, cap, cap]);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    put([foot[i], foot[j], top[j]], [edge, edge, edge]);
    put([foot[i], top[j], top[i]], [edge, edge, edge]);
  }
}

/** The first view as one kit-shaped result ({ object, update, dispose, stats }): a single merged mesh, static. */
export function makeFirstView(/** @type {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} */ o = {}) {
  const pieces = firstViewForTier(firstViewPieces(), tierName(o.tier));
  const group = new THREE.Group();
  group.name = 'archesfirstview';
  if (!pieces.length) return { object: group, update() {}, dispose() {}, stats: { count: 0, triangles: 0, draws: 0 } };
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const clr = [];
  for (const s of pieces) mesh(s, pos, clr);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  geo.computeVertexNormals();
  const material = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, material);
  m.receiveShadow = true;
  group.add(m);
  return { object: group, update() {}, dispose() { geo.dispose(); material.dispose(); }, stats: { count: pieces.length, triangles: pos.length / 9, draws: 1 } };
}

/** Wraps the life's maker so the first view comes and goes with the life. @template {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} C @template {{ group: THREE.Object3D, dispose: () => void }} L @param {(ctx: C) => L} createLife */
export function withFirstView(createLife) {
  return (/** @type {C} */ ctx) => {
    const life = createLife(ctx);
    const fv = makeFirstView({ tier: ctx?.tier, reducedMotion: !!ctx?.reducedMotion });
    life.group.add(fv.object);
    return {
      ...life,
      dispose() { life.group.remove(fv.object); fv.dispose(); life.dispose(); },
    };
  };
}
