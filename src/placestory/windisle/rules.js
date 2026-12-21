// FOUR FLOATS: the beats, as pure functions (no THREE, no clock, no saved field: the story lives for one walk). Nobody chases anyone, nothing is lost (a float she drops stays where it fell), and every beat waits for ever
// (the nudge sees to it that none can stall). The beats follow the design's section 6:
//   0 ASK  walk to Pumice on the jetty     1 HILL  float 1     2 LOOKOUT  float 2     3 LAKE  float 3 (wade to the near raft)     4 COVE  float 4 (bobbing off the jetty's end)     5 NET  sit beside Pumice while the net goes out     6 TOLD
export const BEAT = Object.freeze({ ASK: 0, HILL: 1, LOOKOUT: 2, LAKE: 3, COVE: 4, NET: 5, TOLD: 6 });
export const FLOAT_COUNT = 4;
export const ASK_R = 3; // metres: near enough to Pumice to be asked (the design's "3 m")
export const SIT_R = 2.5; // metres from Pumice that counts as sitting beside her
export const SIT_S = 4; // seconds beside her while the net goes out
export const NET_S = 3; // the net's slide onto the water
export const NUDGE_S = 90; // seconds without a step forward, and the float drifts to somewhere easy
export const FLOAT_LIFT = 0.16; // metres a float rides above the ground or the water

/** Which beat comes next, given the facts: pure, so a test can step the whole story. `floats` is how many are in the basket. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ asked: boolean, floats: number, sat: boolean }} */ f) {
  if (beat === BEAT.ASK) return f.asked ? BEAT.HILL : beat;
  if (beat >= BEAT.HILL && beat <= BEAT.COVE) return Math.max(beat, Math.min(BEAT.COVE + 1, BEAT.HILL + f.floats));
  if (beat === BEAT.NET) return f.sat ? BEAT.TOLD : beat;
  return beat;
}

/** The float a beat wants lying in the world (0 to 3), or -1 for a beat with none. */
export const floatOf = (/** @type {number} */ beat) => (beat >= BEAT.HILL && beat <= BEAT.COVE ? beat - BEAT.HILL : -1);
