// Alpine Village — slice 2 LIFE plan: where each creature and person stands or wanders, and the ambient sound spots.
// PURE DATA. Imports only the slice 1 plan file (src/world/alpinevillageplan.js); never copies its numbers.
// North is -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random.
// ASCII map (N up). The village is in the south-centre, the meadows are far off:
//
//   N ---------------------------------------------- S
//   |  rock wall + peaks backdrop (z -40.5)          |
//   |  mid meadow (-4,-30)      east meadow (36,-14) |
//   |        hay hut (6,-30)            hay hut (30,8)
//   |  west meadow (-38,-4)   hay hut (-24,-18)      |
//   |  cable car: valley (-24,18) .. top (26,-32)    |
//   |  village: chalets, dairy (-12,20), fountain (0,24)
//   |  home pasture (-20..-6, z 24..32) gate at x -12
//   S ---------------------------------------------- S
//
// Cultural care (spec sections 1, 2 and 8 are binding): no real Swiss or Alpine cultural or
// religious items; no yodelling loop, no flag, no money, no named real place, no costume
// stereotypes beyond a cheesemaker's apron and cap. No animal is hurt, scared or chased: the
// animals follow by choice. The three-step "bells of the village" story (spec section 7) is
// slice 3's, not this file's: no story, words or beats here.
import {
  ALPINEVILLAGE_BOUNDS, ALPINEVILLAGE_SPAWN, SLOPE, ROCK_WALL, VILLAGE, CHALETS, FOUNTAIN,
  DAIRY, PASTURE, HAY_HUTS, WEST_MEADOW, MID_MEADOW, EAST_MEADOW, VALLEY_STATION, TOP_STATION,
  VIEW_HUT, WIRE, PATHS, pathGap, onPath, inWater, alpineVillageColliders, pastureFencePosts,
  ALPINEVILLAGE_POIS,
} from './alpinevillageplan.js';
const freeze = Object.freeze;
// ---- Herd: three cows and two goats, one shared geometry per species with a look table; bells a small extra mesh at the neck (spec section 5). The two brown-and-white cows and the tan cow are the story's Bruna and the others; the goats are the other two. ----
/** The herd: one spot plus a short wander route, in and about the home pasture. { x, z } metres. */
export const HERD = freeze([
  /** A brown-and-white cow, in the pasture's open ground. { x, z } metres. */
  freeze({ spot: freeze({ x: PASTURE.minX + 3, z: PASTURE.minZ + 3 }), route: freeze([freeze({ x: PASTURE.minX + 5, z: PASTURE.minZ + 5 }), freeze({ x: PASTURE.minX + 4, z: PASTURE.minZ + 2 })]) }),
  /** A brown-and-white cow, by the pasture's south run. { x, z } metres. */
  freeze({ spot: freeze({ x: PASTURE.minX + 6, z: PASTURE.maxZ - 3 }), route: freeze([freeze({ x: PASTURE.minX + 8, z: PASTURE.maxZ - 4 }), freeze({ x: PASTURE.minX + 7, z: PASTURE.maxZ - 2 })]) }),
  /** A tan cow, near the pasture's gate. { x, z } metres. */
  freeze({ spot: freeze({ x: PASTURE.gate.at + 2, z: PASTURE.minZ + 5 }), route: freeze([freeze({ x: PASTURE.gate.at + 4, z: PASTURE.minZ + 6 }), freeze({ x: PASTURE.gate.at + 3, z: PASTURE.minZ + 4 })]) }),
  /** A goat, in the pasture's north-east corner. { x, z } metres. */
  freeze({ spot: freeze({ x: PASTURE.maxX - 3, z: PASTURE.minZ + 4 }), route: freeze([freeze({ x: PASTURE.maxX - 4, z: PASTURE.minZ + 6 }), freeze({ x: PASTURE.maxX - 5, z: PASTURE.minZ + 5 })]) }),
  /** A goat, by the pasture's west fence. { x, z } metres. */
  freeze({ spot: freeze({ x: PASTURE.minX + 2, z: PASTURE.maxZ - 4 }), route: freeze([freeze({ x: PASTURE.minX + 3, z: PASTURE.maxZ - 5 }), freeze({ x: PASTURE.minX + 4, z: PASTURE.maxZ - 6 })]) }),
]);
// ---- Birds: a few swallows and a distant eagle on a wide, high circle; a marmot sitting up near the north wall (never within 3 m of a path), never "chased" (spec section 5) ----
/** Each swallow: a spot over the village plus a short loop. { x, z } metres. */
export const SWALLOWS = freeze([
  freeze({ spot: freeze({ x: 0, z: 24 }), route: freeze([freeze({ x: 2, z: 22 }), freeze({ x: -2, z: 22 }), freeze({ x: -2, z: 26 })]) }), // over the fountain
  freeze({ spot: freeze({ x: -12, z: 20 }), route: freeze([freeze({ x: -10, z: 18 }), freeze({ x: -14, z: 18 }), freeze({ x: -14, z: 22 })]) }), // over the dairy
  freeze({ spot: freeze({ x: 0, z: 28 }), route: freeze([freeze({ x: 2, z: 26 }), freeze({ x: -2, z: 26 }), freeze({ x: -2, z: 30 })]) }), // over the village crossing
]);
/** The eagle: a spot on a wide, high circle, far above the slope. { x, z } metres. */
export const EAGLE = freeze({ x: 0, z: -10 }); // the centre of a wide high circle over the whole village
/** The marmot: sits up near the north rock wall, never within 3 m of a path, never chased. { x, z } metres. */
export const MARMOT = freeze({ x: 10, z: -38 });
// ---- The nature kit's proof (src/world/natureanimals.js, natureanimalhome.js): the marmot and its mate at their burrow under the north wall, and a mountain hare on the mid meadow. LIFE_COUNTS stays the spec's own count. ----
/** The marmots' burrow: its heap against the wall, its mouth facing south (yaw 0) over the slope. { x, z, yaw }. */
export const MARMOT_BURROW = freeze({ x: MARMOT.x, z: MARMOT.z - 0.9, yaw: 0 });
/** The two marmots' home spots, either side of the burrow's mouth (they wander about 2 m from them), and `den`, the spot at the mouth they go to when she comes near. { x, z, yaw, den: [x, z] }. */
export const MARMOTS = freeze([freeze({ x: MARMOT.x - 0.7, z: MARMOT.z + 0.45, yaw: 0.5, den: freeze([MARMOT.x - 0.32, MARMOT.z - 0.02]) }), freeze({ x: MARMOT.x + 0.85, z: MARMOT.z + 0.75, yaw: -0.4, den: freeze([MARMOT.x + 0.36, MARMOT.z + 0.02]) })]);
/** The mountain hare on the mid meadow's open grass, west of the path's end. { x, z, yaw }. */
export const HARE = freeze({ x: -8, z: -34, yaw: 0.8 });
// ---- The nature kit's proof (src/world/naturebirds.js, natureinsects.js): a small flock of alpine choughs on the east meadow, and butterflies over the wild flowers of the east and mid meadows. Not counted in LIFE_COUNTS (the story's creatures). ----
/** The choughs' places on the east meadow: x, z. They hop and walk about it, look up at her within 6 m, flutter off at 3 m and come back. */
export const CHOUGHS = freeze([freeze({ x: 31, z: -9 }), freeze({ x: 33, z: -10.5 }), freeze({ x: 30, z: -11.5 }), freeze({ x: 34.5, z: -8 }), freeze({ x: 32, z: -13 })]);
/** The butterflies' homes: three over the east meadow's flowers, three over the mid meadow's (each visits the four flowers nearest to it). x, z. */
export const BUTTERFLY_HOMES = freeze([freeze({ x: 30, z: -6 }), freeze({ x: 32, z: -5 }), freeze({ x: 27, z: -8 }), freeze({ x: -8, z: -19 }), freeze({ x: -10, z: -21 }), freeze({ x: -6, z: -17 })]);
// ---- Cheesemakers: two people, the villagers' pattern from the Market and Fair; one at the dairy turning a cheese, one at the fountain. They greet her; neither gives orders. (In Series-on mode the greeting is one of PLACE_WORDS entries.) ----
/** The cheesemaker at the dairy: a spot beside it plus a short turning-about route. { x, z } metres. */
export const CHEESEMAKER_DAIRY = freeze({
  spot: freeze({ x: DAIRY.x + DAIRY.w / 2 + 0.3, z: DAIRY.z + 2.6 }), // south of the dairy's door, turning a cheese
  route: freeze([ // a short turn about the spot
    freeze({ x: DAIRY.x + 0.8, z: DAIRY.z + 3.2 }),
    freeze({ x: DAIRY.x - 0.8, z: DAIRY.z + 3.2 }),
  ]),
});
/** The cheesemaker at the fountain: a spot beside the basin plus a short route. { x, z } metres. */
export const CHEESEMAKER_FOUNTAIN = freeze({
  spot: freeze({ x: FOUNTAIN.x + FOUNTAIN.r + 0.6, z: FOUNTAIN.z }), // beside the fountain's east rim
  route: freeze([ // a short turn about the spot
    freeze({ x: FOUNTAIN.x + FOUNTAIN.r + 1.2, z: FOUNTAIN.z - 0.8 }),
    freeze({ x: FOUNTAIN.x + FOUNTAIN.r + 1.2, z: FOUNTAIN.z + 0.8 }),
  ]),
});
// ---- Ambient sound: a soft wind, distant bells at random (so the world sounds alive even before she starts), a fountain trickle near the fountain (spec section 5) ----
/** The ambient sound spots: a fountain trickle and the meadow bell places. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: FOUNTAIN.x + FOUNTAIN.r + 0.5, z: FOUNTAIN.z }), // the fountain trickle, beside the basin
  freeze({ x: WEST_MEADOW.x, z: WEST_MEADOW.z }), // the west meadow: a soft wind, distant bells
  freeze({ x: MID_MEADOW.x, z: MID_MEADOW.z }), // the mid meadow: a soft wind, distant bells
  freeze({ x: EAST_MEADOW.x, z: EAST_MEADOW.z }), // the east meadow: a soft wind, distant bells
]);
// ---- Counts the spec's life section names (spec section 5); the story's three-step arc is slice 3, not counted here ----
export const LIFE_COUNTS = freeze({ cows: 3, goats: 2, swallows: 3, eagles: 1, marmots: 1, cheesemakers: 2 });
