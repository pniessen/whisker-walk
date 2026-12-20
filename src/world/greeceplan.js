// =============================================================================
// GREECE (working name "Silverleaf"): THE PLAN (slice 1: the place). A hillside from the sea to a temple (about
// 92 x 80 m): a stone quay with a rail on the sea side, a harbour hamlet of five white flat-roofed cubes with
// small blue doors, a cove with a shallows band at the quay's west end, an olive grove with a small stone press
// house, the Thread Garden (a garden maze of low stone walls with a gate post, marble cat statues at the forks
// and a round stone bowl at the centre), the Tumble Yard (fallen column drums and a broken wall) up to the
// Overlook, a half-bowl amphitheatre opening south toward the sea, and a Temple Court with one small plain
// temple (4 columns across the front, 6 along the side, 12 x 6 m, plain unfluted columns with a square cap, a
// low roof, no sculpture, no frieze). The ground rises about 7 m from the quay to the temple terrace; one
// switchback spine from the quay to the grove, a fork west to the Thread Garden, one east to the Amphitheatre,
// and a flight of wide steps from the grove to Temple Court. No path crosses water. Pure data and pure
// functions (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x,
// metres. The spec's section 2 is binding: no real place, street, person or building is named; the temple is
// our own small shape, never named; no god, hero or monster appears (the labyrinth is a garden maze); the
// statues are our own (a marble cat, a plain stone owl); no blue domes, no bell tower, no church; no Olympic
// rings, no torch, no medals; no flag; no Greek words in the game; the cast is animals only; the Tumble Yard is
// a ruined terrace, nothing that reads as a tomb; no dark myth tone. The life, the story and the jobs are later
// slices (docs/superpowers/specs/2026-12-10-greece-design.md).
//
//   N: the ridge, a line of cypresses and open sky (drawn; 0 walkable beyond)
//   THE TEMPLE COURT (-13..13, -38..-20): one small plain temple at (0, -30), a low wall round the court with a
//        gap where the steps arrive, a bench, two cypress trees: the view
//   THE TUMBLE YARD (-44..-24, -38..-27): fallen column drums (0.4, 0.8, 1.2 m high), a broken wall 1.2 m;
//        the OVERLOOK (-44..-24, -27..-21) sits 2 m up at the Thread Garden's north edge, reached from the yard
//   THE THREAD GARDEN (-44..-24, -21..-1): the garden maze, low stone walls 1.0 m, a gate post at the south
//        entrance, a marble cat at each fork, the round stone bowl at the centre
//   THE AMPHITHEATRE (12..44, -20..6): a half bowl of 9 stone tiers opening south toward the sea; a round stage
//        8 m across at the bottom; a meow on the stage is answered from the top row (a later slice)
//   THE OLIVE GROVE (-15..15, -2..20): about 24 olive trees in loose rows, a small stone press house at (10, 14),
//        two stone benches; the goat path and the owl sit here at dusk (a later slice)
//   ================= THE HARBOUR (south, 92 x 20 m): the quay, the hamlet, the cove =================
//   THE QUAY (z 32..40, 8 m wide): a rail 1.1 m high on the sea side (a continuous collider), bollards, rope
//        coils, fish crates, the old oared boat moored at the quay steps; SPAWN on the quay, the hill above
//   THE COVE (-40, 34): a cove at the quay's west end with a 0.3 m shallows band (wade only); the harbour
//        hamlet (5 white cubes with small blue doors) at the east end
//   ~ the sea is the south edge: two far island cards in haze (flat, in fog; 0 walkable) ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const GREECE_NAME = 'Silverleaf'; // the spec's working name: the brief's export is GREECE_NAME, but the spec's section 2 forbids a real place's name, so the value is the made-up working name (flagged in the result)
export const GREECE_BOUNDS = Object.freeze({ minX: -46, maxX: 46, minZ: -40, maxZ: 40 }); // about 92 x 80 m, as the spec's section 5 says
export const GREECE_SPAWN = Object.freeze({ x: 0, z: 36 }); // on the quay, 1 m inside its edge, the hill and the temple above in view

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the ground and the edges -------------------------------------------------------------------------------------------------------------------------------------------------------------
export const GROUND = freeze({ heightfield: true, terrace: true, rise: 7 }); // the ground rises about 7 m from the quay to the temple terrace; one heightfield, no slope over 10 degrees; stairs are sloping ground
export const EDGES = freeze({ north: 'ridge-and-cypresses', east: 'rock-face-and-pines', west: 'stone-walls-and-cypresses', south: 'sea-and-quay-rail', islandCards: 2, drop: false }); // south: the sea with the quay rail and two far island cards in haze; west: low stone walls and a row of cypresses; east: a rock face and pines; north: the ridge, a line of cypresses and open sky; the edges are drawn data, never a drop

// ---- the landmarks: positions only -----------------------------------------------------------------------------------------------------------------------------------------------------------
export const QUAY = freeze({ z0: 32, z1: 40, wide: 8, rail: 1.1, bollards: 4, ropeCoils: 3, fishCrates: 2 }); // the stone quay 8 m wide along the south edge: a rail 1.1 m high on the sea side (a continuous collider), bollards, rope coils, fish crates
export const BOAT = freeze({ x: -5, z: 38.2, moored: true }); // the old oared boat moored at the quay steps: a seated ride (a later slice). Slice 1 moved it from (-2, 33), dry quay 7 m from any water, to a slip at the rail's gap
export const COVE = freeze({ x: -40, z: 34, r: 6, shallow: 0.3 }); // a cove at the quay's west end with a 0.3 m shallows band (wade only)
export const HAMLET = freeze( // five white flat-roofed cubes with small blue doors at the harbour's east end (our own; no blue domes, no bell tower, no church)
  /** @type {{ x: number, z: number, w: number }[]} */ ([
    { x: 31, z: 24, w: 5 }, { x: 37, z: 26, w: 6 }, { x: 43, z: 24, w: 5 }, { x: 34, z: 30, w: 4 }, { x: 40, z: 30, w: 5 },
  ].map((h) => freeze(h))))
export const GROVE = freeze({ x0: -15, x1: 15, z0: -2, z1: 20, trees: 24 }); // the olive grove: about 24 olive trees in loose rows; the goat path and the owl sit here at dusk (a later slice)
export const PRESS_HOUSE = freeze({ x: 10, z: 14, w: 4, d: 6, millstone: true }); // a small stone press house 4 x 6 m, a round millstone outside, no inside
export const QUAY_PROPS = freeze({ bollards: freeze([[-22, 38.4], [-12, 38.4], [14, 38.4], [26, 38.4]]), coils: freeze([[-14, 37.2], [8, 38.2], [20, 37.4]]), crates: freeze([[12, 37.4], [13.1, 38.3]]) }); // slice 1 gave the quay's 4 bollards, 3 rope coils and 2 fish crates their places (the plan held the counts only); the bollards and crates are solid, the coils lie flat
export const COURT_WALL = freeze([[-13, -38, 13, -38], [13, -38, 13, -20], [-13, -38, -13, -20], [-13, -20, -2, -20], [2, -20, 13, -20]].map((w) => freeze(w))); // the court's low wall (0.6 m) as runs [x1, z1, x2, z2], open at x -2..2 where the steps arrive (slice 1 gave the wall its runs, and solid circles: the plan held neither)
export const BENCHES = freeze([[-6, 5.4], [6, 4]]); // (slice 1 moved the west bench from (-6, 8), which is on the west fork's path, 2.6 m north of it) // two stone benches in the grove: a place to sit under silver leaves
export const MAZE = freeze({ x0: -44, x1: -24, z0: -21, z1: -1, wall: 1.0, gap: 2.2, forks: 3, deadEnds: 2, gatePost: true, gatePostAt: freeze([-34, -1]), statues: 3, statueAt: freeze([[-36.4, -17], [-31.6, -17], [-34, -9.2]]), bowl: true, bowlAt: freeze({ x: -34, z: -11, r: 1.2 }) }); // the Thread Garden: the labyrinth, low stone walls 1.0 m with solid colliders, about 2.2 m between walls, three forks and two dead ends, one gate post at the south entrance, a marble cat statue at each fork, a round stone bowl at the centre (positions only, so no colliders)
export const TUMBLE_YARD = freeze({ x0: -44, x1: -24, z0: -38, z1: -27, drums: 5, brokenWall: 1.2 }); // the Tumble Yard: fallen column drums (0.4, 0.8, 1.2 m high, 1.6 to 2 m across), a broken wall 1.2 m; a ruined terrace, nothing that reads as a tomb
export const OVERLOOK = freeze({ x0: -44, x1: -24, z0: -27, z1: -21, up: 2 }); // the Overlook: a stone ledge 2 m up at the Thread Garden's north edge, reached from the Tumble Yard, so a child can look down on the whole maze before going in
export const AMPH = freeze({ x0: 12, x1: 44, z0: -20, z1: 6, tiers: 9, tierH: 0.35, tierD: 0.9, stage: 8, opens: 'south' }); // the Amphitheatre: a half bowl of 9 stone tiers, each 0.35 m high and 0.9 m deep (walkable as stairs), opening south toward the sea, a round stage 8 m across at the bottom
export const COURT = freeze({ x0: -13, x1: 13, z0: -38, z1: -20, wall: true, bench: true, cypresses: 2 }); // the Temple Court: a 26 x 18 m terrace, a low wall round the court with a gap where the steps arrive, a bench, two cypress trees: the view
export const COURT_BENCH = freeze({ x: 8, z: -23.5 }); // the court's bench, facing south over the hill and the sea (slice 1 gave it a place)
export const COURT_CYPRESSES = freeze([[-10, -35], [10, -35]]); // the court's two cypress trees (slice 1 gave them places)
export const TEMPLE = freeze({ x: 0, z: -30, w: 12, d: 6, front: 4, side: 6, plain: true }); // one small plain temple: 4 columns across the front and 6 along the side, 12 x 6 m, plain unfluted columns with a square cap, a low roof, no sculpture, no frieze; never named

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[0, 36, 0, 20]]), // the quay to the grove's south edge: the spine's foot, from the spawn up the hill
  group(3, [[0, 20, 0, 8], [0, 8, 0, -2]]), // the spine: through the grove, north to the grove's north edge
  group(2.4, [[0, 8, -24, 8], [-24, 8, -34, 8]]), // the fork west: from the spine's middle west to the Thread Garden's gate
  group(2.4, [[-34, 8, -34, -1]]), // the garden's entry lane: down to the gate post at the maze's south entrance
  group(2.4, [[0, 8, 12, 8], [12, 8, 12, -7]]), // the fork east: from the spine's middle east to the Amphitheatre's rim
  group(2.4, [[12, -7, 28, -7]]), // the amphitheatre's rim walk: along the bowl's north rim, the tier steps below
  group(3, [[0, -2, 0, -14], [0, -14, 0, -20]]), // the flight of wide steps: from the grove's north edge up to Temple Court's south edge
  group(2.4, [[0, -20, 0, -24]]), // the court's entry: from the steps' top through the court wall's gap to the temple
  group(2.4, [[-34, -21, -34, -27]]), // the yard's climb: from the maze's north edge (through the overlook's gap) up to the Tumble Yard
  group(2.4, [[-34, -27, -34, -33]]), // the yard's climb: the four hops up to the Overlook (the step at 2 m)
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

/** Is (x, z) in water? The only water is the cove's shallow band at the quay's west end (wade only); a point on a path (the quay, a bank) is dry ground and never "in water". The sea beyond the quay's rail is outside the walkable box and is drawn data (EDGES), not water the cat can step into. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (onPath(x, z)) return false;
  return Math.hypot(x - COVE.x, z - COVE.z) <= COVE.r;
}

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('quay', 0, 36, 10, 'The Harbour'),
  Z('cove', -40, 34, 7, 'The Cove'),
  Z('hamlet', 36, 27, 9, 'The Harbour Hamlet'),
  Z('grove', 0, 9, 12, 'The Olive Grove'),
  Z('maze', -34, -11, 12, 'The Thread Garden'),
  Z('yard', -34, -32, 8, 'The Tumble Yard'),
  Z('overlook', -34, -24, 7, 'The Overlook'),
  Z('amph', 28, -7, 14, 'The Amphitheatre'),
  Z('court', 0, -29, 12, 'Temple Court'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the quay's rail: a continuous collider on the sea side (no way into the sea) --------------------------------------------------------------------------------------------
/** The rail's posts along the quay's sea side: { x, z, r } circles at most 0.9 m apart, a continuous collider (the spec: "an edge stays a wall"). The gap is where the quay steps meet the water at the boat's mooring. */
export function quayRail() {
  /** @type {[number, number][]} */
  const out = [];
  for (let x = -46; x <= 46; x += 0.9) {
    if (Math.abs(x - BOAT.x) < 1.4) continue; // the gap where the quay steps meet the water at the boat's mooring
    out.push([round2(x), 39.8]); // (slice 1: 0.2 m nearer the bounds, which left a 0.4 m strip behind the rail that a cat could stand in)
  }
  return out;
}

// ---- the maze's walls: low stone walls 1.0 m with solid colliders, about 2.2 m between walls, three forks and two dead ends ------------------------------------------------------------------
/** The maze as a list of wall runs [x1, z1, x2, z2] (the gate post's gap at the south entrance is left open). The walls are 1.0 m high visually and solid colliders; the cat walks the 2.2 m between them. */
export const MAZE_WALLS = freeze([
  [-44, -21, -35.6, -21], [-32.4, -21, -24, -21], // the south outer wall: the gate's gap at x -34 where the entry lane arrives
  [-44, -21, -44, -1], // the west outer wall
  [-24, -21, -24, -1], // the east outer wall
  [-44, -1, -35.6, -1], [-32.4, -1, -24, -1], // the north outer wall with the overlook's gap at x -34
  [-38, -21, -38, -17], [-30, -21, -30, -13], // the first two forks' walls (slice 1: the west one stops at z -17, leaving a 4 m door into the west court, which was closed on all four sides)
  [-44, -13, -36, -13], [-28, -13, -24, -13], // the middle band's walls: the forks' turns
  [-38, -13, -38, -10], [-30, -13, -30, -7], // the forks' inner walls (slice 1: the west one stops at z -10, a 3 m door into the second west court, closed on all four sides before): the dead ends off the middle band
  [-44, -7, -34, -7], [-26, -7, -24, -7], // the north band's walls: the bowl's approach
].map((w) => freeze(w)));
// ---- the seeded scatters: olive trees, cypresses, pines ---------------------------------------------------------------------------------------------------------------------------------------
const OLIVE = freeze([0x8a9c76, 0x7d8f6a]); // the olive grove's silver-greens
const CYPRESS = freeze([0x5f7a56, 0x54704c]); // the cypress rows' dark greens
const PINE = freeze([0x4a6a4a, 0x3f5f3f]); // the east rock face's pines
/** Where a scatter may stand: inside the bounds, clear of the paths, the water, the maze, the yard, the overlook, the amphitheatre, the court, the temple, the hamlet, the quay, the cove and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = GREECE_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false; // the edge band
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the paths
  if (inWater(x, z)) return false; // nothing stands in the water
  if (x > MAZE.x0 - 2 - r && x < MAZE.x1 + 2 + r && z > MAZE.z0 - 2 - r && z < MAZE.z1 + 2 + r) return false; // the maze stays clear
  if (x > TUMBLE_YARD.x0 - 2 - r && x < TUMBLE_YARD.x1 + 2 + r && z > TUMBLE_YARD.z0 - 2 - r && z < TUMBLE_YARD.z1 + 2 + r) return false; // the yard stays clear
  if (x > OVERLOOK.x0 - 2 - r && x < OVERLOOK.x1 + 2 + r && z > OVERLOOK.z0 - 2 - r && z < OVERLOOK.z1 + 2 + r) return false; // the overlook stays clear
  if (x > AMPH.x0 - 2 - r && x < AMPH.x1 + 2 + r && z > AMPH.z0 - 2 - r && z < AMPH.z1 + 2 + r) return false; // the amphitheatre stays clear
  if (x > COURT.x0 - 2 - r && x < COURT.x1 + 2 + r && z > COURT.z0 - 2 - r && z < COURT.z1 + 2 + r) return false; // the court stays clear
  for (const h of HAMLET) if (Math.abs(x - h.x) < h.w / 2 + 1.5 + r && Math.abs(z - h.z) < h.w / 2 + 1.5 + r) return false; // the hamlet stays clear
  if (z > QUAY.z0 - 2 - r) return false; // the quay stays clear
  if (Math.hypot(x - GREECE_SPAWN.x, z - GREECE_SPAWN.z) < 3) return false;
  return true;
}
export function oliveTrees() {
  const rnd = mulberry32(0xa188);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 1200 && out.length < GROVE.trees; i++) {
    const x = GROVE.x0 + 1 + rnd() * (GROVE.x1 - GROVE.x0 - 2), z = GROVE.z0 + 1 + rnd() * (GROVE.z1 - GROVE.z0 - 2);
    const s = 1.2 + rnd() * 0.8;
    if (!room(x, z, 1.0 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 1.0 * s + 1.0 * p.s + 1.5)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: OLIVE[Math.floor(rnd() * OLIVE.length)] }));
  }
  return out;
}
export function cypressRows() {
  const rnd = mulberry32(0xb299);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 900 && out.length < 14; i++) {
    const x = -44 + rnd() * 88, z = -38 + rnd() * 76;
    const s = 1.4 + rnd() * 0.8;
    if (!room(x, z, 1.0 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 1.0 * s + 1.0 * p.s + 2)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: CYPRESS[Math.floor(rnd() * CYPRESS.length)] }));
  }
  return out;
}
export function pines() {
  const rnd = mulberry32(0xc3aa);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 700 && out.length < 10; i++) {
    const x = 30 + rnd() * 14, z = -38 + rnd() * 30; // the east rock face
    const s = 1.6 + rnd() * 0.8;
    if (!room(x, z, 1.2 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 1.2 * s + 1.2 * p.s + 2)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: PINE[Math.floor(rnd() * PINE.length)] }));
  }
  return out;
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The circles that fill a w x d box (a footprint a cat must not enter, with no pocket inside it to stand in): centres at most 1.5 m apart, r 0.75, reaching the box's edge. */
export function boxSolid(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d) {
  const along = (/** @type {number} */ len) => { const n = Math.max(1, Math.ceil((len - 1.5) / 1.5)); return Array.from({ length: n + 1 }, (_, i) => -(len / 2 - 0.75) + ((len - 1.5) * i) / n); };
  const out = [];
  for (const u of along(w)) for (const v of along(d)) out.push({ x: round2(x + u), z: round2(z + v), r: 0.75 });
  return out;
}
/** The temple's columns as [x, z] feet: 4 along the front and back (x), 6 down each side (z), 16 in all, on the 12 x 6 m stylobate. */
export function templeColumns() {
  /** @type {[number, number][]} */
  const out = [];
  const ex = TEMPLE.w / 2 - 0.5, ez = TEMPLE.d / 2 - 0.4;
  for (let i = 0; i < TEMPLE.front; i++) for (const s of [-1, 1]) out.push([round2(TEMPLE.x - ex + (2 * ex * i) / (TEMPLE.front - 1)), round2(TEMPLE.z + s * ez)]);
  for (let i = 1; i < TEMPLE.side - 1; i++) for (const s of [-1, 1]) out.push([round2(TEMPLE.x + s * ex), round2(TEMPLE.z - ez + (2 * ez * i) / (TEMPLE.side - 1))]);
  return out;
}
/** The temple's solid parts: the 16 column feet (r 0.4) and the cella (a closed block inside the colonnade, 10.4 x 4 m: no inside). The porch and the steps stay floor she may walk and sit on. */
export function templeColliders() {
  return [...boxSolid(TEMPLE.x, TEMPLE.z, TEMPLE.w - 1.6, TEMPLE.d - 2), ...templeColumns().map(([x, z]) => ({ x, z, r: 0.4 }))];
}
/** The quay's rail posts, the maze's wall runs (as chains of circles), the Tumble Yard's fallen drums and broken wall, the press house, the hamlet's cubes, the olive trees, cypress rows and pines as { x, z, r } circles; the paths, the water, the bowl, the gate post, the statues, the boat, the benches and the temple (the porch and steps are floor she may walk and sit on; the roof and columns carry no jump-onto collider) are not solid, so these are the only solid structures; nothing solid stands on a path, and the sea, the island cards and the edges are drawn data (EDGES), not colliders. */
export function greeceColliders() {
  const out = [];
  for (const [x, z] of quayRail()) out.push({ x, z, r: 0.2 }); // the quay's rail: a continuous collider on the sea side
  for (const [x1, z1, x2, z2] of MAZE_WALLS) { // the maze's walls: chains of circles along each run
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.round(len / 0.8));
    for (let i = 0; i <= n; i++) out.push({ x: round2(x1 + (x2 - x1) * (i / n)), z: round2(z1 + (z2 - z1) * (i / n)), r: 0.3 });
  }
  out.push({ x: -40, z: -30, r: 0.9 }); // the Tumble Yard's first drum (0.4 m high)
  out.push({ x: -37.2, z: -33.2, r: 1.0 }); // the second drum (0.8 m high; slice 1 moved it from (-36, -33), which overlapped the yard's climb by 0.2 m)
  out.push({ x: -31, z: -30, r: 1.1 }); // the third drum (1.2 m high)
  out.push({ x: -27, z: -34, r: 0.8 }); // the fourth drum (0.8 m high)
  out.push({ x: -42, z: -35, r: 0.8 }); // the fifth drum (0.4 m high; the plan said five and held four)
  out.push({ x: -33, z: -36, r: 0.6 }); // the broken wall 1.2 m: its west end
  out.push({ x: -29, z: -36, r: 0.6 }); // the broken wall 1.2 m: its east end
  out.push({ x: -31, z: -36, r: 0.6 }); // the broken wall's middle (it runs 4 m: two end circles left a 2 m gap to walk through)
  out.push(...boxSolid(PRESS_HOUSE.x, PRESS_HOUSE.z, PRESS_HOUSE.w, PRESS_HOUSE.d)); // the press house, filled
  for (const h of HAMLET) out.push(...boxSolid(h.x, h.z, h.w, h.w)); // the hamlet's cubes, filled (one circle left their corners walkable)
  out.push({ x: BOAT.x, z: BOAT.z, r: 1.1 }); // the moored boat in its slip
  for (const [x, z] of QUAY_PROPS.bollards) out.push({ x, z, r: 0.22 });
  for (const [x, z] of QUAY_PROPS.crates) out.push({ x, z, r: 0.5 });
  for (const [x1, z1, x2, z2] of COURT_WALL) { // the court's low wall: a chain of circles along each run, 0.9 m apart
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / 0.9));
    for (let i = 0; i <= n; i++) out.push({ x: round2(x1 + (x2 - x1) * (i / n)), z: round2(z1 + (z2 - z1) * (i / n)), r: 0.3 });
  }
  for (const [x, z] of COURT_CYPRESSES) out.push({ x, z, r: 0.7 });
  for (const [x, z] of MAZE.statueAt) out.push({ x, z, r: 0.45 }); // the three marble cats (they stood on the walls in the plan, and were not solid)
  out.push(...templeColliders());
  for (const t of oliveTrees()) out.push({ x: t.x, z: t.z, r: round2(0.8 * t.s) }); // the olive grove's trees
  for (const c of cypressRows()) out.push({ x: c.x, z: c.z, r: round2(0.8 * c.s) }); // the cypress rows
  for (const p of pines()) out.push({ x: p.x, z: p.z, r: round2(0.8 * p.s) }); // the east rock face's pines
  return out;
}

// ---- the look (a dry, bright, quiet day: white stone, silver-green leaves, a blue sea; the dusk is gold, the sea is blue) ---------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x9ec4e0, horizon: 0xe8e2d0, // a dry, bright sky over a warm pale horizon
  stone: 0xd8d2c4, stoneShade: 0xb8b2a4, // the cut stone and terraces
  olive: 0x8a9c76, cypress: 0x5f7a56, // the silver-greens and dark greens
  sea: 0x4a7aa8, // the blue sea: open, blue, railed
  door: 0x4a6a9c, // the hamlet's small blue doors
});
export const GREECE_POIS = freeze([
  [GREECE_SPAWN.x, GREECE_SPAWN.z], // the spawn: on the quay, the hill and the temple above
  [BOAT.x, BOAT.z - 2.2], // the old oared boat moored at the quay steps, where she stands to board it (slice 1 moved it off the boat itself)
  [COVE.x, COVE.z], // the cove: its 0.3 m shallows band (wade only)
  [36, 34], // the harbour hamlet: the white cubes with small blue doors, seen from the quay in front of them (slice 1 moved it from (37, 26), inside a cube)
  [PRESS_HOUSE.x - PRESS_HOUSE.w / 2 - 1.5, PRESS_HOUSE.z - 0.5], // the press house: a round millstone outside, where she stands (slice 1 moved it from the house's middle, which is its solid walls)
  [MAZE.gatePostAt[0], MAZE.gatePostAt[1]], // the Thread Garden's gate post: where the yarn is tied
  [MAZE.bowlAt.x, MAZE.bowlAt.z], // the round stone bowl at the maze's centre
  [-34, -24], // the Overlook: the stone ledge 2 m up, the whole maze below
  [28, -7], // the Amphitheatre: the round stage at the bottom, a meow answered from the top row
  [TEMPLE.x, TEMPLE.z + 4.4], // the temple: one small plain temple, never named, seen from its porch (slice 1 moved it from the temple's middle, inside the closed cella)
  [COURT_BENCH.x, COURT_BENCH.z + 1.2], // Temple Court: the bench and the two cypress trees, the view (slice 1 moved it from (0, -29), inside the temple)
].map(([x, z]) => freeze({ x, z })));
