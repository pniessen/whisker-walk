// =============================================================================
// THE CAT SKI AREA: THE PLAN (slice 1: the place). A small ski hill north of the
// village: a flat base with the lodge, the trail map board and the lift's bottom
// station, a slope rising 11 m, a summit flat with a small hut, and a ring of firs
// round the hill: pure data and pure functions (no THREE, no clock, no Math.random;
// the tree scatter uses a seeded stream). North is -z, east is +x, metres. 80 x 60 m.
// Where things are (x east, z south; the base is at the south edge, the summit north):
//
//        N (-z)
//        +----------------------------------+
//        |     SUMMIT FLAT (z -92..-96)    |
//        |        [summit hut (0,-94)]     |
//        |     SLOPE (z -44..-92, +11 m)   |
//        |   firs ring the hill; the hill   |
//        |   path climbs from the base      |
//        |  [lodge] [board]   [lift base]   |
//        |     FLAT BASE (z -36..-44)       |
//        |        [SPAWN (0,-37)]           |
//        +----------------------------------+
//                      S (+z)
//
// The lift itself (chairs, ride) and the four ski trails are later slices; this file
// is the place only. The hill is walkable (the steepest grade 0.34, under the walk's
// 0.5), so the lift is a treat, not the only way up or down.
// =============================================================================

import { mulberry32 } from '../rng.js';
import { onTrail, trailColliders } from './snowvilletrailsplan.js';

export const CATSKIAREA_NAME = 'The Cat Ski Area';
export const CATSKIAREA_BOUNDS = Object.freeze({ minX: -40, maxX: 40, minZ: -96, maxZ: -36 });
export const CATSKIAREA_SPAWN = Object.freeze({ x: 0, z: -37 }); // on the flat base, on the base path, looking north up the hill

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => Object.freeze({ w, segs: Object.freeze(segs.map((s) => Object.freeze(s))) });
export const PATHS = Object.freeze([
  group(3, [[-20, -37, 10, -37]]), // the base path: east-west across the flat base, past the lodge, the board and the lift's bottom station
  group(2.4, [[4, -37, 4, -43]]), // the lift's board walk: from the base path north to the bottom station
  group(3, [[0, -37, 0, -94]]), // the hill path: the walkable climb from the base to the summit hut
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** The distance from (x, z) to the nearest path's middle line, and that path's half width: how far the point is past the path's edge is `dist - half`. */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best; // negative: on a path
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the zones the spec names ---------------------------------------------------------------------------------------------------
export const ZONES = Object.freeze([
  Object.freeze({ id: 'flat-base', x: -5, z: -40, r: 22 }), // the flat base: the lodge, the board, the lift's bottom station
  Object.freeze({ id: 'slope', x: 0, z: -68, r: 26 }), // the slope: rising 11 m, steepest grade 0.34
  Object.freeze({ id: 'summit-flat', x: 0, z: -94, r: 6 }), // the summit flat: a small summit hut
]);
/** Which zone (x, z) is in, by distance to the zone's middle; null on open ground between them. */
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the landmarks the spec lists as positions ---------------------------------------------------------------------------------
export const LODGE = Object.freeze({ x: -13, z: -40, w: 6, h: 4 }); // the lodge: a porch, a bench, cocoa (the cocoa is a later slice)
export const TRAIL_BOARD = Object.freeze({ x: -5, z: -38.5 }); // the trail map board: the four trails, each with a colour and a name and a shape on its sign
export const CHAIRLIFT = Object.freeze({ x: 4, z0: -43, z1: -91, towers: Object.freeze([-55, -67, -79]) }); // the chairlift: about 49 m, three middle towers (the chairs and the ride are a later slice)
export const SUMMIT_HUT = Object.freeze({ x: 0, z: -94, r: 1 }); // the small summit hut on the summit flat

// ---- the seeded scatter: a ring of firs round the hill --------------------------------------------------------------------------------------
export const TREES = Object.freeze({ count: 40, r: 0.5, seed: 0x3a17, margin: 2.2, minGap: 2.6 });
/** Where a tree may stand: inside the bounds, clear of every path's edge, clear of the landmarks and the other trees. */
function treeRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }[]} */ taken) {
  if (Math.abs(x) > 38 || z > -38 || z < -94) return false; // inside the bounds, with a margin
  if (pathGap(x, z) < TREES.r + TREES.margin) return false; // clear of every path's edge
  if (Math.hypot(x - LODGE.x, z - LODGE.z) < 4.5) return false; // clear of the lodge
  if (Math.hypot(x - TRAIL_BOARD.x, z - TRAIL_BOARD.z) < 2) return false; // clear of the board
  if (Math.hypot(x - SUMMIT_HUT.x, z - SUMMIT_HUT.z) < 3) return false; // clear of the summit hut
  if (Math.abs(x - CHAIRLIFT.x) < 3 && z < CHAIRLIFT.z0 + 2 && z > CHAIRLIFT.z1 - 2) return false; // clear of the chairlift's line (slice 2 hangs the chairs there; a fir on it would hide the towers)
  if (onTrail(x, z, TREES.r + 1.8)) return false; // clear of the ski trails (slices 3 and 4): their lanes stay open
  if (trailColliders().some((c) => Math.hypot(x - c.x, z - c.z) < 2.4)) return false; // and of the three signs at their tops
  return !taken.some((t) => Math.hypot(x - t.x, z - t.z) < TREES.minGap);
}
/** The firs: seeded (mulberry32), never Math.random; a ring round the hill, the base and the paths left open. */
export function hillTrees() {
  const rnd = mulberry32(TREES.seed);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  let guard = 0;
  while (out.length < TREES.count && guard++ < 9000) {
    const x = +(-38 + rnd() * 76).toFixed(1), z = +(-94 + rnd() * 56).toFixed(1);
    if (!treeRoom(x, z, out)) continue;
    out.push(Object.freeze({ x, z, s: 1 }));
  }
  return out;
}

// ---- the colliders: everything solid (the trees, the lodge, the board, the summit hut) -------------------------------------------------
export function catskiareacolliders() {
  return [
    ...hillTrees().map((t) => ({ x: t.x, z: t.z, r: TREES.r })),
    ...[-1.8, 0, 1.8].map((dx) => ({ x: LODGE.x + dx, z: LODGE.z, r: LODGE.h / 2 })), // the lodge: three circles along its 6 m wall (one circle left a metre of each end open, so she walked into the walls)
    { x: TRAIL_BOARD.x, z: TRAIL_BOARD.z, r: 0.5 },
    { x: SUMMIT_HUT.x, z: SUMMIT_HUT.z, r: SUMMIT_HUT.r },
    ...trailColliders(), // the three trail signs' posts
  ];
}

// ---- the look (start: a bright ski morning, white snow, blue sky, green firs) -------------------------------------------------------
export const LOOK = Object.freeze({
  sky: 0x9fc4e8, snow: 0xeef2f6, path: 0xd8dde4, // the sky; the snow; the packed snow of the paths
  fir: 0x3f6b4a, trunk: 0x5a4632, wood: 0x8a6a44, // the firs; their trunks; the lodge's wood
  accent: 0xb8362a, // red as an accent only: the trail signs (a later slice)
});

// ---- the points of interest: the places of the spec ---------------------------------------------------------------------------------
export const CATSKIAREA_POIS = Object.freeze([
  [0, -37], // the spawn and the base
  [-13, -40], // the lodge
  [-5, -38.5], // the trail map board
  [4, -43], // the lift's bottom station
  [0, -94], // the summit hut
].map(([x, z]) => Object.freeze({ x, z })));
