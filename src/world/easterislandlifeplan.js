// =============================================================================
// GULL CRATER ISLE: THE LIFE PLAN (slice 2 data). Where each creature stands or wanders, where each job
// or errand starts and ends, the ambient sound spots, and the count and timing numbers the spec gives:
// pure data and pure functions (no DOM, no THREE, no imports except the slice 1 plan file). The cast is
// animals only (the spec's section 5): Pumice the lead (named in the spec), two tropicbirds, a few
// gulls and one crab that sidesteps away. No people at all. The tropicbirds lead and are never hunted,
// chased off their nests or fed. Every point is { x, z }, inside the bounds, off every collider, out of
// water, and on ground the cat can walk to (or within 2 m of an object's edge). Slice 2 has no story and
// no words, so none are invented here: the "Four floats" arc is slice 3's, and its floats, the reed
// rafts and the boat itself sit in or on water, so this file names no point inside them.
// =============================================================================

import { EASTERISLAND_BOUNDS, EASTERISLAND_SPAWN, LAKE, RAFTS, COVE, COVE_WATER, JETTY, HUT, BOAT, HILL, PENNANT, LOOKOUT, PATHS, pathGap, onPath, inWater, inSea, islandColliders, trees, EASTERISLAND_POIS } from './easterislandplan.js';

const freeze = Object.freeze;

// ---- the cast (the spec's section 5): animals only. Each is a spot plus a short route as arrays of { x, z }. ----
/** Pumice: the lead, an old grey cat with a blue neckerchief who looks after the boat. She paces the jetty and watches the weather from its end. */
export const PUMICE = freeze({
  spot: freeze({ x: 2, z: 27 }), // where she starts: on the jetty deck, 3 m along it from the spawn, on the jetty path
  route: freeze([[{ x: 2, z: 27 }, { x: 2, z: 25.5 }, { x: 2, z: 24 }]]), // her pace: a few steps down the jetty deck toward the shore
  watch: freeze({ x: 2, z: 31 }), // the jetty's end by the boat: where she watches the weather and the bird comes to hang beside her
});
/** The two tropicbirds: long red tail streamers. They lead from the seabird lookout, circling the wind; never hunted, never fed. */
export const TROPICBIRDS = freeze([
  freeze({ spot: freeze({ x: 29, z: -17 }), route: freeze([[{ x: 29, z: -17 }, { x: 31.5, z: -13 }, { x: 33, z: -16 }, { x: 30.5, z: -19.5 }, { x: 29, z: -17 }]]) }), // the first: its circling line over the lookout, back to its perch
  freeze({ spot: freeze({ x: 30.5, z: -16 }), route: freeze([[{ x: 30.5, z: -16 }, { x: 33, z: -12 }, { x: 34.5, z: -15 }, { x: 32, z: -18.5 }, { x: 30.5, z: -16 }]]) }), // the second: a couple of metres behind the first, on its own line
]);

/** The crab: one on the cove's dry shore; it sidesteps away from the cat (the spec's section 5). */
export const CRAB = freeze({
  spot: freeze({ x: -2, z: 26 }), // where it sits: a little dry shore at the cove's west edge, out of the water, within 2 m of the jetty
  route: freeze([[{ x: -2, z: 26 }, { x: -2.5, z: 25.5 }, { x: -3, z: 25 }]]), // its sidestep: a few steps further along the shore, away from the landing
});
/** The gulls: a few of them (the spec's section 5); they stand and pad about the cove's inland shore; never fed by the child. */
export const GULLS = freeze([
  freeze({ spot: freeze({ x: 0, z: 19 }), route: freeze([[{ x: 0, z: 19 }, { x: 1, z: 18.5 }]]) }), // the first: on the loop where it nears the cove, a short pad along the grass
  freeze({ spot: freeze({ x: 2.5, z: 19.5 }), route: freeze([[{ x: 2.5, z: 19.5 }, { x: 3, z: 19 }]]) }), // the second: a step behind the first, on the same shore
  freeze({ spot: freeze({ x: -4, z: 19 }), route: freeze([[{ x: -4, z: 19 }, { x: -3.5, z: 18.5 }]]) }), // the third: a little off the path on the open shore, west of the jetty's foot
]);

// ---- the jobs (the spec's section 7): existing step kinds only; start and end are dry, reachable ground ----
/** J1 "Supper basket" (carry): take the fish basket from the jetty to the boat hut, then up the hill for a picnic. */
export const JOB_BASKET = freeze({
  start: freeze({ x: 2, z: 21.5 }), // the jetty's land end: the fish basket is lifted here, on the loop where it meets the jetty
  via: freeze({ x: 7, z: 21 }), // the boat hut's door: the basket is set down here first, on the loop a step from the hut
  end: freeze({ x: 12, z: 4 }), // the windy hill: the picnic spot, on the open slope below the pennant pole
});
/** J2 "Follow the long tail" (follow, reach): a tropicbird hops perch to perch to a shell it likes; sit and watch. */
export const JOB_TAIL = freeze({
  start: freeze({ x: 29, z: -17 }), // the seabird lookout: the bird's first perch, where the walk joins it
  via: freeze({ x: 24.5, z: -11 }), // the next hop: a short way along the loop toward the hill
  end: freeze({ x: 21, z: 3 }), // the shell it likes: on the loop's inland side, where you sit and watch
});
/** J3 "Boat up the slip" (reach, carry; the one to cut first): roll the boat up before the weather. */
export const JOB_SLIP = freeze({
  start: freeze({ x: 2, z: 22 }), // the jetty's land end: the rope is taken here, the boat left at its end in the cove (a later slice)
  end: freeze({ x: 6, z: 17 }), // the slip's head: the boat is rolled up the grassy bank here, out of the water
});

// ---- the ambient sound spots: the cove, the jetty, the hill, the lookout, the lake ----
/** Where the ambient sounds live: the cove's shore, the jetty, the windy hill, the seabird lookout, the crater lake's shore. */
export const SOUND_SPOTS = freeze([
  freeze({ x: 2, z: 24, kind: 'cove' }), // the landing cove: water at the jetty's foot and gull cries
  freeze({ x: 2, z: 28, kind: 'jetty' }), // the jetty: lapping water and the wind over the deck
  freeze({ x: 13, z: 3, kind: 'hill' }), // the windy hill: the wind in the pennant and the grass
  freeze({ x: 31, z: -15, kind: 'lookout' }), // the seabird lookout: the wind and the birds over the sea
  freeze({ x: -18, z: -21.5, kind: 'lake' }), // the crater lake's shore: still water and reeds at the spur's end
]);

// ---- the count and timing numbers the spec gives ----
/** The boat loop (the signature ride, the spec's section 4): one slow loop of the cove. */
export const BOAT_TIMING = freeze({
  loopMetres: 60, // the loop is about 60 m round the cove (est.)
  secondsMin: 35, // the slowest end of the run: 35 s for the loop (est.)
  secondsMax: 60, // the longest end of the run: 60 s for the loop (est.)
  speedMin: 0.6, // the path-following's slowest speed, m/s (SPECS.boat)
  speedMax: 2.0, // the path-following's fastest speed, m/s (SPECS.boat)
});
/** The job cues (the spec's section 7): camera beat on the first step only, Pillar when asked or after 45 s. */
export const JOB_CUE_TIMING = freeze({
  cameraBeatFirstStepOnly: true, // the camera beat plays on the first step only (the spec's section 7)
  pillarAfterSeconds: 45, // the Pillar appears when asked, or after 45 s on a step (the spec's section 7)
  cutJ3First: true, // J3 "Boat up the slip" is the one to cut first (the spec's section 7)
});
