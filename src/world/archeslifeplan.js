// The Stone Windows (Arches) — slice 2 LIFE plan: where each creature stands or wanders, and the
// ambient sound spots. PURE DATA. Imports only the slice 1 plan file (src/world/archesplan.js);
// never copies its numbers. North is -z, east is +x, metres. No THREE, no clock, no DOM, no
// Math.random. ASCII map (N up; the landing is south-west, the walk climbs north-east):
//
//   N: the north wall (a 4 m rise); the LONG SPAN along it (the path runs under); the ravens in the wind
//   the fin maze (six fins): Rusk waits at the first fin's ramp; the wren's falling song at the ends
//   the herd of three bighorn waits on the open slickrock west of the maze (far from the crust)
//   the pothole flats: the tiny life in the dishes after the short shower; the lizard on the slickrock
//   the landing shelf (SPAWN): the wind across it; the bowl and the frame stone to the north-east
//   S: the west slope — the kit fox stays far and shy up here, never near the path
//
// Cultural care (spec section 7's rules are binding): NO rock art, in any form (rule 1) — this file
// names and places nothing like one; ANIMALS ONLY, no people, no ranger, no tourists, no flag
// (rule 4); no scary weather (rule 5) — nothing here is a flood or a thunder; the crust gardens are
// left alone (rule 2) — every point below is on slickrock, none inside a garden; the arches are
// never climbed (rule 3) — no point stands on an arch. Rusk is the spec's own made-up name; no real
// person, place, arch or writing appears. Slice 2 has NO STORY and no job words: the three jobs
// (spec section 6) are slice 3, and this file invents no story or words.
import {
  ARCHES_BOUNDS, ARCHES_SPAWN, LANDING, LONG_SPAN, BOWL, FINS, POTHOLE_FLATS,
  potholes, pathGap, onPath, inWater,
} from './archesplan.js';

const freeze = Object.freeze;

// ---- Rusk, the lead: a young desert bighorn lamb (the spec's own made-up name; she is never armed, never butts); she waits at the first fin's ramp and bounds along the slickrock line (spec sections 1, 5, 6) ----
/** Rusk: the spot at the first fin's rounded ramp end plus a short lead route along the slickrock line. { x, z } metres. */
export const RUSK = freeze({
  spot: freeze({ x: FINS[0].x + 3.6, z: FINS[0].z0 - 1.4 }), // just south of the first fin's rounded end, the ramp she climbs on foot
  route: freeze([ // a short lead route: up the slickrock line toward the flats, and back along it
    freeze({ x: FINS[0].x + 0.5, z: FINS[0].z0 - 3.5 }),
    freeze({ x: FINS[2].x - 3.2, z: FINS[2].z0 - 4.2 }),
    freeze({ x: FINS[0].x - 2.8, z: FINS[0].z0 - 2.2 }),
  ]),
});
// ---- The herd: three desert bighorns who have gone up to wait for rain on the open slickrock west of the fin maze; they stay far from the crust gardens (spec section 5 beat 1, section 8's life row) ----
/** The herd's waiting spots on the open slickrock west of the maze, clear of every crust garden. { x, z } metres. */
export const HERD = freeze([
  freeze({ x: FINS[0].x - 14, z: FINS[0].z0 + 14 }), // on the open slickrock between the flats and the maze, well west of the crust
  freeze({ x: FINS[0].x - 16, z: FINS[0].z0 + 16.5 }),
  freeze({ x: FINS[0].x - 12, z: FINS[0].z0 + 11.5 }),
]);
// ---- The collared lizard: does push-ups on the open slickrock, never on crust (spec sections 6, 7 rule 2) ----
/** The lizard's push-up spot on the slickrock south of the fin maze, clear of the crust gardens. { x, z } metres. */
export const LIZARDS = freeze([
  freeze({ x: FINS[3].x - 3.2, z: FINS[3].z0 - 5.2 }), // open slickrock south of the maze, on the warm rock in the sun
]);
// ---- The kit fox: stays far and shy, up on the west slope away from the path; she never comes near the cat (spec section 6) ----
/** The kit fox: her shy spot on the west slope plus a short route farther up it, away from the slickrock line. { x, z } metres. */
export const FOX = freeze({
  spot: freeze({ x: ARCHES_BOUNDS.minX + 4, z: 10 }), // up on the long gentle west slope, far from the path and the landing
  route: freeze([ // a short route farther up the slope; she keeps her distance
    freeze({ x: ARCHES_BOUNDS.minX + 5, z: 7 }),
    freeze({ x: ARCHES_BOUNDS.minX + 3, z: 13 }),
  ]),
});
// ---- The ravens: two who play in the wind along the north wall, near the Long Span (spec sections 6, 10 slice 2) ----
/** The ravens' windy spots by the north wall, under the Long Span's reach. { x, z } metres. */
export const RAVENS = freeze([
  freeze({ x: LONG_SPAN.minX - 5, z: LONG_SPAN.z - 1.6 }), // west of the Long Span, where the wind comes off the rise
  freeze({ x: LONG_SPAN.maxX + 1, z: LONG_SPAN.z - 2 }), // east of it, on the open slickrock by the north wall
]);
// ---- The canyon wren: one bird whose falling song is the hidden window's cue; she sings at the fin ends, never hunted (spec sections 4, 5, 6) ----
/** The wren's singing spots at the north ends of the first and last fins. { x, z } metres. */
export const WREN_SPOTS = freeze([
  freeze({ x: FINS[0].x + 2.8, z: FINS[0].z1 + 0.4 }), // just off the first fin's rounded north end
  freeze({ x: FINS[5].x + 0.4, z: FINS[5].z1 + 1.4 }), // just off the last fin's rounded north end, near the maze's exit
]);
// ---- The tiny pool life: fairy shrimp, a tadpole and a snail appear in the rain dishes after the short shower (spec sections 4, 5 beat 5, 10 slice 2); the spots are the first two dishes' rims ----
/** The tiny pool-life spots: the rims of the first two rain dishes in the pothole flats, where the life appears after the shower. { x, z } metres. */
export const POOL_LIFE = freeze(potholes().slice(0, 2).map((p) => freeze({ x: p.x, z: p.z })));
// ---- The frame stone's sit spot: the worn stone on the bowl's east rim where the cat sits and the arch frames the sun (spec section 4); the spot is the slickrock a step off the stone, never on an arch (rule 3) ----
/** The frame sit spot: the slickrock a step off the frame stone, toward the bowl's middle. { x, z } metres. */
export const FRAME_SIT = freeze({ x: BOWL.x + 6.4, z: BOWL.z });
// ---- Ambient sound: wind across the landing shelf, wind through the hop gaps, the wren's falling song, the wind under the Long Span, the soft drip in a filled dish (spec sections 4, 10 slice 2) ----
/** The ambient sound spots: wind on the shelf and in the gaps, the wren's song, the wind under the Long Span, the drip in the first filled dish. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: LANDING.x - 2, z: LANDING.z - 2 }), // the wind across the landing shelf
  freeze({ x: FINS[3].x - 2.8, z: FINS[3].z0 - 1.6 }), // the wind through the hop gaps, south of the maze
  freeze({ x: WREN_SPOTS[0].x, z: WREN_SPOTS[0].z }), // the canyon wren's falling song at the first fin's north end
  freeze({ x: -19, z: LONG_SPAN.z }), // the wind under the Long Span, on the loop path
  freeze({ x: potholes()[0].x, z: potholes()[0].z }), // the soft drip in the first rain dish after the shower
]);
// ---- Counts the spec's slice 2 names (spec section 8's life row: Rusk plus three bighorn; the lizard, fox, ravens and wren of section 6; no numbers are given for the lizard or the ravens, so one lizard and two ravens are my pick — see results/T46.md) ----
export const LIFE_COUNTS = freeze({ rusks: 1, bighorn: 3, lizards: 1, foxes: 1, ravens: 2, wrens: 1 });
