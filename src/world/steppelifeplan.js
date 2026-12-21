// =============================================================================
// THE STEPPE: THE LIFE PLAN (slice 2: the living place). Where the herd walks, where it
// drinks, where the cranes cross, and the ambient sound spots, plus the count and timing
// numbers the spec gives. PURE DATA and pure functions only: no THREE, no clock, no DOM, no
// Math.random; it imports the slice 1 plan file and reads its bounds, water and paths, and
// never copies their numbers. North is -z, east is +x, metres. The herd is a leader plus
// followers on one seeded route (the same route whether or not you see it); the near animals
// drink at the bend's bank; the cranes cross the sky; the dust, the smoke and the cloth in
// the wind are the sky layers the spec names. Care rules are binding (spec section 11): the
// herd ignores a calm cat and never runs from one, no hunting, no harm, nothing real is
// named, and the cairn is seen with respect, not played with. Slice 2 has no story and no
// words, so there are none here.
//
//   x 0                                                             x 400 (east)
//   z 190   CAMP (70,190): the smoke and the lit tent, the arrival   HOLLOW B (250,190)
//   z 112         BEND (190,112): the herd drinks at the bend's bank,
//                 a ~51 m loop on the dry bank around the bend
//   z 58              RISE (330,58): the cairn's side, a view
// =============================================================================

import {
  STEPPE_BOUNDS, STEPPE_SPAWN, RIVER, FORD, TENTS, RACK,
  HOLLOW_A, TREE_A, HOLLOW_B, TREE_B, FLAT_STONE, RISE, CAIRN,
} from './steppeplan.js';

const freeze = Object.freeze;

// ---- The herd's route: one seeded loop on the dry bank around the river bend, where the herd grazes and drinks (spec section 5, slice 2). The route is a leader plus followers on a fixed closed loop of points; it stays on the bank and never enters the river's band. The herd walks it slowly, ignores a calm cat and is never chased (spec section 11). { x, z } metres. ----
/** The herd's grazing loop: a closed route of points on the dry bank around the bend (about 51 m round), outside the river band and every collider, reachable on foot. { x, z } metres. */
export const HERD_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 188, z: 114 }, // the bend's bank, where the herd track ends and the horses look up
  { x: 180, z: 108 }, // north of the bend, on the open bank
  { x: 176, z: 116 }, // the loop's west arc, clear of the river
  { x: 180, z: 124 }, // the south-west arc
  { x: 188, z: 126 }, // the south bank, still dry
  { x: 192, z: 118 }, // the loop's east arc, back toward the bend
]));

// ---- The drink spots: the bank points round the bend where the near animals drink at sundown, just outside the water's edge and every collider (spec section 5, slice 2). The herd never enters deep water (spec section 9, slice 2). { x, z } metres. ----
/** The drink spots: points on the dry bank at the bend, by the water's edge, where the herd comes to drink. { x, z } metres. */
export const DRINK_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 188, z: 116 }, // the near bank, at the bend's drinking edge
  { x: 182, z: 120 }, // the south bank, on the herd track's edge
  { x: 178, z: 118 }, // the west bank, a step off the water
]));

// ---- The cranes: three cranes cross the sky toward far hollow B (spec section 5, stage 2, and section 3.2). Their sky path is a line of points across the plain; the ground under each point is dry and reachable, so a child can stand under them. The cranes are watched, never hunted (spec section 11). { x, z } metres, the point under each crane. ----
/** The cranes' crossing: a line of sky points across the plain toward far hollow B; the ground point under each crane, dry and reachable. { x, z } metres. */
export const CRANE_LINE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 160, z: 150 }, // the cranes rise over the middle plain
  { x: 200, z: 140 }, // they cross toward the north-east
  { x: 240, z: 150 }, // they settle their line above far hollow B
]));

// ---- The ambient sound spots: where the world's calm sounds come from: the herd at the bend, the two hollows' springs, the rise's wind, and the camp's smoke and lit tent. Calm and low; nothing can startle (spec section 3.2, section 11). { id, x, z } metres. ----
/** The ambient sound spots: the bend (the herd), hollow A's spring, hollow B's spring, the rise (the wind), and the camp (the smoke and the lit tent). { id, x, z } metres. */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'bend-herd', x: 190, z: 114 }, // the herd at the bend: hooves and a low breath
  { id: 'hollow-a-spring', x: 120, z: 42 }, // far hollow A's spring, by the lone tree
  { id: 'hollow-b-spring', x: 250, z: 188 }, // far hollow B's spring, by the flat stone
  { id: 'rise-wind', x: 330, z: 60 }, // the wind over the broad rise, by the cairn
  { id: 'camp-smoke', x: 70, z: 192 }, // the camp: the smoke and the lit tent at dusk
]));

// ---- The life counts: the spec's slice 2 numbers: twelve near animals (the horses) at the bend, sixty mid silhouettes, the far herd is one pooled draw, three cranes cross the sky, and the herd drinks at three bank spots. The near count is a ceiling, never a puzzle to get right (spec section 3.1, section 6, section 9). ----
/** The life counts: near herd 12, mid silhouettes 60, far herd pooled draws 1, cranes 3, drink spots 3. */
export const LIFE_COUNTS = freeze({
  nearHerd: 12,
  midHerd: 60,
  farHerdDraws: 1,
  cranes: 3,
  drinkSpots: DRINK_SPOTS.length,
});

// ---- The life timing: the spec gives the herd's LOD bands and the ford's width but no per-creature clock for slice 2 (no story times out). The arrival circle is 6 m (spec section 4.1); the herd keeps 1.5 m from the cat's path and never runs from one (spec section 5, section 11). These are the numbers the spec states, not invented ones. ----
/** The life timing: the arrival circle 6 m, the herd's keep-distance from the cat 1.5 m, the herd's route length about 51 m, the ford's width along the bank. Metres. */
export const LIFE_TIMING = freeze({
  arrivalCircleM: 6,
  herdKeepFromCatM: 1.5,
  herdRouteM: 51,
  fordAcrossM: FORD.across,
});
