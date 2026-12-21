// =============================================================================
// DUNE OASIS: THE LIFE PLAN (slice 2 data). Pure data and pure functions
// only: no THREE, no DOM, no clock, no imports beyond the slice 1 plan. The
// design spec s 9 puts the camel rig, its shade task, Sahar and the caravan s
// idle life in slice 3 (life), so this data carries only what slice 1 already
// named as idle life: the camel s idle wander spots round the camp (it is
// decoration that moves, never a block: it keeps 1.5 m from her and the
// paths, s 5 rule 6), the shade patches it ambles to when she walks near (the
// gentle follow, no time limit), and the ambient sound spots: the cooking
// fire, the water jars, the pool s edge and the wind over the flats. The
// care rules are honored (the spec s 5, binding): the camel never comes at
// her, never blocks her and is never needed; the dig is a prompt on a mound,
// never a hole; sand slows to at least 65 % and never traps; there is no fail
// and no stuck anywhere in this data.
// =============================================================================

import { CAMP, FIRE, POOL } from './dunesplan.js';

const freeze = Object.freeze;

/** The camel s idle spots: open sand inside the camp floor, away from the tents, the fire and the trough, where the camel stands and shifts weight when nothing is happening (the spec s 5 rule 6: it keeps 1.5 m from her and the paths). */
export const CAMEL_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -19, z: 20 },
  { x: -24, z: 12 },
  { x: -30, z: 17 },
]));

/** The camel s shade patches: the shaded corners of the camp it ambles to when she walks near (the spec s 5 rule 6: a gentle follow with no time limit; the tent sides and the awning s shade). */
export const SHADE_PATCHES = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -30, z: 17 },
  { x: -20, z: 28 },
  { x: -28, z: 13 },
]));

/** The ambient sound spots: the cooking fire in the camp, the water jars by the tent, the pool s north shore and the open flats to the west. Calm and low; nothing here can startle (the spec s 2: the camp, the pool, the wind). */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'camp-fire', x: -24, z: 27 },
  { id: 'water-jars', x: -13.5, z: 20 },
  { id: 'pool-edge', x: 22, z: 7 },
  { id: 'west-flats', x: -34, z: 0 },
]));

/** The timing numbers the spec gives for the idle life: the camel keeps 1.5 m from her and the paths (s 5 rule 6); the shade task has no timeout; the dig is about 2 s of pawing and can never fail, never needs a tool and never has a timer (s 3). */
export const LIFE_TIMING = freeze({
  camelKeepOutM: 1.5,
  shadeTimeoutS: null, // the shade task has no time limit (the spec s 5 rule 6)
  digS: 2, // about 2 s of pawing, then the puff (the spec s 3)
});

/** The life counts: three camels at most on the high rung (one on the lite rung, the spec s 6); the herd is not here, the camp is still; the dig mounds hold the three jar pieces (s 4). */
export const LIFE_COUNTS = freeze({
  camelsMax: 3,
  camelsLite: 1,
  jarPieces: 3,
});
