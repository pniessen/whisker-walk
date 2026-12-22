// =============================================================================
// MANGROVE BOARDWALK: THE PLAN (slice 1: the place). A tide-lit wooden walk (about 120 x 72 m) through roots, crabs and herons:
// the Landing (sand, spawn, a bench, the sign) at the west, the Long Walk (the straight first stretch) east to the Heron Bend (a
// wide platform with the heron's post and a bench), on to the Fork (where an upper loop of planks and a short low spur split, the
// spur only open at low tide), and out to the Stilt Hut (the far end, a lantern, a hammock). Three broken spans (G1 3.4 m, G2 4.6 m,
// G3 4 m) each carry a low chain of 3 roots (dry only when the tide is out) and a high chain of 2 roots (dry always); rails run on
// both sides except at the gaps, whose edges carry a post and a lantern bracket. The water plane moves 0.0 to +0.85 m; the planks
// sit at 1.6 m, so water never reaches the boardwalk; the mud-flat ribbon below the walk is reached by two stairs and walkable only
// at low tide. Pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams). North is -z,
// east is +x, metres. No real place, person, animal sanctuary or custom is named; the crabs and mudskippers are scenery that
// reacts, never targets. The tide clock, the life and the story are later slices.
//
//   dense roots + freshwater stream (west) | the sea haze and a long low horizon (east)
//   THE LANDING (-52, 0): sand, bench, sign, SPAWN          THE LONG WALK: the straight stretch east
//   ~~~~~~ G1 (3.4 m) ~~~~~~        ~~~~~ G2 (4.6 m) ~~~~~         ~~~~ G3 (4 m) ~~~~
//   the HERON BEND (-16, 0): platform, heron's post, bench     THE FORK (16, 0): upper loop + low spur   THE STILT HUT (48, -8)
//   the mud-flat ribbon below the planks: two stairs down, walkable only at low tide
// =============================================================================

import { mulberry32 } from '../rng.js';

export const MANGROVEBOARDWALK_NAME = 'Mangrove Boardwalk'; // our own invention, inspired by tropical mangrove shores in general: no real place, person, reserve or brand is named
export const MANGROVEBOARDWALK_BOUNDS = Object.freeze({ minX: -60, maxX: 60, minZ: -36, maxZ: 36 }); // about 120 x 72 m (est.), as the spec's section 3.1 says
export const MANGROVEBOARDWALK_SPAWN = Object.freeze({ x: -52, z: 0 }); // on the Landing's sand at the boardwalk's head, 1 m inside its edge, looking east along the Long Walk

const freeze = Object.freeze;

// ---- the water and the tide (the clock itself is a later slice): one plane, 0.0 to +0.85 m; the planks sit at 1.6 ----------------------------------------------------------------
export const WATER = freeze({ low: 0, high: 0.85, plankY: 1.6 }); // one water plane moves in y from 0.0 (low) to +0.85 m (high); the planks sit at 1.6 m, so water never reaches the boardwalk (the spec's section 3.2)
export const TIDE = freeze({ lowSpur: 0.3, lowChains: 0.45 }); // the mud-flat ribbon is walkable below 0.3; the low chains show only below 0.45 (the spec's sections 3.1 and 3.2)
/** True where the cat would be in water: the shallow sea and stream around the boardwalk (the planks and roots are above it). */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return z > 20 || z < -24 || x > 54 || x < -56; // the sea to the east, the stream to the west, the shallow edges north and south: all belly-deep at most (the spec's care rules)
}

// ---- the boardwalk: the planks' deck, the three broken spans and their chains, the rails --------------------------------------------------------------------------------------------
export const DECK_Y = 1.6; // the planks' height above the mud and water (the spec's section 3.2)
export const SPANS = freeze([ // the three broken spans: each a gap in the planks with a low chain (3 roots) and a high chain (2 roots)
  freeze({ id: 'G1', x: -36, z: 0, gap: 3.4, lowRoots: /** @type {[number, number][]} */ ([[-37.4, 0.9], [-36, -0.9], [-34.6, 0.9]]), highRoots: /** @type {[number, number][]} */ ([[-36.8, 0], [-35.2, 0]]) }), // G1 (after the Long Walk, 3.4 m, easy: both chains)
  freeze({ id: 'G2', x: -4, z: 0, gap: 4.6, lowRoots: /** @type {[number, number][]} */ ([[-5.6, 1], [-4, -1], [-2.4, 1]]), highRoots: /** @type {[number, number][]} */ ([[-5.3, 0], [-2.7, 0]]) }), // G2 (the high roots sit 1.3 m either side of the middle so each lies within ROOT_R of its neighbour and of the plank ends) (before the Heron Bend, 4.6 m, wide)
  freeze({ id: 'G3', x: 30, z: -4, gap: 4, lowRoots: /** @type {[number, number][]} */ ([[28.6, -3.2], [30, -4.8], [31.4, -3.2]]), highRoots: /** @type {[number, number][]} */ ([[29.2, -4], [30.8, -4]]) }), // G3 (the Fork to the Stilt Hut, 4 m, the longest chain)
]);
export const ROOT_R = 1.4; // a root top's footing: the walk's disc on it (slice 1 lets her walk the chain: a root is within this of the next and of the plank ends)
export const RAILS = freeze({ sides: ['north', 'south'], exceptAtGaps: true, postEvery: 0.9, lanternAtGaps: true }); // rails on both sides except at the gaps; a gap's edge has a post and a lantern bracket so the break reads as a place to hop (the spec's section 3.1)

// ---- the five spots (the spec's section 3.1): positions only; the life and the story are later slices ---------------------------------------------------------------------------------
export const LANDING = freeze({ x: -52, z: 0, bench: freeze({ x: -54, z: 2 }), sign: freeze({ x: -50, z: 3.4 }) }); // A. the Landing: sand, the spawn, a bench, the sign (the sign stands 1.4 m south of its point of interest at (-50, 2), so the point is not inside its post)
export const LONG_WALK = freeze({ from: freeze({ x: -48, z: 0 }), to: freeze({ x: -20, z: 0 }) }); // B. the Long Walk: the straight first stretch, bright, easy
export const HERON_BEND = freeze({ x: -16, z: 0, platform: freeze({ w: 8, d: 6 }), post: freeze({ x: -14, z: -2 }), bench: freeze({ x: -18, z: 2 }) }); // C. the Heron Bend: a wide platform with the heron's post and a bench for a sibling
export const FORK = freeze({ x: 16, z: 0 }); // D. the Fork: the boardwalk splits — an upper loop of planks and a short low spur (open only at low tide)
export const STILT_HUT = freeze({ x: 48, z: -8, lantern: freeze({ x: 46, z: -6 }), hammock: freeze({ x: 50, z: -10 }) }); // E. the Stilt Hut: the far end, a lantern, a hammock; the story's end
export const HUT_HOUSE = freeze({ x: 53, z: -8, r: 1.5 }); // E. the hut itself, on the platform's east edge (solid, and clear of the story's end at (48, -8))
export const MUD_FLAT = freeze({ y: 0.4, ribbon: /** @type {[number, number][]} */ ([[-44, 6], [-20, 8], [0, 8], [14, 7]]), stairs: /** @type {[number, number][]} */ ([[-40, 4], [12, 4]]) }); // the mud-flat ribbon below the walkway: reached by two stairs, walkable only at low tide (the spec's section 3.2)

// ---- the paths: [x1, z1, x2, z2] segments by width (metres); the boardwalk is the only path --------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.4, [[-52, 0, -37.7, 0]]), // the Landing's head and the walk up to G1's west edge (-36 - 3.4/2: the plank ends where the gap does)
  group(2.4, [[-34.3, 0, -6.3, 0]]), // the Long Walk's east stretch: from G1's east edge (-34.3) to G2's west edge (-4 - 4.6/2)
  group(2.4, [[-1.7, 0, 20, 0]]), // the Heron Bend's platform and the run east through the Fork to where the spur and the upper leg start (was cut at 12: a 3 m hole before the Fork)
  group(2.4, [[20, 0, 28, -4]]), // the Fork's upper loop's first leg: north-east toward G3
  group(2.4, [[32, -4, 48, -8]]), // G3's east edge out to the Stilt Hut
  group(2, [[16, 0, 16, 10], [16, 10, 30, 10], [30, 10, 30, -2]]), // the Fork's upper loop of planks: a loop back to the main line (open at all tides)
  group(1.6, [[20, 0, 34, 4], [34, 4, 44, 0]]), // the Fork's short low spur: only open when the tide is out (the spec's D)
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

// ---- the zones the spec names ----------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('landing', -52, 0, 8, 'The Landing'),
  Z('longwalk', -34, 0, 16, 'The Long Walk'),
  Z('heronbend', -16, 0, 8, 'The Heron Bend'),
  Z('fork', 16, 0, 10, 'The Fork'),
  Z('stilthut', 48, -8, 8, 'The Stilt Hut'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded scatters: root thickets (a natural wall west and north), mangrove roots, crab burrows on the mud flat --------------------------------------------------------------------------------
const ROOTS = freeze([0x6a5a4a, 0x7a6a52, 0x5f5244]);
/** Where a scatter may stand: inside the bounds, clear of the paths, the water and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = MANGROVEBOARDWALK_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (inWater(x, z)) return false;
  if (Math.hypot(x - MANGROVEBOARDWALK_SPAWN.x, z - MANGROVEBOARDWALK_SPAWN.z) < 4) return false;
  return true;
}
function scatter(/** @type {number} */ seed, /** @type {number} */ count, /** @type {(i: number) => [number, number]} */ spot) {
  const rnd = mulberry32(seed);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < count; i++) {
    const [bx, bz] = spot(i);
    const x = bx + (rnd() - 0.5) * 2, z = bz + (rnd() - 0.5) * 2;
    const s = 0.8 + rnd() * 0.8;
    if (!room(x, z, 0.4 * s)) continue;
    out.push(freeze({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: Math.round(s * 100) / 100, colour: ROOTS[Math.floor(rnd() * ROOTS.length)] }));
  }
  return out;
}
/** The root thickets: a natural wall of tall roots and leaf canopy on the west and north (the spec's section 3.3); the near roots stay under 2.2 m. */
export function thickets() {
  const west = (/** @type {number} */ i) => /** @type {[number, number]} */ ([-56 + (i % 3) * 3, -30 + Math.floor(i / 3) * 9]);
  const north = (/** @type {number} */ i) => /** @type {[number, number]} */ ([-40 + i * 11, -32]);
  return [...scatter(0x4d, 18, west), ...scatter(0x88, 9, north)];
}
/** The crab burrows on the mud flat: scenery that reacts, never targets (the spec's care rules). */
export function crabBurrows() {
  return scatter(0x31, 6, (i) => [-40 + i * 12, 7]);
}

// ---- everything solid: the thicket roots, the heron's post, the hut's stilts, the gap-edge posts ------------------------------------------------------------------------------------------------
export function mangroveColliders() {
  return [
    ...thickets().map((t) => ({ x: t.x, z: t.z, r: Math.round(0.4 * t.s * 100) / 100 })), // the thicket roots: solid, seen over
    { x: HERON_BEND.post.x, z: HERON_BEND.post.z, r: 0.3 }, // the heron's post: solid; the heron keeps about 2 m (a later slice)
    { x: STILT_HUT.lantern.x, z: STILT_HUT.lantern.z, r: 0.25 }, // the hut's lantern post: solid
    { x: LANDING.sign.x, z: LANDING.sign.z, r: 0.25 }, // the Landing's sign post: solid
    { x: HUT_HOUSE.x, z: HUT_HOUSE.z, r: HUT_HOUSE.r }, // the hut's walls: solid
    { x: LANDING.bench.x, z: LANDING.bench.z, r: 0.6 }, { x: HERON_BEND.bench.x, z: HERON_BEND.bench.z, r: 0.6 }, // the two benches: solid
  ];
}

// ---- the look: a fixed warm late afternoon deepening to dusk as the lanterns are lit (the spec cuts night) ---------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xe8a86a, horizon: 0xf0d8a8, // a fixed warm late afternoon: the light deepens to dusk as the lanterns are lit, not by the clock
  plank: 0xb89a6a, mud: 0x8a7a5a, sand: 0xd8c8a0,
  water: 0x9fb8a8, // the shallow sea and stream: belly-deep at most (the spec's care rules)
  root: 0x6a5a4a, lantern: 0xffd9a0, // the roots and the lanterns
});
export const MANGROVEBOARDWALK_POIS = freeze([
  [-52, 0], // the spawn: on the Landing's sand
  [-50, 2], // the Landing's sign: the arrival
  [-16, 0], // the Heron Bend: its platform
  [-16, -2], // 2 m west of the heron's post at (-14, -2), where she stands to watch it (the spec's "come to about 2 m"; the post itself is solid, so the point is not on it)
  [16, 0], // the Fork: where the walk splits
  [48, -8], // the Stilt Hut: the story's end
  [-36, 0], // G1's west edge: the first broken span
  [-4, 0], // G2's west edge: the wide span
  [30, -4], // G3's west edge: the longest chain
].map(([x, z]) => freeze({ x, z })));
