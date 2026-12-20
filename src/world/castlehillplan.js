// =============================================================================
// CASTLE HILL (slice 1: the place). THE PLAN: the invented hilltop castle the plants have taken back, read as a garden, never as a
// battle: the meadow, the winding path up, the dry ditch, the drawbridge down for good, the courtyard with the lidded well and the
// apple tree, the curtain wall's loop at y 9 with its two stair runs, the three lookout nooks, the broken corner and the crumbled
// gap, the Bell Tower with its outside stairs and the bell (a press beside a thing in a later slice), and the hop-down spots onto
// soft things: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east
// is +x, metres. Nothing real is named: no real castle, family, country or legend; nothing warlike, no weapons, no dungeons.
// The life, the story and the jobs are later slices.
//
//                        [b] BELL TOWER (NW, floor y 15, the bell above; outside stairs with a landing at y 12)
//          the crumbled gap (north wall, x -6..2: the walk dips to a rubble ledge at y 7.8)
//   ============================================================== THE HILL (flat top y 6, grassy sides) =====
//   |  [a] GATE TOWER (SW, y 10.5)   THE COURTYARD (y 6: the well, the apple tree)   [c] LOOKOUT TOWER (SE, y 11)
//   |        the wall stair (x -12..-3, 9 m run, 3 m rise, a rail)          the broken corner (NE: a stump)
//   ============================ the dry ditch (z 8..11, grass and flowers; walk out by gentle ends) ====
//                                    the DRAWBRIDGE (x 0, z 9.5, 3 x 5 m, flush at y 6, side rails)
//                          the GATEHOUSE (arch at 0,3, the opening 3 m)
//   ~ the winding path (3 m wide, two bends, a bench at the second) ~
//                          SPAWN (0, 36), the whole castle in view, north
//   ~ hedges, tall grass and a stream seen far off at all four edges (a painted horizon beyond) ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const CASTLEHILL_NAME = 'Castle Hill';
export const CASTLEHILL_BOUNDS = Object.freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 });
export const CASTLEHILL_SPAWN = Object.freeze({ x: 0, z: 36 }); // in the meadow, on the winding path, the whole castle in view, north

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the hill and the lands -------------------------------------------------------------------------------------------------------------------------------------------------------
export const HILL = freeze({ top: freeze({ minX: -24, maxX: 24, minZ: -32, maxZ: 8 }), y: 6 }); // the flat top; the grassy sides are the edge of the walkable ground, except the path
export const MEADOW = freeze({ minX: -48, maxX: 48, minZ: -42, maxZ: 42, y: 0 });
export const DITCH = freeze({ minX: -24, maxX: 24, minZ: 8, maxZ: 11, depth: 1.2, ends: freeze([freeze({ x: -26, w: 3 }), freeze({ x: 26, w: 3 })]) }); // the dry ditch: grass and flowers, no water; walk in and out by its gentle ends
export const DRAWBRIDGE = freeze({ x: 0, z: 9.5, w: 3, d: 5, y: 6, rails: freeze(true) }); // down for good, never moves; daisies between the boards (a later slice)
export const GATEHOUSE = freeze({ x: 0, z: 3, opening: 3, pillars: freeze([freeze({ x: -1.95, z: 3, r: 0.45 }), freeze({ x: 1.95, z: 3, r: 0.45 })]) }); // the arch the wall walk crosses on top

// ---- the courtyard, the wall and the nooks -------------------------------------------------------------------------------------------------------------------------------------------
export const COURTYARD = freeze({ minX: -20, maxX: 20, minZ: -28, maxZ: 2, y: 6 }); // 40 x 30 m
export const WELL = freeze({ x: 4, z: -10, r: 0.9, lidded: true }); // the lidded well: the lid is warm, not solid to climb
export const APPLE_TREE = freeze({ x: -9, z: -6, s: 2.2 }); // the apple tree in the yard
export const WALL = freeze({ y: 9, walkW: 2, parapetH: 0.8, ring: freeze({ minX: -21, maxX: 21, minZ: -29, maxZ: 3 }) }); // the curtain wall's loop: walk 2 m wide, parapets both sides
export const WALL_STAIR = freeze({ x: -12, runTo: -3, z: 1, rise: 3, rail: true }); // inside the south wall, west of the gate: ordinary sloping ground with a rail
export const NOOK_GATE = freeze({ x: -20, z: 2, floorY: 10.5, size: 3 }); // one stone step up from the walk (a 1.5 m hop)
export const NOOK_LOOKOUT = freeze({ x: 20, z: 2, floorY: 11, size: 3 }); // two hops of 1 m on tumbled blocks
export const BROKEN_CORNER = freeze({ x: 20, z: -28, stumpY: 10 }); // a stump y 9 to 10: jackdaws' nests and wallflowers (the birds are a later slice)
export const CRUMBLED_GAP = freeze({ minX: -6, maxX: 2, ledgeY: 7.8, hopDown: 1.2, hopUp: 1.2 }); // the north wall dips to a rubble ledge; a longer way round is always open
export const BELL_TOWER = freeze({ x: -20, z: -28, size: 6, floorY: 15, stairRun: 9, landingY: 12 }); // the Bell Tower: two stair flights round the outside with a landing; the bell above is a press beside a thing (a later slice)
export const BENCH = freeze({ x: -7, z: 24 }); // the bench at the path's second bend
export const HOP_DOWNS = freeze((/** @type {[number, number, string][]} */ ([[10, 20, 'hay'], [-30, -6, 'leaf'], [26, -34, 'hay']])).map(([x, z, onto]) => freeze({ x, z, onto, maxH: 3 }))); // three marked spots on the walk: hop-downs onto something soft, at most 3.0 m

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) --------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[0, 36, 18, 28], [18, 28, -14, 20], [-14, 20, 0, 12]]), // the winding path up the meadow: two bends, about 69 m, climbing 6 m
  group(3, [[0, 12, 0, 9.5]]), // the last few metres onto the drawbridge
  group(3, [[0, 9.5, 0, 3]]), // over the drawbridge, through the gatehouse's arch, into the courtyard
  group(2, [[0, 3, 0, 1], [0, 1, -12, 1]]), // the courtyard's crossing: out of the gate, then west to the wall stair's foot
  group(2, [[-12, 1, -3, 1]]), // the wall stair itself: a 9 m run, a 3 m rise, sloping ground with a rail (the same line)
  group(2, [[-20, 2, -20, -28], [-20, -28, 20, -28], [20, -28, 20, 2], [20, 2, -20, 2]]), // the wall loop: gate nook, along the north wall past the gap and the bell tower, down the east wall, back along the south wall (the loop closes on itself)
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

/** There is no water here (the ditch is dry): true nowhere. Kept for the other plans' shape. */
export function inWater(/** @type {number} */ _x, /** @type {number} */ _z) {
  return false;
}

// ---- the zones the spec names --------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('meadow', 0, 28, 14, 'The Meadow'),
  Z('court', 0, -13, 20, 'The Courtyard'),
  Z('gate', NOOK_GATE.x, NOOK_GATE.z, 5, 'The Gate Tower'),
  Z('lookout', NOOK_LOOKOUT.x, NOOK_LOOKOUT.z, 5, 'The Lookout Tower'),
  Z('bell', BELL_TOWER.x, BELL_TOWER.z, 6, 'The Bell Tower'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded trees and the leaf piles: apple-tree shade and a scatter of old trees round the meadow's edges, clear of everything ----
const GREENS = freeze([0x7fa35e, 0x8fb46a, 0x74975a]);
/** Where a tree may stand: inside the bounds, clear of the paths, the hill's flat top, the ditch, the buildings, the hop-downs and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = CASTLEHILL_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (x > HILL.top.minX - 2 - r && x < HILL.top.maxX + 2 + r && z > HILL.top.minZ - 2 - r && z < HILL.top.maxZ + 2 + r) return false; // no trees on the hill itself
  if (x > DITCH.minX - 1 - r && x < DITCH.maxX + 1 + r && z > DITCH.minZ - 1 - r && z < DITCH.maxZ + 1 + r) return false;
  if (Math.hypot(x - BENCH.x, z - BENCH.z) < 2 + r) return false;
  if (HOP_DOWNS.some((h) => Math.hypot(x - h.x, z - h.z) < 2.5 + r)) return false;
  if (Math.hypot(x - CASTLEHILL_SPAWN.x, z - CASTLEHILL_SPAWN.z) < 4) return false;
  return true;
}
export function meadowTrees() {
  const rnd = mulberry32(0xc417);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 60 && out.length < 14; i++) {
    const side = Math.floor(rnd() * 4);
    const x = side === 0 ? -44 + rnd() * 88 : side === 1 ? 44 - rnd() * 2 : side === 2 ? -44 + rnd() * 2 : -46 + rnd() * 4;
    const z = side === 0 ? (rnd() < 0.5 ? -40 : 40) : -40 + rnd() * 80;
    const s = 1.4 + rnd() * 0.7;
    if (!room(x, z, 0.45 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)] }));
  }
  return out;
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------------------------------------------------
/** Tree trunks, the apple tree, the well, the gatehouse's two stubby pillars, the bench, the hop-downs' soft things, as { x, z, r } circles. The hill's edge and the wall's parapets are drawn ground, not colliders here; the hop-down spots are chosen presses, never walked into. */
export function castleHillColliders() {
  return [
    ...meadowTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    { x: APPLE_TREE.x, z: APPLE_TREE.z, r: round2(0.5 * APPLE_TREE.s) },
    { x: WELL.x, z: WELL.z, r: WELL.r },
    ...GATEHOUSE.pillars.map((p) => ({ x: p.x, z: p.z, r: p.r })),
    { x: BENCH.x, z: BENCH.z, r: 0.6 },
    ...HOP_DOWNS.map((h) => ({ x: h.x, z: h.z, r: h.onto === 'hay' ? 1.1 : 0.8 })),
  ];
}

// ---- the look (start: a summer afternoon: soft green, warm stone, one big sky) ---------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x8fc0e8, horizon: 0xe8ecd8, // a soft blue over a pale haze
  grass: 0x8fb46a, stone: 0xc9bda6, ivy: 0x6f9455, path: 0xc4a06a,
  hay: 0xd8c478, leaf: 0xb5854a,
});
export const CASTLEHILL_POIS = freeze([
  [0, 36], // the spawn, on the winding path
  [-5.6, 23.4], // the bench at the path's bend, a step off the path
  [0, 9.5], // the drawbridge, mid-span
  [4, -8.3], // the well: a step off it, on the courtyard
  [-20, 2], // the Gate Tower nook
  [20, 2], // the Lookout Tower nook
  [-20, -28], // the Bell Tower's foot: the stair's start
  [20, -28], // the broken corner, the jackdaws' stump
].map(([x, z]) => freeze({ x, z })));
