// =============================================================================
// TUMBLEFORD: THE LIFE PLAN (slice 2: the living town). Where the old pony Chaparral
// waits at the corral gate, where the herd's ambient crossing walks down Main Street,
// where the six prairie dogs pop up, where the jackrabbit crosses, where the hawk circles
// the Lookout, the rest spots, and the ambient sound spots, plus the count and timing
// numbers the spec gives. PURE DATA and pure functions only: no THREE, no clock, no DOM,
// no Math.random; it imports the slice 1 plan file (src/world/westernplan.js) and reads
// its bounds, colliders and paths, and never copies their numbers. North is -z, east is
// +x, metres. The respect rules are binding (spec sections 0, 2 and 6.4): the herd is a
// slow line that ignores a calm cat, never pushes and has no colliders; no sheriff, no
// calico, no sidekick bird, no armadillo, no gun, no jail, no branding; the animals are
// scenery with head turns, never hunted, never chased. Slice 2 has no story words, so
// there are none here.
//
//   z 0    ======= MAIN STREET ======= (the herd's ambient crossing, a slow line along it)
//   z 16..30  THE CORRAL: the pony waits at its south gate (0,16)
//   z -18   THE LOOKOUT: the hawk circles it; the windmill turns
//   z -33   the south plain: the jackrabbit crosses
// =============================================================================

import {
  CORRAL, BUILDINGS, WINDMILL, TROUGH, RAILSIDING,
} from './westernplan.js';

const freeze = Object.freeze;

// ---- The pony: the old friendly pony Chaparral waits at the corral's south gate, on the corral path, where she boards and where the ride's hop-off points sit beside the trail (spec sections 6.1 and 9) ----
/** The pony's waiting spot: at the corral's south gate, on the corral path, where she waits for the cat to board. { x, z } metres. */
export const PONY_SPOT = freeze({ x: 0, z: 16 });

// ---- The herd's ambient crossing: the herd is 8 to 12 cattle that walk down Main Street once a walk as a slow line along the street's far side, ignoring a calm cat, never pushing, no colliders (spec sections 6.4 and 14); these are the crossing's marks along the street, all on the street's dry ground ----
/** The herd crossing's marks: points along Main Street the herd's slow line follows once a walk, on the street's ground. { x, z } metres. */
export const HERD_CROSSING = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -24, z: 2 }, // the west end of the street, the line begins
  { x: -12, z: 2 }, // along the street's far side
  { x: 0, z: 2 }, // the middle, past the corral path's mouth
  { x: 12, z: 2 }, // toward the east end
  { x: 24, z: 2 }, // the east end, the line ends
]));

// ---- The prairie dogs: six pop up from burrows on the open ground and retreat when she nears, never hunted (spec section 6.4); these are their burrow mouths, all on dry open ground off the paths ----
/** The prairie dogs' burrow mouths: six dry open-ground spots where the dogs pop up and retreat. { x, z } metres. */
export const PRAIRIE_DOG_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 32, z: 16 }, // the Tumbleweed Flats, north-east
  { x: 36, z: 6 }, // the Flats, east of the street
  { x: 30, z: -10 }, // the east plain, below the Flats
  { x: 38, z: -16 }, // the far east plain
  { x: -30, z: 28 }, // the west ground, near the Depot
  { x: 6, z: -30 }, // the south plain, west of the arroyo
]));

// ---- The jackrabbit: one crossing of the south plain, a slow line two marks long; scenery with head turns, no prey, no chasing, no harm (spec section 6.4) ----
/** The jackrabbit's crossing: two marks on the south plain it crosses between, dry open ground. { x, z } metres. */
export const JACKRABBIT_CROSSING = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 22, z: -32 }, // the east mark of the crossing
  { x: -8, z: -32 }, // the west mark, across the south plain
]));

// ---- The hawk: one circling the Windmill Lookout, a ring of marks round it; the ground under each is dry and reachable, so a child can stand under it (spec section 6.4) ----
/** The hawk's circling marks: points around the Lookout its circle passes over, dry ground under each. { x, z } metres. */
export const HAWK_CIRCLE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 26, z: -18 }, // the Lookout's east side
  { x: 20, z: -12 }, // the Lookout's north side
  { x: 14, z: -18 }, // the Lookout's west side
  { x: 20, z: -24 }, // the Lookout's south side
]));

// ---- The rests: the Milk Bar's stools and counter on the boardwalk, the General Store's porch, the stable rail by the corral, and the Depot's platform bench (spec section 6.4: the rests, existing kit) ----
/** The rest spots: the Milk Bar's boardwalk stools, the Store's porch, the stable rail and the Depot platform, all dry and reachable. { x, z } metres. */
export const REST_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -1, z: -4.5 }, // the Milk Bar's stools, on the boardwalk by its door
  { x: -19, z: -4.5 }, // the General Store's porch, on the boardwalk
  { x: 6, z: 24.5 }, // the stable rail, by the corral
  { x: -33, z: 22 }, // the Depot's platform bench
]));

// ---- The ambient sound spots: the windmill's turn at the Lookout, the corral's quiet, the cactus garden's still air, and the Depot platform (spec section 6.4: sounds with existing helpers; the wind is the one system) ----
/** The ambient sound spots: the Lookout (the windmill), the corral, the cactus garden and the Depot, all dry and reachable. { id, x, z } metres. */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'lookout-windmill', x: 20, z: -16 }, // the windmill's slow turn at the Lookout
  { id: 'corral-quiet', x: 0, z: 12 }, // the corral's quiet, by its path
  { id: 'garden-still', x: 34, z: -2 }, // the cactus garden's still air
  { id: 'depot-platform', x: -33, z: 22 }, // the Depot platform's low murmur
]));

// ---- The life counts: the spec's slice 2 numbers: the pony plus two more (3 ponies at most), the herd 8 to 12 cattle, six prairie dogs, one jackrabbit, one hawk, and the tumbleweeds (8 in view, pooled, no collider) (spec sections 6.1, 6.2 and 6.4) ----
/** The life counts: ponies 3, herdCattle 10, prairieDogs 6, jackrabbits 1, hawks 1, tumbleweedsInView 8. */
export const LIFE_COUNTS = freeze({
  ponies: 3,
  herdCattle: 10,
  prairieDogs: 6,
  jackrabbits: 1,
  hawks: 1,
  tumbleweedsInView: 8,
});

// ---- The life timing: the spec gives the pony's trot speed band (1.6 to 4.5 m/s, est.), the Long Trail's length (about 150 m), the herd's keep-distance from the cat (1.5 m) and the ride's longest time (under 60 s at the slowest speed) (spec sections 6.1 and 6.4) ----
/** The life timing: the pony's trot band (m/s), the Long Trail's length (m), the herd's keep-distance from the cat (m), the ride's longest time (s). */
export const LIFE_TIMING = freeze({
  ponyVMin: 1.6,
  ponyVMax: 4.5,
  longTrailM: 150,
  herdKeepFromCatM: 1.5,
  rideMaxS: 60,
});
