// THE SLOW AFTERNOON (Lavender Valley's story, design section 5; pure data and functions: no THREE, no clock, no saved field, the story lives for one walk). Nobody chases anyone, nothing is lost, every beat waits for ever
// (the nudge sees to it that none can stall). The spec's four stages, on the ground:
//   1 BUNCH  take one cut bunch from the apprentice's basket and hang it on the barn's rack      2 BEES  follow the lead bee from the garden through the rows to the hollow olive by the hive
//   3 SIT    sit still on the marked row until the bees settle, and one lands on her paw          4 BENCH  walk up to the view bench on the top terrace: the village bell rings, the bees go home
import { MARKED_ROW, FOLLOW_BEE_ROUTE, APPRENTICE_SPOT, BUNCH_BASKET, BUNCH_RUN } from '../../world/lavendervalleylifeplan.js';
import { BENCH } from '../../world/lavendervalleyplan.js';

export const BEAT = Object.freeze({ BUNCH: 1, BEES: 2, SIT: 3, BENCH: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const SETTLE_S = 6; // seconds of stillness the bees want (a step away only pauses it)
export const STILL_MOVE = 0.35; // metres she may shift and still be sitting
export const BEE_SPEED = 2.2; // m/s: the lead bee's pace along the route
export const BEE_WAIT = 6; // metres: the lead bee waits at a stop until she is this near
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const BASKET = pt(BUNCH_BASKET.x, BUNCH_BASKET.z); // the cut bunches wait here, by the apprentice
export const APPRENTICE = pt(APPRENTICE_SPOT.x, APPRENTICE_SPOT.z);
export const RACK = pt(BUNCH_RUN[1].x, BUNCH_RUN[1].z); // the barn's racks
export const RACK_REACH = 2.8;
export const HOLLOW = pt(-41.8, 37.9); // the hollow olive's foot, where the lane ends (the plan's own hive spot; the olive itself is solid)
export const ROUTE = Object.freeze([...FOLLOW_BEE_ROUTE.slice(0, -1).map((p) => pt(p.x, p.z)), HOLLOW]); // the life's follow route, its last stop (behind the hedge, not walkable) swapped for the olive's foot
export const HOLLOW_REACH = 6;
export const ROW = pt(MARKED_ROW.x, MARKED_ROW.z);
export const ROW_REACH = 2.2;
export const VIEW = pt(BENCH.x, BENCH.z + 3); // the bench's front, on the terrace
export const VIEW_REACH = 3.5;
export const SPOTS = Object.freeze({ BASKET, APPRENTICE, RACK, HOLLOW, ROW, VIEW, START: ROUTE[0] });

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ hung: boolean, found: boolean, settled: boolean, viewed: boolean }} */ d) {
  if (beat === BEAT.BUNCH && d.hung) return BEAT.BEES;
  if (beat === BEAT.BEES && d.found) return BEAT.SIT;
  if (beat === BEAT.SIT && d.settled) return BEAT.BENCH;
  if (beat === BEAT.BENCH && d.viewed) return BEAT.TOLD;
  return beat;
}

/**
 * One step of the lead bee: it flies on toward stop `i` and waits there until she is near, then goes on to the next; it never leaves her behind for good and never comes at her.
 * Pure. `bee` is {x, z, i} (i: the stop it flies toward); returns the new one.
 * @param {{ x: number, z: number, i: number }} bee @param {{ x: number, z: number }} cat @param {number} dt
 */
export function beeStep(bee, cat, dt) {
  const to = ROUTE[Math.min(bee.i, ROUTE.length - 1)];
  const d = Math.hypot(to.x - bee.x, to.z - bee.z);
  if (d > 0.4) {
    const k = Math.min(1, (BEE_SPEED * dt) / d);
    return { x: bee.x + (to.x - bee.x) * k, z: bee.z + (to.z - bee.z) * k, i: bee.i };
  }
  const waiting = Math.hypot(cat.x - bee.x, cat.z - bee.z) > BEE_WAIT;
  return waiting || bee.i >= ROUTE.length - 1 ? bee : { x: bee.x, z: bee.z, i: bee.i + 1 };
}

/** The stillness meter: grows while she sits, holds while she is away, never falls to a failure. @param {number} s seconds so far @param {boolean} still @param {number} dt */
export const settleStep = (s, still, dt) => (still ? Math.min(SETTLE_S, s + dt) : s);
