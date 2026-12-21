// Wattle Creek (Australia) — slice 2 LIFE plan: where each creature stands or wanders, and the
// ambient sound spots. PURE DATA. Imports only the slice 1 plan file (src/world/australiaplan.js);
// never copies its numbers. North is -z, east is +x, metres. No THREE, no clock, no DOM, no
// Math.random. ASCII map (N up; the landing is the west bank of the dry creek):
//
//   N: tall dry grass; far cards in fog (0 walkable)
//   LEANING ROCK (-25,-28): its boulder ring stays open; the gurgle at its foot (a later slice's seep)
//   THE BLUE GUM GROVE (30,-28): the kookaburra perches in the gum forks; the fallen log to rest by
//   THE RED PLAIN: Dusty's spot and her short graze route; the mob's seeded route across it
//   THE STATION CORNER (30,24): the two cows drink and stand in the yard; the windmill's creak
//   THE BILLABONG (-22,26): its muddy north bank; the spawn at the Creek Crossing (-38,4)
//   S: low stone and wire fences on the south and east edges
//
// Cultural care (spec section 2 is binding): ANIMALS ONLY, no people anywhere (the homestead is
// empty by design); Dusty never talks, gives orders or solves anything and her mother is never
// named (the mob's route is "Dusty's mother included" only as a count); the kookaburra's laugh is
// the slice's own synthesised sound, never the famous 1930s tune; no Aboriginal-language words as
// names, no rock art, no dot or Dreaming painting styles, no didgeridoo or boomerang props, no
// brands, no flag symbols; no snake, spider, crocodile, dingo, emu, fire or smoke; the roos are in
// no leaping-logo pose; the cows carry no brand marks. Slice 2 has NO STORY: the four beats, the
// water front and the three jobs (spec sections 7, 8) are later slices; this file invents no story
// or words.
import {
  AUSTRALIA_BOUNDS, AUSTRALIA_SPAWN, LEANING_ROCK, ROCK_POOL, BILLABONG, GROVE, STATION,
  pathGap, onPath, inWater,
} from './australiaplan.js';

const freeze = Object.freeze;

// ---- Dusty, the lead: a young red kangaroo (the spec's own invention, an English word; she never talks, never gives orders); she stands on the red plain and grazes in a short route (spec section 9) ----
/** Dusty: her spot on the plain plus a short graze route around it, keeping to walkable ground. { x, z } metres. */
export const DUSTY = freeze({
  spot: freeze({ x: 6, z: 7 }), // on the red plain, north of the worn track, the grove in sight
  route: freeze([ // a short graze route: west along the plain, then east toward the track
    freeze({ x: 2, z: 9 }),
    freeze({ x: 10, z: 5 }),
  ]),
});
// ---- The mob: six red kangaroos (Dusty's mother included, never named) on the plain's seeded route; the route's legs pass near the crossing, the grove and the billabong (spec sections 8 job A1, 9) ----
/** The mob's seeded route across the red plain: four { x, z } stops the mob hops between, in no leaping-logo pose. { x, z } metres. */
export const MOB_ROUTE = freeze([
  freeze({ x: -4, z: 2 }), // the mob's west end, east of the crossing, on the plain
  freeze({ x: 12, z: 10 }), // the mob's north end, the plain's middle
  freeze({ x: 16, z: 2 }), // the mob's east end, toward the Station's track
  freeze({ x: 0, z: -6 }), // the mob's south end, between the plain and the creek's bend
]);
// ---- The kookaburra: one bird who laughs from a gum fork (our own synthesised phrase, never the famous tune); her perches are the spots a laugh comes from (spec sections 7 beat 1, 8 job A2, 9) ----
/** The kookaburra's four perch spots, inside the gum grove, a metre off the path so a laugh is heard from the trees. { x, z } metres. */
export const KOOKABURRA = freeze([
  freeze({ x: 26.5, z: -26 }), // the west side of the grove, off the north path
  freeze({ x: 34, z: -31 }), // the east side of the grove
  freeze({ x: 30, z: -22.5 }), // the grove's south edge, on the path's north side
  freeze({ x: 27.5, z: -30.8 }), // the grove's north-west, a quieter perch a second visit can use
]);
// ---- The fallen log's rest spot: the grove's bench-like fallen log; the spot is the leaf litter a step off it (spec section 6.3; the log itself is slice 1's collider) ----
/** The fallen log's rest spot: the ground a step south of the log, in the grove's dappled shade. { x, z } metres. */
export const LOG_SIT = freeze({ x: GROVE.x + 3, z: GROVE.z + 5.2 }); // a step off the log, on the grove's floor, never inside its trunk
// ---- The two station cows: they drink and stand in the yard (the homestead is empty by design; no people, no brands); the spots are the yard's floor, off the buildings (spec sections 2.2, 9) ----
/** The cows' standing spots in the Station yard: one east of the homestead, one in the yard's open middle. { x, z } metres. */
export const COWS = freeze([
  freeze({ x: STATION.x - 6, z: STATION.z + 6 }), // the yard's south-west floor, west of the trough, clear of the tank
  freeze({ x: STATION.x + 2, z: STATION.z + 2 }), // the yard's open middle, between the windmill and the trough
]);
// ---- Ambient sound: the kookaburra's laugh near and far, the windmill's slow creak, the wind in the tall north grass (spec sections 6.3, 7; the gurgle at the rock's foot is beat 3, a later slice, not named here) ----
/** The ambient sound spots: the laugh by the grove, a quieter laugh on the plain's north edge, the windmill's creak, the wind in the north grass. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: 26.5, z: -26 }), // the kookaburra's laugh, from a gum fork at the grove's west side
  freeze({ x: 33, z: -33.5 }), // the quieter laugh, farther off, on the grove's north side (a second visit)
  freeze({ x: 22, z: 18 }), // the windmill's slow creak, in the yard north of the windmill's post
  freeze({ x: -10, z: AUSTRALIA_BOUNDS.minZ + 2 }), // the wind in the tall dry grass along the north edge
]);
// ---- Counts the spec's section 9 names: six roos (the mob, Dusty's mother included), two to four koalas (always asleep in the trees; the perch data is slice 1's groveGums, and the koala bodies are slice 2 code, not points), one kookaburra, two cows ----
export const LIFE_COUNTS = freeze({ roos: 6, koalas: 4, kookaburras: 1, cows: 2 });
