// THE STORKS COME HOME (Tulip Polder's story, design section 5): the beats and where each thing stands, as plain data and pure functions (no THREE, no clock, no saved field: the story lives for one walk).
// Nobody chases anyone, nothing is lost, and every beat waits for ever (the nudge sees to it that none can stall). The spec's four stages, on the ground (the mill's inside, the sail turning, the barge ride are not built yet):
//   1 ROPE  go to Wiek at the mill door, pull the brake rope          2 WIND  turn the winch wheel: the windvane swings and the pinwheel spins      3 NEST  carry the twig wheel from the north landing to the stork pole
//   4 STORKS  up the dyke, sit on the bench beside Wiek: the storks circle the mill and land      5 TOLD  the storks stay on the nest until the walk ends
import { MILL, STORK_POLE, LOOKOUT as DYKE_LOOKOUT, NORTH_LANDING } from '../../world/polderplan.js';
import { FLIGHT } from '../../world/polderlifemove.js';

export const BEAT = Object.freeze({ ROPE: 1, WIND: 2, NEST: 3, STORKS: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const TURN_S = 3; // the windvane's swing
export const LANDED_S = FLIGHT.route + FLIGHT.glide + FLIGHT.circle + FLIGHT.descend + FLIGHT.lag + 0.5; // seconds of flight until both storks are on the nest
export const WIND_YAW = Math.atan2(-0.92, 0.38); // the wind comes from the west-south-west, over the dyke (the design's wind, section 4.1)

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const ROPE = pt(MILL.x + 2.8, MILL.z + 3.6); // the brake rope hangs by the mill's door
export const ROPE_REACH = 2.4;
export const WHEEL = pt(MILL.x - 4, MILL.z + 4); // the winch wheel at the foot of the tail pole, west of the door
export const WHEEL_REACH = 2.4;
export const VANE = pt(MILL.x + 10, MILL.z - 6); // the windvane and its pinwheel, east of the mill where the fields begin
export const TWIGS = pt(NORTH_LANDING.x + 3.6, NORTH_LANDING.z + 4.5); // the wheel of twigs, on the bank path by the north landing
export const NEST_FOOT = pt(STORK_POLE.x, STORK_POLE.z - 1.4); // the stork pole's foot
export const NEST_REACH = 3;
export const BENCH = pt(DYKE_LOOKOUT.x, DYKE_LOOKOUT.z); // the dyke-top lookout, where the bench stands
export const BENCH_REACH = 2.4;
export const WIEK_SEAT = pt(DYKE_LOOKOUT.x - 0.4, DYKE_LOOKOUT.z + 2.3); // where Wiek sits when she has gone ahead

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ rope: boolean, wind: boolean, nest: boolean, landed: boolean }} */ d) {
  if (beat === BEAT.ROPE && d.rope) return BEAT.WIND;
  if (beat === BEAT.WIND && d.wind) return BEAT.NEST;
  if (beat === BEAT.NEST && d.nest) return BEAT.STORKS;
  if (beat === BEAT.STORKS && d.landed) return BEAT.TOLD;
  return beat;
}
