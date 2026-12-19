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
export const LANTERN_TREE = freeze({ x: -14, z: 6 }); // the lantern tree: a pole with a ring of lanterns, the story's start and end
export const STAIRS = freeze({ x: -17.5, z: -11, steps: 3, up: 5.4, mezz: 2.4 }); // the iron stairs: lane 0, mezzanine awnings 2.4, roof 5.4
export const ROOF = freeze({ xMin: -34, xMax: -21, zMin: -26, zMax: -12, up: 5.4 }); // the roof: three water tanks, two washing lines, pipes
export const TEMPLE = freeze({ xMin: 22, xMax: 34, zMin: -26, zMax: -17, up: 1.2 }); // the temple step: a wide step 1.2 m up, closed red doors, one lantern, a bench (a step, not a ritual)
export const FAR_SHAPES = freeze([ // the far edge: lit tenement silhouettes (positions only, no landmark)
  freeze({ x: -20, z: -34 }),
  freeze({ x: 0, z: -36 }),
  freeze({ x: 20, z: -34 }),
]);

// ---- the stalls: the spec's section 3 (no animal products, no game of chance, no ritual) --------------------------------------------------------------------
export const STALLS = freeze([ // every stall sells plant food or craft: noodles with greens, bean buns, sweet potato, fruit on sticks, shaved ice, tea, lanterns
  freeze({ id: 'noodle-w', x: 4, z: 4.2, side: 'W', goods: 'noodles with greens' }),
  freeze({ id: 'noodle-e', x: 4, z: 7.8, side: 'E', goods: 'noodles with greens' }),
  freeze({ id: 'bean-w', x: 8, z: 4.2, side: 'W', goods: 'bean buns' }),
  freeze({ id: 'bean-e', x: 8, z: 7.8, side: 'E', goods: 'bean buns' }),
  freeze({ id: 'potato-w', x: 12, z: 4.2, side: 'W', goods: 'sweet potato' }),
  freeze({ id: 'potato-e', x: 12, z: 7.8, side: 'E', goods: 'sweet potato' }),
  freeze({ id: 'fruit-w', x: 16, z: 4.2, side: 'W', goods: 'fruit on sticks' }),
  freeze({ id: 'fruit-e', x: 20, z: 4.2, side: 'E', goods: 'fruit on sticks' }),
  freeze({ id: 'ice-w', x: 24, z: 4.2, side: 'W', goods: 'shaved ice with fruit' }),
  freeze({ id: 'ice-e', x: 28, z: 4.2, side: 'E', goods: 'shaved ice with fruit' }),
  freeze({ id: 'lantern-w', x: -2, z: 14, side: 'W', goods: 'paper lanterns' }),
  freeze({ id: 'lantern-w2', x: -2, z: 20, side: 'W', goods: 'paper lanterns' }),
  freeze({ id: 'tea-e', x: 2, z: 14, side: 'E', goods: 'tea' }),
  freeze({ id: 'tea-e2', x: 2, z: 20, side: 'E', goods: 'tea' }),
  freeze({ id: 'steam-n', x: -12, z: -8, side: 'N', goods: 'noodles with greens' }),
  freeze({ id: 'steam-n2', x: -16, z: -8, side: 'N', goods: 'bean buns' }),
  freeze({ id: 'tea-corner', x: 16, z: -19, side: 'E', goods: 'tea' }),
]);

// ---- the seeded scatters: lantern strings, steam puffs, washing lines, water tanks --------------------------------------------------------------------------
/** Where a scatter may stand: inside the bounds, clear of the paths, the stalls, the square, the roof, the temple step and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = NIGHTMARKET_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false; // the tenement fronts
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the lanes and the square
  if (Math.hypot(x - LANTERN_TREE.x, z - LANTERN_TREE.z) < 2.5 + r) return false; // the lantern tree stays clear
  for (const s of STALLS) if (Math.abs(x - s.x) < 1.4 + r && Math.abs(z - s.z) < 1.4 + r) return false; // the stalls stay clear
  if (x > ROOF.xMin - r && x < ROOF.xMax + r && z > ROOF.zMin - r && z < ROOF.zMax + r) return false; // the roof stays clear
  if (x > TEMPLE.xMin - r && x < TEMPLE.xMax + r && z > TEMPLE.zMin - r && z < TEMPLE.zMax + r) return false; // the temple step stays clear
  if (Math.hypot(x - NIGHTMARKET_SPAWN.x, z - NIGHTMARKET_SPAWN.z) < 3) return false;
  return true;
}
const LANTERN = freeze([0xe8a13c, 0xd85f4a, 0xe8c14a]); // the paper lanterns: warm reds and golds (no dragon, no red-and-gold ornament)
const STEAM = freeze([0xe8e2d0, 0xd8d2c4]); // the steam from the stalls: pooled soft puffs
const WASH = freeze([0x6f8f9c, 0x8a9c9c, 0xb8c4c4]); // the washing on the roof's lines: pale blues and greys
export function lanternStrings() {
  const rnd = mulberry32(0x7a11);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 700 && out.length < 24; i++) { // the lantern strings over the lanes: a warm pool under every string
    const x = -34 + rnd() * 68, z = -28 + rnd() * 56;
    const s = 0.2 + rnd() * 0.12;
    if (!room(x, z, 0.3 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.3 * s + 0.3 * p.s + 1.2)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: LANTERN[Math.floor(rnd() * LANTERN.length)] }));
  }
  return out;
}
export function steamPuffs() {
  const rnd = mulberry32(0x8b22);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 400 && out.length < 10; i++) { // the steam from every stall: pooled soft puffs, never a solid
    const x = -20 + rnd() * 40, z = -14 + rnd() * 24;
    const s = 0.3 + rnd() * 0.2;
    if (!room(x, z, 0.4 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.4 * s + 0.4 * p.s + 1)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: STEAM[Math.floor(rnd() * STEAM.length)] }));
  }
  return out;
}
export function washingLines() {
  const rnd = mulberry32(0x9c33);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 300 && out.length < 6; i++) { // the washing on the roof's two lines: small pieces, never a path
    const x = -33 + rnd() * 11, z = -25 + rnd() * 12;
    const s = 0.2 + rnd() * 0.15;
    if (!room(x, z, 0.35 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.35 * s + 0.35 * p.s + 0.8)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: WASH[Math.floor(rnd() * WASH.length)] }));
  }
  return out;
}

// ---- everything solid ----------------------------------------------------------------------------------------------------------------------------------
/** The gate's arch posts, the stalls' counters, the lantern tree's pole, the iron stairs' posts, the roof's tanks and the temple step's bench as circles; the lanes, the square, the stairs' run and the paths are not solid, so these are the only solid structures; nothing solid stands on a path, and every wall or railing has a gap wherever a path, ramp or stair meets it. */
export function nightMarketColliders() {
  const out = [];
  out.push({ x: GATE.x - GATE.wide / 2, z: GATE.z, r: 0.4 }); // the gate's arch: the west post
  out.push({ x: GATE.x + GATE.wide / 2, z: GATE.z, r: 0.4 }); // the gate's arch: the east post
  for (const s of STALLS) out.push({ x: s.x, z: s.z, r: 0.8 }); // the stalls: one counter each, the stalls stay open
  out.push({ x: LANTERN_TREE.x, z: LANTERN_TREE.z, r: 0.5 }); // the lantern tree: the pole with its ring of lanterns
  out.push({ x: -27.5, z: -24, r: 1.0 }); // the roof's water tank: the west one
  out.push({ x: -25.5, z: -20, r: 1.0 }); // the roof's water tank: the middle one
  out.push({ x: -23.5, z: -16, r: 1.0 }); // the roof's water tank: the east one
  out.push({ x: 26, z: -21, r: 0.5 }); // the temple step's bench: a rest, not a ritual
  out.push({ x: 30, z: -21, r: 0.5 }); // the temple step's closed red doors: the step's back wall
  return out;
}

export const NIGHTMARKET_POIS = freeze([
  [NIGHTMARKET_SPAWN.x, NIGHTMARKET_SPAWN.z], // the spawn: under the gate's arch, the lane and the lantern strings ahead
  [LANTERN_TREE.x, LANTERN_TREE.z], // the lantern tree: the story's start and end, the stall cat's stall beside it
  [4, 6], // Noodle Row: the first thing she sees, steam from every stall
  [-14, -8], // the steam lane: the stalls to the north, the lantern makers to the south
  [28, -21], // the temple step: a wide step, closed red doors, one lantern, a bench
  [-25, -19], // the roof: three water tanks, two washing lines, pipes, the glowing lanterns below
  [-17.5, -11], // the iron stairs: lane 0, mezzanine awnings 2.4, roof 5.4
  [16, -19], // the tea alley's corner: the quiet tea stall, no stalls in the alley
].map(([x, z]) => freeze({ x, z })));
