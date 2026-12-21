// =============================================================================
// LONG SHADOW FLATS: THE LIFE PLAN (slice 2 data). What moves when nothing is
// happening, from the design spec s cast and s free life: Mosey the tortoise
// wanders by the juniper shade; Skitter the roadrunner darts along the road;
// Rusk the bighorn stands by the fin walk, two more on a far ledge (count
// only); three jackrabbits bound off on the flats; two ravens, one in each
// zone; a collared lizard basks by the potholes; a canyon wren sings among
// the fins; a kit fox stays far and shy and three far horses (counts only,
// no spots near any path or crust). Pure data: no THREE, no clock, no
// imports beyond the slice 1 plan. The respect rules are honored: animals
// only (no people), no coyote, no rock art, no real names; no animal is
// hunted, scared or fed; no point here comes within 0.5 m of the living
// crust or its cairn ring.
// =============================================================================

import { JUNIPER_SHADE, ROAD } from './redrockdesertplan.js';

const freeze = Object.freeze;

/** Mosey the tortoise: where she starts by the juniper shade, on the shade path s ground, a metre and a half clear of the tree. */
export const MOSEY_SPOT = freeze({ x: 18.5, z: 26.5 });

/** Mosey s short wandering route: a slow little loop around the shade, each point clear of the juniper and on walkable ground. */
export const MOSEY_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 18.5, z: 26.5 },
  { x: 20, z: 24.5 },
  { x: 22.5, z: 25.5 },
  { x: 21, z: 28.5 },
]));

/** Skitter the roadrunner s dart line: up and back along the road s worn path, a run line, not a wander. */
export const SKITTER_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 0, z: 30 },
  { x: 0, z: 24 },
  { x: 0, z: 18 },
  { x: 0, z: 12 },
]));

/** The three jackrabbits: where each starts its short bound on the open flats, well off every path end and collider. */
export const JACKRABBIT_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -18, z: 30 },
  { x: -28, z: 22 },
  { x: 12, z: 32 },
]));

/** The two ravens: one roost spot on the flats and one among the Stone Windows, each a look-at spot with no route. */
export const RAVEN_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'flats', x: -8, z: 28 },
  { id: 'windows', x: 4, z: -106 },
]));

/** The collared lizard: where it basks on the warm rock beside the potholes path, near the dishes. */
export const LIZARD_SPOT = freeze({ x: 33.5, z: -64.5 });

/** The canyon wren: where it sings at the west foot of the fins, near the slot mouths. */
export const WREN_SPOT = freeze({ x: -14, z: -66 });

/** Timing numbers the spec gives: after the story, the shower comes once a walk after about two minutes (est.); nothing else is timed in the life. */
export const TIMING = freeze({
  rainAfterMinS: 120, // the once-a-walk shower, after about this long (est.)
});

/** Counts for the life: how many of each creature the builders place. Rusk s two far-ledge bighorn, the kit fox (far and shy, never near a path) and the three far horses get no spots: counts only. */
export const LIFE_COUNTS = freeze({
  tortoises: 1, // Mosey
  roadrunners: 1, // Skitter
  bighorns: 3, // Rusk and two more on a far ledge
  jackrabbits: 3, // the jackrabbits
  ravens: 2, // one rig, both zones
  lizards: 1, // the collared lizard
  wrens: 1, // the canyon wren
  foxes: 1, // the kit fox, far and shy
  horses: 3, // three far horses, a look-at count
});
