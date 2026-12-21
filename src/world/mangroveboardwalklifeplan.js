// =============================================================================
// MANGROVE BOARDWALK: THE LIFE PLAN (slice 2 data). Pure data and pure
// functions only: no THREE, no DOM, no clock, no imports beyond the slice 1
// plan. What moves when nothing is happening, from the design spec sections
// 4-7: the heron stands at the Heron Bend s post and steps between a few marks
// (the spec: it lets her come to about 2 m before stepping to the next post,
// section 4.2); the crabs are reacting scenery on the mud flat, never targets
// (care rule 1, section 4.3); the keeper cat of the hut is a story figure and
// is named nowhere in this data (the spec marks the name a placeholder,
// section 6); fireflies are a count only and the story owns them (section 6,
// slice 4). The care rules are honored: no hunting and no catching, the place
// registers no prey, nothing frightening in the water, no fail and no stuck,
// the tide never moves under her, and no real place, person or animal
// sanctuary is named.
// =============================================================================

import { HERON_BEND, crabBurrows } from './mangroveboardwalkplan.js';

const freeze = Object.freeze;

/** The burrow rows to watch: the seeded mud-flat burrows, taken from the slice 1 plan (never copied); watching them is a sit, never a catch (the spec s 7, J1). */
export const BURROW_ROWS = freeze(crabBurrows().map((b) => freeze({ x: b.x, z: b.z })));

/** The heron s spot: beside its post at the Heron Bend, just under 2 m clear of the post s edge, so she can come near without crowding it (the spec s 4.2). */
export const HERON_SPOT = freeze({ x: -13, z: -1.5 });

/** The heron s route: between the post and a mark just over 2 m off it, stepping aside when she comes (the spec s 4.2); a short wander, never a chase. */
export const HERON_ROUTE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -13, z: -1.5 },
  { x: -12.5, z: -0.5 },
  { x: -13, z: -1.5 },
]));

/** The job "Name the heron's post" start: the Heron Bend platform, where she looks for the heron. */
export const JOB_HERON_START = freeze({ x: HERON_BEND.x, z: HERON_BEND.z });

/** The job "Name the heron's post" end: a sit within 3 m of the heron s post, on the boardwalk, clear of it; done at two tide levels (the spec s 7, J2). */
export const JOB_HERON_END = freeze({ x: -13, z: -0.6 });

/** The job "Count the crab doors" start: the Long Walk s head, west of G1, where the counting begins; no catching (the spec s 7, J1). */
export const JOB_CRAB_START = freeze({ x: -48, z: 0 });

/** The job "Count the crab doors" end: the mud-flat ribbon by the last burrow row, where the count ends and she heads back up the stair. */
export const JOB_CRAB_END = freeze({ x: 7.76, z: 5.34 });

/** The ambient sound spots: the sea to the east, the freshwater stream to the west, the heron s post, and the mud flat s crab shore. Calm and low; nothing here can startle (the spec s 4.3, care rule 2). */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'sea-east', x: 50, z: -8 },
  { id: 'stream-west', x: -54, z: -4 },
  { id: 'heron-post', x: -13, z: -1.5 },
  { id: 'crab-shore', x: 0, z: 19 },
]));

/** The tide clock numbers (the spec s 5): pure, period 12.42 h, high water at 06:12 and 18:37; eased over 10 minutes in steps of 5 minutes (care rule 4: it never moves under her). */
export const TIDE_CLOCK = freeze({
  periodH: 12.42,
  highA: { h: 6, m: 12 },
  highB: { h: 18, m: 37 },
  easeMinutes: 10,
  easeStepMinutes: 5,
});

/** The life counts: the crabs and the mudskippers are reacting scenery only (care rule 1), the heron is one bird that steps aside, and the fireflies are a story count (the spec s 6) that this data never places. */
export const LIFE_COUNTS = freeze({
  crabs: BURROW_ROWS.length,
  mudskippers: 4,
  herons: 1,
  fireflies: 2,
});
