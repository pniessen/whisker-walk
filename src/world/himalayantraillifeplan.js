// =============================================================================
// THE HIMALAYAN TRAIL: THE LIFE PLAN (slice 2 data). What moves when nothing
// is happening, from the design spec sections 3-5: the yak calf (a small
// shaggy dark calf, an English placeholder name kept out of this data) stands
// at its shed and is the only creature that follows; its mother grazes in the
// pen; the snow leopard cub is ONE FLAT CELL on a far crag that appears only
// when she stands at the lookout bench (a count only: it never moves toward
// her, makes no sound, has no growl, no chase, nothing to fail); the sound set
// is wind, a stove, the calf s low call, the bridge creak and footsteps, and
// never any prayer or bell. Pure data: no THREE, no clock, no imports beyond
// the slice 1 plan. The respect rules are honored: no prayer flags, no sacred
// objects, no stupas or monastery, no people in this slice, plain unmarked
// cloth only, far ridges unnamed and never a target.
// =============================================================================

import { YAK_SHED, PEN, WEST_RIM, TEA_HOUSE } from './himalayantrailplan.js';

const freeze = Object.freeze;

/** The calf s spot: by the shed door, where the job s call finds it and where it stops at the bridge s east end in the gust moment. */
export const CALF_SPOT = freeze({ x: YAK_SHED.x - 2.2, z: YAK_SHED.z + 0.8 });

/** The calf s short following route: from the shed toward the bridge s east end, a lead line, never faster than a walk. */
export const CALF_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: YAK_SHED.x - 2.2, z: YAK_SHED.z + 0.8 },
  { x: 22, z: -9 },
  { x: 16, z: -8 },
]));

/** The mother yak: where she grazes inside the pen, a second standing copy of the same rig, no follow. */
export const MOTHER_SPOT = freeze({ x: PEN.x, z: PEN.z });

/** The job "Lead the yak calf" start: the west rim s lookout bench, where she calls and the calf begins to follow. */
export const JOB_CALF_START = freeze({ x: WEST_RIM.bench.x, z: WEST_RIM.bench.z });

/** The job "Lead the yak calf" end: the calf s shed, where it stops to look at the view and the job ends. */
export const JOB_CALF_END = freeze({ x: YAK_SHED.x - 2.2, z: YAK_SHED.z + 0.8 });

/** The job "Carry tea up the trail" start: the shed at the foot of the trail, where the plain flask waits. */
export const JOB_TEA_START = freeze({ x: -30, z: 22 });

/** The job "Carry tea up the trail" end: the tea house stove, on the village side, where the flask is set down. */
export const JOB_TEA_END = freeze({ x: TEA_HOUSE.x - 1.6, z: TEA_HOUSE.z + 2.2 });

/** The ambient sound spots: the tea house stove, the bridge mid-span (the creak), the shed (the calf s low call) and the foot shelf (the wind). Low and calm: nothing can startle. */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'stove', x: TEA_HOUSE.x, z: TEA_HOUSE.z },
  { id: 'bridge-creak', x: 7, z: -8 },
  { id: 'calf-call', x: YAK_SHED.x, z: YAK_SHED.z },
  { id: 'wind-foot', x: -34, z: 28 },
]));

/** The timing numbers the spec gives: the needs-two give-up (90 s, off by default), the gust (a slow swell now and then, no fixed period given), and the two-radius (0.9 m). */
export const TIMING = freeze({
  needsTwoGiveUpS: 90, // the hold-the-calf moment gives up by itself after this long (nobody is stuck)
  twoRadiusM: 0.9, // each cat stands on a mark within this of the pair s centre
});

/** Counts for the life: how many of each creature the builders place. The snow leopard cub is a count only: one flat cell that appears at the lookout bench and stays in view; it never moves toward her, makes no sound, and is never a job target. */
export const LIFE_COUNTS = freeze({
  calves: 1, // the yak calf, the only creature that follows
  mothers: 1, // its mother, grazing in the pen, no follow
  leopardCubs: 1, // one flat cell at the far crag (look only, never a goal)
});
