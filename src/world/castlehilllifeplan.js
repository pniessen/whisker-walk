// Castle Hill — slice 2 LIFE plan: where each creature stands or wanders, and every errand's start and end.
// PURE DATA. Imports only the slice 1 plan file (src/world/castlehillplan.js); never copies its numbers.
// North is -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random.
// ASCII map (N up). The dry ditch, drawbridge, arch and courtyard are inside the hill top:
//
//   N ---------------------------------------------------- S
//   |  Bell NW (-20,-28) .. broken corner NE (20,-28)     |
//   |  . . . . .  curtain-wall ring (walk 2 m) . . . . .  |
//   |  W side                              E side          |
//   |   (-20)   courtyard: well(4,-10)  apple(-9,-6)      |
//   |            leaf piles  +  gatehouse arch (0,3)      |
//   |  wall stair (-12..-3, z 1)   Gate nook (-20,2)      |
//   |  dry ditch z 8..11 (no water)   drawbridge (0,9.5)  |
//   |  winding path up the meadow: spawn (0,36) bench(-7,24)
//   S ---------------------------------------------------- S
//
// Cultural care (spec sections 0 and 7 are binding): nothing warlike or spooky; no weapons,
// soldiers, armour, banners of war, cannons, dungeons, cellars, bars, ghosts, sieges or
// raven-omens; the castle reads as a garden ruin; no real people or family names, no real
// writing, no real place names. The jackdaws are never caught or harmed (spec section 5).
// The "Supper Bell" story (spec section 6) is slice 3's, not this file's: no story, words or
// beats here.
import {
  CASTLEHILL_BOUNDS, CASTLEHILL_SPAWN, HILL, DITCH, DRAWBRIDGE, GATEHOUSE, COURTYARD,
  WELL, APPLE_TREE, WALL, WALL_STAIR, NOOK_GATE, NOOK_LOOKOUT, BROKEN_CORNER, CRUMBLED_GAP,
  BELL_TOWER, BENCH, PATHS, pathGap, onPath, inWater, castleHillColliders, CASTLEHILL_POIS,
} from './castlehillplan.js';
const freeze = Object.freeze;
// ---- Merlon, the lead: an old grey cat, white bib, one folded ear; naps on the warm well lid and walks a little ahead (spec section 5) ----
/** Where Merlon is: a spot plus a short route. { x, z } metres. */
export const MERLON = freeze({
  spot: freeze({ x: WELL.x, z: WELL.z - WELL.r - 0.7 }), // on the courtyard beside the well: the warm lid a step off
  route: freeze([ // a short walk about the well and the courtyard's edge
    freeze({ x: WELL.x - 2.4, z: WELL.z - 1.2 }),
    freeze({ x: WELL.x - 0.8, z: WELL.z - 2.6 }),
    freeze({ x: WELL.x + 1.0, z: WELL.z - 2.4 }),
  ]),
});
// ---- Two strays: a ginger one in the apple tree's shade and a black-and-white one on the Gate nook; both greet, neither needs rescuing (spec section 5) ----
/** The ginger stray: in the apple tree's shade. { x, z } metres. */
export const STRAY_GINGER = freeze({ x: APPLE_TREE.x + 1.9, z: APPLE_TREE.z + 1.4 });
/** The black-and-white stray: on the Gate nook floor. { x, z } metres. */
export const STRAY_BW = freeze({ x: NOOK_GATE.x + 0.6, z: NOOK_GATE.z + 0.6 });
// ---- Jackdaws, 6: hop on the walls, carry twigs to the broken corner, flap up if pounced near and settle again; never caught or harmed (spec section 5) ----
/** Each jackdaw: a spot on the wall walk plus a short hop route. { x, z } metres. */
export const JACKDAWS = freeze([
  freeze({ spot: freeze({ x: -20, z: -14 }), route: freeze([freeze({ x: -19.4, z: -13 }), freeze({ x: -19.4, z: -15 } )]) }), // west wall, mid
  freeze({ spot: freeze({ x: -12, z: -28 }), route: freeze([freeze({ x: -11.4, z: -27.4 }), freeze({ x: -11.4, z: -28.6 } )]) }), // north wall, west of the gap
  freeze({ spot: freeze({ x: 0, z: -28.5 }), route: freeze([freeze({ x: 0.6, z: -27.9 }), freeze({ x: 0.6, z: -29.1 } )]) }), // north wall, by the crumbled gap
  freeze({ spot: freeze({ x: 6, z: -28 }), route: freeze([freeze({ x: 6.6, z: -27.4 }), freeze({ x: 6.6, z: -28.6 } )]) }), // north wall, east of the gap
  freeze({ spot: freeze({ x: 20, z: -20 }), route: freeze([freeze({ x: 19.4, z: -19.4 }), freeze({ x: 19.4, z: -20.6 } )]) }), // east wall, north
  freeze({ spot: freeze({ x: 20, z: 0 }), route: freeze([freeze({ x: 19.4, z: 0.6 }), freeze({ x: 19.4, z: -0.6 } )]) }), // east wall, by the Lookout nook
]);
/** The shared twig-carry path: from the east wall down to the broken corner, the jackdaws' stump. { x, z } metres. */
export const TWIG_CARRY = freeze([
  freeze({ x: 20, z: -22 }),
  freeze({ x: 20, z: -25 }),
  freeze({ x: 20, z: -28 }), // the broken corner: jackdaws' nests and wallflowers
]);
// ---- Swallows, 4: loops over the courtyard and under the arch; mud nests under the stair (spec section 5) ----
/** Each swallow: a spot over the courtyard plus a short loop. { x, z } metres. */
export const SWALLOWS = freeze([
  freeze({ spot: freeze({ x: 0, z: -10 }), route: freeze([freeze({ x: 2, z: -12 }), freeze({ x: -2, z: -12 }), freeze({ x: -2, z: -8 })]) }), // over the courtyard, by the well
  freeze({ spot: freeze({ x: -8, z: -14 }), route: freeze([freeze({ x: -6, z: -16 }), freeze({ x: -10, z: -16 }), freeze({ x: -10, z: -12 })]) }), // over the courtyard, west
  freeze({ spot: freeze({ x: 8, z: -18 }), route: freeze([freeze({ x: 10, z: -20 }), freeze({ x: 6, z: -20 }), freeze({ x: 6, z: -16 })]) }), // over the courtyard, east
  freeze({ spot: freeze({ x: 0, z: -2 }), route: freeze([freeze({ x: 0, z: 3 }), freeze({ x: 2, z: 1 }), freeze({ x: -2, z: 1 })]) }), // dips under the gatehouse arch
]);
// ---- One gardener: sweeps leaves into piles in the courtyard; the piles are soft to hop into and puff; she or he waves at the bell (spec section 5). The second gardener is cut first and is not included. ----
/** The gardener: a spot in the courtyard plus a short sweeping route between the leaf piles. { x, z } metres. */
export const GARDENER = freeze({
  spot: freeze({ x: -2, z: -14 }), // in the courtyard, mid
  route: freeze([ // the sweep about the leaf piles
    freeze({ x: -6, z: -16 }),
    freeze({ x: -2, z: -18 }),
    freeze({ x: 2, z: -16 }),
  ]),
});
/** The leaf piles the gardener sweeps into, in the courtyard. { x, z } metres. */
export const LEAF_PILES = freeze([
  freeze({ x: -6, z: -16 }),
  freeze({ x: -2, z: -18 }),
  freeze({ x: 2, z: -16 }),
]);
// ---- Butterflies and bees at a distance, over the wallflowers (spec section 5) ----
/** Distant critter spots over the wallflower banks by the broken corner and the gate. { x, z } metres. */
export const CRITTERS = freeze([
  freeze({ x: 18, z: -26 }), // over the wallflowers at the broken corner
  freeze({ x: 22, z: -28 }), // over the wallflowers, east of the stump
  freeze({ x: -2, z: 4 }), // over the wallflowers by the gate
]);
// ---- Counts the spec's life section names (spec section 5); the second gardener is cut first and is not counted ----
export const LIFE_COUNTS = freeze({ merlon: 1, strays: 2, jackdaws: 6, swallows: 4, gardeners: 1 });
