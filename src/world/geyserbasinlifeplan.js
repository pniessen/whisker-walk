// Geyser Basin ("Kettle Basin") — slice 2 LIFE plan: where the two basin cats, the two
// rangers, the two ravens, the small birds and the ground birds stand, and the ambient
// sound spots. PURE DATA. Imports only the slice 1 plan file (src/world/geyserbasinplan.js);
// never copies its numbers. North is -z, east is +x, metres. No THREE, no clock, no DOM,
// no Math.random. ASCII map (N up; the boardwalk is the only path):
//
//   N: the big geyser's fenced ring around the cone; the viewing deck (20..36, -30..-22)
//        faces it from the deck's south side
//   THE RAVENS: on the deck's two corners on its north rail, facing the geyser
//   THE EAST POOLS (gold, green, blue, rust): a basin cat on the boards at the gold pool
//        and the blue pool's north side
//   THE MUD POTS: two ground birds on the loop's north side, facing the pots
//   THE LOOP: a basin cat at the deck-side boards; two small birds on the loop's north rail
//   THE RANGER HUT (south-west): the hut ranger at the door on the spawn run
//   S: the spawn on the boardwalk in front of the hut's door
//
// Cultural care (spec sections 5 and 7 are binding): the strays are the walk's own seeded
// cats with a pale dust-coat palette recolour — no new body; the two rangers are friendly
// and at work (a greeting at the hut, a cheer at the deck), never blocking or chasing; the
// birds are plain, friendly, never hunting; the ground birds "never come at her, block her
// or need her". No real place, park or person is named; no words at all in this file; the
// ranger names (Ranger Ivy) and the story (spec section 6) are slice 3. The vents' beats,
// the plates' "stand still" prompt, the geyser's plume and the mud pots' plop are slice
// 2 code (timings and sounds on structures slice 1 already places), not points here.
import {
  RANGER_HUT, POOLS, MUD_POTS, DECK,
} from './geyserbasinplan.js';

const freeze = Object.freeze;

// ---- The two basin cats: the walk's seeded strays loitering at the deck and the pool rails (spec section 5); each a loiter spot with a pale dust-coat note for slice 2's recolour ----
/** The two basin cats: each { spot: { x, z }, route: [{ x, z }] } is a loiter spot and a short wander along the boards it faces. { x, z } metres. */
export const BASIN_CATS = freeze([
  freeze({
    spot: freeze({ x: 22, z: -23 }), // loitering at the deck's west end, a step off spur B's boards, the geyser in view
    route: freeze([ // her short wander: along the spur's west edge boards
      freeze({ x: 20, z: -20 }),
    ]),
  }),
  freeze({
    spot: freeze({ x: 0, z: -8.6 }), // loitering on the boards at the gold pool's north side, in with the small birds' rail run and clear of the rail
    route: freeze([
      freeze({ x: 3, z: -8.6 }),
    ]),
  }),
]);
// ---- The two rangers: one at the hut (greets, explains the map sign) and one on the deck (cheers); one body, one colour change — slice 2 code; the spots are where they stand ----
/** The hut ranger's spot: in front of the hut's door on the spawn run, where she greets. { x, z } metres. */
export const RANGER_HUT_SPOT = freeze({ x: -38, z: 31 });
/** The deck ranger's spot: on the deck near its east side, where the cheer is given. { x, z } metres. */
export const RANGER_DECK_SPOT = freeze({ x: 30, z: -26 });
// ---- The two ravens: on the deck rail facing the geyser (spec section 5: two ravens on the deck rail); their lift-and-settle when she hops near is slice 2 code ----
/** The two ravens' perches: on the deck's north rail at its two ends, facing the geyser. { x, z } metres. */
export const RAVENS = freeze([
  freeze({ x: 24, z: -22 }), // the deck's north-west rail end
  freeze({ x: 32, z: -22 }), // the deck's north-east rail end, the geyser more straight ahead
]);
// ---- The small birds: a few small birds that hop along the rail (the existing bird rig with a darker look); two hop-spots on the loop's north rail, plain and friendly, no hunting ----
/** The small birds' rail-hopping spots: two points on the loop's north rail, the boards under their feet. { x, z } metres. */
export const SMALL_BIRDS = freeze([
  freeze({ x: -30, z: -8.6 }), // the loop's north rail, west half
  freeze({ x: -20, z: -8.6 }), // the loop's north rail, east half
]);
// ---- The ground birds near the mud pots: a few small ground birds; they never come at her, block her or need her (the wording the spec quotes); two spots facing the pots over the rail ----
/** The ground birds' spots: two points on the loop's north side facing the mud pots. { x, z } metres. */
export const GROUND_BIRDS = freeze([
  freeze({ x: -26, z: -14.5 }), // facing the mud pots from over the loop's north rail
  freeze({ x: -22, z: -14.5 }), // her companion, a step east, the same view
]);
// ---- Ambient sound spots: the mud pots' plop (seen over the rail from the loop) and the geyser's set-off (from the standing spot just outside its fence's south gate) ----
/** The ambient sound spots: the mud pots' plop from the loop's north side, and the geyser from the spot outside its fence's south gate. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: -26, z: -10 }), // the mud pots' plop, heard from the loop's north run
  freeze({ x: 28, z: -2 }), // the geyser's set-off, from the standing spot outside its fence's south gate
]);
// ---- Counts the spec's section 5 names: two basin cats, two rangers, two ravens, "a few" small birds (2) and "a few" ground birds (2) ----
export const LIFE_COUNTS = freeze({ basinCats: 2, rangers: 2, ravens: 2, smallBirds: 2, groundBirds: 2 });
