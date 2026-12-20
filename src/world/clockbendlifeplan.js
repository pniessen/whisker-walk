// =============================================================================
// CLOCKBEND: THE LIFE PLAN (slice 2 data). Where each creature stands or wanders, where each job or errand
// starts and ends, the ambient sound spots, and the count and timing numbers the spec gives: pure data and
// pure functions (no DOM, no THREE, no imports except the slice 1 plan file). The cast is animals only (the
// spec's section 9): Tuppence the lead (a ginger tabby, named in the spec), five ravens on the keep lawn,
// a pair of swans on the pond, ducks, and (optional) a duck and a hedgehog as bus passengers. No people
// anywhere. The swans, ducks and ravens are scenery with a head turn and a gentle flutter; never hunted,
// never harmed. Every point is { x, z }, inside the bounds, off every collider, out of water, and on ground
// the cat can walk to (or within 2 m of an object's edge). No real names of people, no real writing,
// nothing the spec's respect section rules out (no roundel, no route numbers, no crown, no real tower or
// bell name). Slice 2 has no story and no words, so none are invented here: the "Quiet Clock" arc is slice
// 3's, and its key, the tide's finds and the clock's chime are a later slice's business.
// =============================================================================

import { CLOCKBEND_BOUNDS, CLOCKBEND_SPAWN, WATERS, FORESHORE, LANDING, BUS_STOP, BUS_BOXES, CLOCK_COURT, TOWER, LAWNS, DECKS, PATHS, pathGap, onPath, inWater, clockbendColliders, parkTrees, parkBenches, CLOCKBEND_POIS } from './clockbendplan.js';

const freeze = Object.freeze;

// ---- the cast (the spec's section 9): animals only. Each is a spot plus a short route as arrays of { x, z }. ----
/** Tuppence: the lead, a ginger tabby with one white back sock and a worn bus ticket on her collar; she sits at the bus stop every day. */
export const TUPPENCE = freeze({
  spot: freeze({ x: 2, z: 12 }), // where she starts: at the bus stop on the embankment path, by the shelter, a step off the landing
  route: freeze([[{ x: 2, z: 12 }, { x: 3, z: 12 }, { x: 4, z: 11.5 }]]), // her little bossy pace: a few steps along the embankment spine toward the boxes
  bench: freeze({ x: 2, z: 13 }), // the shelter's bench at the stop: where she sits and knows every stop (the story's start, a later slice)
});
/** The ravens (5, the spec's section 9): on the keep lawn; the oldest is the one who saw the key (a later slice). Never harmed. */
export const RAVENS = freeze([
  freeze({ spot: freeze({ x: 3, z: -22 }), route: freeze([[{ x: 3, z: -22 }, { x: 4, z: -22 }]]) }), // the oldest: on the lawn path by the keep, a short hop along it
  freeze({ spot: freeze({ x: 4, z: -24 }), route: freeze([[{ x: 4, z: -24 }, { x: 4, z: -23 }]]) }), // the second: a couple of metres across the lawn
  freeze({ spot: freeze({ x: 2, z: -20 }), route: freeze([[{ x: 2, z: -20 }, { x: 2, z: -21 }]]) }), // the third: on the lawn path's north end
  freeze({ spot: freeze({ x: 3, z: -25 }), route: freeze([[{ x: 3, z: -25 }, { x: 3.5, z: -24.5 }]]) }), // the fourth: back on the lawn, a short flutter
  freeze({ spot: freeze({ x: 5, z: -22 }), route: freeze([[{ x: 5, z: -22 }, { x: 5.5, z: -21.5 }]]) }), // the fifth: off the path on the open lawn, a little apart
]);
/** The swans: a pair on the pond (a cygnet only in the story's last beat, a later slice). Scenery with a head turn; never hunted. */
export const SWANS = freeze([
  freeze({ spot: freeze({ x: -39, z: -28.5 }), route: freeze([[{ x: -39, z: -28.5 }, { x: -39, z: -27 }]]) }), // the first swan: on the pond's bank by the loop path, a short pad along the water's edge
  freeze({ spot: freeze({ x: -23.5, z: -28 }), route: freeze([[{ x: -23.5, z: -28 }, { x: -23.5, z: -26.5 }]]) }), // the second swan: on the pond's opposite bank, a metre or two apart from the first
]);
/** The ducks: a few on the banks around the pond and the riverside; they bob and turn heads, never fed by the child. */
export const DUCKS = freeze([
  freeze({ spot: freeze({ x: -22, z: -30 }), route: freeze([[{ x: -22, z: -30 }, { x: -24, z: -30 }]]) }), // the first duck: on the pond-loop path along the pond's north side
  freeze({ spot: freeze({ x: -22, z: -28 }), route: freeze([[{ x: -22, z: -28 }, { x: -22, z: -29 }]]) }), // the second duck: a step behind the first, on the same path
]);
/** The bus passengers (the spec's K2): a duck and a hedgehog ask by pointing with a bill or a nose; they vary by walk. */
export const PASSENGERS = freeze([
  freeze({ x: 2, z: 12 }), // the duck: waits at the bus stop for the ride (a later slice's step)
  freeze({ x: 2, z: 12.5 }), // the hedgehog: the other passenger, at the stop with the duck
]);

// ---- the jobs (the spec's section 8): existing step kinds only; start and end are dry, reachable ground ----
/** K1 "The Low-Tide Box" (search, carry): find 3 shiny things on the foreshore strip, carry them to Tuppence's box at the Landing. */
export const JOB_BOX = freeze({
  finds: freeze([freeze({ x: -40, z: 6.5 }), freeze({ x: -30, z: 6.5 }), freeze({ x: -20, z: 6.5 })]), // the three finds: on the foreshore strip, dry in both tide states (a different three each walk, a later slice)
  end: freeze({ x: 2, z: 12 }), // Tuppence's box at the Landing: where the finds are carried to, on the embankment path
});
/** K2 "Next Stop, Please" (reach, ride): reach the bus, ride to a named stop, reach the stop sign; a different stop each walk. */
export const JOB_BUS = freeze({
  start: freeze({ x: 2, z: 12 }), // the bus at the Landing's stop: the cat reaches it here, on the embankment path
  stops: freeze([freeze({ x: 2, z: 14.3 }), freeze({ x: -18, z: 14.3 }), freeze({ x: 26, z: 9.5 })]), // the named stops: the Landing, the Market end of the embankment, and the Bridge Foot by the footbridge
  reach: freeze({ x: 26, z: 9.5 }), // the stop sign at the Bridge Foot: where the passenger is dropped and the sign is reached
});
/** K3 "Dry for Tea" (listen, reach, carry; cut first, drizzle-only): the swans honk from the pond; find which of three shelters has the umbrella left in it, carry it to Tuppence. */
export const JOB_TEA = freeze({
  shelters: freeze([freeze({ x: 7.4, z: 14.3 }), freeze({ x: -30, z: -11.3 }), freeze({ x: 12, z: -11.3 })]), // the three shelters: a red box at the Landing, the bandstand, and a riverside bench (which holds it varies by walk)
  end: freeze({ x: 2, z: 12 }), // Tuppence at the bus stop: the umbrella is carried here, on the embankment path
});

// ---- the ambient sound spots: the river wall, the landing, the pond, the keep lawn, the clock court ----
/** Where the ambient sounds live: the river wall, the landing and bus stop, the swan pond, the keep lawn, the clock court. */
export const SOUND_SPOTS = freeze([
  freeze({ x: 2, z: 9.2, kind: 'river' }), // the river wall at the landing: water and gull cries over the edge
  freeze({ x: 2, z: 14.3, kind: 'landing' }), // the bus stop and landing: the shelter, the boxes, the ordinary stop sounds
  freeze({ x: -33, z: -30.5, kind: 'pond' }), // the swan pond: wings and water on the loop path
  freeze({ x: 3, z: -22, kind: 'keep' }), // the keep lawn: the ravens' calls on the lawn path
  freeze({ x: 26, z: -19, kind: 'court' }), // the clock court: the quiet under the tower, at the foot of the bridge
]);

// ---- the count and timing numbers the spec gives ----
/** The red bus's ride numbers (the spec's section 6.1): the out-and-back route, the two stops, the speed. */
export const BUS_TIMING = freeze({
  routeMetres: 46, // the out-and-back route along the embankment is about 46 m (est.)
  speedMin: 1, // the bus's slowest speed, m/s (SPECS.cart: vMin 1)
  speedMax: 3, // the bus's fastest speed, m/s (SPECS.cart: vMax 3)
  stops: 2, // it halts at two stops (the Market, the Bridge Foot) before returning
  seats: 2, // the top deck's two front seats: a second cat sits next to her (a taken seat is never offered)
});
/** The foreshore's low-tide numbers (the spec's section 6.2): the strip's size and the ramp's slope; the tide is visual only, no collider moves. */
export const TIDE_TIMING = freeze({
  stripLength: 40, // the foreshore strip is 40 m long (pebbles and sand), dry in both tide states
  stripWidth: 4, // the foreshore strip is 4 m wide (pebbles and sand), dry in both tide states
  rampDegrees: 8, // the ramp down to the strip is about 8 degrees (0.7 m over 5 m; under 10)
  tideClockOff: true, // the tide takes the real hour in as input and has a clock: 'off' for tests (the Lighthouse's model)
});
/** The weather's drizzle weight (the spec's section 6.3): Clockbend asks the rain roll to be higher; never a fail, never a storm. */
export const WEATHER_TIMING = freeze({
  rainRoll: 60, // the walk's weather rolls rain at about 60% here (est.; the default is 30%)
  thunderOff: true, // thunder is off; drizzle only, never a storm
});
