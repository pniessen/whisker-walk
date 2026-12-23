// THE STORKS COME HOME (Tulip Polder's story, design section 5): the beats and where each thing stands, as plain data and pure functions (no THREE, no clock, no saved field: the story lives for one walk).
// Nobody chases anyone, nothing is lost, and every beat waits for ever (the nudge sees to it that none can stall). The spec's four stages, on the ground (the mill's inside, the sail turning, the barge ride are not built yet):
//   1 ROPE  go to Wiek at the mill door, pull the brake rope          2 WIND  turn the winch wheel: the windvane swings and the pinwheel spins      3 NEST  carry the twig wheel from beside the windvane to the stork pole
//   4 STORKS  sit on the bench by the stork pole, beside Wiek: the storks circle the mill and land      5 TOLD  the storks stay on the nest until the walk ends
import { MILL, STORK_POLE, LIFT_BRIDGE } from '../../world/polderplan.js';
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
export const TWIGS = pt(MILL.x + 11.6, MILL.z - 3.4); // the wheel of twigs, under the windvane (seen from the winch wheel: the pinwheel spins over it; play-test 16 found it 60 m off at the north landing)
export const TWIGS_REACH = 2.4; // (a running cat is offered it in time)
export const POLE_WAY = Object.freeze([pt(LIFT_BRIDGE.x, LIFT_BRIDGE.z), pt(10, 21)]); // the way to the stork pole: over the lifting bridge, down the bank path
export const NEST_FOOT = pt(STORK_POLE.x, STORK_POLE.z - 1.4); // the stork pole's foot
export const NEST_REACH = 3;
export const BENCH = pt(27, 21); // the bench by the stork pole, facing the nest (play-test 16: the dyke bench was 90 m back, over the canal)
export const BENCH_REACH = 2.4;
export const WIEK_SEAT = pt(25.7, 22.9); // where Wiek sits, at the bench's end, when she has gone ahead

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ rope: boolean, wind: boolean, nest: boolean, landed: boolean }} */ d) {
  if (beat === BEAT.ROPE && d.rope) return BEAT.WIND;
  if (beat === BEAT.WIND && d.wind) return BEAT.NEST;
  if (beat === BEAT.NEST && d.nest) return BEAT.STORKS;
  if (beat === BEAT.STORKS && d.landed) return BEAT.TOLD;
  return beat;
}
