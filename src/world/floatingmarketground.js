// FLOATING MARKET: THE GROUND (beauty pass). The banks were one flat green sheet. This pass paints the lawn's own surface (the nature kit's painted ground, no sheet laid on top) like a real tropical canal bank: lush, sun-dried and bare earth that softens into the lawn, a worn
// earth edge along both plank walks, leaf litter under every palm, a trodden track from each stilt-house ladder to the far walk,
// then (standing up, so the cat sees them from the path) clumps of long lalang-type grass in three greens and straw, river stones in the colours of a canal bed (grey-green, tan, slate) along the walk edges,
// and fallen dry palm fronds beside the palms. Nature is true: a canal bank in warm wet country is trodden earth, tall grass, river stones and palm litter, not mown turf.
// Look only: TWO new draws (the standing clumps, stones and fronds, and the kit's tufts, stones and pebbles; the painted lawn is no new draw), no collider (nothing is taller than 1.1 m, long grass the cat walks through and every piece lies off the walks and clear of every
// collider), no light, no words, no random draw (seeded streams, the same every walk), nothing moves, so reduced motion shows the same frame. LOW keeps every other piece (about half the triangles), LITE (bare, rung 7
// or more) none. Lazy: part of the stage (floatingmarketstageb.js wraps the life slot with addGroundCover); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './floatingmarketplan.js';
import { makePaintedGround, makeGroundDressing, dressingPlacements } from './natureground.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
export const GROUND_LIMITS = Object.freeze({ triangles: 2500, draws: 2, x: 36, nearZ: 12, farZ: -12, edgeZ: 23.8 });
const GRASS = 0x609a48; // the lawn as it renders (measured on the pictures: the lawn is about 5% darker than the plain colour 0x6aa850 drawn the same way)
const EARTH = [0xa88460, 0x9c6f48, 0xb59468], LOAM = 0x5d4a30, LUSH = 0x3f7a30, DRY = 0xc4b45a;
const TUFT = [0x4f9040, 0x6aa850, 0x86b04e, 0xc6b872];
const STONE = [0x6c7168, 0x85775e, 0x50564f, 0x767b70];
const FROND = [0x8a6a35, 0xa38645, 0x6a8a3a];
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function groundLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** @typedef {{ x: number, z: number, yaw: number, len: number, seed: number }} Track */
/** @typedef {{ x: number, z: number, s: number, tone: number, yaw: number, blades: number }} Tuft */
/** @typedef {{ x: number, z: number, s: number, tone: number, yaw: number }} Stone */
/** @typedef {{ x: number, z: number, yaw: number, len: number, tone: number }} Frond */
/** @typedef {{ palms: { x: number, z: number, r: number }[], tracks: Track[], tufts: Tuft[], stones: Stone[], fronds: Frond[] }} GroundPlan */

/** @type {{ x: number, z: number, r: number }[] | null} */ let colliderCache = null;
const colliders = () => (colliderCache ??= P.floatingMarketColliders());
/** True where a piece of radius r may lie: on a bank, `walk` metres off the walks, clear of every collider, the steps and the water. */
export function groundFree(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, walk = 0.25) {
  if (Math.abs(x) > GROUND_LIMITS.x - 0.5 || Math.abs(z) > GROUND_LIMITS.edgeZ || P.inWater(x, z)) return false;
  if (P.pathGap(x, z) < walk + r) return false;
  if (Math.hypot(x - P.STEPS.x, z - P.STEPS.z) < 2.5 + r) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.2 + r);
}

/** Every piece's place, as plain numbers. `level` 'high' is all, 'low' every other piece (and the edge ribbons at twice the step), 'lite' nothing. */
export function groundPlan(level = 'high') {
  /** @type {GroundPlan} */
  const out = { palms: [], tracks: [], tufts: [], stones: [], fronds: [] };
  if (level === 'lite') return out;
  /** @type {<T>(a: T[]) => T[]} */ const half = (a) => (level === 'low' ? a.filter((_, i) => i % 2 === 0) : a);
  const rnd = mulberry32(0x6a31);
  for (const t of P.palms()) out.palms.push({ x: t.x, z: t.z, r: 1.15 * t.s });
  out.palms = half(out.palms);
  // a trodden track from each stilt-house ladder (x - 0.5 s, z + 1.1 s) back to the far walk's north edge (z -12)
  for (const h of P.stiltHouses()) {
    const z0 = h.z + 1.75 * h.s, len = -12.05 - z0;
    if (len > 0.5) out.tracks.push({ x: r2(h.x - 0.5 * h.s), z: -12.05, yaw: (hash01(h.x, h.z, 31) - 0.5) * 0.3, len: r2(len), seed: out.tracks.length });
  }
  out.tracks = half(out.tracks);
  // long grass: clumpy (a 3 m cell must be 'grown'), thickest within 5 m of the walks
  for (let i = 0; i < 1500 && out.tufts.length < 44; i++) {
    const side = rnd() < 0.5 ? 1 : -1, x = -34.5 + rnd() * 69, near = rnd() < 0.75, dz = near ? 0.5 + rnd() * 4.5 : 5 + rnd() * 6.2, z = side * (12 + dz);
    const s = 0.8 + rnd() * 0.4;
    if (hash01(Math.floor(x / 3), Math.floor(z / 3), 5) > 0.62) continue;
    if (!groundFree(x, z, 0.35 * s)) continue;
    if (out.tufts.some((t) => Math.hypot(t.x - x, t.z - z) < 0.4 * (t.s + s))) continue;
    out.tufts.push({ x: r2(x), z: r2(z), s: r2(s), tone: Math.floor(rnd() * TUFT.length), yaw: rnd() * Math.PI * 2, blades: 4 });
  }
  out.tufts = half(out.tufts);
  // river stones: two or three at each spot along the walks' grassy edges and on the far bank's strip (z -9.65)
  for (const [gx, gz] of [[-31, 12.7], [-19, 13.2], [-9, 12.6], [3, 13.1], [14, 12.7], [24, 13.3], [32, 12.6], [-33, -12.7], [-22, -13.1], [-12, -12.7], [-2, -13.2], [10, -12.6], [20, -13.2], [30, -12.8], [-26, -9.65], [-4, -9.65], [16, -9.65]]) {
    const strip = gz === -9.65;
    for (let k = 0; k < 2; k++) {
      const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * (strip ? 0.08 : 0.7), s = strip ? 0.1 : 0.14 + rnd() * 0.2;
      const tone = Math.floor(rnd() * STONE.length), yaw = rnd() * Math.PI;
      if (!(strip ? groundFree(x, z, s, 0.05) : groundFree(x, z, s))) continue;
      out.stones.push({ x: r2(x), z: r2(z), s: r2(s), tone, yaw });
    }
  }
  out.stones = half(out.stones.slice(0, 22));
  // fallen palm fronds: up to two beside each palm, lying flat, both ends clear of the walks and every collider
  for (const t of P.palms()) {
    for (let k = 0; k < 2; k++) {
      const a = hash01(t.x, t.z, 41 + k) * Math.PI * 2, d = 0.8 + hash01(t.x, t.z, 43 + k) * 1.1, len = 1.1 + hash01(t.x, t.z, 45 + k) * 0.7;
      const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, yaw = hash01(t.x, t.z, 47 + k) * Math.PI;
      const ends = [-0.5, 0.5].map((q) => [x + Math.cos(yaw) * len * q, z + Math.sin(yaw) * len * q]);
      if (!groundFree(x, z, 0.2) || !ends.every(([ex, ez]) => groundFree(ex, ez, 0.1))) continue;
      out.fronds.push({ x: r2(x), z: r2(z), yaw, len: r2(len), tone: (k + Math.floor(hash01(t.x, t.z, 49) * 3)) % 3 });
    }
  }
  out.fronds = half(out.fronds.slice(0, 18));
  return out;
}

const _a = new THREE.Color(), _b = new THREE.Color();
/** A growing triangle soup with a colour and a normal per vertex. */
function soup() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const nor = [];
  return {
    /** One vertex pushed: (x, y, z), its colour (hex a eased towards hex b by t, nudged by jit), its normal. */
    v(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t, /** @type {number[]} */ n = [0, 1, 0], jit = 0) {
      _a.setHex(a); _b.setHex(b); _a.lerp(_b, t);
      if (jit) _a.offsetHSL(jit * 0.01, 0, jit * 0.05);
      pos.push(x, y, z); col.push(_a.r, _a.g, _a.b); nor.push(n[0], n[1], n[2]);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      return g;
    },
  };
}
/** @typedef {ReturnType<typeof soup>} Soup */

/** One long-grass clump: `blades` arching blades of three triangles each (root, bend, tip), dark at the root and pale at the tip. */
function clump(/** @type {Soup} */ s, /** @type {Tuft} */ t) {
  const hex = TUFT[t.tone], h = 0.8 * t.s, dark = 0x2f5a26, pale = 0xd9d27a;
  for (let i = 0; i < t.blades; i++) {
    const a = t.yaw + (i / t.blades) * Math.PI * 2 + hash01(t.x + i, t.z, 51) * 0.5, ox = Math.cos(a), oz = Math.sin(a), tx = -oz, tz = ox;
    const bh = h * (0.7 + 0.5 * hash01(t.x, t.z + i, 53)), wd = 0.1 * t.s, bx = t.x + ox * 0.04, bz = t.z + oz * 0.04;
    const mx = bx + ox * bh * 0.18, mz = bz + oz * bh * 0.18, my = bh * 0.55, ex = bx + ox * bh * 0.55, ez = bz + oz * bh * 0.55, ey = bh * 0.92, n = [ox * 0.4, 0.9, oz * 0.4];
    s.v(bx - tx * wd, 0, bz - tz * wd, dark, hex, 0, n); s.v(bx + tx * wd, 0, bz + tz * wd, dark, hex, 0, n); s.v(mx + tx * wd * 0.6, my, mz + tz * wd * 0.6, hex, hex, 0, n);
    s.v(bx - tx * wd, 0, bz - tz * wd, dark, hex, 0, n); s.v(mx + tx * wd * 0.6, my, mz + tz * wd * 0.6, hex, hex, 0, n); s.v(mx - tx * wd * 0.6, my, mz - tz * wd * 0.6, hex, hex, 0, n);
    s.v(mx - tx * wd * 0.6, my, mz - tz * wd * 0.6, hex, hex, 0, n); s.v(mx + tx * wd * 0.6, my, mz + tz * wd * 0.6, hex, hex, 0, n); s.v(ex, ey, ez, hex, pale, 0.3, n);
  }
}

/** One river stone: a squashed twenty-faced pebble, part sunk, each corner a little out of true, each face a touch lighter or darker. */
function stone(/** @type {Soup} */ s, /** @type {Stone} */ t) {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, hex = STONE[t.tone];
  const k = (/** @type {number} */ i) => 0.85 + 0.3 * hash01(Math.round(p.getX(i) * 9) + t.x * 3, Math.round(p.getZ(i) * 9) + Math.round(p.getY(i) * 9), 57 + t.z);
  const cy = Math.cos(t.yaw), sy = Math.sin(t.yaw);
  for (let f = 0; f < p.count / 3; f++) {
    const v = [0, 1, 2].map((q) => {
      const i = f * 3 + q, r = k(i), lx = p.getX(i) * r * t.s * 1.25, ly = p.getY(i) * r * t.s * 0.75, lz = p.getZ(i) * r * t.s;
      return new THREE.Vector3(t.x + lx * cy - lz * sy, Math.max(0, ly + t.s * 0.28), t.z + lx * sy + lz * cy);
    });
    const n = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0])).normalize(), j = hash01(f, t.x, 59 + Math.round(t.z)) - 0.5;
    for (const q of v) s.v(q.x, q.y, q.z, hex, 0xffffff, 0.02 + (n.y > 0.5 ? 0.06 : 0), [n.x, n.y, n.z], j);
  }
  g.dispose();
}

/** One fallen palm frond: a spine and a pointed leaf shape either side, lying flat and a little arched, darker along the spine. */
function frond(/** @type {Soup} */ s, /** @type {Frond} */ f) {
  const hex = FROND[f.tone], cy = Math.cos(f.yaw), sy = Math.sin(f.yaw), W = [0.03, 0.2, 0.17, 0], T = [-0.5, -0.17, 0.17, 0.5];
  const pt = (/** @type {number} */ i, /** @type {number} */ side) => {
    const along = T[i] * f.len, wide = side * W[i] * (f.len / 1.4);
    return [f.x + cy * along - sy * wide, 0.03 + 0.05 * Math.sin((i / 3) * Math.PI) + (side ? 0 : 0.015), f.z + sy * along + cy * wide];
  };
  const v = (/** @type {number[]} */ p, /** @type {number} */ edge) => s.v(p[0], p[1], p[2], hex, 0x3a2a14, edge ? 0 : 0.35, [0, 1, 0]);
  for (let i = 0; i < 3; i++) {
    const a = pt(i, -1), b = pt(i, 1), c = pt(i + 1, -1), d = pt(i + 1, 1), m = pt(i, 0), n = pt(i + 1, 0);
    v(a, 1); v(m, 0); v(n, 0);
    v(m, 0); v(b, 1); v(n, 0);
    if (i < 2) { v(a, 1); v(n, 0); v(c, 1); v(n, 0); v(b, 1); v(d, 1); }
  }
}

/** The standing pieces: clumps, stones, fronds. */
export function detailGeometry(/** @type {GroundPlan} */ plan) {
  const s = soup();
  for (const t of plan.tufts) clump(s, t);
  for (const t of plan.stones) stone(s, t);
  for (const f of plan.fronds) frond(s, f);
  return s.geometry();
}

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const TRACKS = () => P.stiltHouses().map((h) => ({ w: 0.8, segs: [[h.x - 0.5 * h.s, h.z + 1.75 * h.s, h.x - 0.5 * h.s, -12]] }));
/** The recipe: the whole 72 x 48 m floor, edge to edge, in a warm wet country's colours (the kit's turf is the lawn; its zones are the canal bank's own: sun-dried straw, lush damp moss, bare trodden earth, palm litter, worn verges, the tracks from the ladders). */
export function groundRecipe() {
  return {
    ground: /** @type {const} */ ('turf'),
    colours: [0xa2de74, 0x8ed066, 0xcad67c, 0xaee676], // the lawn's own bright morning greens (the kit's turf is darker)
    box: { minX: -42, maxX: 42, minZ: -28, maxZ: 28 },
    size: 512,
    seed: 23,
    paths: P.PATHS,
    trees: P.palms().map((t) => ({ x: t.x, z: t.z, r: 0.55 * t.s })),
    zones: /** @type {Zone[]} */ ([
      { near: 'noise', scale: 11, within: 0.55, ground: 'straw', amount: 0.5, modeAmount: 0.1, wobble: 2 }, // sun-dried stretches
      { near: 'noise', scale: 7, within: 0.6, ground: 'moss', amount: 0.3, modeAmount: 0.1 }, // lush damp stretches
      { near: 'noise', scale: 4.5, within: 0.78, ground: 'packedEarth', amount: 0.45, modeAmount: 0 }, // bare trodden earth
      { near: (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(z) - 21.5, from: 0, within: 2.5, ground: 'moss', amount: 0.3, wobble: 2 }, // the outer edge, damp and lush
      { near: 'path', from: 0.1, within: 3.2, ground: 'packedEarth', amount: 0.42, wobble: 1.2 }, // the worn earth beside the planks
      { near: 'path', from: 0.1, within: 1.1, ground: 'mud', amount: 0.35, wobble: 0.5 }, // and its dark damp lip
      { near: TRACKS(), from: 0, within: 0.9, ground: 'packedEarth', amount: 0.75, wobble: 0.5 }, // the tracks from the ladders
    ]),
    key: 'floatingmarket',
  };
}

/** Where the kit's own tufts, stones and pebbles may lie: on a bank, off the walks, the steps, the water and every collider. */
export function dressingSpots() {
  return dressingPlacements({ box: { minX: -34.5, maxX: 34.5, minZ: -23.3, maxZ: 23.3 }, seed: 31, tufts: 14, stones: 6, pebbles: 60, paths: P.PATHS, avoid: (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => !groundFree(x, z, r, 0.2) });
}

/** @typedef {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} FmLife */
/** Paints the lawn itself (no new draw), adds the standing pieces and the kit's dressing, and returns the life with their dispose chained on. */
export function addGroundCover(/** @type {FmLife} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = groundLevel(ctx?.tier), scene = ctx?.scene;
  if (!scene) return life;
  const lawn = /** @type {THREE.Mesh | undefined} */ (scene.children.find((c) => /** @type {THREE.Mesh} */ (c).isMesh && c.userData.ground && /** @type {THREE.PlaneGeometry} */ (/** @type {THREE.Mesh} */ (c).geometry).parameters?.width === 120));
  const painted = lawn ? makePaintedGround({ ...groundRecipe(), onto: lawn, grain: 0.5 }) : null;
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx?.tier);
  painted?.setTier(tier);
  if (level === 'lite') return painted ? { ...life, groundcover: { painted }, dispose() { life.dispose(); painted.dispose(); } } : life;
  const plan = groundPlan(level);
  const stand = new THREE.Mesh(detailGeometry(plan), litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
  stand.name = 'floatingmarket:groundcover';
  stand.castShadow = false; stand.receiveShadow = true; Object.assign(stand.userData, { noMerge: true, noCast: true, noContactShadow: true }); scene.add(stand);
  const dress = makeGroundDressing({ placements: dressingSpots(), seed: 31, tier, reducedMotion: !!ctx?.reducedMotion });
  scene.add(dress.object);
  let done = false;
  return {
    ...life,
    groundcover: { stand, plan, painted, dress },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      painted?.dispose(); dress.dispose();
      scene.remove(stand); stand.geometry.dispose(); /** @type {THREE.Material} */ (stand.material).dispose();
    },
  };
}
