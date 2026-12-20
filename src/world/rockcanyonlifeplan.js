// =============================================================================
// ROCK CANYON: THE LIFE PLAN (slice 2 data). Where each creature stands or wanders, where each job or
// errand starts and ends, the ambient sound spots, and the count and timing numbers the spec gives: pure
// data and pure functions (no DOM, no THREE, no imports except the slice 1 plan file). The cast is animals
// only (the spec's D5): a fox kit as the lead, a camel calf at rest beside a trough, two far camels at a
// distance, no person, no costume, no ride, no caravan, no tent. Every point is { x, z }, inside the bounds,
// off every collider, out of water, and on ground the cat can walk to (or within 2 m of an object's edge).
// No real names of people, no real writing, nothing the spec's respect section rules out. Slice 2 has no
// story and no words, so none are invented here.
// =============================================================================

import { ROCKCANYON_BOUNDS, ROCKCANYON_SPAWN, SPRING, CISTERN, HALL, ECHO_STONES, LAMP_WALL, TERRACE, onFloor, onPath, pathGap, canyonColliders } from './rockcanyonplan.js';

const freeze = Object.freeze;

// ---- the cast: animals only (the spec's D5). Each is a spot plus a short route as arrays of { x, z }. ----
/** The fox kit: the lead. It starts at the entrance and trots along the channel (the spec's "Follow the water" job). */
export const FOX_KIT = freeze({
  spot: freeze({ x: -50, z: 4.6 }), // where the kit starts: near the spring, on the floor
  route: freeze([[{ x: -50, z: 4.6 }, { x: -44, z: 4 }, { x: -36, z: 2.8 }, { x: -28, z: -0.2 }, { x: -20, z: 1 }, { x: -12, z: 3.8 }, { x: -4, z: 4 }, { x: 4, z: 2 }, { x: 12, z: -3 }, { x: 18, z: -12 }]]), // the kit's trot: along the channel to the cistern
});
/** The camel calf: at rest beside a trough, never ridden, never blocking a path or a hop-off spot. */
export const CAMEL_CALF = freeze({
  spot: freeze({ x: -46, z: -5.2 }), // where the calf rests: beside the trough, off the path
  trough: freeze({ x: -46, z: -6.4 }), // the trough beside the calf (a working-community object, not scenery)
  route: freeze([[{ x: -46, z: -5.2 }, { x: -45, z: -4.4 }]]), // the calf's short amble: a step or two, never a load, never a whip
});
/** The two far camels: at a distance, calm, never ridden, never a caravan. */
export const FAR_CAMELS = freeze([
  freeze({ spot: freeze({ x: 30, z: -28 }), route: freeze([[{ x: 30, z: -28 }, { x: 32, z: -27 }]]) }), // the first far camel: standing, at a distance
  freeze({ spot: freeze({ x: 34, z: -30 }), route: freeze([[{ x: 34, z: -30 }, { x: 36, z: -29 }]]) }), // the second far camel: standing, at a distance
]);

// ---- the jobs: where each job or errand starts and ends (the spec's section 4; no words, no story) ----
/** "Follow the water": listen at the spring, follow the kit along the channel, reach the cistern's rim stone. */
export const JOB_FOLLOW_WATER = freeze({
  start: freeze({ x: -52, z: 5.2 }), // the spring: the trickle to listen to
  mid: freeze({ x: -20, z: 1.6 }), // the channel's middle: where the kit trots
  end: freeze({ x: 21, z: -15.5 }), // the cistern's rim stone: the reach
});
/** "Echo a tune": listen, repeat the three echo stones, reach the door's lamp bowl. */
export const JOB_ECHO = freeze({
  start: freeze({ x: 10, z: -14.5 }), // the first echo stone: the listen
  stones: freeze(ECHO_STONES.map((s) => freeze({ x: s.x, z: s.z }))), // the three stones, in order (the repeat game)
  end: freeze({ x: 12.5, z: -16.3 }), // the hall door's lamp bowl: the reach
});
/** "Carry a clay jar up the steps": carry a jar from the potter's shelf to the cistern terrace; the stairs are walked. */
export const JOB_CARRY_JAR = freeze({
  start: freeze({ x: -30, z: -6.5 }), // the potter's shelf: where the jar is taken
  end: freeze({ x: 19, z: -12.5 }), // the cistern terrace: where the jar is set down
});
/** "Light the lamp wall": reach the lamp wall; a needs-two moment (two stones, two cats, 1 s) that solo play skips by give-up. */
export const JOB_LIGHT_LAMP = freeze({
  start: freeze({ x: 19, z: -1 }), // the stair foot: where she starts
  end: freeze({ x: 22.5, z: -13.5 }), // the lamp wall: the reach (the story's finish)
});

// ---- the ambient sound spots: where the canyon's quiet sounds come from (no clock, no random) ----
/** The trickle at the spring, the kit's paws on the channel, the calf's breath, the lamp wall's flame: all calm, all at most 0.2 level. */
export const SOUND_SPOTS = freeze([
  freeze({ x: -52, z: 5.2, kind: 'trickle' }), // the spring's trickle: the first sound
  freeze({ x: -20, z: 1.6, kind: 'paws' }), // the kit's paws on the channel: a soft trot
  freeze({ x: -46, z: -5.2, kind: 'breath' }), // the calf's breath: a calm, working animal
  freeze({ x: 22.5, z: -13.5, kind: 'flame' }), // the lamp wall's flame: the story's finish
]);

// ---- the counts and timings the spec gives (section 3 and section 5): pure numbers, no clock ----
/** The echo layer's numbers: the answer's delay, the level cap, the answer gap, the wave gap. */
export const ECHO_TIMING = freeze({
  answerDelay: 0.34, // the answer's delay: fixed at about 0.34 s, never shortens (the spec's D4c)
  answerLevel: 0.2, // the answer is never louder than the call: level at most 0.2 (the spec's D4a)
  answerGap: 2.5, // at most one answer per 2.5 s (the spec's D4b, CE.waveGap)
  waveGap: 2.5, // the returning wave's gap (the spec's CE.waveGap)
});
/** The camel's care numbers: the distance it keeps from her, the never-ridden rule. */
export const CAMEL_CARE = freeze({
  keepDistance: 1.5, // the camel keeps 1.5 m from her (the Dune doc's rule, the spec's D5)
  neverRidden: true, // the camel is never ridden, never a load, never a whip (the spec's D5)
});
/** The cast's counts: one fox kit, one camel calf, two far camels, no person (the spec's D5). */
export const CAST_COUNTS = freeze({
  foxKits: 1, // the fox kit: the lead (a placeholder name, chosen with a native speaker)
  camelCalves: 1, // the camel calf: at rest beside a trough
  farCamels: 2, // the two far camels: at a distance, calm
  people: 0, // no person: the spec's D5 says animals only (the owner decides on any person)
});
