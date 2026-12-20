// Kettle Quay (Istanbul Cats) — slice 2 LIFE plan: the strays' spots (at most 12, all
// gentle, all fed), the six people's doorway spots, the birds and the ambient sound spots.
// PURE DATA. Imports only the slice 1 plan file (src/world/istanbulcatsplan.js); never
// copies its numbers. North is -z, east is +x, metres. No THREE, no clock, no DOM, no
// Math.random. ASCII map (N up; the strait is the south edge, the railing continuous):
//
//   THE TERRACES (north): pigeons at two parapet points; a terrace stray mid-terrace
//   THE TEA GARDEN (east): the pair on the cat walls, the two terrace strays below
//   THE LANE (centre-west): the very old cat in the sunny window; the kitten with its
//        sleeping mother near door 5; the five people at their doors
//   THE QUAY (z 24..36): the stray on a crate at the fish corner, the stray under a
//        bench, the gulls on the railing, the fishmonger at his door
//   THE FERRY (west): the cat on the ferry's rail; the deckhand tying the rope
//   S: the spawn on the promenade in front of the fish corner
//
// Cultural care (spec section 2 is binding): C1 no costume (no hat, head-covering or
// garment parts in this data — none is named here); C2 the six are people with jobs and
// habits, none is the joke; C3 the given names are the spec's placeholders and stand in
// the code's cast list, not in this data file — this file names no person at all, only
// door spots keyed to the plan's own door ids; C4 no place of worship holds any point;
// C5 the sounds are footsteps, a kettle, a murmur and the ferry's own three-note tune —
// no call to prayer, no worship sound; C6 no brands, no flags, no real script; C7 the
// plates hold cat-safe things (slice 2 code) and the lane's spices are for looking and
// smelling, never on a plate; C9 no poverty, no begging, the strays are well-fed and
// calm, none hurt, thin or sick; C11 no foreign words at all — this file names no words.
// The story (spec section 7) is slice S3; this file invents no story. No more than three
// people are visible at a time; that is slice 2 code's gate, not this data's.
import {
  LANE_DOORS, BENCHES, CRATES, FERRY,
} from './istanbulcatsplan.js';

const freeze = Object.freeze;
const door = (/** @type {string} */ id) => /** @type {{ id: string, x: number, z: number }} */ (LANE_DOORS.find((d) => d.id === id)); // a door's own spot from the plan, so this file never copies its numbers

// ---- The strays (at most 12, all gentle, all fed; C9): a pair on the tea garden's walls, one on a crate at the fish corner, one under a bench, two on the terraces, a kitten with its sleeping mother near door 5, a very old cat in the lane's sunny window, one on the ferry's rail: nine spots for the spec's named set, none fighting, fleeing or begging ----
/** The tea garden pair: a stray on each of the garden's two cat walls (its spots a step off the wall's own run). { x, z } metres. */
export const GARDEN_PAIR = freeze([
  freeze({ x: 22, z: -5.2 }), // on the garden's north cat wall, its west half
  freeze({ x: 38, z: -5.2 }), // on the same wall's east half, the path's gap between them
]);
/** The fish corner's crate stray: on a crate at the fish corner's west edge, a step off the promenade. { x, z } metres. */
export const CRATE_STRAY = freeze({ x: CRATES[0].x - 1.5, z: CRATES[0].z - 3 });
/** The bench stray: under the promenade's west bench, on its own path edge. { x, z } metres. */
export const BENCH_STRAY = freeze({ x: BENCHES[0].x, z: BENCHES[0].z - 2.3 });
/** The two terrace strays: one mid-terrace and one low on the terraces' south band, both gentle and fed. { x, z } metres. */
export const TERRACE_STRAYS = freeze([
  freeze({ x: -30, z: -20 }), // mid-terrace, by the laundry lines' west end
  freeze({ x: 10, z: -30 }), // the terraces' upper band, east of centre
]);
/** The kitten with its mother: the mother sleeps near door 5 (the plan's own door); the kitten stays by her. { spot: { x, z } } metres. */
export const KITTEN_MOTHER = freeze({ spot: freeze({ x: door('d5').x + 1.4, z: door('d5').z - 1 }) });
/** The very old cat in the lane's sunny window: a rest and one line (slice 2 code); her spot is the lane's west wall, mid-lane. { x, z } metres. */
export const OLD_CAT = freeze({ x: door('d5').x + 5.4, z: 10 });
/** The ferry rail cat: on the tied ferry's deck near its rail, watching the water. { x, z } metres. */
export const FERRY_RAIL_CAT = freeze({ x: FERRY.x - 3, z: FERRY.z - 2.5 });
// ---- The six people's doorway spots (slice S2 only; names and lines are the spec's placeholder cast list in code, never in this data; none chases, scolds or sells to the cat): one spot each, keyed to the plan's door ids ----
/** The six people's spots: each stands in its own doorway (d1 baker, d2 spice seller, d3 fishmonger, d4 tea-garden keeper, d5 the laundry above the lane, d6 the ferry deckhand); { x, z } metres. */
export const PEOPLE_SPOTS = freeze([
  freeze({ id: 'd1', x: door('d1').x, z: door('d1').z - 1.2 }), // the baker at her step (door 1)
  freeze({ id: 'd2', x: door('d2').x, z: door('d2').z - 1.2 }), // the spice seller at his door (door 2)
  freeze({ id: 'd3', x: door('d3').x, z: door('d3').z - 1.2 }), // the fishmonger at the fish corner (door 3)
  freeze({ id: 'd4', x: door('d4').x, z: door('d4').z + 1.4 }), // the tea-garden keeper at the garden's wall (door 4)
  freeze({ id: 'd5', x: door('d5').x, z: door('d5').z - 1.2 }), // the one who hangs the washing, above the lane (door 5)
  freeze({ id: 'd6', x: door('d6').x, z: door('d6').z }), // the ferry deckhand, tying the rope (door 6)
]);
// ---- The birds: gulls on the quay's railing (bob and turn heads), pigeons on the terraces, a few swifts at dusk (a sky behaviour, no ground spot); never hunted or harmed ----
/** The gulls' quay spots: two perches on the quay's edge a step inside the railing (the railing is the water's line, so a gull's spot stays on the quay's dry side). { x, z } metres. */
export const GULLS = freeze([
  freeze({ x: 12, z: 35.6 }), // the railing's mid-east stretch, near the fish corner
  freeze({ x: -2, z: 35.6 }), // the railing's mid-west stretch, out of the ferry's line
]);
/** The pigeons' terrace spots: two parapet points on the terraces. { x, z } metres. */
export const PIGEONS = freeze([
  freeze({ x: -40, z: -20 }), // the terraces' west end, by the laundry line's end
  freeze({ x: 20, z: -20 }), // the terraces' east-centre, by the flowerpots' row
]);
// ---- Ambient sound spots (C5: footsteps, a kettle, a murmur, the ferry's own three-note tune; no worship sound): the lane's murmur and footsteps, the garden's kettle, the ferry's tune from the deck ----
/** The ambient sound spots: the lane's murmur and footsteps, the tea garden's kettle, the ferry's three-note tune on its deck. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: -10, z: 12 }), // the lane: footsteps and a distant murmur, mid-lane
  freeze({ x: 30, z: 0 }), // the tea garden: a kettle, at the garden's middle path
  freeze({ x: FERRY.x, z: FERRY.z }), // the ferry: the three-note tune, on its open deck
]);
// ---- Counts the spec's section 6 names: at most 12 strays (nine spots: 2 + 1 + 1 + 2 + 2 + 1 + 1 = 10 animals), six people, two gull stands, two pigeons; swifts are sky, no spot ----
export const LIFE_COUNTS = freeze({ straySpots: 10, strayCap: 12, people: 6, gullStands: 2, pigeons: 2 });
