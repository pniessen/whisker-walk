// THE DRYING DAY (Fjord Harbour's story, spec section 5.2; a lazy chunk on the place story host, docs/story-host.md; behind ?fjord=1 with the world). Nobody talks: Tangle, the otter in the red neckerchief, points, hums
// and nods, with a little icon bubble. The beats in order, any pace, always ending well (no danger, no chase, no loss; a missed day costs nothing):
//   1 HELLO  say hello to Tangle at the boathouse door   2 FISH  carry three fish from the crate to the three drying racks   3 FLOATS  find three glass floats along the west bank: they go on the boathouse rail
//   4 LEDGE  climb the shelf path to Curtain Ledge behind the fall: a splash on the water, and the walls answer   5 TOLD
// The rowing the spec's stages 1 and 3 use (the boat and Float Cove) is a later slice: here the floats lie on the bank and the echo is heard from the ledge. As data and pure functions (no THREE, no clock, no saved field).
import { RACKS, CRATE, CURTAIN_LEDGE } from '../../world/fjordharbourplan.js';
import { OTTER } from '../../world/fjordlifeplan.js';

export const BEAT = Object.freeze({ HELLO: 1, FISH: 2, FLOATS: 3, LEDGE: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place
export const ECHO_S = 2.4; // seconds the splash's rings take to spread (reduced motion: shown whole)

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const TANGLE = pt(OTTER.spot.x, OTTER.spot.z); // where Tangle starts (the life's otter strolls a few steps along the lane and back; the story asks it where it is)
export const GREET_REACH = 3.2;
export const FISH_SPOTS = Object.freeze([pt(14.6, 57.2), pt(15.8, 58.2), pt(17.4, 57.6)]); // the morning boat's fish, lying by the crate
export const CRATE_AT = pt(CRATE.x, CRATE.z);
/** The three racks' centres (the crossbar's middle) and where she stands to hang a fish: the meadow side, south of the posts. */
export const RACK_AT = Object.freeze(Array.from({ length: RACKS.count }, (_, i) => pt(RACKS.minX + 2 + i * 4, RACKS.minZ + 3)));
export const RACK_STAND = Object.freeze(RACK_AT.map((r) => pt(r.x, r.z + 1.9)));
export const RACK_REACH = 3; // (play-fix 17: from any side of the rack, not only its meadow side)
export const HOOK_Y = 1.7; // the hooks' bottom; a hung fish dangles below the bar
export const FLOAT_SPOTS = Object.freeze([pt(7.5, 52.6), pt(-1.5, 52.4), pt(-10.5, 52.6)]); // glass floats on the village lane, west from the racks, each in sight of the last and the first of the racks (story-findable 3: across the water at z 26..38 a newcomer lost them)
export const FLOAT_REACH = 3.2; // (play-test 15: at 1.9 m a newcomer took about 30 tries a float; play-fix 17: still about 30 at 2.6, so wider again)
export const FISH_REACH = 3; // E picks up the nearest lying fish from this near (play-test 15: the carry's own reach is only right beside one)
export const RAIL = Object.freeze([pt(-17.6, 50.2), pt(-17.6, 50.9), pt(-17.6, 51.6)]); // the boathouse rail, by the door's side
export const LEDGE_AT = pt(CURTAIN_LEDGE.x, CURTAIN_LEDGE.z);
export const LEDGE_R = 4.4; // (play-fix 17: the top of the ramp counts, she need not find the niche's middle)
export const LEDGE_UP = 3.5; // metres above the village: she has climbed (the ledge stands 5 m up)
export const ECHO_AT = pt(-5.5, -19); // where the splash rings spread: the water below the ledge
export const SPOTS = Object.freeze({ TANGLE, CRATE: CRATE_AT, LEDGE: LEDGE_AT, ECHO: ECHO_AT });

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ met: boolean, hung: number, floats: number, echoed: boolean }} */ d) {
  if (beat === BEAT.HELLO && d.met) return BEAT.FISH;
  if (beat === BEAT.FISH && d.hung >= RACKS.count) return BEAT.FLOATS;
  if (beat === BEAT.FLOATS && d.floats >= FLOAT_SPOTS.length) return BEAT.LEDGE;
  if (beat === BEAT.LEDGE && d.echoed) return BEAT.TOLD;
  return beat;
}
