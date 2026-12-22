// =============================================================================
// TULIP POLDER: THE LIFE PLAN (slice 2 data). Where each creature stands or wanders, where each job or
// errand starts and ends, the ambient sound spots, and the count and timing numbers the spec gives: pure
// data and pure functions (no DOM, no THREE, no imports except the slice 1 plan file). The cast is Wiek
// (the mill's cat, the lead, named in the spec) plus the animals: the lambs and ewes of the meadow, the
// pair of storks, the duck pairs of the ditches. No people shown: the barge poles itself, the crates come
// and go. Every point is { x, z }, inside the bounds, off every collider, out of water, and on ground the
// cat can walk to (or within 2 m of an object's edge). Slice 2 has no story and no words, so none are
// invented here.
// =============================================================================

import { TULIPPOLDER_BOUNDS, TULIPPOLDER_SPAWN, DYKE, CANAL, BANK_STEPS, BARGE, FIELDS, DITCH_W, WATERS, LIFT_BRIDGE, WINCH_POST, NORTH_LANDING, QUAY, inWater, MILL, BARN, STORK_POLE, LOOKOUT, MEADOW, onPath, pathGap } from './tulippolderplan.js';

const freeze = Object.freeze;

// ---- the cast. Wiek the lead (the spec's section 5); the animals of the meadow, the pole and the ditches. ----
/** Wiek: the mill's cat, the lead. Starts at the mill door and paces the track in front of it. */
export const WIEK = freeze({
  spot: freeze({ x: -38, z: -12.6 }), // where she starts: the mill door, just outside the mound, on the farm track
  route: freeze([[{ x: -38, z: -12.6 }, { x: -34, z: -13 }, { x: -30, z: -13.4 }, { x: -26, z: -13.2 }]]), // her pace: along the farm track in front of the mill
  home: freeze({ x: -38, z: -18 }), // the mill itself: where she goes at the end of the walk (the mill's door, on the track)
});
/** The lambs and ewes: at most 8, in the meadow and on the dyke's east slope (the spec's budget). */
export const LAMBS = freeze([
  freeze({ spot: freeze({ x: -44, z: 30 }), route: freeze([[{ x: -44, z: 30 }, { x: -40, z: 33 }, { x: -36, z: 30 }, { x: -40, z: 27 }, { x: -44, z: 30 }]]) }), // the first lamb: racing circles in the meadow
  freeze({ spot: freeze({ x: -38, z: 38 }), route: freeze([[{ x: -38, z: 38 }, { x: -34, z: 41 }, { x: -30, z: 38 }, { x: -34, z: 35 }, { x: -38, z: 38 }]]) }), // the second: a racing circle of its own
  freeze({ spot: freeze({ x: -30, z: 30 }), route: freeze([[{ x: -30, z: 30 }, { x: -26, z: 33 }, { x: -22, z: 30 }]]) }), // the third: a short dart east
  freeze({ spot: freeze({ x: -22, z: 40 }), route: freeze([[{ x: -22, z: 40 }, { x: -18, z: 43 }, { x: -14, z: 40 }]]) }), // the fourth: the meadow's east corner
  freeze({ spot: freeze({ x: -46, z: 22 }), route: freeze([[{ x: -46, z: 22 }, { x: -49, z: 19 }]]) }), // the fifth: on the dyke's east slope, by the ramp foot
  freeze({ spot: freeze({ x: -16, z: 26 }), route: freeze([[{ x: -16, z: 26 }, { x: -13, z: 28 }]]) }), // the sixth: the meadow's north-east edge
]);
/** The two ewes: calm, never racing, at the meadow's quiet edge. */
export const EWES = freeze([
  freeze({ spot: freeze({ x: -18, z: 44 }), route: freeze([[{ x: -18, z: 44 }, { x: -15, z: 45 }]]) }), // the first ewe: grazing at the north edge
  freeze({ spot: freeze({ x: -40, z: 24 }), route: freeze([[{ x: -40, z: 24 }, { x: -37, z: 25 }]]) }), // the second ewe: grazing near the dyke foot
]);
/** The pair of storks: unnamed. They circle the turning mill, then land on the pole's nest at 7 m. */
export const STORKS = freeze([
  freeze({ spot: freeze({ x: 30, z: 22 }), route: freeze([[{ x: 30, z: 22 }, { x: 26, z: 16 }, { x: 20, z: 12 }, { x: 14, z: 6 }]]) }), // the first stork: its circling line, from the field edge toward the mill
  freeze({ spot: freeze({ x: 32, z: 24 }), route: freeze([[{ x: 32, z: 24 }, { x: 28, z: 18 }, { x: 22, z: 14 }, { x: 16, z: 8 }]]) }), // the second stork: a couple of metres behind the first
]);
/** The nest on the pole: where the storks land after circling the mill (a metre south of the post). */
export const STORK_NEST = freeze({ x: 34, z: 25 });
/** The duck pairs: one pair per field ditch, on the bank beside it (the brief keeps every point out of the water). */
export const DUCK_PAIRS = freeze([
  freeze({ spot: freeze({ x: -12, z: -46.6 }), route: freeze([[{ x: -12, z: -46.6 }, { x: -8, z: -46.6 }]]) }), // the F1 pair: its north ditch's north bank
  freeze({ spot: freeze({ x: 20, z: -46.6 }), route: freeze([[{ x: 20, z: -46.6 }, { x: 24, z: -46.6 }]]) }), // the F2 pair: its north ditch's north bank
  freeze({ spot: freeze({ x: -12, z: -8.6 }), route: freeze([[{ x: -12, z: -8.6 }, { x: -8, z: -8.6 }]]) }), // the F3 pair: its north ditch's north bank
  freeze({ spot: freeze({ x: 20, z: -8.6 }), route: freeze([[{ x: 20, z: -8.6 }, { x: 24, z: -8.6 }]]) }), // the F4 pair: its north ditch's north bank
]);

// ---- the jobs: where each job or errand starts and ends (the spec's section 6; no words, no story) ----
/** J1 "Bridge up!": ride the bulb barge from the barn quay; hop off at the bridge and press the winch; arrive at the north landing. */
export const JOB_BRIDGE_UP = freeze({
  start: freeze({ x: 10, z: 36 }), // the barn quay: where the ride begins (the quay's deck, on the bank path)
  board: freeze({ x: 9.2, z: 35.4 }), // the barge's board spot: a step off the quay onto the boat
  winch: freeze({ x: 4, z: -12.5 }), // the winch post on the west bank: hop off, press, hop back on (the post's spot)
  end: freeze({ x: 8, z: -45 }), // the north landing's jetty: the crates come and go here
  holdSeconds: 25, // alone, the bridge stays up for 25 s (est.) while the other rides through (the spec's J1)
});
/** J2 "Shadow hop": stand in a marked row of the field east of the mill while the sails turn; hop as each shadow band sweeps past. */
export const JOB_SHADOW_HOP = freeze({
  row: freeze([freeze({ x: -30, z: -22 }), freeze({ x: -28, z: -22 }), freeze({ x: -26, z: -22 })]), // the marked row: three spots in the field east of the mill (F1's south edge)
  bandSeconds: 2, // each sail's shadow band sweeps past about every 2 s (est.) (the spec's J2)
  hopsToWin: 5, // five in a row and Wiek's flag waves (done): a miss costs nothing and the count starts again (the spec's J2)
});
/** J3 "Ditch leaps" (optional, cut first per D5): a marked line of five narrow ditches from the dyke to the stork pole. */
export const JOB_DITCH_LEAPS = freeze({
  line: freeze([freeze({ x: -48, z: 10 }), freeze({ x: -44, z: 14 }), freeze({ x: -38, z: 18 }), freeze({ x: -30, z: 21 }), freeze({ x: -24, z: 24 })]), // the five marked ditches, from the dyke foot toward the stork pole (est. line)
  count: 5, // five narrow ditches (1.8-2.2 m, est.), leap each; a short leap wades out, never a fall (the spec's J3)
});
/** The marked row of J2 is the field east of the mill: F1, south of the farm track, where the sails' shadows fall. */
export const SHADOW_FIELD = freeze({ id: 'F1', minX: -25, maxX: 2, minZ: -46, maxZ: -22 });

// ---- the ambient sound spots: the water, the mill, the meadow, the barn ----
/** Where the ambient sounds live: the barge's mooring, the duck ditches, the mill's gallery, the lambs' meadow, the quay. */
export const SOUND_SPOTS = freeze([
  freeze({ x: 9.6, z: 10, kind: 'barge' }), // the bank path beside the moored barge: its creaks and poles carry to the bank
  freeze({ x: -8, z: -46.6, kind: 'ducks' }), // the F1 north ditch's bank: duck calls
  freeze({ x: -55, z: 5, kind: 'lookout' }), // the dyke-top lookout: wind over the water
  freeze({ x: -30, z: 30, kind: 'lambs' }), // the meadow: lamb bleats
  freeze({ x: 17.8, z: 36, kind: 'quay' }), // the barn's door: the quay's working sounds
]);

// ---- the count and timing numbers the spec gives ----
/** The life budget: Wiek about 450 tris; lambs and ewes 8 at most; 2 storks; duck pairs from src/critters.js. */
export const LIFE_COUNTS = freeze({
  wiekTris: 450, // Wiek: about 450 triangles (the spec's budget, section 7)
  lambEweMax: 8, // lambs and ewes: 8 at most, from the goat rig with a woolly look (the spec's budget)
  storks: 2, // the storks: a pair, about 250 triangles each (the spec's budget)
  lifeTris: 7500, // wild animals pass (2026-12-22): +2,442 triangles of kit hares and an otter, one draw: 5,000 to 7,500; before: 5,000; life: 4,000 triangles and 6-10 meshes in the spec; raised to 5,000 (1.25 times) by the birds and insects pass: the lapwings, a butterfly and the storks redrawn
  lifeMeshes: 12, // the life mesh ceiling (the spec's budget, "6-10 meshes", plus the first-view pass's two verge draws, 2026-12-22)
});
/** The dyke and canal facts the life plan leans on: the two ramps and the bank steps. */
export const POLDER_FACTS = freeze({
  rampZs: freeze([-30, 35]), // the dyke's two ramps, at z -30 (north) and z 35 (south)
  stepEvery: 10, // the east bank's shallow steps out, every 10 m
});
