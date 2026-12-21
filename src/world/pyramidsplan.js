// =============================================================================
// SUNREED (slice 1: the place). THE PLAN: the made-up riverbank village where the desert begins: the wide river to the east with its reed
// bank, rail and three jetties, the green bank with the grain yard, the market lane and the bean fields, the sand to the west rising to
// the Sunset Lookout, the low dry-stone wall along the whole west edge, and the monuments beyond it drawn whole as scenery nobody can
// reach (no collider, no door, no inside; the Sphinx faces east, the three pyramids grow further out). Pure data and pure functions
// (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z, east is +x, metres. Nothing real is named: no real
// place, street or building, no tombs or people; the life, the felucca and the story are later slices.
//
//                        THE WALL (x -43, the whole west side; the monuments beyond are scenery, never reachable)
//     ~ SAND ~   beyond: SPHINX 27 m out, PYRAMIDS 45/65/85 m out (drawn, out of bounds)
//      well+shade        [4] Sunset Lookout, the bench by the wall
//          \___________/
//           [3] sand path down to the
//   [2] MARKET (6 stalls, 12 m)                     [1] THE RIVER (x 22..44, nobody swims)
//        | market lane                               reeds + rail, gaps at the jetties
//   [5] GRAIN YARD (3 clay stores, the mat)          JETTY C (north, the Reed Bank)
//        | bean fields by the river                  |
//        SPAWN (on the bank path, by jetty A)        JETTY B (middle, the Market steps)
//                                                   JETTY A (south, The Landing)
// =============================================================================

import { mulberry32 } from '../rng.js';

export const PYRAMIDS_NAME = 'Sunreed';
export const PYRAMIDS_BOUNDS = Object.freeze({ minX: -44, maxX: 44, minZ: -38, maxZ: 38 });
export const PYRAMIDS_SPAWN = Object.freeze({ x: 20, z: 27 }); // on the bank path at The Landing, by jetty A, looking west over the village at the wall and the monuments

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const deck = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ minX, maxX, minZ, maxZ });

// ---- the lands the spec names: the river to the east, the green bank in the middle, the sand to the west -----------------------------------------------------------------
export const LANDS = freeze({
  river: freeze({ minX: 22, maxX: 44, minZ: -38, maxZ: 38 }),
  green: freeze({ minX: -2, maxX: 22, minZ: -38, maxZ: 38 }),
  sand: freeze({ minX: -43, maxX: -2, minZ: -38, maxZ: 38, rise: 2 }), // the sand rises gently by 2 m westward, to the lookout
});

// ---- the river: 22 m wide, never entered; the reed bank and the rail with gaps only where a jetty meets it ---------------------------------------------------------------------------------------
export const RIVER = freeze({ id: 'river', kind: /** @type {const} */ ('rect'), minX: 22, maxX: 44, minZ: -38, maxZ: 38, decks: freeze([deck(20.8, 27.5, 25.5, 28.5), deck(20.8, 27.5, -1, 1), deck(20.8, 27.5, -25, -23)]) });
export const REED_BANK = freeze({ minX: 21, maxX: 22, minZ: -38, maxZ: 38 }); // the reeds behind the rail (the paw-deep shallow is a later slice's business)
export const RAIL = freeze({ x: 21.4, minZ: -38, maxZ: 38, h: 1.1, gaps: freeze([freeze([25.5, 28.5]), freeze([-1, 1]), freeze([-25, -23])]) }); // a continuous collider except at the three jetties: nobody swims
export const JETTIES = freeze([
  freeze({ id: 'A', name: 'The Landing', z: 27, deck: deck(20.8, 27.5, 25.5, 28.5) }),
  freeze({ id: 'B', name: 'The Market steps', z: 0, deck: deck(20.8, 27.5, -1, 1) }),
  freeze({ id: 'C', name: 'The Reed Bank', z: -24, deck: deck(20.8, 27.5, -25, -23) }),
]);
export const FAR_BANK = freeze({ minX: 60, maxX: 95, minZ: -60, maxZ: 60 }); // the far shore: flat cards in warm haze on the east horizon, never walkable

// ---- the edge: the low dry-stone wall along the whole west side (drawn 0.8 m, collider 3 m so no hop clears it) --------------------------------------------------------------------
export const WALL = freeze({ x: -43, minZ: -38, maxZ: 38, drawH: 0.8, colliderH: 3 });
/** The wall as a line of overlapping circles (the walk knows circles only), with no gap: the world ends here. */
export function wallColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (let z = WALL.minZ; z <= WALL.maxZ + 0.001; z += 1) out.push({ x: WALL.x, z: round2(z), r: 0.95 });
  return out;
}
/** The rail as circles, skipping the gaps where a jetty meets it. */
export function railColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (let z = RAIL.minZ; z <= RAIL.maxZ + 0.001; z += 1) {
    if (RAIL.gaps.some(([a, b]) => z > a - 0.3 && z < b + 0.3)) continue;
    out.push({ x: RAIL.x, z: round2(z), r: 0.3 });
  }
  return out;
}

// ---- the monuments (positions and shapes only, out of bounds: drawn whole, never reached, never a goal) ------------------------------------------------------------------------------
export const SPHINX = freeze({ x: -70, z: -12, yaw: Math.PI / 2 }); // 27 m beyond the wall, facing east (+x); inspired shapes, not a survey copy
export const PYRAMID_SHAPES = freeze([
  freeze({ x: -88, z: -22, base: 16, h: 9 }), // 45 m beyond the wall
  freeze({ x: -108, z: 2, base: 11, h: 6.5 }), // 65 m out
  freeze({ x: -128, z: -8, base: 8, h: 5 }), // 85 m out
].map((p) => freeze({ ...p })));

// ---- the village: the grain yard, the market lane, the bean fields, the well, the shade, the lookout -----------------------------------------------------------------------------
export const GRAIN_YARD = freeze({ x: 6, z: 22, r: 5.5 }); // the yard with the cats' mat: the story's start (a later slice)
export const STORES = freeze([freeze({ x: 3.4, z: 21.2 }), freeze({ x: 5.3, z: 17.2 }), freeze({ x: 2.8, z: 18.6 })].map((s) => freeze({ ...s, r: 1.05, h: 2 }))); // three clay stores, 2 m tall (the second was at 6.6, 19.8: 0.85 m onto the main path; moved west of it, slice 1)
export const SACKS = freeze([[1.9, 23.2], [4.2, 23.6], [5.9, 14.6], [3.6, 14.8], [0.8, 17.4]].map(([x, z]) => freeze({ x, z, r: 0.34 }))); // grain sacks by the stores (the spec's yard has sacks): small, solid, off the paths (added in slice 1 so the cat cannot stand inside one)
export const MARKET =freeze({ x: 8, z: 9, laneLen: 12 }); // the market lane: 6 stalls, 12 m long, either side of the lane
export const STALLS = freeze([freeze({ x: 5.9, z: 5 }), freeze({ x: 5.9, z: 9 }), freeze({ x: 5.9, z: 13 }), freeze({ x: 10.1, z: 5 }), freeze({ x: 10.1, z: 9 }), freeze({ x: 10.1, z: 13 })].map((s) => freeze({ ...s, r: 0.7 })));
export const WELL = freeze({ x: -16, z: -5.5, r: 0.8 }); // the well half way up the sand, off the path
export const SHADE = freeze({ x: -22.5, z: -8.5, w: 3, d: 2.4 }); // the shade cloth with two posts, so the walk has a middle
export const LOOKOUT = freeze({ x: -38, z: -14 }); // the Sunset Lookout: the bench at the wall, where the long look happens (a later slice)
export const BENCH = freeze({ x: -40.6, z: -14, yaw: -Math.PI / 2 }); // the bench's position: 1.4 m east of the wall, off the path
export const BEAN_FIELDS = freeze([deck(12, 18, 26, 36), deck(4, 16, -36, -30)].map((d) => freeze({ ...d }))); // the bean fields by the river: the balloon lands here (a later slice)

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) --------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.4, [[20, 28, 20, -28]]), // the bank path: joins the three jetties, A to C
  group(2.4, [[20, 24, 8, 24], [8, 24, 8, 2], [8, 2, -19, -2], [-19, -2, -38, -14]]), // the main path: The Landing, the Grain Yard, the Market, the well, the Sunset Lookout (under 10 degrees throughout)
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

/** True where the cat would be in the water: inside the river, but not on a jetty deck. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  const w = RIVER;
  return x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ && !w.decks.some((d) => x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ);
}

// ---- the zones the spec names: the four spots worth walking to, and the three lands ----------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('landing', 20, 27, 6, 'The Landing'),
  Z('grain', GRAIN_YARD.x, GRAIN_YARD.z, GRAIN_YARD.r, 'The Grain Yard'),
  Z('market', MARKET.x, MARKET.z, 8, 'Market Lane'),
  Z('well', WELL.x, WELL.z, 4, 'The Well'),
  Z('lookout', LOOKOUT.x, LOOKOUT.z, 5, 'The Sunset Lookout'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the date palms: about 25 on the green bank, seeded, clear of the paths, the water, the wall, the stores, the stalls and the bean fields ------------------------------
/** Where a palm may stand: inside the bounds, clear of everything solid and of the paths and the fields. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = PYRAMIDS_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (x < LANDS.green.minX || x > LANDS.green.maxX) return false; // palms on the green bank, not in the sand or the river
  if (pathGap(x, z) < 1 + r) return false;
  if (inWater(x, z)) return false;
  if (Math.hypot(x - GRAIN_YARD.x, z - GRAIN_YARD.z) < GRAIN_YARD.r + 1 + r) return false;
  if (STORES.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 1 + r)) return false;
  if (STALLS.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 1 + r)) return false;
  if (BEAN_FIELDS.some((f) => x > f.minX - 1 - r && x < f.maxX + 1 + r && z > f.minZ - 1 - r && z < f.maxZ + 1 + r)) return false;
  if (Math.hypot(x - PYRAMIDS_SPAWN.x, z - PYRAMIDS_SPAWN.z) < 4) return false;
  return true;
}
const GREENS = freeze([0x7fa35e, 0x8fb46a, 0x74975a]);
export function palms() {
  const rnd = mulberry32(0x51de);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 60 && out.length < 25; i++) {
    const x = LANDS.green.minX + 1 + rnd() * (LANDS.green.maxX - LANDS.green.minX - 2);
    const z = PYRAMIDS_BOUNDS.minZ + 2 + rnd() * (PYRAMIDS_BOUNDS.maxZ - PYRAMIDS_BOUNDS.minZ - 4);
    const s = 1.5 + rnd() * 0.7;
    if (!room(x, z, 0.45 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)] }));
  }
  return out;
}

// ---- the ground: the sand rises 2 m westward (the plan's -2..-43 drawn between the ground's vertex lines -2.5..-42.5 so the drawn hill and the walk's ground agree), and each jetty deck sits 9 cm over the water ------------
export const SAND_RISE = freeze({ x0: -2.5, x1: -42.5, y: 2 });
export const DECK_Y = 0.09;
/** The ground's height at x (the sand's gentle slope; flat everywhere else). */
export const sandY = (/** @type {number} */ x) => SAND_RISE.y * clamp01((x - SAND_RISE.x0) / (SAND_RISE.x1 - SAND_RISE.x0));
/** The strips the walk reads (src/ground.js createGround): the sand's slope and plateau to the wall, and for each jetty a short ramp up onto its deck. */
export function pyramidsGroundSpec() {
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */
  const strips = [
    { x0: SAND_RISE.x0, z0: 0, y0: 0, x1: SAND_RISE.x1, z1: 0, y1: SAND_RISE.y, width: 80 },
    { x0: SAND_RISE.x1, z0: 0, y: SAND_RISE.y, x1: -60, z1: 0, width: 80 },
  ];
  for (const j of JETTIES) {
    const w = j.deck.maxZ - j.deck.minZ;
    strips.push({ x0: j.deck.minX, z0: j.z, y0: 0, x1: j.deck.minX + 0.8, z1: j.z, y1: DECK_Y, width: w });
    strips.push({ x0: j.deck.minX + 0.8, z0: j.z, y: DECK_Y, x1: j.deck.maxX, z1: j.z, width: w });
  }
  return { base: 0, strips, discs: [], ceilings: [] };
}
/** The deck edges as circles: both sides and the end of each jetty, so nobody steps off a jetty into the river (the rail stops at the gaps, and the decks' open sides were the way in). */
export function deckColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (const { deck: d } of JETTIES) {
    for (let x = RAIL.x + 0.5; x <= d.maxX + 0.001; x += 0.75) for (const z of [d.minZ - 0.2, d.maxZ + 0.2]) out.push({ x: round2(x), z: round2(z), r: 0.3 });
    for (let z = d.minZ + 0.55; z < d.maxZ - 0.2; z += 0.75) out.push({ x: d.maxX, z: round2(z), r: 0.3 });
  }
  return out;
}

// ---- everything solid -----------------------------------------------------------------------------------------------------------------
/** Tree trunks, the three clay stores, the six market stalls, the well, the shade's two posts and the bench, as { x, z, r } circles. The wall and the rail have their own functions. */
export function pyramidsColliders() {
  return [
    ...palms().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    ...STORES.map((s) => ({ x: s.x, z: s.z, r: s.r })),
    ...SACKS.map((s) => ({ x: s.x, z: s.z, r: s.r })),
    ...STALLS.map((s) => ({ x: s.x, z: s.z, r: s.r })),
    { x: WELL.x, z: WELL.z, r: WELL.r },
    { x: SHADE.x - SHADE.w / 2 + 0.2, z: SHADE.z, r: 0.22 },
    { x: SHADE.x + SHADE.w / 2 - 0.2, z: SHADE.z + SHADE.d / 2, r: 0.22 },
    { x: BENCH.x, z: BENCH.z, r: 0.6 },
    ...wallColliders(),
    ...railColliders(),
    ...deckColliders(),
  ];
}

// ---- the look (start: dawn-gold light over the riverbank, as the balloon comes in) -------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xe8b878, horizon: 0xf3d5a6, // a dawn sky over an amber haze
  grass: 0x9aa85e, sand: 0xd8bd8a, path: 0xc4a06a,
  water: 0xb0a890, // the river at dawn: warm grey-gold
  stone: 0xd9c08e, // the wall, the stores, the monuments
});
export const PYRAMIDS_POIS = freeze([
  [20, 27], // the spawn, at The Landing
  [24.5, 27], // jetty A: on the deck, not in the river
  [6, 22], // the grain yard's mat
  [8, 9], // the market lane, between the stalls
  [-15, -4.5], // the well, a step off the path
  [-38, -14], // the Sunset Lookout, by the bench
  [24.5, 0], // jetty B: on the deck
  [24.5, -24], // jetty C: on the deck
].map(([x, z]) => freeze({ x, z })));
