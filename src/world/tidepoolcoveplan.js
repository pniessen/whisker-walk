// =============================================================================
// TIDEPOOL COVE: THE PLAN (slice 1: the place). Every coordinate of the walkable cove: the shingle top, the sand
// shelf, the headlands that close west, north and east, the seven rock pools (three that never cover and four the
// tide covers), the tall stones that lead to the Skerry, the flat stones of the two side loops, and the driftwood
// spot the jellyfish job will use: pure data and pure functions (no THREE, no clock, no Math.random). North is -z,
// east is +x, metres. The tide is data the game reads later: the level decides which pools are open and which flat
// stones are under the sea. No paw-print or wet-paw data at all; the jellyfish is a driftwood-push spot only,
// never a paw-touch spot. The owner's open questions (D1-D6, the names) stay out.
//
//            NORTH (z -22): headland closes
//   SHINGLE TOP (z -22..-10): spawn (0,-18); three pools that never cover; Button's home
//   SAND SHELF (z -10..14): the tall stones on x 0 lead south; four pools the tide covers
//            SKERRY (0,15) r 3: a rock with grass on top, always above water
//   ~~~~~~~~ sea at high water, from z -4 south; the whole sea is wadeable ~~~~~~~~
//            SOUTH (z 22): open sea; headlands close west and east
// =============================================================================

import { mulberry32 } from '../rng.js';

export const TIDEPOOLCOVE_NAME = 'Tidepool Cove';
export const TIDEPOOLCOVE_BOUNDS = Object.freeze({ minX: -28, maxX: 28, minZ: -22, maxZ: 22 });
export const TIDEPOOLCOVE_SPAWN = Object.freeze({ x: 0, z: -18 }); // on the shingle top, at the north end of the tall-stone path

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the bands: the cove is flat at y 0 from end to end; the tide is the sea's edge moving, not hills -------
export const BANDS = freeze([
  freeze({ id: 'shingle', minZ: -22, maxZ: -10 }), // the shingle top: the spawn and the three pools that never cover
  freeze({ id: 'shelf', minZ: -10, maxZ: 14 }), // the sand shelf: the tall stones and the four pools the tide covers
  freeze({ id: 'skerry-band', minZ: 14, maxZ: 22 }), // the south band: the sea at high water reaches here
]);
export const HEADLANDS = freeze([
  freeze({ id: 'west', minX: -28, maxX: -22, minZ: -22, maxZ: 22 }), // the headland that closes the west
  freeze({ id: 'north', minX: -22, maxX: 22, minZ: -22, maxZ: -19 }), // the headland that closes the north
  freeze({ id: 'east', minX: 22, maxX: 28, minZ: -22, maxZ: 22 }), // the headland that closes the east
]);
export const SKERRY = freeze({ x: 0, z: 15, r: 3 }); // a rock with grass on top, always above water: the look-out and photo spot

// ---- the pools: shallow end to end, like the Lighthouse's; three never cover, four do ------------------------
export const POOLS = freeze([
  freeze({ id: 'anemones', x: -14, z: -9, r: 1.8, coverBelow: Infinity }), // open at every tide
  freeze({ id: 'button', x: 0, z: -12, r: 2.0, coverBelow: Infinity }), // Button's pool: open at every tide
  freeze({ id: 'crabs', x: 14, z: -9, r: 1.6, coverBelow: Infinity }), // open at every tide
  freeze({ id: 'starfish', x: -18, z: 1, r: 2.2, coverBelow: 0.64 }), // the tide covers it above 0.64
  freeze({ id: 'shrimps', x: 17, z: 2, r: 2.0, coverBelow: 0.60 }), // the tide covers it above 0.60
  freeze({ id: 'deep-garden', x: -9, z: 9, r: 2.4, coverBelow: 0.23 }), // the tide covers it above 0.23
  freeze({ id: 'big-star', x: 9, z: 10, r: 2.2, coverBelow: 0.19 }), // the tide covers it above 0.19
]);

// ---- the stones: tall stones on x 0 (dry at every tide); flat stones in two side loops (walked at low water, covered at high) ----
export const TALL_STONES = freeze([
  freeze({ x: 0, z: -4 }), freeze({ x: 0, z: -1.6 }), freeze({ x: 0, z: 0.8 }), freeze({ x: 0, z: 3.2 }),
  freeze({ x: 0, z: 5.6 }), freeze({ x: 0, z: 8 }), freeze({ x: 0, z: 10.4 }),
]); // radius about 0.7, tops 0.35 m, dry at every tide: hop stone to stone
export const FLAT_STONES = freeze([
  freeze({ x: -3.2, z: -2 }), freeze({ x: -4.8, z: 1 }), freeze({ x: -6.4, z: 4 }), freeze({ x: -6.4, z: 7 }),
  freeze({ x: 3.2, z: -2 }), freeze({ x: 4.8, z: 1 }), freeze({ x: 6.4, z: 4 }), freeze({ x: 6.4, z: 7 }),
]); // level with the sand: walked at low water, covered at high; two looping side paths

// ---- the jellyfish spot: the driftwood board the job pushes; never a paw-touch spot ----------------------------------
export const JELLY_SPOT = freeze({ x: 20, z: 14.5 }); // the water line today (z = shore - 1.5) at an x clear of pools and stones

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
// Slice 1 fixed two defects Codex's first draft had (numbers in the pull request): the main path ran straight through Button's pool (z -14..-10), so it now
// bends round the pool's west side; and the flat stones sat up to 1.4 m off the loops (the loops cut the corner from (0,-2) to (-6.4,4)), so the loops now run
// through every flat stone and, as the spec says, come back to the main path.
export const PATHS = freeze([
  group(3, [[0, -18, 0, -16], [0, -16, -4, -14], [-4, -14, -4, -10], [-4, -10, 0, -6.5], [0, -6.5, 0, 10.1]]), // the tall-stone path: from the spawn on the shingle top, round Button's pool, down to the Skerry's foot (it stops 1.5 m + a paw short of the rock, so no path runs into a collider)
  group(1.6, [[0, -2, -3.2, -2], [-3.2, -2, -4.8, 1], [-4.8, 1, -6.4, 4], [-6.4, 4, -6.4, 7], [-6.4, 7, 0, 8],
    [0, -2, 3.2, -2], [3.2, -2, 4.8, 1], [4.8, 1, 6.4, 4], [6.4, 4, 6.4, 7], [6.4, 7, 0, 8]]), // the two flat-stone loops, west and east: out from the tall stones, through every flat stone, and back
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

/** True where the cat would be in the sea at the low-water line (z 16 and south). The game rewrites the water list with the tide later; this is the dry layout. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return z >= 16;
}

// ---- everything solid -------------------------------------------------------------------------------------------------------------------------
/** The Skerry rock, as one { x, z, r } circle (the walk's colliders). The tall stones are dry at every tide and the flat stones are level with the sand: neither is solid. The headlands are ground the bounds already stop, not objects. */
export function tidepoolcoveColliders() {
  return [
    { x: SKERRY.x, z: SKERRY.z, r: SKERRY.r },
  ];
}

/** How far (x, z) is from the nearest thing a scatter piece must keep off: a pool's rim, a stone, the Skerry, a path's edge, the spawn, the driftwood spot (negative: on one). */
export function scatterGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = pathGap(x, z) - 0.2;
  for (const p of POOLS) best = Math.min(best, Math.hypot(x - p.x, z - p.z) - p.r - 0.5);
  for (const s of [...TALL_STONES, ...FLAT_STONES]) best = Math.min(best, Math.hypot(x - s.x, z - s.z) - 0.9);
  best = Math.min(best, Math.hypot(x - SKERRY.x, z - SKERRY.z) - SKERRY.r - 0.6, Math.hypot(x - JELLY_SPOT.x, z - JELLY_SPOT.z) - 1.6, Math.hypot(x - TIDEPOOLCOVE_SPAWN.x, z - TIDEPOOLCOVE_SPAWN.z) - 1);
  return best;
}

/**
 * The little loose things on the ground, all lower than a paw (so none is solid and none has a collider): pebbles (thick on the shingle top, a few on the shelf), shells on the
 * shelf and flecks of weed by the pools. Seeded, so the cove is the same every walk; every piece keeps off the paths, the pools, the stones, the Skerry and the spawn.
 * @returns {{ pebbles: { x: number, z: number, r: number, tone: number }[], shells: { x: number, z: number, r: number, yaw: number, tone: number }[] }}
 */
export function tidepoolcoveScatter() {
  const rand = mulberry32(0x7ca7e);
  const B = TIDEPOOLCOVE_BOUNDS, ok = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX + 1 && x < B.maxX - 1 && z > B.minZ + 1 && z < B.maxZ - 1 && scatterGap(x, z) > 0;
  /** @type {{ x: number, z: number, r: number, tone: number }[]} */ const pebbles = [];
  /** @type {{ x: number, z: number, r: number, yaw: number, tone: number }[]} */ const shells = [];
  for (let tries = 0; pebbles.length < 240 && tries < 4000; tries++) {
    const x = round2(B.minX + 1 + rand() * (B.maxX - B.minX - 2)), z = round2(B.minZ + 1 + rand() * 18); // z -21..-3: thick on the shingle top, thinning into the shelf
    if (z > -10 && rand() > (-3 - z) / 14) continue;
    if (ok(x, z)) pebbles.push({ x, z, r: round2(0.08 + rand() * 0.15), tone: round2(rand()) });
  }
  for (let tries = 0; shells.length < 22 && tries < 2000; tries++) {
    const x = round2(B.minX + 3 + rand() * (B.maxX - B.minX - 6)), z = round2(-9 + rand() * 25);
    if (ok(x, z)) shells.push({ x, z, r: round2(0.08 + rand() * 0.07), yaw: round2(rand() * 6.28), tone: round2(rand()) });
  }
  return { pebbles, shells };
}

// ---- the look (start: grey rock, warm sand, slow grey-green water) -----------------------------------------------------------------
export const LOOK = freeze({
  rock: 0x9a9184, sand: 0xd6c091, wet: 0xb39a72, water: 0x8fa2ab, weed: 0x5e7050,
});

/** @type {readonly Readonly<{ x: number, z: number }>[]} */
export const TIDEPOOLCOVE_POIS = freeze([
  [0, -18], // the spawn on the shingle top
  [-14, -9], // the anemones pool
  [0, -12], // Button's pool
  [14, -9], // the crabs pool
  [-18, 1], // the starfish pool
  [17, 2], // the shrimps pool
  [-9, 9], // the deep garden pool
  [9, 10], // the big star pool
  [0, 15], // the Skerry: the look-out and photo spot
].map(([x, z]) => freeze({ x, z })));
