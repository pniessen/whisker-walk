// =============================================================================
// AURORA ICE BAY: THE LIFE PLAN (slice 2 data). Pure data and pure functions
// only: no THREE, no DOM, no clock, no imports beyond the slice 1 plan. What
// moves when nothing is happening, from the design spec sections 2-6: the
// penguin colony rings its ledges (12 standing, 4 belly-sliding down the
// groove as pooled atlas cells, 0 triangles); Fizz, the chick who cannot
// slide yet, watches at the top and copies a little more each run (the spec
// s 4 s four-run beat, in memory only, never saved); the seal pup waits near
// the lookout and flaps happily when the fish arrives; the fish sits on a
// floe by the slide s finish (the one carry, s 5 item 3, which may be cut).
// The jobs are the spec s 5 set: the slide, the Fizz beat, the fish to the
// pup, and the quiet aurora watch at the lookout (sitting is the whole
// thing). The care rules are honored (the spec s 1 and s 8, binding): no
// fail and no stuck; the floes the cat hops between are the shore-side line,
// never a gap she can fall through; the ice cave is dressing and a glow with
// no saved find; nothing real is named and no save key is invented.
// =============================================================================

import { COLONY, LEDGES, SLIDE_START, LOOKOUT, BENCH, FLOES, CAVE, CROSS } from './auroraplan.js';

const freeze = Object.freeze;

/** The penguins: where each of the twelve stands on its ledge, one atlas cell each, ringing the open middle of the colony (the spec s 6). */
export const PENGUIN_SPOTS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: -27, z: 4 }, { x: -25.5, z: 10 }, { x: -20, z: 12.5 }, { x: -25, z: -1 }, { x: -18, z: 1 },
  { x: -24, z: 6 }, { x: -22, z: 11 }, { x: -19, z: 10 }, { x: -23, z: 2 }, { x: -20, z: 3 },
  { x: -26, z: 8 }, { x: -18.5, z: 5 },
]));

/** The four belly-sliders: the line they slide down the groove in, start to finish, one cell each (the spec s 4: the colony slides in a line while Fizz watches). */
export const SLIDER_LINE = freeze(/** @type {{ x: number, z: number }[]} */ ([
  { x: 22, z: 14 },
  { x: 21.5, z: 3 },
  { x: 12, z: -2.5 },
  { x: 6, z: -12 },
  { x: -4, z: -13.5 },
  { x: -11, z: -7 },
  { x: -13, z: 2 },
]));

/** Fizz s spot: at the top of the groove, where the chick watches the colony slide and cannot yet follow (the spec s 4); she moves only within one walk, in memory, never saved. */
export const FIZZ_SPOT = freeze({ x: -21, z: 9 });

/** The seal pup s spot: on the ice near the lookout, where it flaps happily and gives her a puff of spray when the fish arrives (the spec s 5 item 3). */
export const SEAL_PUP_SPOT = freeze({ x: 18, z: -18 });

/** The fish s floe: the shore-side floe by the slide s finish where the fish sits before the one-hop carry (the spec s 5 item 3: never a gap she can fall through). */
export const FISH_FLOE = freeze({ x: FLOES[3].x, z: FLOES[3].z });

/** The job "Bring a fish to the seal pup" start: the fish s floe, by the slide s finish (the spec s 5 item 3). */
export const JOB_FISH_START = freeze({ x: FLOES[3].x, z: FLOES[3].z });

/** The job "Bring a fish to the seal pup" end: the pup s spot near the lookout, where the carry ends and the pup flaps (the spec s 5 item 3). */
export const JOB_FISH_END = freeze({ x: 18, z: -18 });

/** The job "Watch the aurora from the lookout" spot: the bench on the deck, facing north; sitting is the whole thing, a quiet rest with the 90 s show (the spec s 3 and s 5 item 4). */
export const JOB_AURORA_SPOT = freeze({ x: BENCH.x, z: BENCH.z });

/** The ambient sound spots: the ice cave s mouth (the glow, a soft hush), the bay s edge by the floes (the water lapping) and the arrival lamps (the wind over the snow). Calm and low; nothing can startle (the spec s 5 and s 6). */
export const SOUND_SPOTS = freeze(/** @type {{ id: string, x: number, z: number }[]} */ ([
  { id: 'cave-hush', x: CAVE.x, z: CAVE.z + 3.2 },
  { id: 'bay-edge', x: 7, z: -29.5 },
  { id: 'arrival-wind', x: -2.4, z: 22 },
]));

/** The timing numbers the spec gives: the slide s speed limits (vMin 4, vMax 9 m/s, lane half 1.7 m), its six gold gates (praise only, no timer), the aurora show at the lookout held 90 s instead of 60 s, and Fizz s four-run beat (the spec s 2, s 3, s 4). */
export const LIFE_TIMING = freeze({
  slideVMin: 4,
  slideVMax: 9,
  slideLaneHalfM: 1.7,
  slideGates: 6,
  auroraHoldS: 90,
  fizzRuns: 4,
});

/** The life counts: twelve penguins stand in the colony, four slide down the groove, Fizz is one chick, and the seal pup is one; all are pooled atlas cells with 0 triangles and 0 meshes (the spec s 6). */
export const LIFE_COUNTS = freeze({
  penguins: 12,
  sliders: 4,
  fizz: 1,
  sealPups: 1,
});
