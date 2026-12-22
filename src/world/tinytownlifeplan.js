// =============================================================================
// TINYTOWN: THE LIFE PLAN (slice 2 data). What moves when nothing is happening
// on the toy table, from the design spec section 5: Clack (the wind-up engine)
// stands by the Depot; three toy passengers (cone-and-ball pegs) wait at the
// Depot, Town and Lakeside platforms and wobble; a wind-up mouse scuttles on a
// short felt loop; a toy crossing barrier dips where the paths cross the loop;
// the pond boat bobs on a sine (count only: it lives on the water, so it gets
// no walkable point); bells ring at each station stop. Pure data and pure
// functions: no THREE, no clock, and the only import is the slice 1 plan.
// North is -z, east is +x, metres; the box is the plan s bounds.
// =============================================================================

import { STATIONS } from './tinytownplan.js';

const freeze = Object.freeze;

/** Clack the wind-up engine: where he stands by the Depot, a couple of metres east of its platform, clear of the hall. */
export const CLACK_SPOT = freeze({ x: -22, z: 6 });

/** The three toy passengers (peg figures): one waiting on each of three station platforms, Depot, Town and Lakeside, facing the track. */
export const TOY_PASSENGERS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -21, z: 6 }, // the Depot platform, east of the hall
  { x: 0, z: -11.5 }, // the Town platform, on the spur south of the hall
  { x: 0, z: 11.5 }, // the Lakeside platform, on the spur north of the hall
]));

/** The wind-up mouse: where it starts its short loop on the open felt inside the rails, east of the Hill. */
export const MOUSE_SPOT = freeze({ x: 8.6, z: 0.6 });

/** The wind-up mouse route: a short little square loop on the felt inside the rails east of the Hill (the first draft ran into the Hill mound and onto the rail), clear of every collider and the rails. */
export const MOUSE_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 8.6, z: 0.6 },
  { x: 10.2, z: 0.6 },
  { x: 10.2, z: -1.2 },
  { x: 8.6, z: -1.2 },
]));

/** The toy crossing barriers: the two spots where the felt spine crosses the train loop (the loop ellipse meets z=6 near x = -4.5 and 4.5); the barrier dips as the train passes. */
export const BARRIER_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -4.5, z: 6 },
  { x: 4.5, z: 6 },
]));

/** The ambient sound spots: a bell at each of the four station platforms (the spec: a bell at each stop) plus one at the Hill tunnel mouth on the short-way chord, where the whoosh is heard. */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'bell-depot', x: -24, z: 4.5 },
  { id: 'bell-town', x: 0, z: -12.5 },
  { id: 'bell-forest', x: 24, z: 4.5 },
  { id: 'bell-lakeside', x: 0, z: 12.5 },
  { id: 'tunnel-hill', x: 4.5, z: -7 },
]));

/** Timing numbers the spec gives (section 4): the dwell at each station, the STOP ease, the distance past which the sounds go silent, and the full lap with dwells. */
export const TIMING = freeze({
  dwellS: 8, // the train dwells this long at each station
  stopEaseMaxS: 2, // STOP eases the train to a halt in at most this long
  soundSilentM: 16, // place sounds are silent past this distance (the boat rule)
  lapS: 82, // a lap is about 50 s running plus four dwells, about this total
});

/** Counts for the life: how many of each moving thing the builders place. The pond boat is a count only: it bobs on a sine in the water and gets no walkable point. */
export const LIFE_COUNTS = freeze({
  clacks: 1, // Clack the wind-up engine
  toyPassengers: TOY_PASSENGERS.length, // the peg passengers waiting at stations
  mice: 1, // the wind-up mouse
  barriers: BARRIER_SPOTS.length, // the toy crossing barriers
  pondBoats: 1, // the pond boat, bobbing on a sine (on the water, not walkable)
});
