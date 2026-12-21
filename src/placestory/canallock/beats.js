// THE BOAT THAT MUST REACH THE TOP (Canal Lock's story, design section 7): the beats and where each thing stands, as plain data and pure functions (no THREE, no clock, no saved field: the story lives for one walk).
// Nobody chases anyone, nothing is lost, and every beat waits for ever (the nudge sees to it that none can stall). The spec's four stages, on the ground (the lock's gates and the boat's ride are the sim's, not built yet):
//   1 CRANK  find the red crank in the reeds by Wren's mooring, carry it to the windlass and fit it      2 TURN  it takes two: wind the windlass, push the gate's beam      3 UP  the water gauge rises; walk the steps up to the top
//   4 TOP  light the three lanterns along the towpath, then fill Tansy's supper bowl at the cottage      5 TOLD  the lanterns stay lit until the walk ends
import { WINDLASS_POSTS, LOCK, COTTAGE, STAIRS } from '../../world/canallockplan.js';

export const BEAT = Object.freeze({ CRANK: 1, TURN: 2, UP: 3, TOP: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const RISE_S = 6; // the gauge's rise
export const LIGHT_S = 1.2; // a lantern's glow coming up

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const CRANK = pt(-33.5, 2.7); // the crank lies in the reeds on the lower pound's bank, by Wren's mooring
export const WINDLASS = pt(WINDLASS_POSTS[0].x, WINDLASS_POSTS[0].z); // the windlass post on the lock-side lawn
export const BEAM = pt(WINDLASS_POSTS[1].x, WINDLASS_POSTS[1].z); // the post at the lower gate, where the beam is pushed
export const POST_REACH = 1.9;
export const GAUGE = pt(3.5, 7.2); // the water gauge beside the lawn
export const TOP = pt(STAIRS.toX + 7, STAIRS.z); // the top of the steps, beside the upper pound
export const TOP_REACH = 2.5;
export const LANTERNS = Object.freeze([pt(LOCK.maxX + 17, 6.4), pt(LOCK.maxX + 27, 6.4), pt(LOCK.maxX + 37, 6.4)]); // along the upper towpath, east of the lock
export const LANTERN_REACH = 1.8;
export const BOWL = pt(COTTAGE.x, COTTAGE.z - 7); // Tansy's supper bowl, on the cottage's garden path
export const BOWL_REACH = 1.9;

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ fitted: boolean, turned: boolean, topped: boolean, supper: boolean }} */ d) {
  if (beat === BEAT.CRANK && d.fitted) return BEAT.TURN;
  if (beat === BEAT.TURN && d.turned) return BEAT.UP;
  if (beat === BEAT.UP && d.topped) return BEAT.TOP;
  if (beat === BEAT.TOP && d.supper) return BEAT.TOLD;
  return beat;
}
