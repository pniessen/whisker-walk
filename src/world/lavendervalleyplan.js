// =============================================================================
// LAVENDER VALLEY: THE PLAN (slice 1: the place). A pale summer valley of three terraces (100 x 90 m walkable box) where the
// lavender is in bloom on a still afternoon: T1 the valley floor (y 0), T2 the middle terrace (y +1.3) and T3 the top terrace
// (y +2.6), the risers 1.3 m dry-stone walls with a stair or ramp in each wall at four places (so no leap is ever needed); a
// dry stream (x about 0, 4 m wide, bed 0.8 m below the terraces, with ramps, no water: the one thing that cannot hurt her) runs
// north to south; a sandy cart track climbs from the spawn by the stone bridge to the farmhouse and on to the drying barn; a
// stone farmhouse with blue shutters and a courtyard, a hidden hive (an old olive tree with a hollow behind a rosemary hedge),
// a view bench on T3 facing the painted hilltop village: pure data and pure functions (no THREE, no clock, no Math.random; the
// scatters use seeded streams).
// North is -z, east is +x, metres. The dry stream is never water: no water plane, no mirrors, open sky; the bed is shallow and
// stony and crossable by the bridge or the bed's own ramps. Every terrace is reachable by at least two stairs or ramps, so no
// leap is ever needed and nothing can trap her. Nothing real is named: no real place, person or building; the apprentice is a
// drawn, unnamed figure (slice 2), the bees, the hum and the story are later slices.
//
//   N: the high hill; a painted horizon card with the hilltop village (far north, beyond the box)
//   ================================================================ T3 TOP TERRACE (y +2.6) =========================================================================
//        THE DRYING BARN (-30, -26, 14 x 9 m, open sides, racks of purple bunches)        THE VIEW BENCH (20, -40, facing the village)        the dry stream's north end (x 0)
//   ================================================================ T2 MIDDLE TERRACE (y +1.3) ==================================================================
//        THE STONE FARMHOUSE (32, -4: blue shutters, a courtyard with a well, a plane tree and lavender pots)        the dry stream (x 0, 4 m wide, bed 0.8 m below, with ramps)
//   ================================================================ T1 VALLEY FLOOR (y 0) ============================================================================
//        THE HIDDEN HIVE (-44, 36: an old olive tree with a hollow, behind a rosemary hedge and a low wall)        THE STONE BRIDGE (1, 10, arched, 6 m span; the cart track crosses; the bed under it is decor)
//   THE CART TRACK (sandy, from the spawn (44, 40) SE corner, climbing by the bridge to the farmhouse and on to the barn; a loop of about 350 m)
//   SPAWN (44, 40), the SE corner, on the cart track: the valley in view, north-west
//   ~ the rows: about 3,400 m of lavender on the terraces (a row every 1.2 m); the far rows are a baked ground texture (slice 2) ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const LAVENDERVALLEY_NAME = 'Lavender Valley'; // a working name: no real place, person or building is named anywhere a child sees
export const LAVENDERVALLEY_BOUNDS = Object.freeze({ minX: -50, maxX: 50, minZ: -45, maxZ: 45 }); // the walkable box 100 x 90 m (est.), x -50..50 z -45..45
export const LAVENDERVALLEY_SPAWN = Object.freeze({ x: 44, z: 40 }); // the SE corner, on the cart track, the valley in view, north-west

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the ground: three terraces and a dry stream -------------------------------------------------------------------------------------------------------------------------------------------
export const TERRACES = freeze([ // the three heights; the risers are 1.3 m dry-stone walls with a stair or ramp in each wall at four places
  freeze({ id: 'T1', name: 'The Valley Floor', minZ: 15, maxZ: 45, y: 0 }),
  freeze({ id: 'T2', name: 'The Middle Terrace', minZ: -12, maxZ: 15, y: 1.3 }),
  freeze({ id: 'T3', name: 'The Top Terrace', minZ: -45, maxZ: -12, y: 2.6 }),
]);
export const STREAM = freeze({ x: 0, w: 4, minZ: -45, maxZ: 45, bedY: -0.8, ramps: true, water: false }); // the dry stream: x about 0, north to south, 4 m wide, bed 0.8 m below the terraces, with ramps; pebbles and a few dry-grass tufts; NO WATER: the one thing that cannot hurt her
export const WALLS = freeze({ riser: 1.3, stone: 'dry-stone', stairsPerWall: 4, leapNeeded: false }); // the risers are 1.3 m dry-stone walls; a stair or ramp in each wall at four places (so no leap is ever needed)

// ---- the crossings: a stair or ramp in each riser wall at four places --------------------------------------------------------------------------------------------------------------------------------
const CROSS = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y0, /** @type {number} */ y1) => freeze({ id, x, z, y0, y1, kind: 'stair or ramp' });
export const CROSSINGS = freeze([ // four in the T1/T2 wall (z 15) and four in the T2/T3 wall (z -12): so no leap is ever needed
  CROSS('t1t2-a', -34, 15, 0, 1.3),
  CROSS('t1t2-b', -12, 15, 0, 1.3),
  CROSS('t1t2-c', 10, 15, 0, 1.3),
  CROSS('t1t2-d', 30, 15, 0, 1.3),
  CROSS('track-a', 5, 15, 0, 1.3), // the cart track's own ramp in the T1/T2 wall (the track met the wall at x 3.3, 7 m from any crossing; it also met the T2/T3 wall at x 11, 3 m from t2t3-c: now it climbs by t2t3-c)
  CROSS('t2t3-a', -36, -12, 1.3, 2.6),
  CROSS('t2t3-b', -14, -12, 1.3, 2.6),
  CROSS('t2t3-c', 8, -12, 1.3, 2.6),
  CROSS('t2t3-d', 28, -12, 1.3, 2.6),
]);
export const crossingsAt = (/** @type {number} */ z) => CROSSINGS.filter((c) => Math.abs(c.z - z) < 1.5);

// ---- the landmarks: positions only -----------------------------------------------------------------------------------------------------------------------------------------------------------
export const FARMHOUSE = freeze({ x: 32, z: -4, shutters: 'blue', courtyard: true, well: true, planeTree: true, pots: true }); // the stone farmhouse with blue shutters on T2: a courtyard with a well, a plane tree and lavender pots; the first stop
export const BARN = freeze({ x: -30, z: -26, w: 14, d: 9, openSides: true, racks: true }); // the drying barn on T3: 14 x 9 m, open sides, racks of purple bunches; the carry's destination
export const BRIDGE = freeze({ x: 1, z: 10, arched: true, span: 6 }); // the stone bridge: arched, 6 m span; the cart track crosses; the bed under it is decor
export const HIVE = freeze({ x: -44, z: 36, tree: 'olive', hollow: true, hedge: 'rosemary', lowWall: true }); // the hidden hive on T1: an old olive tree with a hollow, behind a rosemary hedge and a low wall; never in view from the spawn // the hidden hive on T1: an old olive tree with a hollow, behind a rosemary hedge and a low wall; never in view from the spawn
export const BENCH = freeze({ x: 20, z: -40, faces: 'village' }); // the view bench on T3, facing the village; where the story ends at golden hour
export const VILLAGE = freeze({ x: 0, z: -60, painted: true }); // the hilltop village: far north, beyond the box; a painted horizon card only (the horizon card is slice 2)

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.5, [[44, 40, 34, 34], [34, 34, 24, 28], [24, 28, 14, 24], [14, 24, 8, 22], [8, 22, 5, 21], [5, 21, 5, 15], [5, 15, 3, 12], [3, 12, 1, 10]]), // the cart track's climb from the spawn (44, 40) SE corner up to the bridge (1, 10); it climbs the T1/T2 wall on its own ramp 'track-a' (5, 15)
  group(2.5, [[1, 10, 6, 6], [6, 6, 14, 2], [14, 2, 22, -1], [22, -1, 28, -3], [28, -3, 28.6, -3.2]]), // the cart track on from the bridge to the farmhouse's door (32, -4): the leg stops at the shell's edge
  group(2.5, [[29.1, -5.9, 26, -8], [26, -8, 16, -8], [16, -8, 8, -7], [8, -7, 8, -14], [8, -14, -4, -17], [-4, -17, -14, -20], [-14, -20, -22, -23], [-22, -23, -25.3, -24.2]]), // the cart track's last climb from the farmhouse's door (29.1, -5.9) to the drying barn's door (-25.3, -24.2): both legs stop at their shells' edges
  group(1.6, [[1, 10, 1, 0], [1, 0, 1, -12], [1, -12, 1, -24]]), // the stream's east bank path: from the bridge north along the dry stream to the barn's foot
  group(1.6, [[28, -8, 28, -14], [28, -14, 25, -20], [25, -20, 22, -27], [22, -27, 20, -33], [20, -33, 20, -40]]), // the farmhouse-to-bench path on T2 and T3: from the track's side up to the view bench (20, -40)
  group(1.6, [[44, 40, 34, 42], [34, 42, 20, 42], [20, 42, 6, 42], [6, 42, -8, 42], [-8, 42, -22, 42], [-22, 42, -34, 40], [-34, 40, -41.8, 37.9]]), // the valley-floor lane on T1: from the spawn west to the hidden hive's foot (-41.8, 37.9), a step short of the tree (it ended at (-43, 37), 1.4 m from the olive's centre: the path's round end lay 0.59 m inside the olive's collider)
  group(1.6, [[-34, 15, -34, 8], [-34, 8, -30, 4]]), // a crossing path at the T1/T2 wall (x -34): the stair or ramp's own line, down to the valley floor
  group(1.6, [[10, 15, 10, 8], [10, 8, 14, 4]]), // a crossing path at the T1/T2 wall (x 10)
  group(1.6, [[-14, -12, -14, -19], [-14, -19, -18, -23]]), // a crossing path at the T2/T3 wall (x -14): up to the top terrace
  group(1.6, [[28, -12, 28, -19], [28, -19, 24, -23]]), // a crossing path at the T2/T3 wall (x 28)
]);

/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

/** Which terrace (x, z) stands on; null outside the box. The dry stream's bed is 0.8 m below its terrace. */
export function terraceAt(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < LAVENDERVALLEY_BOUNDS.minX || x > LAVENDERVALLEY_BOUNDS.maxX || z < LAVENDERVALLEY_BOUNDS.minZ || z > LAVENDERVALLEY_BOUNDS.maxZ) return null;
  for (const t of TERRACES) if (z >= t.minZ && z <= t.maxZ) return t;
  return null;
}
/** Is (x, z) in the dry stream's bed? The bed is never water: no water plane, no mirrors; it is shallow and stony and crossable by the bridge or the bed's own ramps. */
export const inStream = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(x - STREAM.x) <= STREAM.w / 2 && z >= STREAM.minZ && z <= STREAM.maxZ; // the stream runs north to south: its extent is in z
/** There is no water here (the stream is dry): true nowhere. Kept for the other plans' shape. */
export function inWater(/** @type {number} */ _x, /** @type {number} */ _z) {
  return false;
}

// ---- the seeded scatters: cypress rows, olive terraces, the hive's olive, the courtyard's plane tree --------------------------------------------------------------------------------------------
const CYPRESS = freeze([0x4a6741, 0x557349]); // the cypress rows' greens
const OLIVE = freeze([0x7d8f6a, 0x8a9c76]); // the olive terraces' silver-greens
const HEDGE = freeze([0x5f7a52, 0x6b8759]); // the rosemary hedge
/** Where a scatter may stand: inside the bounds, clear of the paths, the stream bed, the landmarks and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = LAVENDERVALLEY_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the tracks and paths
  if (inStream(x, z)) return false; // nothing stands in the dry stream's bed
  if (Math.hypot(x - FARMHOUSE.x, z - FARMHOUSE.z) < 6 + r) return false; // the farmhouse's courtyard stays clear
  if (Math.hypot(x - BARN.x, z - BARN.z) < 9 + r) return false; // the barn's racks stay clear
  if (Math.hypot(x - HIVE.x, z - HIVE.z) < 5 + r) return false; // the hive's hedge and low wall stay clear
  if (Math.hypot(x - BENCH.x, z - BENCH.z) < 3 + r) return false; // the view bench stays clear
  if (Math.hypot(x - LAVENDERVALLEY_SPAWN.x, z - LAVENDERVALLEY_SPAWN.z) < 3) return false;
  return true;
}
export function cypressRows() {
  const rnd = mulberry32(0x3c71);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 500 && out.length < 16; i++) { // the cypress rows along the box's edges: the valley's frame
    const x = -48 + rnd() * 96, z = -43 + rnd() * 86;
    const s = 0.9 + rnd() * 0.5;
    if (!room(x, z, 0.7 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.7 * s + 0.7 * p.s + 2)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: CYPRESS[Math.floor(rnd() * CYPRESS.length)] }));
  }
  return out;
}
export function oliveTerraces() {
  const rnd = mulberry32(0x8e24);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 500 && out.length < 12; i++) { // the olive terraces on the slopes between the terraces
    const x = -46 + rnd() * 92, z = -40 + rnd() * 80;
    const s = 0.9 + rnd() * 0.6;
    if (!room(x, z, 0.8 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.8 * s + 0.8 * p.s + 2.2)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: OLIVE[Math.floor(rnd() * OLIVE.length)] }));
  }
  return out;
}
export function hiveOlive() {
  return freeze({ x: HIVE.x, z: HIVE.z, s: 2.2, hollow: true }); // the hidden hive's old olive tree: a hollow, behind a rosemary hedge and a low wall
}
export function planeTree() {
  return freeze({ x: FARMHOUSE.x - 4, z: FARMHOUSE.z + 4, s: 1.8 }); // the farmhouse courtyard's plane tree
}
export function rosemaryHedge() {
  return freeze({ x: HIVE.x + 4, z: HIVE.z, len: 12, h: 1.1 }); // the rosemary hedge: behind it the hive is never in view from the spawn
}
export function lowWall() {
  return freeze({ x: HIVE.x + 6, z: HIVE.z, len: 10, h: 0.7 }); // the low dry-stone wall beside the hedge
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The farmhouse, the barn, the hive's olive, the courtyard's plane tree, the rosemary hedge, the low wall and the cypresses as { x, z, r } circles; the dry stream's bed, the bridge, the benches and the paths are not solid, so these are the only solid structures; nothing solid stands on a path. */
export function lavenderValleyColliders() {
  const out = [];
  out.push({ x: FARMHOUSE.x, z: FARMHOUSE.z, r: 3 }); // the farmhouse's shell (the courtyard is open ground around it)
  out.push({ x: BARN.x, z: BARN.z, r: 4.5 }); // the barn's shell (14 x 9 m, open sides: the racks stand inside, the track reaches its door)
  const o = hiveOlive(); out.push({ x: o.x, z: o.z, r: 1.2 }); // the hive's old olive
  const p = planeTree(); out.push({ x: p.x, z: p.z, r: 1 }); // the courtyard's plane tree
  const h = rosemaryHedge(); out.push({ x: h.x, z: h.z, r: 1 }); // the rosemary hedge's face
  const w = lowWall(); out.push({ x: w.x, z: w.z, r: 0.8 }); // the low dry-stone wall
  for (const c of cypressRows()) out.push({ x: c.x, z: c.z, r: 0.6 * c.s }); // the cypress rows
  return out;
}

// ---- the look (a pale summer valley on a still afternoon) ---------------------------------------------------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x8fbde6, horizon: 0xe8e2d0, // a clear summer-blue sky and a warm painted horizon
  lavender: 0x8a7bb5, leaf: 0x7d8f6a, // the lavender's purple, the olives' silver-green
  stone: 0xd8c6a2, sand: 0xd8c9a8, // the dry-stone walls, the cart track's sand
  water: 0x000000, // none: the stream is dry, there is no water here
});
export const LAVENDERVALLEY_POIS = freeze([
  [44, 40], // the spawn, on the cart track
  [1, 10], // the stone bridge
  [29.1, -5.9], // the farmhouse's doorstep, where the track ends
  [-25.3, -24.2], // the drying barn's doorstep, where the track ends
  [-41.8, 37.9], // the hidden hive's foot, where the lane ends (it was the olive's own centre (-44, 36): 0 m inside its 1.2 m collider, so nothing could stand or be hidden there)
  [20, -40], // the view bench
  [1, -24], // the stream's north end
  [-14, -12], // a crossing at the T2/T3 wall
].map(([x, z]) => freeze({ x, z })));
