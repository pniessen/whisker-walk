// =============================================================================
// THE STAR OBSERVATORY: THE PLAN (slice 1: the place). A round hill, a low stone gate at the south,
// a spiral of 24 lamp stones winding up to the dome, the ring walk round it, the keeper's hut, the
// chart table and the mirror pond: pure data and pure functions (no THREE, no clock, no Math.random;
// the tree scatter uses a seeded stream). North is -z, east is +x, metres. 72 x 72 m.
// Where things are (x east, z south; the dome at the middle-north of the hill):
//
//        N (-z)
//        +---------------------+
//        |   hill trees (ring) |
//        |      DOME (0,-6)    |   the white dome, 18 m across, r 9
//        |   ring walk r 11    |   the chart table (21,-4), 8 m across
//        |   spiral of 24      |
//   hut  |   lamp stones       |
//  (-27,-8)                    |
//        |      POND (-23,16)  |   the mirror pond, 14 x 8 m
//        +----[GATE]-----------+
//           (0,33) SPAWN       S (+z)
//
// The spiral: centre (0,-6), radius 31 m down to 9 m, 1.5 turns, 24 stones, starting at the south
// (0,25) a few paces inside the gate and winding round to the dome's north wall (0,-15) (the spec's
// own numbers; a 1.5-turn spiral from the south must end at the north — see results/T89.md).
// =============================================================================

import { mulberry32 } from '../rng.js';

export const STAROBSERVATORY_NAME = 'The Star Observatory';
export const STAROBSERVATORY_BOUNDS = Object.freeze({ minX: -36, maxX: 36, minZ: -36, maxZ: 36 });
export const STAROBSERVATORY_SPAWN = Object.freeze({ x: 0, z: 33 }); // at the gate, on the gate path, looking north up the lamp path

// ---- the spiral and the ring walk: the geometry the stones and the paths share ----------------------------------------------
const DEG = Math.PI / 180;
const DOME_XY = Object.freeze({ x: 0, z: -6 });
/** One point of the lamp spiral at fraction t (0: the first stone by the gate, 1: the last at the dome). */
const spiralAt = (/** @type {number} */ t) => {
  const ang = 90 - 540 * t, r = 31 - 22 * t; // 1.5 turns, radius 31 m down to 9 m, winding from the south
  return Object.freeze({ x: DOME_XY.x + r * Math.cos(ang * DEG), z: DOME_XY.z + r * Math.sin(ang * DEG) });
};
/** The 24 lamp stones, first by the gate (0,25) to last at the dome (0,-15). Data only: she steps ON them, they are not solid. */
export const LAMP_STONES = Object.freeze(Array.from({ length: 24 }, (_, k) => spiralAt(k / 23)));
/** The lamp path as 48 chords of the spiral (the path is the only way up; no gaps, no drops, no water on it). */
const LAMP_SEGS = Object.freeze((() => {
  /** @type {number[][]} */
  const segs = [];
  for (let i = 0; i < 48; i++) { const a = spiralAt(i / 48), b = spiralAt((i + 1) / 48); segs.push([+a.x.toFixed(2), +a.z.toFixed(2), +b.x.toFixed(2), +b.z.toFixed(2)]); }
  return segs;
})());
/** The ring walk round the dome as 24 chords of the circle r 11 (3 m wide). */
const RING_SEGS = Object.freeze((() => {
  /** @type {number[][]} */
  const segs = [];
  for (let k = 0; k < 24; k++) {
    const a0 = k * 15 * DEG, a1 = (k + 1) * 15 * DEG;
    segs.push([+(DOME_XY.x + 11 * Math.cos(a0)).toFixed(2), +(DOME_XY.z + 11 * Math.sin(a0)).toFixed(2), +(DOME_XY.x + 11 * Math.cos(a1)).toFixed(2), +(DOME_XY.z + 11 * Math.sin(a1)).toFixed(2)]);
  }
  return segs;
})());

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {readonly number[][]} */ segs) => Object.freeze({ w, segs: Object.freeze(segs.map((s) => Object.freeze(s))) });
export const PATHS = Object.freeze([
  group(3, [[0, 33, 0, 25]]), // the gate path: in from the south edge to the first lamp stone
  group(1.6, LAMP_SEGS), // the lamp path: the spiral of 24 stones, the only way up
  group(3, RING_SEGS), // the ring walk: where she stands to turn the dome (a later slice)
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
  Object.freeze({ id: 'gate', x: 0, z: 33, r: 5 }), // the low stone arch and the start
  Object.freeze({ id: 'lamp-path', x: 0, z: 5, r: 31 }), // the spiral of 24 lamp stones (the hill's whole climb)
  Object.freeze({ id: 'dome', x: DOME_XY.x, z: DOME_XY.z, r: 9 }), // the white dome with its 2 m slit
  Object.freeze({ id: 'ring-walk', x: DOME_XY.x, z: DOME_XY.z, r: 12.5 }), // the ring walk round the dome
  Object.freeze({ id: 'hut', x: -27.25, z: -8, r: 6 }), // the keeper's hut with its lit window
  Object.freeze({ id: 'chart-table', x: 21, z: -4, r: 5 }), // the chart table, 8 m across
  Object.freeze({ id: 'pond', x: -23, z: 16, r: 8 }), // the mirror pond and its bench
]);
/** Which zone (x, z) is in, by distance to the zone's middle; null on open hill between them. */
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the landmarks the spec lists as positions ---------------------------------------------------------------------------------
export const GATE = Object.freeze({ x: 0, z: 27.5, w: 7 }); // 5.5 m in from the hedge gap, so the first view sees it whole; the low stone arch, 7 m wide; the lamp stones are not solid (she steps on them)
export const DOME = Object.freeze({ x: DOME_XY.x, z: DOME_XY.z, r: 9, h: 7, slit: 2, door: 'south' }); // 18 m across, about 7 m high, a 2 m slit, the door facing south
export const RING_WALK = Object.freeze({ r: 11, w: 3 }); // where she stands to turn the dome
export const HUT = Object.freeze({ x: -27.25, z: -8, w: 9, h: 7 }); // the keeper's hut, a small cottage with a lit window (moved 2.25 m west of the spec's (-25,-8): the spec's own spiral passes within 0.37 m of that spot, against its 1.5 m clear rule — see results/T89.md)
export const CHART_TABLE = Object.freeze({ x: 21, z: -4, r: 4 }); // the star chart table, 8 m across (moved 6 m west of the spec's (27,-4): the spec's own spiral passes within 0.43 m of that spot — see results/T89.md)
export const POND = Object.freeze({ x: -23, z: 16, w: 14, h: 8 }); // the mirror pond, still water that shows a few stars; a place to sit
export const POND_BENCH = Object.freeze({ x: -20.5, z: 10.5 }); // the bench by the pond's south bank (a later slice: she may curl up on it)

/** True where the cat would be in the water: inside the pond rect (no path crosses it; nothing to cross). */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return x >= POND.x - POND.w / 2 && x <= POND.x + POND.w / 2 && z >= POND.z - POND.h / 2 && z <= POND.z + POND.h / 2;
}

// ---- the hill's edge: a soft slope with a fence-and-hedge border, no cliff ---------------------------------------------------------------------
export const HILL_EDGE = Object.freeze({ line: 35.2, t: 1.6, gap: 7 }); // the hedge ring just inside the bounds, with the gate's 7 m gap at the south
/** The hedge as circles r 0.8 on a 1.5 m step (they overlap: a continuous border), split at the south for the gate. */
export function hillEdge() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const line = HILL_EDGE.line, half = HILL_EDGE.gap / 2;
  for (let x = -34.4; x <= 34.7; x += 1.5) out.push({ x: +x.toFixed(2), z: -line, r: HILL_EDGE.t / 2 }); // north (the rows run to 34.7, not 34.4, so no corner is left open: the last circle sat 0.9 m short of the SE and NE corners)
  for (let z = -34.4; z <= 34.7; z += 1.5) { out.push({ x: -line, z: +z.toFixed(2), r: HILL_EDGE.t / 2 }); out.push({ x: line, z: +z.toFixed(2), r: HILL_EDGE.t / 2 }); } // west and east
  for (let x = -34.4; x <= -half; x += 1.5) out.push({ x: +x.toFixed(2), z: line, r: HILL_EDGE.t / 2 }); // south, west of the gate
  for (let x = half; x <= 34.7; x += 1.5) out.push({ x: +x.toFixed(2), z: line, r: HILL_EDGE.t / 2 }); // south, east of the gate
  return out.map((c) => Object.freeze(c));
}

// ---- the seeded scatter: a ring of small hill trees near the edge ---------------------------------------------------------------------------------------
export const TREES = Object.freeze({ ring: 33, spread: 1.6, r: 0.5, seed: 0x50a7, count: 11, gateHalf: 14 });
/** Where a tree may stand: inside the bounds, on the ring near the edge, clear of the spiral path, the pond, the gate sector and the other trees. */
function treeRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }[]} */ taken) {
  if (Math.abs(x) > 35 || Math.abs(z) > 35) return false;
  if (pathGap(x, z) < TREES.r + 1.5) return false; // clear of every path's edge
  if (inWater(x, z)) return false;
  if (Math.hypot(x, z - 33) < 6) return false; // clear of the gate and its path
  if (x > POND.x - POND.w / 2 - 1.5 && x < POND.x + POND.w / 2 + 1.5 && z > POND.z - POND.h / 2 - 1.5 && z < POND.z + POND.h / 2 + 1.5) return false; // clear of the pond
  return !taken.some((t) => Math.hypot(x - t.x, z - t.z) < 2.6);
}
/** The hill trees: seeded (mulberry32), never Math.random; a ring near the edge, the gate sector left open. */
export function hillTrees() {
  const rnd = mulberry32(TREES.seed);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  let guard = 0;
  while (out.length < TREES.count && guard++ < 6000) {
    const a = rnd() * 360;
    if (Math.abs(((a - 90 + 540) % 360) - 180) < 180 - TREES.gateHalf) continue; // the gate sector at the south stays open
    const r = TREES.ring + (rnd() - 0.5) * TREES.spread;
    const x = +(r * Math.cos(a * DEG)).toFixed(1), z = +(r * Math.sin(a * DEG)).toFixed(1);
    if (!treeRoom(x, z, out)) continue;
    out.push(Object.freeze({ x, z, s: 1 }));
  }
  return out;
}

// ---- the colliders: everything solid (the trees, the hut, the table, the bench, the gate posts, the hedge) -------------------------------------------------------------------
export function starobservatoryColliders() {
  return [
    ...hillTrees().map((t) => ({ x: t.x, z: t.z, r: TREES.r })),
    { x: DOME.x, z: DOME.z, r: DOME.r - 0.85 }, // the dome's wall (the spiral ends at r 9 and its 1.6 m width reaches r 8.2, so the circle stops at 8.15: solid, and clear of the path)
    { x: DOME.x, z: DOME.z + DOME.r - 0.4, r: 0.7 }, // the dome's door (south): fills the strip between the wall's circle and the door, so no cat stands in the door
    { x: HUT.x, z: HUT.z, r: 4.5 }, // the hut: a circle through its walls
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => ({ x: HUT.x + sx * 3.6, z: HUT.z + sz * 2.6, r: 1.3 })), // and one at each corner of the 9 x 7 m box (the circle alone left the corners, 5.7 m out, open to walk through)
    { x: CHART_TABLE.x, z: CHART_TABLE.z, r: CHART_TABLE.r },
    { x: POND_BENCH.x, z: POND_BENCH.z, r: 0.6 },
    { x: GATE.x - GATE.w / 2, z: GATE.z, r: 0.35 }, // the arch's two posts
    { x: GATE.x + GATE.w / 2, z: GATE.z, r: 0.35 },
    ...hillEdge(),
  ];
}

// ---- the look (start: a bright night, indigo to rose, nothing black; the slit is the only dark shape, dark blue) -----------------
export const LOOK = Object.freeze({
  top: 0x3a3f8f, horizon: 0xc98aa8, // the sky: indigo above, rose at the horizon
  hill: 0x6f7fa8, path: 0x9a90b8, // moonlit hill grass; the pale stone of the lamp path and the ring walk
  dome: 0xe8e4da, hut: 0xb08a5a, stone: 0x8f86a8, // the white dome; the hut's wood; the lamp stones' grey
  water: 0x3c4880, // the mirror pond: deep night blue and still, so the stars and the dome show in it
  lamp: 0xffe9a8, slit: 0x2a3160, // the warm lamp pools (additive quads, a later slice); the slit, dark blue and the only dark shape
});

// ---- the points of interest: the seven places of the spec ------------------------------------------------------------------------
export const STAROBSERVATORY_POIS = Object.freeze([
  [0, 33], // the gate and the start
  [-20.05, -10.17], // the lamp path, mid-way up (the twelfth stone)
  [0, 5], // the dome: on the ring walk at its door (the dome's middle, (0, -6), is inside its solid wall)
  [11, -6], // the ring walk, at the dome's east side
  [-25.05, -2.5], // the keeper's hut: at its south wall, by the door (its middle, (-27.25, -8), is inside the hut)
  [21, 1.5], // the chart table: at its south edge (its middle, (21, -4), is under the table)
  [-23, 11], // the mirror pond's south bank, by the bench
].map(([x, z]) => Object.freeze({ x, z })));
