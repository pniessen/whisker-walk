// A water footprint's shore geometry: its bounding box, the depth in from the
// bank, and the stretches of outline that are real shore. Split out of water.js
// (which re-exports the public ones), so waterramp.js can use it without
// importing water.js.
import { shorePieces } from '../world/water.js';
/** @import * as W from '../types/water.js' */

// Every rect edge is land unless the caller says otherwise. See `shores` in
// createWater's options for the one case (the seaside) that must say otherwise.
export const ALL_SHORES = Object.freeze(['minX', 'maxX', 'minZ', 'maxZ']);

export const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * The footprint's axis-aligned bounding box in world x/z. Both kinds reduce to
 * one, which is what lets a single texel->world mapping serve both.
 */
export function waterBox(/** @type {W.WaterShape} */ w) {
  if (w.kind === 'circle') {
    return { minX: w.x - w.r, maxX: w.x + w.r, minZ: w.z - w.r, maxZ: w.z + w.r };
  }
  return { minX: w.minX, maxX: w.maxX, minZ: w.minZ, maxZ: w.maxZ };
}

/**
 * Metres from (x, z) IN from the nearest shore: 0 at the water's edge, growing
 * toward the middle. Infinity when the footprint has no shore facing this
 * point at all — a legitimate configuration (see `shores`), read downstream as
 * "open water, fully deep".
 *
 * Deliberately NOT builder.js's waterGap(): that measures every rect edge
 * unconditionally, because a future collider has to push the cat out over any
 * of them. Here an edge that is 22m outside the walkable bounds is not a
 * shore, it is the far horizon, and painting surf on it would be a lie.
 */
export function shoreDepth(/** @type {W.WaterShape} */ w, /** @type {number} */ x, /** @type {number} */ z, /** @type {readonly string[]} */ shores = ALL_SHORES) {
  if (w.kind === 'circle') return w.r - Math.hypot(x - w.x, z - w.z);
  let d = Infinity;
  for (const edge of shores) {
    if (edge === 'minX') d = Math.min(d, x - w.minX);
    else if (edge === 'maxX') d = Math.min(d, w.maxX - x);
    else if (edge === 'minZ') d = Math.min(d, z - w.minZ);
    else if (edge === 'maxZ') d = Math.min(d, w.maxZ - z);
  }
  // An island's rim is always a shore, whatever `shores` says: it is ground
  // the cat can stand on, right there in the water, never open horizon.
  for (const i of w.islands ?? []) d = Math.min(d, Math.hypot(x - i.x, z - i.z) - i.r);
  return d;
}

// --- real shore --------------------------------------------------------------
//
// Where two footprints overlap (the Woods pond over its river, the Moor's
// river mouth over the lake, the Pines lake under its bay, the Black Mire's
// corner), a stretch of one water's outline runs under the other: open water,
// not a bank. shoreDepth measures to the whole outline, so it painted a short
// pale foam stripe across the open water there. With the area's `waters`
// handed in, depth is measured instead to this water's own pieces of REAL
// shore, the ones builder.js's shorePieces keeps (the same pieces the swim
// code wades by), still limited to the `shores` edges the area lists.
//
// Only a water whose box meets another's takes this path: everything else
// paints exactly the texels it always did. And only texels within `shelf` of
// the outline pay for it, since real shore is part of the outline and can
// only be further away.
function boxesMeet(/** @type {W.WaterShape} */ a, /** @type {W.WaterShape} */ b) {
  const p = waterBox(a), q = waterBox(b);
  return p.minX <= q.maxX && q.minX <= p.maxX && p.minZ <= q.maxZ && q.minZ <= p.maxZ;
}

const ON_EDGE = 1e-6;
function onAllowedEdge(/** @type {W.WaterShape} */ w, /** @type {W.ShorePiece} */ piece, /** @type {readonly string[]} */ shores) {
  if (w.kind === 'circle') return true;
  const on = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => Math.abs(a - v) < ON_EDGE && Math.abs(b - v) < ON_EDGE;
  const edges = [];
  if (on(piece.ax, piece.bx, w.minX)) edges.push('minX');
  if (on(piece.ax, piece.bx, w.maxX)) edges.push('maxX');
  if (on(piece.az, piece.bz, w.minZ)) edges.push('minZ');
  if (on(piece.az, piece.bz, w.maxZ)) edges.push('maxZ');
  // Not on any rect edge: an island's rim, which is always shore.
  return edges.length === 0 || edges.some((e) => shores.includes(e));
}

/**
 * realShoreOf(w, waters, shores) — w's own real-shore segments on its allowed
 * edges, or null when no other water overlaps w (shoreDepth is then exact).
 */
export function realShoreOf(/** @type {W.WaterShape} */ w, /** @type {readonly W.WaterShape[] | null | undefined} */ waters, /** @type {readonly string[]} */ shores = ALL_SHORES) {
  if (!waters || !waters.some((/** @type {W.WaterShape} */ o) => o !== w && o.id !== w.id && boxesMeet(o, w))) return null;
  return shorePieces(waters).filter((/** @type {W.ShorePiece} */ p) => p.id === w.id && onAllowedEdge(w, p, shores));
}

// Chords round a circle when it has no neighbour to clip against: the same 64
// builder.js's shorePieces uses, so a bank drawn from either source is the
// same polygon.
const SHORE_CHORDS = 64;
function ringPieces(/** @type {string | undefined} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  /** @type {W.ShorePiece[]} */ const out = [];
  for (let i = 0; i < SHORE_CHORDS; i++) {
    const a0 = (2 * Math.PI * i) / SHORE_CHORDS, a1 = (2 * Math.PI * (i + 1)) / SHORE_CHORDS;
    out.push({ ax: x + Math.cos(a0) * r, az: z + Math.sin(a0) * r, bx: x + Math.cos(a1) * r, bz: z + Math.sin(a1) * r, id });
  }
  return out;
}

/**
 * bankPieces(w, waters, shores) — the stretches of w's outline that are a
 * bank someone stands on: realShoreOf when w meets another water, otherwise
 * its own allowed edges (a circle all round; a rect's listed `shores`, in the
 * outline's walk order, plus any island rims). `shores: []` is no bank at
 * all. For the render-side dressing (waterdress.js).
 */
export function bankPieces(/** @type {W.WaterShape} */ w, /** @type {readonly W.WaterShape[] | null | undefined} */ waters, /** @type {readonly string[]} */ shores = w.shores ?? ALL_SHORES) {
  const real = realShoreOf(w, waters, shores);
  if (real) return real;
  if (w.kind === 'circle') return ringPieces(w.id, w.x, w.z, w.r);
  const { minX, maxX, minZ, maxZ } = w;
  const edges = /** @type {Record<string, number[]>} */ ({
    minZ: [minX, minZ, maxX, minZ], maxX: [maxX, minZ, maxX, maxZ],
    maxZ: [maxX, maxZ, minX, maxZ], minX: [minX, maxZ, minX, minZ],
  });
  /** @type {W.ShorePiece[]} */ const out = [];
  for (const e of ['minZ', 'maxX', 'maxZ', 'minX']) {
    if (!shores.includes(e)) continue;
    const [ax, az, bx, bz] = edges[e];
    out.push({ ax, az, bx, bz, id: w.id });
  }
  for (const i of w.islands ?? []) out.push(...ringPieces(w.id, i.x, i.z, i.r));
  return out;
}

export function distToPieces(/** @type {readonly W.ShorePiece[]} */ pieces, /** @type {number} */ x, /** @type {number} */ z) {
  let min = Infinity;
  for (const p of pieces) {
    const dx = p.bx - p.ax, dz = p.bz - p.az;
    const l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((x - p.ax) * dx + (z - p.az) * dz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = Math.hypot(x - (p.ax + dx * t), z - (p.az + dz * t));
    if (d < min) min = d;
  }
  return min;
}
