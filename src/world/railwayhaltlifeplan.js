// =============================================================================
// HAZEL HALT: THE LIFE PLAN (slice 2 data). What moves when nothing is
// happening, from the design spec section 5: the stationmaster (a jointed peg
// figure with a flag) stands by the platform doors; the luggage (cases, a
// trolley, a hat box and a basket with a clucking hen) sits on the platform;
// the crossing barriers dip with a bell before each crossing; a sheep may come
// to the lane fence by the crossing; the signal box bell sits at the foot of
// the box steps. Pure data: no THREE, no clock, no imports beyond the slice 1
// plan. No real names: nothing real is named (the spec section 8's care rule);
// the stationmaster is unnamed here and the flags follow the timetable phase.
// =============================================================================

import { OFFICE, PLATFORM } from './railwayhaltplan.js';

const freeze = Object.freeze;

/** Where the stationmaster stands: on the platform walk near the office end, by the door the flags face, clear of the shelter posts. */
export const STATIONMASTER_SPOT = freeze({ x: -12, z: -2.2 });

/** The hen s basket on the platform: it clucks; a story prop, placed west of the shelter, clear of the posts. */
export const HEN_BASKET = freeze({ x: -11, z: -1.4 });

/** The three luggage cases for the carry job: they wait in a row east of the office, clear of both office colliders. */
export const CASES_SPOT = freeze({ x: -11.5, z: -6.5 });

/** The job "Load the luggage" start: by the office where the three cases wait (a short walk south from the office, on open felt). */
export const JOB_LUGGAGE_START = freeze({ x: OFFICE.x, z: OFFICE.z + 3.5 });

/** The job "Load the luggage" end: the luggage van s open door on the Halt platform (the mid-platform spot the cat carries each case to). */
export const JOB_LUGGAGE_END = freeze({ x: -4, z: -2 });

/** The sheep spot: just south of the crossing, at the lane fence where a sheep may come and look (off the line, on the meadow side). */
export const SHEEP_SPOT = freeze({ x: 21, z: 5.5 });

/** The ambient sound spots: the stationmaster s whistle on the platform, the hen in its basket, the crossing bell as the barriers dip, and the signal box bell at the foot of the steps. */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'whistle', x: -12, z: -2.2 }, // the stationmaster's whistle, by the platform doors
  { id: 'hen-cluck', x: -11, z: -1.4 }, // the hen in its basket
  { id: 'crossing-bell', x: 23, z: -0.5 }, // the crossing bell, north side of the lane by the barriers
  { id: 'box-bell', x: 6, z: -5.5 }, // the signal box bell, at the foot of the steps
]));

/** Timing numbers the spec gives (sections 4-5): the timetable period and its four phases, the longest a child may wait for doors, the bell dip before the train crosses, and the two waits (whistle, doors-hold), all seconds. */
export const TIMING = freeze({
  periodS: 120, // the timetable period
  dwellHaltS: 30, // phase 1: dwell at the Halt, doors open
  runOutS: 25, // phase 2: run out to Far End (about 60 m at 2.4 m/s)
  dwellFarEndS: 20, // phase 3: dwell at Far End, doors open
  runBackS: 25, // phase 4: run back, then sit empty at the buffer with doors shut
  maxWaitS: 90, // a child never waits more than this for the doors to open
  bellDipS: 6, // the crossing barriers dip with a bell this long before the train crosses
  whistleWaitS: 10, // the stationmaster holds the train up to this long for a late cat
  doorsHoldS: 10, // the doors-hold wait: none within 1.5 m of a door, up to this long
});

/** Counts for the life: how many of each moving or posed thing the builders place. */
export const LIFE_COUNTS = freeze({
  stationmasters: 1, // the stationmaster with her flag
  cases: 3, // the three tagged cases of the carry job
  hens: 1, // the hen in its basket
  sheep: 1, // the sheep that may come to the lane fence
});
