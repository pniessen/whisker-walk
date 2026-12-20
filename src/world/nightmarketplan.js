// =============================================================================
// THE LANTERN NIGHT MARKET: THE PLAN (slice 1: the place). A small, warm, always-evening night market in a
// made-up East/Southeast-Asian town, about 72 x 60 m (x -36..36, z -30..30): a gate arch at the south end
// (spawn), the gate lane up to the main lane under strings of paper lanterns, the lantern square with the
// lantern tree and the stall cat's stall, steam lane north to the iron stairs, the roof of water tanks and
// washing 5.4 m up, tea alley to the quiet temple-step corner, tenement fronts on all four edges (no doors,
// never a drop). Pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded
// streams). North is -z, east is +x, metres. Cultural care (the spec's section 11 is binding): no real named
// market, street, temple, stall, brand or person and no real landmark in the skyline; no animal products
// shown as food (no meat, fish, egg, milk or cheese); no game of chance or prize game; no religious ritual
// as play (the temple is a step, a bench, closed doors and one lantern — no altar, incense, offering, bowing,
// prayer, fortune sticks, wish-making or deity figure); no sky-lantern release; no real script (signs are
// shapes and pictures); no dragons, no red-and-gold "oriental" ornament, no costume; a reader from the
// culture before release. The place is our own invention and never says it is a real place.
//
//                        N: lit tenement silhouettes (positions only, no landmark)
//   THE ROOF (NW block x -34..-21, z -26..-12, y 5.4): three water tanks, two washing lines, pipes;
//        reached by the iron stairs at (-17.5, -11): lane 0, mezzanine awnings 2.4, roof 5.4
//   THE TEMPLE STEP (NE corner x 22..34, z -26..-17): a step 1.2 m up, wide shallow steps, closed red
//        doors, one lantern, a bench (a step, not a ritual)
//   ~ the main lane (z 6, x -34..34, 68 m straight, 3.6 m wide) ~ the spine ~
//   THE LANTERN SQUARE (-14, 6): the crossing, 10 x 12 m, the lantern tree and the stall cat's stall
//   THE GATE LANE (x 0, z 8..28, 3.2 m wide): lantern makers' row on the west, tea house terrace on the east
//   THE GATE (spawn, south end, z 27): the arch of lanterns and a painted sign (a shape)
//   =============================================================================

import { mulberry32 } from '../rng.js';
import { createGround } from '../ground.js';

export const NIGHTMARKET_NAME = 'The Lantern Night Market'; // our own invention's name: no real place, street, person or building is named anywhere a child sees
export const NIGHTMARKET_BOUNDS = Object.freeze({ minX: -36, maxX: 36, minZ: -30, maxZ: 30 }); // the walkable box 72 x 60 m, x -36..36 z -30..30
export const NIGHTMARKET_SPAWN = Object.freeze({ x: 0, z: 27 }); // on the gate lane under the gate's arch: the first sight is the lane and the lantern strings

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3.2, [[0, 27, 0, 6]]), // the gate lane: from the gate's arch up to the main lane's junction
  group(3.6, [[-34, 6, 34, 6]]), // the main lane: the spine, 68 m straight, east and west
  group(3.2, [[-14, 6, -14, -28]]), // the steam lane: north to the iron stairs and the roof
  group(2.8, [[16, 6, 16, -19], [16, -19, 28, -19]]), // the tea alley: east to the temple step's corner
  group(2.4, [[-17.5, -11, -17.5, -26], [-17.5, -26, -27.5, -26]]), // the iron stairs' run: up to the roof's mezzanine and the roof itself
  group(2.4, [[-14, -11, -17.5, -11]]), // the stairs' foot lane (slice 1 fix: the plan's stairs began at no lane; this joins them to the steam lane)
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

// ---- the water (none: the spec has no water; inWater is always false) ----------------------------------------------------------------
export function inWater(/** @type {number} */ _x, /** @type {number} */ _z) {
  return false;
}

// ---- the zones the spec names ----------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('gate', 0, 27, 5, 'The Gate'),
  Z('gatelane', 0, 16, 6, 'The Gate Lane'),
  Z('mainlane', 0, 6, 10, 'The Main Lane'),
  Z('square', -14, 6, 7, 'The Lantern Square'),
  Z('steamlane', -14, -11, 7, 'The Steam Lane'),
  Z('temple', 28, -21, 7, 'The Temple Step'),
  Z('roof', -27, -19, 8, 'The Roof'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the landmarks: positions only ----------------------------------------------------------------------------------------------------------------------------------
export const GATE = freeze({ x: 0, z: 27, wide: 3.2 }); // the gate's arch of lanterns and a painted sign (a shape): the spawn stands under it
export const SQUARE = freeze({ x: -14, z: 6, wide: 10, deep: 12 }); // the lantern square: the Main/Steam crossing, the lantern tree and the stall cat's stall
export const LANTERN_TREE = freeze({ x: -17, z: 2.4 }); // the lantern tree: a pole with a ring of lanterns, the story's start and end (slice 1: moved off the crossing (-14, 6), where its collider stood on both lanes, to the square's north-west quarter)
export const STAIRS = freeze({ x: -17.5, z: -11, steps: 3, up: 5.4, mezz: 2.4 }); // the iron stairs: lane 0, mezzanine awnings 2.4, roof 5.4
export const ROOF = freeze({ xMin: -34, xMax: -21, zMin: -26, zMax: -12, up: 5.4 }); // the roof: three water tanks, two washing lines, pipes
export const TEMPLE = freeze({ xMin: 22, xMax: 34, zMin: -26, zMax: -17, up: 1.2 }); // the temple step: a wide step 1.2 m up, closed red doors, one lantern, a bench (a step, not a ritual)
export const FAR_SHAPES = freeze([ // the far edge: lit tenement silhouettes (positions only, no landmark)
  freeze({ x: -20, z: -34 }),
  freeze({ x: 0, z: -36 }),
  freeze({ x: 20, z: -34 }),
]);

// ---- the stalls: the spec's section 3 (no animal products, no game of chance, no ritual) --------------------------------------------------------------------
export const STALLS = freeze([ // every stall sells plant food or craft: noodles with greens, bean buns, sweet potato, fruit on sticks, shaved ice, tea, lanterns. Slice 1 moved each counter 0.9 m off its lane's edge (the plan had them half on the lane) and out of the tea alley's mouth and corner
  freeze({ id: 'noodle-n', x: 4, z: 3.3, side: 'N', goods: 'noodles with greens' }),
  freeze({ id: 'noodle-s', x: 4, z: 8.7, side: 'S', goods: 'noodles with greens' }),
  freeze({ id: 'bean-n', x: 8, z: 3.3, side: 'N', goods: 'bean buns' }),
  freeze({ id: 'bean-s', x: 8, z: 8.7, side: 'S', goods: 'bean buns' }),
  freeze({ id: 'potato-n', x: 12, z: 3.3, side: 'N', goods: 'sweet potato' }),
  freeze({ id: 'potato-s', x: 12, z: 8.7, side: 'S', goods: 'sweet potato' }),
  freeze({ id: 'fruit-s', x: 16, z: 8.7, side: 'S', goods: 'fruit on sticks' }), // the plan had it at (16, 4.2), in the tea alley's mouth
  freeze({ id: 'fruit-n', x: 20, z: 3.3, side: 'N', goods: 'fruit on sticks' }),
  freeze({ id: 'ice-n', x: 24, z: 3.3, side: 'N', goods: 'shaved ice with fruit' }),
  freeze({ id: 'ice-n2', x: 28, z: 3.3, side: 'N', goods: 'shaved ice with fruit' }),
  freeze({ id: 'lantern-w', x: -2.6, z: 14, side: 'W', goods: 'paper lanterns' }),
  freeze({ id: 'lantern-w2', x: -2.6, z: 20, side: 'W', goods: 'paper lanterns' }),
  freeze({ id: 'tea-e', x: 2.6, z: 14, side: 'E', goods: 'tea' }),
  freeze({ id: 'tea-e2', x: 2.6, z: 20, side: 'E', goods: 'tea' }),
  freeze({ id: 'steam-e', x: -11.4, z: -8, side: 'E', goods: 'noodles with greens' }),
  freeze({ id: 'steam-w', x: -16.6, z: -8, side: 'W', goods: 'bean buns' }),
  freeze({ id: 'tea-corner', x: 16, z: -21.6, side: 'N', goods: 'tea' }), // the plan had it at (16, -19): on the alley's corner, plugging it
]);

// ---- the raised ground: the iron stairs, the roof and the temple step (slice 1: the plan gave heights, not shapes) ---------------------------------------------------
// The stairs are a RAMP she walks (never a drop): lane 0 at (-17.5, -11), north 13.8 m to 4.55 m (1 in 3.03) at the turn, then 3.5 m west along the landing (z -26) to the roof's edge at 5.4 m. The mezzanine (awnings, 2.4 m) is the ramp's own
// height at z -18.35. The roof's edge and the temple step's edge are walls (a rim over 0.3 m, src/ground.js); the temple step is entered by its wide shallow front, a 4 m ramp 9 m wide.
export const STAIR_RUN = freeze({ x: -17.5, z0: -11, z1: -26, zTurn: -24.8, w: 2.4, upAtTurn: 4.55, roofX: -21, up: 5.4 }); // the ramp's two legs: north (lane to the turn), then west (the turn to the roof's edge)
export const CLIMB = freeze([ // the stations of the climb, each with its height (the ramp's own); the mezzanine is the awnings' level
  freeze({ id: 'mezzanine', x: STAIR_RUN.x, z: Math.round((STAIR_RUN.z0 + (STAIR_RUN.zTurn - STAIR_RUN.z0) * (STAIRS.mezz / STAIR_RUN.upAtTurn)) * 100) / 100, up: STAIRS.mezz }),
  freeze({ id: 'roof', x: STAIR_RUN.roofX, z: STAIR_RUN.z1, up: STAIRS.up }),
]);
export const TEMPLE_RAMP = freeze({ x0: 18, x1: 22, z: -21.5, w: 9 }); // the temple step's wide shallow steps: 4 m for 1.2 m (3 in 10)
export const NIGHTMARKET_GROUND = createGround({
  base: 0,
  strips: [
    { x0: STAIR_RUN.x, z0: STAIR_RUN.z0, y0: 0, x1: STAIR_RUN.x, z1: STAIR_RUN.zTurn, y1: STAIR_RUN.upAtTurn, width: STAIR_RUN.w },
    { x0: STAIR_RUN.x, z0: STAIR_RUN.z1, y0: STAIR_RUN.upAtTurn, x1: STAIR_RUN.roofX, z1: STAIR_RUN.z1, y1: STAIRS.up, width: STAIR_RUN.w },
    { x0: (ROOF.xMin + ROOF.xMax) / 2, z0: ROOF.zMax, y: ROOF.up, x1: (ROOF.xMin + ROOF.xMax) / 2, z1: ROOF.zMin, width: ROOF.xMax - ROOF.xMin },
    { x0: TEMPLE_RAMP.x0, z0: TEMPLE_RAMP.z, y0: 0, x1: TEMPLE_RAMP.x1, z1: TEMPLE_RAMP.z, y1: TEMPLE.up, width: TEMPLE_RAMP.w },
    { x0: TEMPLE.xMin, z0: TEMPLE_RAMP.z, y: TEMPLE.up, x1: TEMPLE.xMax, z1: TEMPLE_RAMP.z, width: TEMPLE.zMax - TEMPLE.zMin },
  ],
  discs: [],
  ceilings: [],
});

// ---- the tenement blocks between the lanes (slice 1: the plan left the whole floor open, so the lanes were not lanes) ------------------------------------------------
// Solid blocks (drawn 4.2 m high, or 1.1 m where `h` says so: the lanes' ends, so the follow camera behind her sees over them; lit windows, no doors) whose faces stand a stall's depth (1.8 m) off a lane that has stalls and flush with the narrow alley and the stair. Their faces are walls of
// colliders (wallCircles); the roof, the stair's own rims and the temple step's rim are walls by the ground.
/** @type {readonly Readonly<{ id: string, x0: number, x1: number, z0: number, z1: number, h?: number }>[]} */
export const BLOCKS = freeze([
  freeze({ id: 'north-edge', x0: -36, x1: 36, z0: -30, z1: -28.6, h: 1.1 }), // closes the lanes' north ends
  freeze({ id: 'west-n', x0: -36, x1: -19.5, z0: -12, z1: 3.6 }), // west of the square, south of the roof
  freeze({ id: 'stair-wall', x0: -21, x1: -18.95, z0: -23.4, z1: -12 }), // between the roof's edge and the iron stairs
  freeze({ id: 'mid-n', x0: -10.6, x1: 14.4, z0: -28.6, z1: 2.4 }), // between the steam lane and the tea alley
  freeze({ id: 'corner-n', x0: 14.4, x1: 18, z0: -28.6, z1: -22.4 }), // the tea alley's end, behind the tea stall
  freeze({ id: 'temple-back', x0: 18, x1: 36, z0: -28.6, z1: -26.2 }), // behind the temple step
  freeze({ id: 'east-n', x0: 17.6, x1: 36, z0: -17, z1: 2.4 }), // east of the tea alley, south of the temple step
  freeze({ id: 'temple-east', x0: 34.6, x1: 36, z0: -26.2, z1: -17 }), // beside the temple step
  freeze({ id: 'west-end', x0: -36, x1: -34.6, z0: 3.6, z1: 8.4, h: 1.1 }), // the main lane's west end
  freeze({ id: 'east-end', x0: 34.6, x1: 36, z0: 2.4, z1: 9.6, h: 1.1 }), // the main lane's east end
  freeze({ id: 'west-s', x0: -36, x1: -19.5, z0: 8.4, z1: 30 }),
  freeze({ id: 'square-s', x0: -19.5, x1: -9, z0: 12, z1: 30 }), // south of the lantern square
  freeze({ id: 'gate-w', x0: -9, x1: -3.4, z0: 9.6, z1: 30 }), // west of the gate lane
  freeze({ id: 'gate-e', x0: 3.4, x1: 36, z0: 9.6, z1: 30 }), // east of the gate lane
]);
const FACE = 0.35; // the colliders stand this far inside a block's face
const WALL_R = 0.5;
/** The wall of every block: overlapping circles (r 0.5, 1 m apart) just inside its faces, none on a side that lies on the place's edge (the bounds hold her there). */
export function wallCircles() {
  const B = NIGHTMARKET_BOUNDS;
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (const b of BLOCKS) {
    /** @type {[number, number, number, number, number, number, boolean][]} */
    const sides = [ // [x1, z1, x2, z2, the push inward (x, z), on the edge of the place]
      [b.x0, b.z0, b.x1, b.z0, 0, FACE, b.z0 <= B.minZ], [b.x0, b.z1, b.x1, b.z1, 0, -FACE, b.z1 >= B.maxZ],
      [b.x0, b.z0, b.x0, b.z1, FACE, 0, b.x0 <= B.minX], [b.x1, b.z0, b.x1, b.z1, -FACE, 0, b.x1 >= B.maxX],
    ];
    for (const [x1, z1, x2, z2, ox, oz, edge] of sides) {
      if (edge) continue;
      const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1));
      for (let i = 0; i <= n; i++) {
        const x = x1 + ((x2 - x1) * i) / n, z = z1 + ((z2 - z1) * i) / n;
        out.push({ x: round2(x + ox), z: round2(z + oz), r: WALL_R });
      }
    }
  }
  return out;
}

// ---- the seeded scatters: lantern strings over the lanes, steam from every stall, the roof's washing -------------------------------------------------------------------
const LANTERN = freeze([0xe8a13c, 0xd85f4a, 0xe8c14a]); // the paper lanterns: warm reds and golds (no dragon, no red-and-gold ornament)
const STEAM = freeze([0xe8e2d0, 0xd8d2c4]); // the steam from the stalls: pooled soft puffs
const WASH = freeze([0x6f8f9c, 0x8a9c9c, 0xb8c4c4]); // the washing on the roof's lines: pale blues and greys
/** The lantern strings: one across each lane every 6.5 m (slice 1: the plan kept them off every path; they hang over the lanes). Each is { x, z, ax, az (the unit vector across the lane), half (metres each way), s, colour }. */
export function lanternStrings() {
  const rnd = mulberry32(0x7a11);
  /** @type {{ x: number, z: number, ax: number, az: number, half: number, s: number, colour: number }[]} */
  const out = [];
  for (const g of PATHS.slice(0, 4)) {
    for (const [x1, z1, x2, z2] of g.segs) {
      const len = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / len, dz = (z2 - z1) / len;
      for (let d = 3.25; d < len - 1; d += 6.5) {
        const s = 0.2 + rnd() * 0.12;
        out.push(freeze({ x: round2(x1 + dx * d), z: round2(z1 + dz * d), ax: round2(-dz), az: round2(dx), half: round2(g.w / 2 + 0.2), s: round2(s), colour: LANTERN[Math.floor(rnd() * LANTERN.length)] }));
      }
    }
  }
  return out;
}
/** The steam: one soft puff over every stall's counter, never a solid. */
export function steamPuffs() {
  const rnd = mulberry32(0x8b22);
  return STALLS.map((st) => freeze({ x: st.x, z: st.z, s: round2(0.3 + rnd() * 0.2), colour: STEAM[Math.floor(rnd() * STEAM.length)] }));
}
export const ROOF_TANKS = freeze([[-31.5, -23.5], [-30, -18.5], [-28.5, -14.5]].map(([x, z]) => freeze({ x, z, r: 1 }))); // the three water tanks, in the roof's west half (the plan's put one in the stairs' arrival and one on the point of interest)
export const WASH_LINES = freeze([freeze({ x: -23.2, z0: -23, z1: -13 }), freeze({ x: -26.4, z0: -23.5, z1: -13.5 })]); // the roof's two washing lines, north-south, east half
/** The washing: pieces hung along the two lines (slice 1: the plan's scatter refused every spot on the roof, so it hung nothing). */
export function washingLines() {
  const rnd = mulberry32(0x9c33);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (const l of WASH_LINES) for (let k = 0; k < 3; k++) out.push(freeze({ x: l.x, z: round2(l.z0 + (l.z1 - l.z0) * ((k + 0.5) / 3)), s: round2(0.2 + rnd() * 0.15), colour: WASH[Math.floor(rnd() * WASH.length)] }));
  return out;
}

// ---- everything solid ----------------------------------------------------------------------------------------------------------------------------------
/** The gate's arch posts, the stalls' counters, the lantern tree's pole, the roof's tanks, the temple step's bench and doors, and the blocks' walls, as circles; the lanes, the square, the stairs' run and the paths are not solid, so nothing solid stands on a path; every wall has its gap wherever a lane or stair meets it. */
export function nightMarketColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  out.push({ x: GATE.x - GATE.wide / 2, z: GATE.z, r: 0.4 }); // the gate's arch: the west post
  out.push({ x: GATE.x + GATE.wide / 2, z: GATE.z, r: 0.4 }); // the gate's arch: the east post
  for (const s of STALLS) out.push({ x: s.x, z: s.z, r: 0.8 }); // the stalls: one counter each, the stalls stay open
  out.push({ x: LANTERN_TREE.x, z: LANTERN_TREE.z, r: 0.5 }); // the lantern tree: the pole with its ring of lanterns
  for (const t of ROOF_TANKS) out.push({ x: t.x, z: t.z, r: t.r }); // the roof's water tanks
  out.push({ x: 25.5, z: -24.4, r: 0.5 }); // the temple step's bench: a rest, not a ritual (the plan had it mid-step, away from its wall)
  out.push({ x: 30, z: -25.3, r: 0.5 }); // the temple step's closed red doors: the step's back wall (the plan had them 4.5 m out in the step)
  out.push(...wallCircles());
  return out;
}

export const NIGHTMARKET_POIS = freeze([
  [NIGHTMARKET_SPAWN.x, NIGHTMARKET_SPAWN.z], // the spawn: under the gate's arch, the lane and the lantern strings ahead
  [LANTERN_TREE.x, LANTERN_TREE.z + 2.2], // the lantern tree (she stands in front of it): the story's start and end, the stall cat's stall beside it
  [4, 6], // Noodle Row: the first thing she sees, steam from every stall
  [-14, -8], // the steam lane: the stalls to the north, the lantern makers to the south
  [28, -21], // the temple step: a wide step, closed red doors, one lantern, a bench
  [-25, -19], // the roof: three water tanks, two washing lines, pipes, the glowing lanterns below
  [-17.5, -11], // the iron stairs: lane 0, mezzanine awnings 2.4, roof 5.4
  [16, -19], // the tea alley's corner: the quiet tea stall, no stalls in the alley
].map(([x, z]) => freeze({ x, z })));
