// =============================================================================
// THE ZINC QUAYS (slice 1: the place). THE PLAN: the made-up river town at golden hour: the two heights (the upper quay and the towpath
// under it), the river the cat never enters (a plane behind a wall, crossable only on the footbridge), the eight booksellers' boxes on
// their stone shelf, the footbridge with its four lamps, the carousel garden with the cafe terrace, the little paved square with the
// bakery and the mansard block, the zinc roof (a landmark, reached by leaps in a later slice), and the tower far away as scenery nobody
// can reach: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x,
// metres. Nothing real is named: no real place, street or building; the tower is a plain iron card in haze, never lit, never a prop.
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

export const PARIS_NAME = 'The Zinc Quays';
export const PARIS_BOUNDS = Object.freeze({ minX: -42, maxX: 42, minZ: -36, maxZ: 36 });
export const PARIS_SPAWN = Object.freeze({ x: 0, z: 31 }); // on the square path, looking north up it: the river, the bridge, the garden and the tower beyond

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const deck = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ minX, maxX, minZ, maxZ });

// ---- the river: 12 m wide, never entered; the footbridge and the boxes' shelf are the only decks over it ----------------------------------------------------------------
export const RIVER = freeze({ id: 'river', kind: /** @type {const} */ ('rect'), minX: -42, maxX: 42, minZ: -10, maxZ: 2, decks: freeze([deck(8.5, 11.5, -16.5, 7.5)]) }); // only the footbridge is a deck over the river; nobody swims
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

// ---- the boxes: eight green booksellers' boxes on the shelf, lids the cat hops onto and looks inside (the opening is a later slice) -----------------------------
export const BOXES = freeze([-30, -25.3, -20.6, -15.9, -11.2, -6.5, -1.8, 2.9].map((x) => freeze({ x, z: 1.5, r: 0.55, h: 0.9 })));

// ---- the levels: the towpath 1.5 m below the upper quay, joined by two stair runs -------------------------------------------------------------------------------
export const LEVELS = freeze({ towpathY: 0, quayY: 1.5, stairs: freeze([freeze({ x: -22 }), freeze({ x: 11 })]) });

// ---- the garden and the town edge ---------------------------------------------------------------------------------------------------------------------------------------
export const GARDEN = freeze({ minX: -42, maxX: 42, minZ: -36, maxZ: -14 }); // the carousel garden: gravel
export const CAROUSEL = freeze({ x: -8, z: -28, r: 3.2 }); // the borrowed carousel, repainted soft pink with round white lamps (a later slice's ride)
export const CAFE = freeze({ tables: freeze([[15, -26], [18, -26], [21, -26], [15, -30], [18, -30], [21, -30]].map(([x, z]) => freeze({ x, z, r: 0.5 }))) }); // the cafe terrace: six round tables under an awning
export const POND = freeze({ id: 'pond', kind: /** @type {const} */ ('circle'), x: 30, z: -29, r: 2.5 }); // the fountain pond: scenery, never crossed
export const SQUARE = freeze({ x: 0, z: 26 }); // the little paved square: the spawn, the balloon lands here
export const BAKERY = freeze({ x: -20, z: 28, w: 8, d: 6 }); // the bakery to the west of the square
export const MANSARD = freeze({ x: 14, z: 30, w: 20, d: 11 }); // the mansard block, the south edge: a zinc terrace at +3.0 m and a ridge at +5.4 m, reached by a hop chain (a later slice)
export const ZINC_ROOF = freeze({ terraceY: 3, ridgeY: 5.4, dormers: 3 }); // the zinc roof: the landmark's top; positions only, the chain is slice 2 and later

// ---- the horizon (out of bounds: cut-out cards in fog, never walkable, never reached) -----------------------------------------------------------------------------
export const HORIZON = freeze({
  skyline: freeze({ count: 8, minZ: -140, maxZ: -60 }), // about eight buildings with zinc roofs, flat cards in fog
  tower: freeze({ x: -220, z: -20, h: 320, lit: false }), // the far tower: one plain iron cut-out card in the west by day, dark and unlit at night. No lights, no sparkle, never a prop, never climbable.
});

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) --------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-38, 9, 38, 9]]), // the upper quay: the long walk under the plane trees
  group(2, [[-38, 3.6, 38, 3.6]]), // the towpath under it
  group(2.4, [[-22, 3.6, -22, 9], [11, 3.6, 11, 9]]), // the two stair runs between the heights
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
  if (x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ && !r.decks.some((d) => x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ)) return true;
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
  if (Math.hypot(x - PARIS_SPAWN.x, z - PARIS_SPAWN.z) < 4) return false;
  return true;
}
export function planeTrees() {
  const rnd = mulberry32(0x9a17);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 40 && out.length < 8; i++) { // the quay's row, along its north edge
    const x = -36 + i * 4 + (rnd() - 0.5) * 2, z = 11.4 + (rnd() - 0.5) * 1.2;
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
    ...FOOTBRIDGE.lamps.map((l) => ({ x: l.x, z: l.z, r: 0.25 })),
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
