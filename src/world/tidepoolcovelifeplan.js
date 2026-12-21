// =============================================================================
// TIDEPOOL COVE: THE LIFE PLAN (slice 2: the living cove). Where Button the hermit crab
// waits and wanders, where the four gulls stand, where the crabs sidle, where the tide
// picks the three shell spots from, the jellyfish's driftwood-push spot, and the ambient
// sound spots, plus the count and timing numbers the spec gives. PURE DATA and pure
// functions only: no THREE, no clock, no DOM, no Math.random; it imports the slice 1 plan
// file (src/world/tidepoolcoveplan.js) and reads its bounds, water and spots, and never
// copies their numbers. North is -z, east is +x, metres. The care rules are binding (spec
// section 6 and the D4 answer): the jellyfish is moved by pushing the driftwood, never
// touched with a paw (jellyfish can sting); nothing is caught; the crabs scuttle away but
// the cat never chases; no people are shown. Slice 2 has no story words, so none are here.
//
//            NORTH (z -22): the headland closes; gulls stand on it
//   SHINGLE TOP: BUTTON's pool (0,-12), open at every tide; Button waits at its rim
//   SAND SHELF: the crabs sidle by their pool; gulls stand on the shelf's edges
//   SKERRY (0,15): the gulls glide past it; the sea's lapping is at its foot
//   SOUTH: open sea; the whole sea is wadeable, so no point here is in the water
// =============================================================================

import {
  POOLS, JELLY_SPOT, SKERRY,
} from './tidepoolcoveplan.js';

const freeze = Object.freeze;

// ---- Button the hermit crab: the local lead; he waits at the rim of Button's pool (open at every tide) and walks slowly beside her, one short wander along the rim (spec sections 5 and 6) ----
/** Button's waiting spot: the dry bank just north of Button's pool rim, where he waits for her. { x, z } metres. */
export const BUTTON_SPOT = freeze({ x: 0, z: -14.6 });
/** Button's short wander: two marks along the pool's dry rim, where he walks slowly beside the cat. { x, z } metres. */
export const BUTTON_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 1.6, z: -13.4 },
  { x: -1.6, z: -13.4 },
]));

// ---- The gulls: four; two stand on the headlands (the west and the east) and two on the sand shelf's edges; they stand and glide, and their glide is a later slice's code (spec sections 5 and 6: "Gulls: on the headland, on the shelf") ----
/** The gulls' standing spots: two on the headlands and two on the shelf's edges, clear of every pool and stone. { x, z } metres. */
export const GULL_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -24, z: -14 }, // the west headland
  { x: 24, z: -14 }, // the east headland
  { x: -22, z: 8 }, // the shelf's west edge
  { x: 22, z: 10 }, // the shelf's east edge
]));

// ---- The crabs: twelve sidle and scuttle; their kind lives round the crabs pool (open at every tide); these two bank marks are where their pool-side wander stays, a step off the rim (spec section 5) ----
/** The crabs' pool-side marks: two dry bank points by the crabs pool's rim, where the twelve sidle about. { x, z } metres. */
export const CRAB_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 14, z: -11.2 }, // the crabs pool's north bank
  { x: 16.1, z: -8.4 }, // the crabs pool's east bank
]));

// ---- The shell spots: the job "Find three shells" picks from a list of spots on whatever is dry, keeping those with z < shore - 1 (spec section 6); at the dry layout's water line (z 16) every spot here qualifies, and low water spreads the choice south toward the Skerry ----
/** The shell spots: six dry bank and shelf points the tide picks three of each walk from, all north of the water line. { x, z } metres. */
export const SHELL_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -24, z: -16 }, // the shingle top's west side
  { x: 23, z: -15 }, // the shingle top's east side
  { x: -22, z: -6 }, // the shelf's north-west, by the anemones pool
  { x: 24, z: -4 }, // the shelf's north-east
  { x: -25, z: 7 }, // the shelf's west, low down
  { x: 24, z: 12 }, // the shelf's east, low down, near the Skerry
]));

// ---- The jellyfish spot: the stranded jellyfish of the job "Back to the Sea"; it lies just above the water line at an x clear of pools and stones, and the cat moves it by pushing the driftwood three times, never with a paw (spec section 6, D4 binding) ----
/** The jellyfish spot: the stranded jellyfish's driftwood board, read from the slice 1 plan so the two never drift apart. { x, z } metres. */
export const JOB_JELLY_SPOT = freeze({ x: JELLY_SPOT.x, z: JELLY_SPOT.z });

// ---- The ambient sound spots: the sea's lapping at the Skerry's foot, the low wind over the shelf, and the open pools' quiet at the three pools that never cover (spec sections 3 and 5: the per-frame sea, foam and pool sounds; covered pools make no sound) ----
/** The ambient sound spots: the surf at the Skerry's foot, the shelf wind, and the always-open pools' rims. { id, x, z } metres. */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'skerry-surf', x: 10, z: 15.2 }, // the sea's lapping at the Skerry's foot
  { id: 'shelf-wind', x: 0, z: 11.5 }, // the low wind over the shelf, by the tall stones' end
  { id: 'anemone-rim', x: -14, z: -11.3 }, // the anemones pool's rim: the water's small lapping
  { id: 'button-rim', x: 0, z: -14.6 }, // Button's pool rim, where the squeeze and squeak come from
  { id: 'crab-rim', x: 14, z: -11.2 }, // the crabs pool rim: a shell click now and then
]));

// ---- The life counts: the spec's slice 2 numbers: twenty-four anemones, fourteen starfish, twelve crabs, thirty shrimps and little fish, one jellyfish, Button the hermit crab, and four gulls (spec section 5); the anemones, starfish, crabs and fish are pooled draws, so no point per creature ----
/** The life counts: anemones 24, starfish 14, crabs 12, shrimpsAndFish 30, jellyfish 1, button 1, gulls 4. */
export const LIFE_COUNTS = freeze({
  anemones: 24,
  starfish: 14,
  crabs: 12,
  shrimpsAndFish: 30,
  jellyfish: 1,
  button: 1,
  gulls: 4,
});

// ---- The life timing: the spec gives the jellyfish job's push count (three) and the shell rule (three per walk, kept z < shore - 1); every verb works at every tide, so nothing here times out or waits for a level (spec section 6) ----
/** The life timing: the driftwood's push count 3, the shells found per walk 3. */
export const LIFE_TIMING = freeze({
  driftwoodPushes: 3,
  shellsPerWalk: 3,
});
