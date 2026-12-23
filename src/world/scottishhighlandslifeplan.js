// =============================================================================
// THE HIGHLAND LOCH: THE LIFE PLAN (slice 2 data). What moves when nothing is
// happening, from the design spec sections 5-6: the lamb (a placeholder name,
// kept out of this data) on the west shore, a calm ewe on the east slope, one
// still heron at the loch s west corner, and the far deer on the ridge (the
// plan already places them; counts only, they never come close and never give
// a job). The two place jobs: Stack the peat (carry from the heap to the
// bothy s stack) and Follow the heron (walk the shore to a quiet spot). Pure
// data: no THREE, no clock, no imports beyond the slice 1 plan. The culture
// rules R1-R8 are honored: no people on screen (animals only), no tartan or
// flags, no drink, nothing of folklore in the loch (it is just water), no
// scary light or sound, no invented names of any kind here.
// =============================================================================

import { HERON_SPOT, DEER_RIDGE } from './scottishhighlandsplan.js';

const freeze = Object.freeze;

/** The lamb s spot: at the end of the west shore path, by the loch s west corner, where it goes back to when the ewe calls. */
export { LAMB_SPOT } from './scottishhighlandsplan.js';

/** The lamb s short wandering route: a little walk along the west shore path and back, always on the walkable ground. */
export const LAMB_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -16, z: -5 },
  { x: -16, z: -2.5 },
  { x: -12, z: -2.5 },
  { x: -12, z: -5 },
]));

/** The ewe s spot: on the east slope above the shore trail, a calm sheep grazing clear of the water and the bothy. */
export const EWE_SPOT = freeze({ x: 26, z: 4 });

/** The job "Stack the peat" start: the peat heap just north of the bothy, from where the three blocks are carried. */
export const JOB_PEAT_START = freeze({ x: 28.5, z: -11.5 });

/** The job "Stack the peat" end: beside the bothy s peat stack, where each block is set on the stack. */
export const JOB_PEAT_END = freeze({ x: 26.4, z: -12.7 });

/** The job "Follow the heron" start: the heron s own spot at the loch s west corner (the plan owns it; reused, never copied). */
export const JOB_HERON_START = freeze({ x: HERON_SPOT.x, z: HERON_SPOT.z });

/** The job "Follow the heron" end: the quiet spot on the west shore where the heron waits and the small wick thing lies. */
export const JOB_HERON_END = freeze({ x: -17.5, z: -4 });

/** The ambient sound spots: the burn by the stepping stones, the still loch edge at the west corner, and the ewe s call from the east slope. No bagpipes, ever (R2). */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'burn-water', x: 3, z: 12 },
  { id: 'loch-water', x: -17, z: -2 },
  { id: 'ewe-call', x: 26, z: 4 },
]));

/** The mist cycle numbers the spec gives (section 5): a slow cycle that never goes dark, floor 0.15 and ceiling 0.85, about 180 s, with the first 20 s mostly clear. */
export const MIST = freeze({
  cycleS: 180, // a full mist cycle
  riseS: 50, // rising over this long
  holdS: 40, // holding at the top for this long
  liftS: 60, // lifting over this long
  clearS: 30, // clear for this long, then the cycle runs again
  floorD: 0.15, // the mist never goes below this density
  ceilD: 0.85, // the mist never goes above this density
  firstClearS: 20, // the walk s first seconds are mostly clear so a child sees the place
  reducedD: 0.35, // reduced motion: a single fixed thin mist, no cycle
  fogFarMinM: 18, // the fog far distance never goes under this, so the nearest five stones always show
});

/** Counts for the life: how many of each creature the builders place. The far deer stay on the ridge behind the rocks (the plan places them; they never come close, never flee, never give a job). */
export const LIFE_COUNTS = freeze({
  lambs: 1, // the lamb on the west shore
  ewes: 1, // the calm ewe on the east slope
  deer: DEER_RIDGE.deer.length, // the far deer silhouettes (the plan owns their spots)
  herons: 1, // one still heron at the loch edge
});
