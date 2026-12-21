// =============================================================================
// STILLWATER GARDEN: THE LIFE PLAN (slice 2 data). What moves when nothing is
// happening, from the design spec section 4: Moss the turtle begins in the
// moss garden and follows a calm cat; the heron stands on its rock, wades a
// few steps and steps aside; the koi swim slow seeded loops on the water (a
// count only: a fish gets no walkable point); dragonflies skim the pond (a
// count only, a pooled sprite). Pure data: no THREE, no clock, no imports
// beyond the slice 1 plan. Cultural care honored: a garden, not a religion;
// no shrine, no sacred gate, no statue, no incense or bell-ringing, no
// offerings, no monk, no people at all, no tea ceremony acted out, no
// Japanese words in any name here.
// =============================================================================

import { HERON_ROCK, MOSS, BENCH } from './templegardenplan.js';

const freeze = Object.freeze;

/** Moss the turtle: where she begins in the moss garden, between its mounds, on the soft walkable ground. */
export const MOSS_SPOT = freeze({ x: 24.5, z: -1 });

/** Moss s short wandering route: a slow little wander among the moss mounds, each point clear of every boulder and basin. */
export const MOSS_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 24.5, z: -1 },
  { x: 26.5, z: -4 },
  { x: 27.5, z: 0.5 },
  { x: 24.5, z: 2.5 },
]));

/** The heron s wading spots: a few steps from its rock into the shallows and back (the rock itself is the plan s; it wades, never hunts, never is caught). */
export const HERON_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -11.2, z: -3.2 },
  { x: -12.4, z: -1.5 },
]));

/** The job "Sit with the koi" spot: on the pond s south bank, where the cat sits and the koi gather within about 3 m of the bank. */
export const JOB_KOI_SPOT = freeze({ x: -4, z: 8.6 });

/** The ambient sound spots: the kettle s steam on the veranda (the veranda s front edge), the grove path by the bench, and the pond bank. */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'kettle', x: 13.2, z: -7.6 },
  { id: 'grove-breeze', x: -17.5, z: -6 },
  { id: 'pond-bank', x: -4, z: 9.1 },
]));

/** Timing numbers the spec gives: the koi gather drift time, the sit-still hold, the gather window, the reduced-motion rule of no drift, all seconds. */
export const TIMING = freeze({
  koiGatherS: 6, // a loose ring of koi drifts in and waits within about this long of her crouching
  koiSitS: 3, // the job asks for sitting still about this long
  koiGatherWindowS: 10, // the gathering normally brings all three colours in about this long
});

/** Counts for the life: how many of each living thing the builders place. The koi (a count only: three colours, no walkable point) and the dragonflies (a pooled sprite, no spot) are counts. */
export const LIFE_COUNTS = freeze({
  turtles: 1, // Moss
  herons: 1, // the heron on its rock
  koi: 9, // about nine koi, three colours
  dragonflies: 1, // a pooled sprite skimming the pond (off on the bare rung)
});
