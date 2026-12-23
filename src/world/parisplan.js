// =============================================================================
// THE ZINC QUAYS (slice 1: the place). THE PLAN: the made-up river town at golden hour: the two heights (the upper quay and the towpath
// under it), the river the cat never enters (a plane behind a wall, crossable only on the footbridge), the eight booksellers' boxes on
// their stone shelf, the footbridge with its four lamps, the carousel garden with the cafe terrace, the little paved square with the
// bakery and the mansard block, the zinc roof (a landmark, reached by leaps in a later slice), and the iron tower on its lawn to the west
// (paristowerplan.js; she walks to it and climbs it, owner 2026-12-22): pure data and pure functions (no THREE, no clock, no Math.random;
// the scatters use seeded streams). North is -z, east is +x, metres. Nothing real is named: no real place, street or building; the tower is never lit.
// The story, the jobs and the ride are later slices.
//
//   [4] CAROUSEL GARDEN (gravel: the carousel, the cafe terrace, the fountain pond)
//        spur
//   ================= NORTH WALL (a gap where the spur meets it) =================
//   ~~~~~~~~~~~~~~~~~~ THE RIVER (12 m, a plane nobody swims; the FOOTBRIDGE crosses) ~~~~|
//   [shelf: the eight booksellers' boxes]                                    | x +10, the
//   ===== TOWPATH (mooring rings, the moored barge as a prop) ============== | hump bridge
//        |stairs x -22                    |stairs x +11                     |
//   ===== UPPER QUAY (the plane trees, the lamps, the benches) ============= |
//        |                                the square path                   |
//   [3] THE SQUARE (spawn: the balloon lands here; the bakery to the west, the mansard block with the ZINC ROOF to the south-east)
// =============================================================================

import { mulberry32 } from '../rng.js';
import { createGround } from '../ground.js';
import { towerFloors, GIRDER_GRADE, TOWER } from './paristowerplan.js';

export const PARIS_NAME = 'The Zinc Quays';
export const PARIS_BOUNDS = Object.freeze({ minX: -42, maxX: 42, minZ: -36, maxZ: 36 });
export const PARIS_SPAWN = Object.freeze({ x: 0, z: 31 }); // on the square path, looking north up it: the river, the bridge, the garden and the tower beyond

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const deck = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ minX, maxX, minZ, maxZ });

// ---- the river: 14 m from the north wall's foot (z -12; the plan said -10, which left a 2 m sliver of dry, walled-off ground behind the wall) to the parapet (z 2), never entered; the footbridge and the boxes' shelf are the only decks over it ----------------------------------------------------------------
export const RIVER = freeze({ id: 'river', kind: /** @type {const} */ ('rect'), minX: -42, maxX: 42, minZ: -12, maxZ: 2, decks: freeze([deck(8.5, 11.5, -16.5, 7.5)]) }); // only the footbridge is a deck over the river; nobody swims
export const FOOTBRIDGE = freeze({ x: 10, deck: deck(8.5, 11.5, -16.5, 7.5), humpY: 1.6, lamps: freeze([freeze({ x: 8.9, z: -12 }), freeze({ x: 11.1, z: -12 }), freeze({ x: 8.9, z: 3 }), freeze({ x: 11.1, z: 3 })]) }); // 26 m of deck with a shallow hump; the four lamps light in turn (a later slice)
export const SHELF = freeze({ z: 2, h: 0.9 }); // the parapet's top the booksellers' boxes stand on: the cat hops up to them (slice 2); in slice 1 they are positions on the wall
export const BARGE = freeze({ x: -16, z: -4, yaw: 0 }); // the moored barge: a prop on the water, not ridden, not solid
export const MOORING_RINGS = freeze([-30, -24, -10, -4, 2, 6].map((x) => freeze({ x, z: 2.4 }))); // the rings on the towpath's river edge

// ---- the walls: the north wall and the towpath's parapet, both with a gap where the footbridge meets them ----------------------------------------------------------------
export const NORTH_WALL = freeze({ z: -12, minX: -42, maxX: 42, r: 0.4, gap: freeze(/** @type {[number, number]} */ ([8, 12])) });
export const PARAPET = freeze({ z: 2, minX: -42, maxX: 42, r: 0.35, gap: freeze(/** @type {[number, number]} */ ([8, 12])) }); // the parapet, with its gap at the bridge so the footbridge lands on the boxes' shelf
/** A straight wall as a line of overlapping circles, skipping its gap: the walk knows circles only. */
function wallLine(/** @type {{ z: number, minX: number, maxX: number, r: number, gap: readonly [number, number] }} */ w) {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (let x = w.minX; x <= w.maxX + 0.001; x += 1) {
    if (x > w.gap[0] - 0.4 && x < w.gap[1] + 0.4) continue;
    out.push({ x: round2(x), z: w.z, r: w.r });
  }
  return out;
}

/** The low stone cheek walls each side of a stair's upper part (from cheekFromZ, where the stair is 0.6 m up; below that she steps off its side), as circles (drawn at stairW / 2 + 0.2 from its middle): solid, so she never stands inside the stone. */
export function stairCheeks() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (const s of LEVELS.stairs) for (let z = LEVELS.cheekFromZ; z <= LEVELS.quayEdgeZ + 0.001; z += 0.4) for (const side of [-1, 1]) out.push({ x: round2(s.x + side * (LEVELS.stairW / 2 + 0.2)), z: round2(z), r: 0.12 });
  return out;
}

/** The footbridge's side rails as a line of circles each side of the deck, from the north wall to the parapet, with a post at each wall's open end: the river between the walls is shut to the cat everywhere but the deck. (The plan's flood only
 *  kept her out of the water by the inWater test; the walk knows circles only, so without these she would have walked into the river from the bridge's side.) */
export function bridgeRails() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const D = FOOTBRIDGE.deck;
  for (let z = NORTH_WALL.z - 0.2; z <= PARAPET.z + 0.7; z += 0.4) for (const x of [D.minX - 0.05, D.maxX + 0.05]) out.push({ x, z: round2(z), r: 0.2 });
  for (const z of [NORTH_WALL.z, PARAPET.z]) for (const x of [NORTH_WALL.gap[0] - 0.1, NORTH_WALL.gap[1] + 0.1]) out.push({ x, z, r: 0.34 }); // a post where each wall stops
  return out;
}

// ---- the boxes: eight green booksellers' boxes on the shelf, lids the cat hops onto and looks inside (the opening is a later slice) -----------------------------
export const BOXES = freeze([-30, -25.3, -20.6, -15.9, -11.2, -6.5, -1.8, 2.9].map((x) => freeze({ x, z: 1.5, r: 0.55, h: 0.9 })));

// ---- the levels: the towpath 1.5 m below the upper quay, joined by two stair runs -------------------------------------------------------------------------------
// The second stair run was at x +11, under the footbridge's own landing (the deck, x 8.5 to 11.5, lands on the quay over that very spot, so the stairs would have been a ramp into its side): moved to x +14.5.
export const LEVELS = freeze({ towpathY: 0, quayY: 1.5, quayEdgeZ: 7.5, stairs: freeze([freeze({ x: -22 }), freeze({ x: 14.5 })]), stairW: 2.4, stairFootZ: 2.9, cheekFromZ: 4.9 }); // the quay's front edge is z 7.5; a stair rises 1.5 m over 4.6 m (1 in 3.07)

// ---- the garden and the town edge ---------------------------------------------------------------------------------------------------------------------------------------
export const GARDEN = freeze({ minX: -42, maxX: 42, minZ: -36, maxZ: -14 }); // the carousel garden: gravel
export const CAROUSEL = freeze({ x: -8, z: -28, r: 3.2 }); // the borrowed carousel, repainted soft pink with round white lamps (a later slice's ride)
export const CAFE = freeze({ tables: freeze([[15, -26], [18, -26], [21, -26], [15, -30], [18, -30], [21, -30]].map(([x, z]) => freeze({ x, z, r: 0.5 }))), posts: freeze([[13, -24], [23, -24], [13, -32], [23, -32]].map(([x, z]) => freeze({ x, z, r: 0.15 }))) }); // the cafe terrace: six round tables under an awning on four posts
export const POND = freeze({ id: 'pond', kind: /** @type {const} */ ('circle'), x: 30, z: -29, r: 2.5 }); // the fountain pond: scenery, never crossed
export const QUAY_LAMPS = freeze([-35, -21, -7, 7, 21, 35].map((x) => freeze({ x, z: 10.9, r: 0.15 }))); // the street lamps along the upper quay's north edge (round white globes), on the quay (y 1.5)
export const BENCHES = freeze([[-4.6, 20], [4.6, 20], [-14, -18.5], [14, -18.5]].map(([x, z]) => freeze({ x, z, r: 0.7 }))); // two on the square, two in the garden: each a stone-and-slat bench, solid
export const SQUARE = freeze({ x: 0, z: 26 }); // the little paved square: the spawn, the balloon lands here
export const BAKERY = freeze({ x: -20, z: 28, w: 8, d: 6 }); // the bakery to the west of the square
export const MANSARD = freeze({ x: 14, z: 30, w: 20, d: 11 }); // the mansard block, the south edge: a zinc terrace at +3.0 m and a ridge at +5.4 m, reached by a hop chain (a later slice)
export const ZINC_ROOF = freeze({ terraceY: 3, ridgeY: 5.4, dormers: 3 }); // the zinc roof: the landmark's top; positions only, the chain is slice 2 and later

// ---- the ground: the walk reads it (src/ground.js). The garden, the river's bed and the towpath are the base (y 0); the upper quay and the town edge stand 1.5 m up, a wall of that height all along its front but at the two stairs; the footbridge is
// an arch from the garden (y 0) over the river to the quay (a deck strip a piece at a time, none steeper than 1 in 3) ---------------------------------------------------------------------------------------------------------------------------------------
export const BRIDGE_PROFILE = freeze([[-16.5, 0], [-10, 1], [-4, 1.6], [2, 1.6], [7.5, 1.5]]); // [z, y] along the deck's centre (x 10): the hump is 1.6 m
/** The deck's height at z (the profile, straight between its points): the lamps, the piers and the rails stand on it. */
export function bridgeY(/** @type {number} */ z) {
  const P = BRIDGE_PROFILE;
  if (z <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (z <= P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (z - P[i - 1][0])) / (P[i][0] - P[i - 1][0]);
  return P[P.length - 1][1];
}
export function parisGroundSpec() {
  const B = PARIS_BOUNDS, Q = LEVELS;
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y?: number, y0?: number, y1?: number, terrain?: boolean }[]} */
  const strips = [
    { x0: B.minX, z0: (Q.quayEdgeZ + B.maxZ) / 2, x1: B.maxX, z1: (Q.quayEdgeZ + B.maxZ) / 2, width: B.maxZ - Q.quayEdgeZ, y: Q.quayY },
    ...Q.stairs.map((s) => ({ x0: s.x, z0: Q.stairFootZ, x1: s.x, z1: Q.quayEdgeZ, width: Q.stairW, y0: Q.towpathY, y1: Q.quayY })),
  ];
  for (let i = 1; i < BRIDGE_PROFILE.length; i++) strips.push({ x0: FOOTBRIDGE.x, z0: BRIDGE_PROFILE[i - 1][0], x1: FOOTBRIDGE.x, z1: BRIDGE_PROFILE[i][0], width: FOOTBRIDGE.deck.maxX - FOOTBRIDGE.deck.minX, y0: BRIDGE_PROFILE[i - 1][1], y1: BRIDGE_PROFILE[i][1] });
  for (const s of strips) s.terrain = true; // the town's ground lies under no floor; the tower's floors stack over the lawn (paristowerplan.js)
  strips.push(...towerFloors());
  return { base: 0, strips, discs: [], ceilings: [], maxGrade: GIRDER_GRADE, stack: { cell: { y: Infinity, x: 0, z: 0, under: false }, walkers: true } };
}
export const PARIS_GROUND = createGround(parisGroundSpec());

// ---- the horizon (out of bounds: cut-out cards in fog, never walkable, never reached) -----------------------------------------------------------------------------
export const HORIZON = freeze({
  skyline: freeze({ count: 8, minZ: -140, maxZ: -60 }), // about eight buildings with zinc roofs, flat cards in fog
  tower: freeze({ x: TOWER.x, z: TOWER.z, h: TOWER.top, lit: false }), // the iron tower's far form, a card on its own lawn (paristowerplan.js) until the real tower's stage is drawn and the card is hidden (never both; it was a card 110 m tall 220 m away, which the lawn now replaces): one plain iron cut-out card in the west by day, dark and unlit at night. No lights, no sparkle, never a prop, never climbable.
});

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) --------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-38, 9, 38, 9]]), // the upper quay: the long walk under the plane trees
  group(2, [[-38, 3.6, 38, 3.6]]), // the towpath under it
  group(2.4, [[-22, 3.6, -22, 9], [14.5, 3.6, 14.5, 9]]), // the two stair runs between the heights
  group(3, [[0, 32, 0, 9]]), // the square path: from the spawn up to the quay
  group(2.4, [[-36, -22, 36, -22]]), // the garden path, along the north wall's outside
  group(3, [[10, -16.5, 10, -22]]), // the spur from the bridge's north end to the garden path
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

/** True where the cat would be in the water: in the river or the pond, but not on the bridge's deck or the boxes' shelf. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  const r = RIVER;
  if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ && !r.decks.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ)) return true; // the edges count as water too (a dry cell on the bank's very edge is shut off, never walked)
  return Math.hypot(x - POND.x, z - POND.z) < POND.r;
}

// ---- the zones the spec names --------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('quay', 0, 9, 10, 'The Book Quay'),
  Z('bridge', 10, -5, 6, 'The Footbridge'),
  Z('garden', -8, -25, 14, 'The Carousel Garden'),
  Z('square', SQUARE.x, SQUARE.z, 8, 'The Square'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded plane trees: a row along the upper quay and eight in the garden, clear of everything the spec puts somewhere ----
const GREENS = freeze([0x7fa35e, 0x8fb46a, 0x74975a]);
/** Where a tree may stand: inside the bounds, on land, clear of the paths, the water, the walls, the boxes, the carousel, the tables, the bakery, the mansard block and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = PARIS_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (inWater(x, z)) return false;
  if (Math.abs(z - NORTH_WALL.z) < 1.5 + r || Math.abs(z - PARAPET.z) < 1.5 + r) return false;
  if (z > 0.5 && z < 2.3) return false; // the shelf's strip
  if (x > BAKERY.x - BAKERY.w / 2 - 1.5 - r && x < BAKERY.x + BAKERY.w / 2 + 1.5 + r && z > BAKERY.z - BAKERY.d / 2 - 1.5 - r && z < BAKERY.z + BAKERY.d / 2 + 1.5 + r) return false;
  if (x > MANSARD.x - MANSARD.w / 2 - 1.5 - r && x < MANSARD.x + MANSARD.w / 2 + 1.5 + r && z > MANSARD.z - MANSARD.d / 2 - 1.5 - r && z < MANSARD.z + MANSARD.d / 2 + 1.5 + r) return false;
  if (Math.hypot(x - CAROUSEL.x, z - CAROUSEL.z) < CAROUSEL.r + 1.5 + r) return false;
  if (CAFE.tables.some((t) => Math.hypot(x - t.x, z - t.z) < 1.5 + r)) return false;
  if (QUAY_LAMPS.some((l) => Math.hypot(x - l.x, z - l.z) < 1.2 + r) || BENCHES.some((b) => Math.hypot(x - b.x, z - b.z) < 1.5 + r)) return false;
  if (Math.hypot(x - PARIS_SPAWN.x, z - PARIS_SPAWN.z) < 4) return false;
  return true;
}
export function planeTrees() {
  const rnd = mulberry32(0x9a17);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 40 && out.length < 8; i++) { // the quay's row (the plan had z 11.4, which is inside the clear zone of the quay path, so not one tree ever stood on the quay: moved to z 12.8)
    const x = -36 + i * 9.5 + (rnd() - 0.5) * 2, z = 12.8 + (rnd() - 0.5) * 1.2;
    const s = 1.3 + rnd() * 0.5;
    if (!room(x, z, 0.45 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)] }));
  }
  for (let i = 0; i < 40 && out.length < 16; i++) { // the garden's eight, round the carousel and the path
    const a = rnd() * Math.PI * 2, d = 6 + rnd() * 10;
    const x = CAROUSEL.x + Math.cos(a) * d, z = CAROUSEL.z + Math.sin(a) * d * 0.6 - 3;
    const s = 1.2 + rnd() * 0.5;
    if (!room(x, z, 0.45 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)] }));
  }
  return out;
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------------------------------------------------
/** Tree trunks, the eight boxes, the carousel's body, the six cafe tables, the bakery's shell and the mansard block's shell, the four bridge lamps, as { x, z, r } circles. The two walls have their own function. The barge and the mooring rings are not solid. */
export function quaysColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [
    ...planeTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    ...BOXES.map((b) => ({ x: b.x, z: b.z, r: b.r })),
    { x: CAROUSEL.x, z: CAROUSEL.z, r: CAROUSEL.r },
    ...CAFE.tables.map((t) => ({ x: t.x, z: t.z, r: t.r })),
    ...CAFE.posts.map((t) => ({ x: t.x, z: t.z, r: t.r })),
    ...QUAY_LAMPS.map((l) => ({ x: l.x, z: l.z, r: l.r })),
    ...BENCHES.map((b) => ({ x: b.x, z: b.z, r: b.r })),
    ...FOOTBRIDGE.lamps.map((l) => ({ x: l.x, z: l.z, r: 0.25 })),
    { x: POND.x, z: POND.z, r: POND.r }, // the pond: scenery the walk must not cross (the plan's flood kept her out by inWater; the walk knows circles only)
    ...bridgeRails(),
    ...stairCheeks(),
  ];
  for (const b of [BAKERY, MANSARD]) { // each building as a ring of circles round its edge, with the inside filled so no phantom free cell hides within
    const hw = b.w / 2 - 0.9, hd = b.d / 2 - 0.9;
    const nx = Math.max(1, Math.ceil((2 * hw) / 1.2)), nz = Math.max(1, Math.ceil((2 * hd) / 1.2));
    for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) out.push({ x: round2(b.x - hw + (2 * hw * i) / nx), z: round2(b.z + s * hd), r: 0.9 });
    for (let i = 1; i < nz; i++) for (const s of [-1, 1]) out.push({ x: round2(b.x + s * hw), z: round2(b.z - hd + (2 * hd * i) / nz), r: 0.9 });
    for (let ix = 1; ix < nx; ix++) for (let iz = 1; iz < nz; iz++) out.push({ x: round2(b.x - hw + (2 * hw * ix) / nx), z: round2(b.z - hd + (2 * hd * iz) / nz), r: 0.9 });
  }
  return [...out, ...wallLine(NORTH_WALL), ...wallLine(PARAPET)];
}

// ---- the look (start: quiet golden hour: warm stone, grey-blue zinc, one clean river) -----------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xe8c48e, horizon: 0xf3e0b8, // a golden sky over a warm haze
  grass: 0x8fa35e, gravel: 0xc9bb96, stone: 0xcbb894, zinc: 0x8a97a3, path: 0xc4a06a,
  water: 0xa8b4a0, // the river at golden hour: warm grey-green
  lamps: 0xf5f0e0, // the round white lamps: never gold stars
});
export const PARIS_POIS = freeze([
  [0, 31], // the spawn, on the square path
  [-4, 3.6], // the book quay: the towpath beside the boxes (the shelf is a step off it)
  [10, -5], // the footbridge's hump: on the deck, the look west to the tower
  [-8, -23.5], // the carousel garden, by the carousel
  [16.5, -28], // the cafe terrace, in the gap between the two table rows
  [-20, 23.5], // the bakery, a step off the square path
].map(([x, z]) => freeze({ x, z })));
