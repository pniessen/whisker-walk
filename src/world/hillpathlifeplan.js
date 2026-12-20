// The Long Hill (Hill Path) — slice 2 LIFE plan: where each creature stands or wanders, and the ambient sound spots.
// PURE DATA. Imports only the slice 1 plan file (src/world/hillpathplan.js); never copies its numbers.
// North is -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random.
// ASCII map (N up, the top of the hill). The S-shaped climb, the tea house and the two groves:
//
//   N (the top, y 24) -------------------------------------------------- S
//   |  HIDDEN GROVE (-25,12) via the side track from bend C (-20,26)
//   |                        LOOKOUT (6,-58): the old cat waits here
//   |        the rest bench (7.3,-8.7), a step off the path at two thirds' height
//   |  VISIBLE bamboo grove (12..22, 32..44) beside the path
//   |  TEA HOUSE (-12,52), the veranda toward the path; the work bell (-6,52) in the yard
//   |  SPAWN (2.7,61) at the foot; the fox kit pads the lower legs
//   S ------------------------------------------------------------------ S
//
// Cultural care (spec section 1's rules R1 to R9 are binding): ANIMALS ONLY, no people and no
// people kit (R5); the fox is an ordinary wild fox, never a statue or a mask (R4); the bell is
// the village work bell at the tea house, never a shrine bell and never a rite (R1, R6); no
// worship, prayer, shrine or ritual words anywhere; no real names — the fox's name is a native
// speaker's placeholder job (D7) and nothing here names it; no writing on any post (R3). Slice 2
// has NO STORY: the tray carry, the follow, the search and the bell job (spec section 5) are slice
// 3, and this file invents no story or words.
import {
  HILLPATH_BOUNDS, HILLPATH_SPAWN, TEAHOUSE, WORKBELL, BENCH, LOOKOUT, SIDE_TRACK,
  VISIBLE_GROVE, HIDDEN_GROVE, PATHS, pathGap, onPath, inWater, hillPathColliders,
} from './hillpathplan.js';

const freeze = Object.freeze;

// ---- The tea-house cat: lives at the tea house; stands just outside the veranda toward the yard and the work bell, and stays within 2 m of the building's edge (spec section 3, section 10 slice 2) ----
/** The tea-house cat: a spot outside the veranda plus a short yard route toward the work bell. { x, z } metres. */
export const TEAHOUSE_CAT = freeze({
  spot: freeze({ x: TEAHOUSE.x + TEAHOUSE.w / 2, z: TEAHOUSE.z }), // a metre outside the veranda's edge, in the yard between the house and the work bell
  route: freeze([ // a short step along the yard, toward the work bell's post and back
    freeze({ x: TEAHOUSE.x + TEAHOUSE.w / 2 + 0.6, z: TEAHOUSE.z + 1 }),
    freeze({ x: WORKBELL.x - 1, z: WORKBELL.z + 1 }),
  ]),
});
// ---- The old cat: waits at the top, at the lookout; a slow wander on the top leg's flat ground (spec section 5 job 1 names the lookout as the waiting place; slice 2 places the cat, the job is slice 3) ----
/** The old cat: a spot on the top leg just below the lookout plus a short wander around it. { x, z } metres. */
export const OLD_CAT = freeze({
  spot: freeze({ x: 4, z: -56 }), // on the top leg's path, a few steps below the lookout
  route: freeze([ // a slow wander on the flat ground near the top stop
    freeze({ x: 5, z: -54 }),
    freeze({ x: 3, z: -57.5 }),
  ]),
});
// ---- The fox kit: an ordinary wild fox (never a statue, never a mask); she pads the lower legs of the climb and rests beside the path; she waits when she is behind (spec section 5 job 2, section 10 slice 2) ----
/** The fox kit: a spot on the lower climb plus a short pad route along the first leg. { x, z } metres. */
export const FOX = freeze({
  spot: freeze({ x: 10, z: 52.5 }), // on the path at the first leg, a short pad above the tea house
  route: freeze([ // a short pad route along the first leg, toward the tea house and back up
    freeze({ x: 13, z: 49 }),
    freeze({ x: 7, z: 54.5 }),
  ]),
});
// ---- Ambient sound: wind in the bamboo, leaves underfoot, footsteps on the packed earth, birds in the cedars, the bell's one plain knock (spec section 7: no chant, no gong, R6) ----
/** The ambient sound spots: the bamboo's wind, the leaves on the side track, the footsteps on the climb, the birds by the path and the work bell's knock. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: 17, z: VISIBLE_GROVE.minZ - 1 }), // the wind in the bamboo, at the visible grove's south edge beside the path
  freeze({ x: SIDE_TRACK.from[0] - 1.5, z: SIDE_TRACK.from[1] - 5 }), // the dry leaves on the side track toward the hidden grove
  freeze({ x: 0, z: 15 }), // the footsteps on the packed earth at the climb's middle leg
  freeze({ x: -2, z: 36 }), // the birds in the cedars beside the second leg
  freeze({ x: WORKBELL.x, z: WORKBELL.z + 1.2 }), // the work bell's one plain knock, a step south of its post
]);
// ---- The rest bench's cue: the bench at two thirds' height offers a sit with no effect on any job (spec section 5 job 1, section 10 slice 2); the spot is the flat ground a step off the bench ----
/** The rest bench's sit spot: the flat ground a step off the bench's seat, toward the path. { x, z } metres. */
export const BENCH_SIT = freeze({ x: BENCH.x, z: BENCH.z - 1.2 }); // a step off the bench, on open ground between the bench and the top leg
// ---- Counts the spec's slice 2 names (spec section 10 slice 2, section 8's creature table) ----
export const LIFE_COUNTS = freeze({ teahouseCats: 1, oldCats: 1, foxes: 1 });
