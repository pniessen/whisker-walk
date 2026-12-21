// =============================================================================
// PIRATE COVE: slice 2 LIFE plan (pure data). Where the three gulls of the crew sit, where
// the crabs scuttle on the beach and in the tide pools, the ambient sound spots, the counts
// the spec's life section gives, and the cosmetic tide's rise and fall. PURE DATA; imports
// only the slice 1 plan file (src/world/piratecoveplan.js) and never copies its numbers. No
// THREE, no clock, no DOM, no Math.random, no words: slice 2 has no story text. Cultural
// care (the spec's section 5 is binding): the cast is gulls and crabs only — no person is
// shown (the old sailor is never seen), no one is armed, nothing is stolen; the gulls never
// swoop or take anything; the crabs are chaseable but never hurt. No real place, street,
// person or ship is named; no weapons, no fighting, no skull flag. North is -z, east is +x,
// metres. The tide pools are shallow ground props, not water, so the cat walks among them.
//
//   N: the open shallow sea (a soft wall; the shallows turn the cat back)
//   THE WRECKED SHIP (stern (0,0), bow (0,-28)): a gull sits on the deck by the mast
//   THE GULL STACK (14,-20) and LOOKOUT STACK (27,-25): the rope bridge between them
//   THE THREE TIDE POOLS (west): crabs at their edges; a starfish, a snail, small fish
//   THE BEACH SPINE (z 28): the arrival, the bench, the dinghy dock; crabs on the sand
// =============================================================================

import { GULL_STACK, TIDE_POOLS, BENCH } from './piratecoveplan.js';

const freeze = Object.freeze;

// ---- The gull crew: three gulls that sit at fixed posts and turn their heads to the cat (spec section
// 4); they never swoop or take anything, so each is a single fixed spot, not a wander. They sit on the
// ship's deck by the mast, at the gull stack's foot, and at the dinghy dock looking north. ----
/** The three gulls of the crew: one fixed sitting spot each (deck, stack foot, bridge rail). { x, z } metres. */
export const GULLS = freeze([
  freeze({ x: 0, z: -6 }), // on the ship's deck by the broken mast post
  freeze({ x: 14, z: -14 }), // at the gull stack's foot, on the boardwalk's end
  freeze({ x: 18, z: 31 }), // at the dinghy dock, with the sea and the stacks in view
]);

// ---- The crabs: six to eight on the beach and two in the tide pools (spec section 4). They scuttle
// sideways and hide in their holes when the cat comes close, then come out again; they are chaseable but
// never hurt. The tide pools are shallow ground props (not water), so a crab can stand at each pool's
// edge. Each crab is a scuttle spot with a short two-point sideways route on the sand or pool rim. ----
/** One crab: a scuttle spot and a short two-point sideways route. { x, z } metres. */
export const CRABS = freeze([
  freeze({ spot: freeze({ x: -10, z: 20 }), route: freeze([freeze({ x: -11.2, z: 20 }), freeze({ x: -8.8, z: 20 })]) }), // beach crab, west of the spine
  freeze({ spot: freeze({ x: 4, z: 18 }), route: freeze([freeze({ x: 2.8, z: 18 }), freeze({ x: 5.2, z: 18 })]) }), // beach crab, east of the ship's stern
  freeze({ spot: freeze({ x: -16, z: 22 }), route: freeze([freeze({ x: -17.2, z: 22 }), freeze({ x: -14.8, z: 22 })]) }), // beach crab, by the driftwood
  freeze({ spot: freeze({ x: -30, z: 14 }), route: freeze([freeze({ x: -31.2, z: 14 }), freeze({ x: -28.8, z: 14 })]) }), // beach crab, west near the cliff
  freeze({ spot: freeze({ x: 22, z: 24 }), route: freeze([freeze({ x: 20.8, z: 24 }), freeze({ x: 23.2, z: 24 })]) }), // beach crab, east near the dock
  freeze({ spot: freeze({ x: -2, z: 12 }), route: freeze([freeze({ x: -3.2, z: 12 }), freeze({ x: -0.8, z: 12 })]) }), // beach crab, mid beach by the ramp foot
  freeze({ spot: freeze({ x: -7, z: 6 }), route: freeze([freeze({ x: -8.2, z: 6 }), freeze({ x: -5.8, z: 6 })]) }), // beach crab, west of the ramp
  freeze({ spot: freeze({ x: -26.8, z: 8 }), route: freeze([freeze({ x: -26.8, z: 7 }), freeze({ x: -26.8, z: 9 })]) }), // tide-pool crab, at the largest pool's rim
  freeze({ spot: freeze({ x: -31, z: 1.6 }), route: freeze([freeze({ x: -32, z: 1.6 }), freeze({ x: -30, z: 1.6 })]) }), // tide-pool crab, at the second pool's rim
]);

// ---- The tide-pool props: a starfish, a snail and small fish lie as flat props in the three pools
// (spec section 4). The pools are shallow ground (not water), so each prop is a spot at a pool's edge on
// dry walkable ground. They do not move (a slow cosmetic tide is below), so each is a single spot. ----
/** The tide-pool props: a starfish, a snail and small fish, one flat spot each at a pool's edge. { x, z } metres. */
export const POOL_PROPS = freeze([
  freeze({ x: -21.2, z: 8 }), // a starfish at the largest pool's east rim
  freeze({ x: -31, z: 4.4 }), // a snail at the second pool's south rim
  freeze({ x: -18, z: 2.6 }), // a small fish at the third pool's north rim
]);

// ---- Ambient sound spots (positions only; every sound is slice 2 code): the gulls' cries over the beach,
// the waves on the shore, the creaking timbers on the ship's deck, and the wind in the rope on the bridge.
// Each spot is on dry walkable ground clear of every collider. ----
/** The ambient sound spots: gull cries, waves, creaking timbers and the wind in the rope. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: 8, z: 30 }), // the gulls' cries and the waves, from the bench on the beach spine
  freeze({ x: 0, z: -10 }), // the creaking timbers, from the ship's deck by the hatch
  freeze({ x: 18, z: 31 }), // the wind over the water and the stacks, from the dinghy dock
]);

// ---- The cosmetic tide (spec section 4): a water line that rises and falls by about 0.2 m every few
// minutes, walk-scoped, never blocking a path; reduced motion turns it still. These are the two numbers
// it reads (the metres it moves and that it never blocks a path); the motion itself is slice 2 code. ----
/** The cosmetic tide: how far (m) the water line moves and whether it ever blocks a path. */
export const TIDE = freeze({ riseM: 0.2, blocksPath: false });

// ---- The counts the spec's life section names: three gulls, six to eight crabs on the beach (seven
// placed here), two crabs in the tide pools, and three tide-pool props (a starfish, a snail, small fish).
// ----
/** The slice 2 life counts the spec names: gulls, beach crabs, pool crabs and tide-pool props. */
export const LIFE_COUNTS = freeze({ gulls: 3, beachCrabs: 7, poolCrabs: 2, poolProps: 3 });
