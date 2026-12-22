// HAZEL HALT'S STORY, "The Ticket Cat" (design section 6, walk-scoped): the beats, where each thing stands and the numbers, as plain data and pure functions (no THREE, no clock, no saved field).
// Nobody speaks: the stationmaster and the hen point, hum, nod and ring (a bubble: a ticket, a pond, a flag). Four beats, any pace, always ending well, no fail, no timer:
//   1 TICKET   a small paper ticket blew under the shelter bench: carry it to the stationmaster, who stamps it
//   2 FAREND   carry the stamped ticket along the footpath to the little post at Far End (the footpath is the way: the ride is a later slice)
//   3 POND     sit a moment by the Far End bench: the hen wades the shallows and the ducks come
//   4 HOME     walk back to the platform; the stationmaster's flag goes up; end
import { STATIONMASTER_SPOT } from '../../world/railwayhaltlifeplan.js';

export const BEAT = Object.freeze({ TICKET: 1, FAREND: 2, POND: 3, HOME: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself (a walk can never stall)
export const LINGER_S = 3; // seconds by the Far End bench for the pond beat
export const REACH = Object.freeze({ master: 3.4, post: 2.2, bench: 2.6, home: 3.6 });

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
/** Where the ticket lies: on the platform under the shelter bench (clear of the shelter's two posts). */
export const TICKET_AT = pt(-8, -2.5);
/** The stationmaster, by her doors (the life's own spot; she paces 0.6 m either way). */
export const MASTER_AT = pt(STATIONMASTER_SPOT.x, STATIONMASTER_SPOT.z);
/** The little ticket post at Far End, on the platform near its bench. */
export const POST_AT = pt(35, -1.2);
/** The Far End bench (plan: x 32, z -1.7) and the spot she lingers at. */
export const BENCH_AT = pt(32, -1);
/** The hen waits on the pond's south bank, then wades to the shallows' edge; the ducks come on the water. */
export const HEN_BANK = pt(33.5, -6.6);
export const HEN_WADE = pt(33.5, -8.7);
export const DUCKS = Object.freeze([pt(34.4, -10.4), pt(36.6, -11.8), pt(37.4, -9.8)]);
/** Every spot the story names (a contract row floods the walk and checks each is free and reached). */
export const SPOTS = Object.freeze({ TICKET_AT, MASTER_AT, POST_AT, BENCH_AT, HEN_BANK });

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ stamped: boolean, posted: boolean, lingered: number, home: boolean }} */ d) {
  if (beat === BEAT.TICKET && d.stamped) return BEAT.FAREND;
  if (beat === BEAT.FAREND && d.posted) return BEAT.POND;
  if (beat === BEAT.POND && d.lingered >= LINGER_S) return BEAT.HOME;
  if (beat === BEAT.HOME && d.home) return BEAT.TOLD;
  return beat;
}
