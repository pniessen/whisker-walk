// =============================================================================
// THE REDWOOD HOLLOW: THE LIFE PLAN (slice 2 data). What moves when nothing
// is happening, from the design spec sections 5-6: a Steller s jay that hops
// the porch rail and calls down the trail (never faster than a walk, it waits
// when she falls behind); five slugs that have each slid a little from a
// hiding spot along the trail (touching each is a find, not a dig); the creek
// and the high wind and drips as ambient sound; and the shy deer that goes
// away, never chases (a count only: no spot near any path). Pure data: no
// THREE, no clock, no imports beyond the slice 1 plan. No scary by rule: no
// bear or any clawed animal but the cat, no thunder, no dark, no night, no
// spider; nothing is named for a real place; no ranger is shown or named.
// =============================================================================

import { SLUG_MEADOW, CABIN } from './redwoodfogplan.js';

const freeze = Object.freeze;

/** The jay s porch spot: on the cabin s porch rail, where it hops before it flies up the trail. */
export const JAY_PORCH = freeze({ x: CABIN.porch.x, z: CABIN.porch.z });

/** The jay s trail spot: where it waits for her on the trail at the slug meadow (its fly line is the trail; it never goes faster than a walk). */
export const JAY_TRAIL = freeze({ x: -6, z: 12 });

/** The slug hiding spots: five spots around the slug meadow s fern side, each a little slid from a hiding place (a find, not a dig). */
export const SLUG_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -12, z: -12 },
  { x: -10, z: -16 },
  { x: -6, z: -13 },
  { x: -4, z: -17 },
  { x: -8, z: -11 },
]));

/** The job "Follow the jay" start: the cabin porch, where the jay begins its hop up the trail. */
export const JOB_JAY_START = freeze({ x: CABIN.porch.x, z: CABIN.porch.z });

/** The job "Follow the jay" end: the slug meadow, where the jay lands and waits. */
export const JOB_JAY_END = freeze({ x: SLUG_MEADOW.x + 2, z: SLUG_MEADOW.z + 2 });

/** The ambient sound spots: the creek water, the drips under the Big Trees, and the jay on the porch. Low and calm: nothing can startle. */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'creek', x: -20, z: 11 },
  { id: 'drips', x: -12, z: 8 },
  { id: 'jay', x: CABIN.porch.x, z: CABIN.porch.z },
]));

/** The fog numbers the spec gives (section 4, all est., tuned from pictures): a slow sine of about 90 s, low and high fog distances, and the never-dark floors. */
export const FOG = freeze({
  cycleS: 90, // the slow sine of the walk s own second
  lowNearM: 22, // low fog: near
  lowFarM: 85, // low fog: far (the tops show)
  highNearM: 6, // high fog: near
  highFarM: 38, // high fog: far (a glowing room)
  farFloorM: 35, // far is never under this, so the cat, the path and the next trunk are always clear
  nearFloorM: 5, // near is never under this
});

/** Counts for the life: how many of each creature the builders place. The shy deer gets a count only: it goes away if she runs and never chases, so it has no walkable spot here. */
export const LIFE_COUNTS = freeze({
  jays: 1, // the jay, the story s caller
  slugs: 5, // the slugs of the trail job
  deer: 1, // the shy deer (a count only; never near a path)
});
