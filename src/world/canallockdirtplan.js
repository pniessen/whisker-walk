// =============================================================================
// CANAL LOCK: GROUND TEXTURE, THE PLAN (beauty pass). Pure data and pure functions (no THREE, no clock, no Math.random): where the worn tracks, the grass clumps (in the meadow and along the path edges),
// the gravel and flints of the towpath, and the willow leaf-litter go. Every number comes from a seeded stream (mulberry32), so the same walk is the same ground. Nothing here is solid or moves.
//   * the paths themselves are left alone (their worn look is the ground's own colour, canallocktint.js; no patches laid on top): grass clumps stand along their edges instead;
//   * "apron": the bare, leaf-strewn earth round a willow's foot; "leaves": willow leaves lying about it and along the towpath;
//   * "tufts": clumps of meadow grass (rye, cock's-foot and fescue grow together on a damp English meadow) with a few stems gone to seed;
//   * "stones": the flints and limestone chippings of an old towpath's surface, small and grey-cream, thrown to its edges and gathered in the lock-side gravel.
// North is -z, east is +x, metres. LOW keeps every other piece, LITE (bare, or rung 7 and more) none.
// =============================================================================
import { mulberry32 } from '../rng.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function dirtLevel(/** @type {Tier | string} */ tier) {
  if (!tier) return 'high';
  if (typeof tier === 'string') return tier === 'low' ? 'low' : 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The ceilings (counts of pieces, and the triangles they come to: apron 6, tuft 6, stone 5, leaf 2, fleck 2, mud 6). */
export const CAPS = Object.freeze({ apron: 11, tufts: 275, stones: 24, leaves: 52, flecks: 100, mud: 60, triangles: 2500 });
export const TRIS = Object.freeze({ apron: 6, tuft: 6, stone: 5, leaf: 2, fleck: 2, mud: 6 });

const B = P.CANALLOCK_BOUNDS;
const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);
const solids = G.canalLockSolids();
const inBlock = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => x >= G.BLOCK.minX - m && x <= G.BLOCK.maxX + m && z >= G.BLOCK.minZ - m && z <= G.BLOCK.maxZ + m;

/** Is a disc of radius r at (x, z) dry land inside the walk's bounds, off the lock and the cottage and every solid, and level enough (no wall or drop under it)? */
export function roomFor(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, drop = 0.12, solid = true) {
  if (x < B.minX + 2 + r || x > B.maxX - 2 - r || z < B.minZ + 2 + r || z > B.maxZ - 2 - r) return false;
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
    if (P.inWater(x + dx, z + dz) || inBlock(x + dx, z + dz, 0.4)) return false;
  }
  if (solid && solids.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3)) return false;
  if (Math.hypot(x - P.COTTAGE.x, z - P.COTTAGE.z) < 7.5) return false; // the garden and its beds are the cottage's own
  if (Math.hypot(x - P.SHED.x, z - P.SHED.z) < 2.5 + r) return false;
  if (x >= P.BOATYARD.x - 5 - r && x <= P.BOATYARD.x + 3 + r && Math.abs(z - P.BOATYARD.z) < 3.5 + r) return false; // the boatyard's gravel pad and planks
  const y = gy(x, z);
  return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => Math.abs(gy(x + dx, z + dz) - y) <= drop);
}

/** The path stretches that lie on the open ground (not the lock's steps, not over the water): [x1, z1, x2, z2, width]. */
export function openPaths() {
  const t = P.TOWPATH, s = G.STAIR_RUN;
  return /** @type {[number, number, number, number, number][]} */ ([
    [...P.PATHS[0].segs[0], P.PATHS[0].w], // the meadow path
    [t.minX, t.z, s.x0 - 0.5, t.z, t.w], // the lower towpath, up to the foot of the steps
    [s.x1 + 0.5, t.z, t.maxX, t.z, t.w], // the upper towpath, on the terrace
    [P.PATHS[2].segs[0][0], P.PATHS[2].segs[0][1], P.PATHS[2].segs[0][2], P.PATHS[2].segs[0][3], P.PATHS[2].w], // the cottage garden path
  ]);
}

/** The pieces, as plain numbers. */
export function dirtPlan(level = 'high') {
  if (level === 'lite') return { level, aprons: [], tufts: [], stones: [], leaves: [], flecks: [], mud: [] };
  const rnd = mulberry32(0x6d17);

  // ---- the bare earth and leaves about a willow's foot (the willows nearest the paths, where she sees them)
  const near = P.willows().map((t) => ({ t, g: P.pathGap(t.x, t.z) })).sort((a, b) => a.g - b.g).slice(0, CAPS.apron).map((o) => o.t);
  const aprons = near.map((t) => ({ x: t.x, z: t.z, r: round(0.9 + 0.5 * t.s), ring: ringOf(rnd, 6), yaw: rnd() * 6.28 })).filter((a) => roomFor(a.x, a.z, 0.4, 0.3, false));
  /** @type {{ x: number, z: number, yaw: number, s: number, tone: number }[]} */ const leaves = [];
  for (const t of near) {
    for (let i = 0; i < 6 && leaves.length < CAPS.leaves; i++) {
      const a = rnd() * 6.28, d = 0.5 + rnd() * 1.5 * t.s, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (!roomFor(x, z, 0.1, 0.2) || P.pathGap(x, z) < 0.05) continue;
      leaves.push({ x: round(x), z: round(z), yaw: round(rnd() * 6.28), s: round(0.8 + rnd() * 0.5), tone: Math.floor(rnd() * 3) });
    }
  }

  // ---- grass clumps in the meadow, in loose groups, off the paths
  /** @type {{ x: number, z: number, h: number, yaw: number, tone: number, seed: boolean }[]} */ const tufts = [];
  for (let n = 0; n < 1200 && tufts.length < 175; n++) {
    const cx = B.minX + 3 + rnd() * (B.maxX - B.minX - 6), cz = B.minZ + 3 + rnd() * (B.maxZ - B.minZ - 6), g = P.pathGap(cx, cz), tone = Math.floor(rnd() * 3);
    if (rnd() > Math.exp(-Math.max(0, g) / 7) || g < 0.45) continue;
    for (let k = 0; k < 3 && tufts.length < 175; k++) {
      const x = cx + (rnd() - 0.5) * 2.4, z = cz + (rnd() - 0.5) * 2.4;
      if (P.pathGap(x, z) < 0.35 || !roomFor(x, z, 0.35, 0.1)) { rnd(); rnd(); continue; }
      tufts.push({ x: round(x), z: round(z), h: round(0.3 + rnd() * 0.24), yaw: round(rnd() * 6.28), tone, seed: rnd() < 0.3 });
    }
  }

  // ---- tall clumps of grass along both edges of every open path, where the turf was never trodden (the edge of the path is grassy, not patched)
  for (const [x1, z1, x2, z2, w] of openPaths()) {
    const len = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / len, uz = (z2 - z1) / len;
    for (const side of [-1, 1]) {
      for (let d = 0.8 + rnd() * 0.8; d < len - 0.8 && tufts.length < CAPS.tufts; d += 1.3 + rnd() * 1.5) {
        const off = side * (w / 2 + 0.16 + rnd() * 0.5), x = x1 + ux * d - uz * off, z = z1 + uz * d + ux * off;
        if (!roomFor(x, z, 0.3, 0.2) || P.pathGap(x, z) < 0.1) { rnd(); rnd(); rnd(); continue; }
        tufts.push({ x: round(x), z: round(z), h: round(0.4 + rnd() * 0.3), yaw: round(rnd() * 6.28), tone: Math.floor(rnd() * 3), seed: rnd() < 0.25 });
      }
    }
  }

  // ---- the towpath's flints and chippings: along both edges, in little scatters, and a heap-free apron of gravel at the steps' foot
  /** @type {{ x: number, z: number, r: number, yaw: number, tone: number, flat: number }[]} */ const stones = [];
  for (const [x1, z1, x2, z2, w] of openPaths()) {
    const len = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / len, uz = (z2 - z1) / len;
    for (let d = rnd() * 2; d < len && stones.length < CAPS.stones; d += 2.4 + rnd() * 3) {
      for (let k = 0; k < 3; k++) {
        const side = rnd() < 0.5 ? -1 : 1, off = side * (w / 2 + 0.05 + rnd() * 0.5), dd = d + (rnd() - 0.5) * 0.9;
        const x = x1 + ux * dd - uz * off, z = z1 + uz * dd + ux * off, r = 0.05 + rnd() * 0.07;
        if (stones.length >= CAPS.stones || !roomFor(x, z, 0.1, 0.2) || P.pathGap(x, z) < 0.04) { rnd(); rnd(); continue; }
        stones.push({ x: round(x), z: round(z), r: round(r), yaw: round(rnd() * 6.28), tone: Math.floor(rnd() * 4), flat: round(0.45 + rnd() * 0.3) });
      }
    }
  }
  // ---- gravel flecks: the chippings the towpath was laid with, scattered over its whole width and a little way into the grass
  /** @type {{ x: number, z: number, r: number, yaw: number, tone: number }[]} */ const flecks = [];
  const wear = openPaths().slice(0, 3);
  for (let n = 0; n < 4000 && flecks.length < CAPS.flecks; n++) {
    const [x1, z1, x2, z2, w] = wear[Math.floor(rnd() * 3)], len = Math.hypot(x2 - x1, z2 - z1), d = rnd() * len, off = (rnd() - 0.5) * (w + 0.7);
    const x = x1 + ((x2 - x1) / len) * d - ((z2 - z1) / len) * off, z = z1 + ((z2 - z1) / len) * d + ((x2 - x1) / len) * off;
    if (!roomFor(x, z, 0.05, 0.2)) continue;
    flecks.push({ x: round(x), z: round(z), r: round(0.025 + rnd() * 0.03), yaw: round(rnd() * 6.28), tone: Math.floor(rnd() * 4) });
  }
  // ---- the worn tracks: two darker, ragged streaks down each path where feet and boots fall (the middle stays pale and dusty)
  /** @type {{ x: number, z: number, r: number, yaw: number, stretch: number, ring: number[] }[]} */ const mud = [];
  for (const [x1, z1, x2, z2, w] of wear) {
    const len = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / len, uz = (z2 - z1) / len;
    for (const side of [-1, 1]) {
      for (let d = 1.4 + rnd() * 1.5; d < len - 1.6 && mud.length < CAPS.mud; d += 2.1 + rnd() * 0.9) {
        const off = side * (w * 0.18 + rnd() * 0.12), x = x1 + ux * d - uz * off, z = z1 + uz * d + ux * off, r = 0.16 + rnd() * 0.06;
        if (rnd() < 0.18 || !roomFor(x, z, 0.3, 0.15)) continue;
        mud.push({ x: round(x), z: round(z), r: round(r), yaw: Math.atan2(uz, ux), stretch: round(5.5 + rnd() * 1.5), ring: ringOf(rnd, 6) });
      }
    }
  }
  return { level, aprons: /** @type {typeof aprons} */ ([]), // the willows' bare feet are painted into the ground now (canallockgroundkit.js: the kit's leaf-litter zone round every trunk), no polygon laid on it
     tufts: halve(tufts, level), stones: halve(stones, level), leaves: halve(leaves, level), flecks: halve(flecks, level), mud: halve(mud, level) };
}

/** How many triangles a plan comes to. */
export function planTriangles(/** @type {ReturnType<typeof dirtPlan>} */ p) {
  return p.aprons.length * TRIS.apron + p.tufts.length * TRIS.tuft + p.stones.length * TRIS.stone + p.leaves.length * TRIS.leaf + p.flecks.length * TRIS.fleck + p.mud.length * TRIS.mud;
}

function round(/** @type {number} */ v) { return Math.round(v * 1000) / 1000; }
/** LOW keeps every other piece. @template T @param {T[]} a @param {string} level @returns {T[]} */
function halve(a, level) { return level === 'low' ? a.filter((_, i) => i % 2 === 0) : a; }
/** A ragged ring: n radii between 0.7 and 1.1 of the patch's radius. */
function ringOf(/** @type {() => number} */ rnd, /** @type {number} */ n) { return Array.from({ length: n }, () => round(0.72 + rnd() * 0.4)); }
