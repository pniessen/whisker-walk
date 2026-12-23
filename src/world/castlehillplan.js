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
import { createGround } from '../ground.js';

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
// FIX (slice 1, the layout): the stair sat at z 1, under the south wall's own walk (z 1..3), and ran into it. It now runs along the wall's inside at z 0 (the walk's edge is z 1), 9 m
// from x -13 to -4 with a landing, and the header's "two stair runs" gets its second: the mirror east of the gate (WALL_STAIR_E), so both halves of the south wall are reached.
export const WALL_STAIR = freeze({ x: -13, runTo: -4, z: 0, rise: 3, rail: true }); // inside the south wall, west of the gate: ordinary sloping ground with a rail
export const WALL_STAIR_E = freeze({ x: 13, runTo: 4, z: 0, rise: 3, rail: true }); // its mirror, east of the gate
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
  group(2, [[0, 3, 0, 0], [0, 0, -13, 0], [0, 0, 13, 0]]), // the courtyard's crossing: out of the gate, then west and east to the two wall stairs' feet (z 0, see WALL_STAIR)
  group(2, [[-13, 0, -4, 0], [13, 0, 4, 0]]), // the wall stairs themselves: a 9 m run, a 3 m rise, sloping ground with a rail (the same lines)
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
/** The big-plants groves (castlehilltrees.js draws them): [x, z, size, 1 for a poplar], by the arrival, the first bend, the approach and in the yard. A trunk each, so each is a collider below. */
export const GROVES = freeze(/** @type {number[][]} */ ([[-12.6, 25.6, 2, 0], [-16.6, 22.6, 1.45, 0], [-10.6, 29.2, 1.2, 1], [-3.8, 34.2, 0.95, 0], [-2, 27.4, 1.1, 1], [27.2, 25.2, 1.9, 0], [31.2, 28.2, 1.35, 0], [25.2, 30.2, 1, 1], [10.8, 16.6, 1.8, 0], [15.2, 14.8, 1.3, 1], [13.2, 19.8, 1, 0], [-18.2, 14.6, 1.6, 0], [-21.6, 17.2, 1.2, 1], [-14.4, -6.8, 1.35, 0], [-5.4, -9.4, 1.1, 0], [14.2, -15.4, 1.7, 0], [17.4, -19.2, 1.25, 1]]).map((g) => freeze(g)));

/** The fallen oak bough by the arrival (castlehillcorners.js draws it): centre, turn, length. Three small colliders along it keep the cat from standing inside it. */
export const CORNER_LOG = freeze({ x: -1.91, z: 31.79, yaw: 0.4, L: 2.4 });
const cornerLogColliders = () => [-0.8, 0, 0.8].map((lx) => ({ x: round2(CORNER_LOG.x + lx * Math.cos(CORNER_LOG.yaw)), z: round2(CORNER_LOG.z - lx * Math.sin(CORNER_LOG.yaw)), r: 0.3 }));

/** Tree trunks, the apple tree,the well, the gatehouse's two stubby pillars, the bench, the hop-downs' soft things, as { x, z, r } circles. The hill's edge and the wall's parapets are drawn ground, not colliders here; the hop-down spots are chosen presses, never walked into. */
export function castleHillColliders(lite = false) {
  return [
    ...meadowTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    { x: APPLE_TREE.x, z: APPLE_TREE.z, r: round2(0.5 * APPLE_TREE.s) },
    ...GROVES.map(([x, z, s]) => ({ x, z, r: round2(0.4 * s) })),
    { x: WELL.x, z: WELL.z, r: WELL.r },
    ...GATEHOUSE.pillars.map((p) => ({ x: p.x, z: p.z, r: p.r })),
    { x: BENCH.x, z: BENCH.z, r: 0.6 },
    ...(lite ? [] : cornerLogColliders()), // LITE draws no log, so nothing solid stands there
    ...HOP_DOWNS.map((h) => ({ x: h.x, z: h.z, r: h.onto === 'hay' ? 1.1 : 0.8 })),
  ];
}

// ---- the look (start: a summer afternoon: soft green, warm stone, one big sky) ---------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x8fc0e8, horizon: 0xe8ecd8, // a soft blue over a pale haze
  grass: 0x8fb46a, stone: 0xc9bda6, ivy: 0x6f9455, path: 0xc4a06a,
  hay: 0xd8c478, leaf: 0xb5854a,
  fogNear: 80, fogFar: 300, // the whole castle in view from the spawn, then haze over the far hills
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

// ---- the ground (the walk's: strips and discs, ground.js) -------------------------------------------------------------------------------------------------------------------
// One height per spot, every edge a rim (a step of 0.3 m or more is a wall, both ways), so nothing here can drop her. PIT is the ground nobody stands on: the hill's foot, the ditch, and
// the air round the wall. Decided in the build (the plan's numbers kept, these are how they are laid on the ground):
//   * the winding path climbs its 6 m on its last 25 m (about 1 in 4; the plan's 1 in 11 over all 69 m would hide the castle behind a bank from the spawn), level before that and 8 m either side of each bend, on a grassy
//     bank 6 m wide (VERGE), drawn as a causeway with straight sides, so the bench beside it stands at her level;
//   * the gatehouse arch: the passage is y 6 and the wall walk cannot cross over it (no floor above a floor), so the south wall is two halves and the arch is drawn over open sky;
//   * the nooks, the bell and the stump are reached by sloping ground (1 in 3 at the steepest), not by hops: a hop is a later slice's press, never the only way;
//   * the crumbled gap is a V in the walk (the ledge), walked down and up.
export const PIT = -3;
export const VERGE = 3; // half the width of the grassy bank the winding path climbs on
export const BEND_LEVEL = 8; // the path is level this far either side of each of its two hairpin bends (the two banks lie over each other there: one height, no step)
export const FOOT = 4; // the hill's grassy side: 4 m from its top edge to the meadow (a rim, drawn as a slope)
const WALK_Y = 9;
export const STUMP_R = 2; // the broken corner's stump: a round of fallen stone, y 10
/** The wall's own numbers, derived from WALL and the nooks. */
const RING = freeze({ x0: WALL.ring.minX + 1, x1: WALL.ring.maxX - 1, z0: WALL.ring.minZ + 1, z1: WALL.ring.maxZ - 1 }); // the walk's centre lines: x -20..20, z -28..2
const GAP_RUN = round2((WALK_Y - CRUMBLED_GAP.ledgeY) * 3.1); // down and up the V at a little under 1 in 3
const gapEnds = [CRUMBLED_GAP.minX, CRUMBLED_GAP.minX + GAP_RUN, CRUMBLED_GAP.maxX - GAP_RUN, CRUMBLED_GAP.maxX];
/** Where each flight meets the wall: 3 m of rise at 1 in 3 is 9 m, so a rise of r is 3 r. */
const run = (/** @type {number} */ rise) => rise * 3;

/**
 * The winding path's polyline [x, z, y, bend] with its height: it is level on the meadow as far as its first bend (so the whole castle is in view from the spawn), then climbs HILL.y evenly (about 1 in 4) except for BEND_LEVEL
 * either side of each bend, which are level, so the banks of the two legs of a turn lie at one height. The points BEND_LEVEL short of and past each bend are in it, so every leg is one straight slope or one level.
 */
export function winding() {
  const segs = PATHS[0].segs;
  const pts = /** @type {number[][]} */ ([[segs[0][0], segs[0][1], 0, 0]]);
  /** @type {boolean[]} */
  const level = [];
  segs.forEach(([ax, az, bx, bz], i) => {
    const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, last = i === segs.length - 1;
    if (i > 0) { pts.push([ax + ux * BEND_LEVEL, az + uz * BEND_LEVEL, 0, 0]); level.push(true); } // 3 m past the bend we just turned (the leg from the bend's vertex)
    if (!last) { pts.push([bx - ux * BEND_LEVEL, bz - uz * BEND_LEVEL, 0, 0]); level.push(i === 0); level.push(true); pts.push([bx, bz, 0, 1]); } // 3 m short of the next bend, then its vertex
    else { pts.push([bx, bz, 0, 0]); level.push(false); }
  });
  // legs: a rise (false) unless it touches a bend's vertex (true)
  const total = pts.slice(0, -1).reduce((m, p, i) => m + (level[i] ? 0 : Math.hypot(pts[i + 1][0] - p[0], pts[i + 1][1] - p[1])), 0);
  let climbed = 0;
  for (let i = 1; i < pts.length; i++) {
    if (!level[i - 1]) climbed += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    pts[i][2] = round2((HILL.y * climbed) / total * 1000) / 1000;
  }
  return pts;
}

/** @typedef {{ x0: number, z0: number, x1: number, z1: number, width: number, y0: number, y1: number }} CHStrip */
const strip = (/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ width, /** @type {number} */ y0, y1 = y0) => /** @type {CHStrip} */ ({ x0, z0, x1, z1, width, y0, y1 });

/** The meadow (y 0) round the hill, the hill's flat top (y 6), the winding path and its bank, the drawbridge. */
function landStrips() {
  const B = CASTLEHILL_BOUNDS, T = HILL.top, f = FOOT;
  /** @type {CHStrip[]} */
  const out = [];
  const south = T.maxZ + f; // z 12: the meadow in front of the hill
  out.push(strip(B.minX, (south + B.maxZ) / 2, B.maxX, (south + B.maxZ) / 2, B.maxZ - south, 0));
  const sideW = T.minX - f - B.minX; // x -48..-28
  out.push(strip((B.minX + T.minX - f) / 2, B.minZ, (B.minX + T.minX - f) / 2, south, sideW, 0));
  out.push(strip((B.maxX + T.maxX + f) / 2, B.minZ, (B.maxX + T.maxX + f) / 2, south, sideW, 0));
  out.push(strip(0, B.minZ, 0, T.minZ - f, T.maxX - T.minX + 2 * f, 0)); // the north band
  out.push(strip(0, T.minZ, 0, T.maxZ, T.maxX - T.minX, HILL.y)); // the hill's flat top
  const D = DRAWBRIDGE;
  out.push(strip(D.x, D.z + D.d / 2, D.x, D.z - D.d / 2, D.w, D.y)); // the drawbridge, flush with the path and the apron (its rails are rims: the ground beside it is the pit)
  const Lg = BRIDGE_LANDING; out.push(strip(Lg.x0, Lg.z0, Lg.x1, Lg.z1, Lg.width, Lg.y)); // the stone landing at its meadow end
  out.push(...bankPieces());
  return out;
}
/** The stone landing at the drawbridge's meadow end: the path arrives at the bridge on a slant (from the south-west), so its end leaves the bridge's east corner over the drop; the landing fills that corner, level with both (y 6), a strip along the path's end line, on the bridge's side of it. */
export const BRIDGE_LANDING = (() => {
  const seg = PATHS[0].segs[PATHS[0].segs.length - 1], dx = seg[0] - seg[2], dz = seg[1] - seg[3], len = Math.hypot(dx, dz);
  const ux = dx / len, uz = dz / len, px = uz, pz = -ux, ox = seg[2] - ux * 0.7, oz = seg[3] - uz * 0.7; // u: up the path; p: across it (east); o: the landing's middle line, 0.7 m behind the path's end
  return freeze({ x0: round2(ox + px * -0.3), z0: round2(oz + pz * -0.3), x1: round2(ox + px * 1.7), z1: round2(oz + pz * 1.7), width: 1.4, y: HILL.y });
})();
/** The winding path (3 m) and the grassy bank it climbs on (6 m, to the last 11 m, which stay clear of the ditch): strips, drawn as a causeway with vertical sides (a step down off its edge is a rim). */
export function bankPieces() {
  const w = winding();
  /** @type {CHStrip[]} */
  const out = [];
  for (let i = 0; i + 1 < w.length; i++) {
    const [ax, az, ay] = w[i], [bx, bz, by] = w[i + 1];
    out.push(strip(ax, az, bx, bz, PATHS[0].w, ay, by)); // the path
    const len = Math.hypot(bx - ax, bz - az), keep = i === w.length - 2 ? Math.max(0, len - 11) : len;
    if (keep > 0) out.push(strip(ax, az, ax + ((bx - ax) * keep) / len, az + ((bz - az) * keep) / len, VERGE * 2, ay, ay + ((by - ay) * keep) / len));
  }
  return out;
}
/** Round discs at the path's two bends, so the bank has no notch on the outside of a turn. */
function bendDiscs() {
  return winding().filter((w) => w[3] === 1).map(([x, z, y]) => ({ x, z, r: VERGE, y }));
}

/** @typedef {CHStrip & { kind: 'wall' | 'stair' | 'floor', open?: string, rubble?: boolean }} CHPiece */
/**
 * The castle's raised walk as pieces that never overlap, each one a strip of the ground and one thing to draw: 'wall' (a stretch of the walk, parapets both sides), 'stair' (sloping
 * ground with treads and a rail), 'floor' (a nook, a landing or the tower's top; `open` lists the sides left without a parapet: n, s, e, w). The wall's walk (y 9, 2 m): the south
 * wall in two halves round the arch, the west wall, the north wall round the V of the gap, the east wall; the two wall stairs; the nooks with the slopes up to them; the Bell
 * Tower's two flights with the landing between and its floor; the broken corner's two slopes up to its stump.
 */
export function castlePieces() {
  const g = WALL.walkW, e = g / 2, Y = WALK_Y, N = NOOK_GATE, L = NOOK_LOOKOUT, T = BELL_TOWER, S = BROKEN_CORNER, h = N.size / 2, gate = GATEHOUSE.opening / 2;
  /** @type {CHPiece[]} */
  const out = [];
  const add = (/** @type {CHPiece['kind']} */ kind, /** @type {number[]} */ a, open = '', rubble = false) => out.push({ ...strip(a[0], a[1], a[2], a[3], a[4], a[5], a[6] ?? a[5]), kind, open, ...(rubble ? { rubble } : {}) });
  for (const s of [WALL_STAIR, WALL_STAIR_E]) {
    const d = Math.sign(s.runTo - s.x);
    add('stair', [s.x, s.z, s.runTo, s.z, g, HILL.y, Y], 's'); // its south side is the south wall's inner parapet
    add('wall', [s.runTo, s.z, s.runTo + d * 2, s.z, g, Y], 's'); // the landing at the top, open onto the walk beside it
  }
  // the south wall, the Gate nook (west corner) and the Lookout nook (east corner); each half's inner parapet stops short of the landing (OPEN_X), so the landing opens onto the walk
  const gr = run(N.floorY - Y), lr = run(L.floorY - Y);
  add('floor', [N.x - h, N.z, N.x + h, N.z, N.size, N.floorY], 'en');
  add('stair', [N.x + h + gr, N.z, N.x + h, N.z, g, Y, N.floorY]);
  add('wall', [-gate, RING.z1, -OPEN_X, RING.z1, g, Y], 'n');
  add('wall', [-OPEN_X, RING.z1, N.x + h + gr, RING.z1, g, Y]);
  add('floor', [L.x - h, L.z, L.x + h, L.z, L.size, L.floorY], 'wn');
  add('stair', [L.x - h - lr, L.z, L.x - h, L.z, g, Y, L.floorY]);
  add('wall', [gate, RING.z1, OPEN_X, RING.z1, g, Y], 'n');
  add('wall', [OPEN_X, RING.z1, L.x - h - lr, RING.z1, g, Y]);
  // the west wall: the slope up from the Gate nook's side, a level, the Bell Tower's flights
  const top = T.z + T.size / 2, foot2 = top + run(T.floorY - T.landingY), landEnd = foot2 + 2, foot1 = landEnd + run(T.landingY - Y), nookEnd = N.z - h - gr;
  add('stair', [N.x, N.z - h, N.x, nookEnd, g, N.floorY, Y]);
  add('wall', [N.x, nookEnd, N.x, foot1, g, Y]);
  add('stair', [T.x, foot1, T.x, landEnd, g, Y, T.landingY]); // the first flight: 9 m, 3 m of rise
  add('floor', [T.x, landEnd, T.x, foot2, 3, T.landingY], 'ns'); // the landing, 3 m wide
  add('stair', [T.x, foot2, T.x, top, g, T.landingY, T.floorY]); // the second flight: 9 m, 3 m of rise
  add('floor', [T.x, T.z - T.size / 2, T.x, top, T.size, T.floorY], 's'); // the Bell Tower's floor, 6 x 6; the stair arrives on its south side
  // the north wall: from the Bell Tower's east face to the V of the gap, then to the broken corner
  const gap = gapEnds, nr = run(S.stumpY - Y), dr = STUMP_R;
  add('wall', [T.x + T.size / 2, RING.z0, gap[0], RING.z0, g, Y]);
  add('wall', [gap[0], RING.z0, gap[1], RING.z0, g, Y, CRUMBLED_GAP.ledgeY], '', true);
  add('wall', [gap[1], RING.z0, gap[2], RING.z0, g, CRUMBLED_GAP.ledgeY], '', true);
  add('wall', [gap[2], RING.z0, gap[3], RING.z0, g, CRUMBLED_GAP.ledgeY, Y], '', true);
  add('wall', [gap[3], RING.z0, S.x - dr - nr, RING.z0, g, Y]);
  add('wall', [S.x - dr - nr, RING.z0, S.x - dr, RING.z0, g, Y, S.stumpY]);
  // the east wall: the stump's slope, a level, the slope up to the Lookout nook
  add('wall', [S.x, S.z + dr, S.x, S.z + dr + nr, g, S.stumpY, Y]);
  add('wall', [S.x, S.z + dr + nr, S.x, L.z - h - lr, g, Y]);
  add('stair', [L.x, L.z - h - lr, L.x, L.z - h, g, Y, L.floorY]);
  return out;
}


// ---- the solid stone she stands beside: one list, drawn by castlehillparts.js and laid into the ground (raised by CLEAR all round), so no cat stands in a drawn wall ----------------
/** The walk's parapets: `lat` from the piece's centre line, `w` thick; tops above the walk (a wall's, a stair's rail, a floor's, the outer side's merlons, the gap's tumbled blocks). */
export const PARAPET = freeze({ lat: 0.87, w: 0.26, wall: 0.8, rail: 0.6, floor: 0.8, floorW: 0.34, merlon: 0.28, rubble: 0.45 });
/** How far a cat's centre keeps from any solid (her body's half width and a little). */
export const CLEAR = 0.3;
/** Where each south-wall half's inner parapet starts, counted out from the gate: the landing beside it opens onto the walk. */
const OPEN_X = 4.6;
/** The gatehouse: its two piers and the room over the arch stand on the walk's ends (castlehilllandmark.js: SPANX 2.45, the room's top 12.1). */
export const GATE_BLOCK = freeze({ x0: 1.5, x1: 2.5, z0: 0.9, z1: 3.1, top: 12.1 });
/** The fallen stones round the broken corner's stump: [angle, radius, height], all on the side away from the two ways up (west and south). */
export const STUMP_STONES = freeze([[4.5, 1.3, 0.7], [4.85, 1.6, 0.9], [5.2, 1.2, 0.6], [5.55, 1.7, 1.0], [5.9, 1.4, 0.75], [6.25, 1.5, 0.85]].map(([a, r, h]) => freeze({ x: BROKEN_CORNER.x + Math.cos(a) * r, z: BROKEN_CORNER.z + Math.sin(a) * r, a, h, r: 0.42 })));
/** @typedef {CHStrip & { kind: 'parapet' | 'rail' | 'rubble' | 'floor' | 'end' | 'pier' | 'bridge', outer?: boolean }} CHSolid y0, y1: its top at each end */
/** @typedef {{ kind: 'post' | 'stone', x: number, z: number, r: number, y: number }} CHPost y: its top */
const sideLetter = (/** @type {number} */ nx, /** @type {number} */ nz) => (nz > 0.5 ? 's' : nz < -0.5 ? 'n' : nx > 0.5 ? 'e' : 'w');
const RING_MID = (RING.z0 + RING.z1) / 2;

/** Every solid piece of stone (and the bridge's rails) beside the walk: strips with their tops, and round posts. The same list draws them and keeps the cats out of them. */
export function castleSolids() {
  /** @type {CHSolid[]} */
  const strips = [];
  /** @type {CHPost[]} */
  const posts = [];
  const Pp = PARAPET;
  for (const p of castlePieces()) {
    const dx = p.x1 - p.x0, dz = p.z1 - p.z0, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    if (p.kind === 'floor') { floorSolids(p, strips); continue; }
    for (const s of [-1, 1]) {
      const nx = -uz * s, nz = ux * s;
      if ((p.open ?? '').includes(sideLetter(nx, nz))) continue;
      const outer = nx * (p.x0 + dx / 2) + nz * (p.z0 + dz / 2 - RING_MID) > 0;
      const up = p.rubble ? Pp.rubble : p.kind === 'stair' ? Pp.rail : Pp.wall + (outer ? Pp.merlon : 0);
      const ox = nx * Pp.lat, oz = nz * Pp.lat;
      strips.push({ ...strip(p.x0 + ox, p.z0 + oz, p.x1 + ox, p.z1 + oz, Pp.w, p.y0 + up, p.y1 + up), kind: p.rubble ? 'rubble' : p.kind === 'stair' ? 'rail' : 'parapet', outer });
    }
  }
  for (const s of [WALL_STAIR, WALL_STAIR_E]) { // the landing's far end, short of the gatehouse pier
    const d = Math.sign(s.runTo - s.x), x = s.runTo + d * 1.85;
    strips.push({ ...strip(x, s.z - WALL.walkW / 2, x, GATE_BLOCK.z0, 0.3, WALK_Y + Pp.wall), kind: 'end' });
  }
  const G = GATE_BLOCK, gx = (G.x0 + G.x1) / 2;
  for (const s of [-1, 1]) strips.push({ ...strip(s * gx, G.z0, s * gx, G.z1, G.x1 - G.x0, G.top), kind: 'pier' });
  const D = DRAWBRIDGE; // its rails and posts (castlehillparts.js drawbridge())
  for (const s of [-1, 1]) strips.push({ ...strip(D.x + s * (D.w / 2 - 0.06), D.z - D.d / 2, D.x + s * (D.w / 2 - 0.06), D.z + D.d / 2, 0.16, D.y + 1.01), kind: 'bridge' });
  const T = BELL_TOWER;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) posts.push({ kind: 'post', x: T.x + sx * 1.2, z: T.z + sz * 1.2, r: 0.15, y: T.floorY + 2.6 });
  for (const st of STUMP_STONES) posts.push({ kind: 'stone', x: st.x, z: st.z, r: st.r, y: BROKEN_CORNER.stumpY + 0.2 + st.h / 2 });
  return { strips, posts };
}
/** A floor's parapets: a band PARAPET.floorW thick along each closed side. */
function floorSolids(/** @type {CHPiece} */ p, /** @type {CHSolid[]} */ out) {
  const v = p.x0 === p.x1, y = p.y0 + PARAPET.floor, t = PARAPET.floorW, half = t / 2;
  const xa = v ? p.x0 - p.width / 2 : Math.min(p.x0, p.x1), xb = v ? p.x0 + p.width / 2 : Math.max(p.x0, p.x1);
  const za = v ? Math.min(p.z0, p.z1) : p.z0 - p.width / 2, zb = v ? Math.max(p.z0, p.z1) : p.z0 + p.width / 2;
  const open = p.open ?? '';
  if (!open.includes('n')) out.push({ ...strip(xa, za + half, xb, za + half, t, y), kind: 'floor' });
  if (!open.includes('s')) out.push({ ...strip(xa, zb - half, xb, zb - half, t, y), kind: 'floor' });
  if (!open.includes('w')) out.push({ ...strip(xa + half, za, xa + half, zb, t, y), kind: 'floor' });
  if (!open.includes('e')) out.push({ ...strip(xb - half, za, xb - half, zb, t, y), kind: 'floor' });
}
/** A solid made CLEAR bigger all round, as a piece of ground: a strip runs on past each end along its own slope. */
function inflated(/** @type {CHSolid} */ s) {
  const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), ux = (s.x1 - s.x0) / len, uz = (s.z1 - s.z0) / len, k = ((s.y1 - s.y0) / len) * CLEAR;
  return strip(s.x0 - ux * CLEAR, s.z0 - uz * CLEAR, s.x1 + ux * CLEAR, s.z1 + uz * CLEAR, s.width + 2 * CLEAR, s.y0 - k, s.y1 + k);
}
/** @type {ReturnType<typeof castleSolids> | null} */
let solidsMemo = null;
/** Whether (x, z) is inside a drawn solid, or within `pad` of one (pad CLEAR: where the ground lifts round it). */
export function inCastleSolid(/** @type {number} */ x, /** @type {number} */ z, pad = 0) {
  const { strips, posts } = (solidsMemo ??= castleSolids());
  for (const s of strips) {
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len = Math.hypot(dx, dz), t = ((x - s.x0) * dx + (z - s.z0) * dz) / len;
    if (t >= -pad && t <= len + pad && Math.abs((x - s.x0) * (-dz / len) + (z - s.z0) * (dx / len)) <= s.width / 2 + pad) return true;
  }
  return posts.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + pad);
}

export function castleHillGroundSpec() {
  const solid = castleSolids();
  return {
    base: PIT,
    strips: [...landStrips(), ...castlePieces().map(({ kind: _k, open: _o, rubble: _r, ...s }) => s), ...solid.strips.map(inflated)],
    discs: [...bendDiscs(), { x: BROKEN_CORNER.x, z: BROKEN_CORNER.z, r: STUMP_R, y: BROKEN_CORNER.stumpY }, ...solid.posts.map(({ x, z, r, y }) => ({ x, z, r: r + CLEAR, y }))],
  };
}
export const createCastleHillGround = () => createGround(castleHillGroundSpec());
/** A lid under the gate's arch (the rings' soffit; the lintel above): the camera's ground only, so the camera behind her in the passage stays out of the stone. Beside it the piers' solids already lift the ground. */
export const GATE_LIDS = freeze([freeze({ x0: -1.1, z0: 2, x1: 1.1, z1: 2, width: 2.2, y: 8.3 })]);
export const createCastleHillCameraGround = () => createGround({ ...castleHillGroundSpec(), ceilings: [...GATE_LIDS] });

// ---- the drawn hillside (a look, not the walk's ground: the hill and the ditch; the bank the path climbs on is drawn from its own strips, bankPieces) --------------------------------------------------
const smooth = (/** @type {number} */ t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
/** The hill alone: the flat top, the grassy sides over FOOT metres, and the dry ditch cut along the front (grass and flowers, no water; its floor 1.2 m below the top). */
export function hillY(/** @type {number} */ x, /** @type {number} */ z) {
  const T = HILL.top;
  const d = Math.hypot(Math.max(T.minX - x, 0, x - T.maxX), Math.max(T.minZ - z, 0, z - T.maxZ));
  const side = HILL.y * smooth(1 - d / FOOT);
  if (z <= DITCH.minZ || z >= DITCH.maxZ + 1) return side;
  const floor = HILL.y - DITCH.depth, w = smooth((DITCH.maxX + 2 - Math.abs(x)) / 2); // the ditch's gentle ends, x 24..26
  const prof = z < DITCH.minZ + 0.6 ? HILL.y - DITCH.depth * ((z - DITCH.minZ) / 0.6) : z <= DITCH.maxZ - 0.4 ? floor : floor * smooth(1 - (z - (DITCH.maxZ - 0.4)) / 1.4);
  return side + (Math.min(side, prof) - side) * w;
}

