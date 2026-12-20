// =============================================================================
// SUNREED: THE LIFE PLAN (slice 2 data). Where each creature stands or wanders, where each job or errand
// starts and ends, the ambient sound spots, and the count and timing numbers the spec gives: pure data and
// pure functions (no DOM, no THREE, no imports except the slice 1 plan file). The cast is animals only (the
// spec's section 8): Mishmish the lead (named in the spec), the mouse mother and two young, a hoopoe, ducks,
// a potter's cat and a baker's cat. No camels, no crocodiles, no snakes, no scorpions, no sandstorms; the
// mice are neighbours, never hunted; the monuments are never reached and never a goal. Every point is
// { x, z }, inside the bounds, off every collider, out of water, and on ground the cat can walk to (or
// within 2 m of an object's edge). No real names of people, no real writing, nothing the spec's respect
// section rules out. Slice 2 has no story and no words, so none are invented here.
// =============================================================================

import { PYRAMIDS_BOUNDS, PYRAMIDS_SPAWN, LANDS, RIVER, REED_BANK, RAIL, JETTIES, WALL, GRAIN_YARD, STORES, MARKET, STALLS, WELL, SHADE, LOOKOUT, BENCH, onPath, pathGap } from './pyramidsplan.js';

const freeze = Object.freeze;

// ---- the cast (the spec's section 8): animals only. Each is a spot plus a short route as arrays of { x, z }. ----
/** Mishmish: the lead, an apricot tabby. She sits by the grain stores every evening (the spec's arc). */
export const MISHMISH = freeze({
  spot: freeze({ x: 6, z: 24.8 }), // where she starts: by the grain yard's mat, on the path beside the stores
  route: freeze([[{ x: 6, z: 24.8 }, { x: 4, z: 24 }, { x: 2.5, z: 23 }]]), // her evening pace: a few steps along the stores' side
  mat: freeze({ x: 6, z: 22 }), // the cats' mat in the grain yard: where the watch is kept (the story's start, a later slice)
});
/** The mouse mother and two young: neighbours, never hunted; their reed nest got soaked (the spec's arc). */
export const MICE = freeze([
  freeze({ spot: freeze({ x: 12, z: 20 }), route: freeze([[{ x: 12, z: 20 }, { x: 14, z: 18 }, { x: 16, z: 16 }]]) }), // the mother: her round of the bank path
  freeze({ spot: freeze({ x: 13, z: 21 }), route: freeze([[{ x: 13, z: 21 }, { x: 15, z: 19 }]]) }), // the first young: a short dart behind her
  freeze({ spot: freeze({ x: 12.5, z: 21.5 }), route: freeze([[{ x: 12.5, z: 21.5 }, { x: 14.5, z: 20 }]]) }), // the second young: another short dart
]);
/** The nest by the Reed Bank path: the wet reed nest the grain trail leads to (the spec's arc, beat 2). */
export const REED_NEST = freeze({ x: 19, z: -20 }); // the nest's spot: off the Reed Bank path, on dry ground beside it
/** The hoopoe: a bird of the riverbank; it perches and hops, never hunted. */
export const HOOPOE = freeze({
  spot: freeze({ x: -14, z: -3 }), // where it perches: near the well, off the path
  route: freeze([[{ x: -14, z: -3 }, { x: -12, z: -6 }, { x: -10, z: -9 }]]), // its hop-and-flit line over the village
});
/** The ducks: a pair on the river's bank path; they bob and turn heads, never fed by the child. */
export const DUCKS = freeze([
  freeze({ spot: freeze({ x: 19, z: 12 }), route: freeze([[{ x: 19, z: 12 }, { x: 19, z: 8 }]]) }), // the first duck: its pad along the bank path
  freeze({ spot: freeze({ x: 19.8, z: 12.6 }), route: freeze([[{ x: 19.8, z: 12.6 }, { x: 19.8, z: 8.6 }]]) }), // the second duck: a metre behind the first
]);
/** The potter's cat and the baker's cat: the village's own cats; they doze in their doorways (the spec's cast). */
export const VILLAGE_CATS = freeze([
  freeze({ spot: freeze({ x: 11.4, z: 5 }), route: freeze([[{ x: 11.4, z: 5 }, { x: 12, z: 6 }]]) }), // the potter's cat: by its wheel, at the market's north end
  freeze({ spot: freeze({ x: 4.6, z: 13 }), route: freeze([[{ x: 4.6, z: 13 }, { x: 4, z: 12 }]]) }), // the baker's cat: by its oven, at the market's south end
]);

// ---- the jobs: where each job or errand starts and ends (the spec's section 7; no words, no story) ----
/** J1 "Bread for the Far Jetty": carry a basket of flat bread from the baker's stall, ride the felucca, reach the named jetty. */
export const JOB_BREAD = freeze({
  start: freeze({ x: 4.6, z: 13 }), // the baker's stall: the basket is collected here (the market's south end)
  ride: freeze({ from: freeze({ x: 24.5, z: 27 }), to: freeze({ x: 24.5, z: -24 }) }), // the felucca's run: jetty A to jetty C, waiting 8 s at each (the spec's section 5.1)
  end: freeze({ x: 24.5, z: -24 }), // the named jetty (the far one changes per replay): the reach
  jettyWaitSeconds: 8, // the boat waits 8 s at each jetty (the Crystal boat's dwell, the spec's section 5.1)
  sailLaneHalf: 1.5, // the sail's lean drifts the boat up to 1.5 m either side (the spec's section 5.1)
});
/** J2 "Which Pot?": listen to the potter tap three pots, then search for the one that rings like that around the market. */
export const JOB_POT = freeze({
  start: freeze({ x: 11.4, z: 5 }), // the potter's wheel: the three pots are tapped here (the market's north end)
  pots: freeze([freeze({ x: 10.1, z: 5 }), freeze({ x: 10.1, z: 9 }), freeze({ x: 10.1, z: 13 })]), // the three pots, at the stalls' east side: one rings like the others'
  search: freeze({ x: 8, z: 9 }), // the search: around the market lane, between the stalls
});
/** J3 "Reeds for the Mat" (cut first per the spec): wade the paw-deep reed shallow at jetty C, carry two bundles to the grain yard mat. */
export const JOB_REEDS = freeze({
  start: freeze({ x: 24.5, z: -24 }), // jetty C: the paw-deep shallow is inside the rail at this spot only (the spec's section 7)
  shallow: freeze({ x: 21.5, z: -24 }), // the reed shallow: paw-deep, inside the rail at one spot only
  end: freeze({ x: 6, z: 22 }), // the grain yard's mat: the bundles are carried here; the mat visibly grows over the walk
});

// ---- the ambient sound spots: the river, the market, the yard, the lookout ----
/** Where the ambient sounds live: the river's bank, the market lane, the grain yard, the well, the lookout. */
export const SOUND_SPOTS = freeze([
  freeze({ x: 19, z: 20, kind: 'river' }), // the bank path by the river: water and wings
  freeze({ x: 8, z: 9, kind: 'market' }), // the market lane: the village's ordinary sounds
  freeze({ x: 6, z: 22, kind: 'yard' }), // the grain yard: the stores' side, where the watch is kept
  freeze({ x: -15, z: -4.5, kind: 'well' }), // the well: a step off the path
  freeze({ x: -38, z: -14, kind: 'lookout' }), // the Sunset Lookout: the wind at the wall
]);

// ---- the count and timing numbers the spec gives ----
/** The felucca's ride numbers (the spec's section 5.1): the stops, the dwell, the sail's lean. */
export const FELUCCA_TIMING = freeze({
  stops: freeze([freeze({ x: 24.5, z: 27 }), freeze({ x: 24.5, z: 0 }), freeze({ x: 24.5, z: -24 })]), // the felucca sails A to B to C and back: the three jetties' decks
  dwellSeconds: 8, // it waits 8 s at each jetty (the Crystal boat's dwell)
  laneHalf: 1.5, // the sail's lean drifts the boat up to 1.5 m either side
  latSpeed: 1.2, // the lean's lateral speed (est., the spec's FELUCCA_SPEC sketch)
});
/** The watch's numbers (the spec's arc): the sit, the grain trail, the lead-home. */
export const WATCH_TIMING = freeze({
  sitSeconds: 20, // the Pillar after 20 s on the mat (the spec's beat 1)
  grainTrail: freeze([freeze({ x: 6, z: 22 }), freeze({ x: 10, z: 18 }), freeze({ x: 14, z: -8 }), freeze({ x: 17, z: -16 }), freeze({ x: 19, z: -20 })]), // the trail of spilled grain: the story's own scenery, from the yard to the nest (not a paw trail)
  leadHomeWait: true, // the mice follow and wait if she stops (the spec's beat 4)
});
