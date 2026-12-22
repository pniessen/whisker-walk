// Venice S3 story rules: pure state machine (no THREE.js, no saves, no clock).
// The story has 4 days (beats); step 0..5 (0=start, 1=day1 done, ... 5=done)

/** @typedef {{ step: number, flags: number, day: number, lampsLit: number, cordPickedUp: boolean, bellTaken: boolean, bellHung: boolean }} VeniceStoryState */

export const FLAG = Object.freeze({
  BAFFO_SEEN: 1,     // she has seen Baffo (day 1)
  CORD_DROPPED: 2,   // pigeons dropped the cord (day 2)
  GLASS_READY: 4,    // the glass bell is ready (day 3)
  BELL_RUNG: 8,      // the bell has rung (day 4)
});

/** Current day (1-4): the step is the days DONE, so the open day is the next one (step 0 = lamps on a new save; step 4 = the ride). 0 once the story is told. */
export const dayOf = (/** @type {VeniceStoryState} */ st) => st.step >= 0 && st.step <= 3 ? st.step + 1 : st.step === 4 ? 4 : 0;

/** How many lamps have been lit (day 1). */
export const lampsLitCount = (/** @type {VeniceStoryState} */ st) => {
  let count = 0;
  for (let i = 0; i < 3; i++) if (st.lampsLit & (1 << i)) count++;
  return count;
};

/** Mark a lamp as lit. @returns {VeniceStoryState | null} */
export function lightLamp(/** @type {VeniceStoryState} */ st, /** @type {number} */ lampIndex) {
  if (st.step !== 0 || lampIndex < 0 || lampIndex >= 3) return null;
  if (st.lampsLit & (1 << lampIndex)) return null; // already lit
  const next = { ...st, lampsLit: st.lampsLit | (1 << lampIndex) };
  if (lampsLitCount(next) === 3) {
    // all three lamps lit, advance to day 1 completion
    next.step = 1;
    next.flags |= FLAG.BAFFO_SEEN;
  }
  return next;
}

/** Mark cord as picked up (day 2 completion). @returns {VeniceStoryState | null} */
export function pickUpCord(/** @type {VeniceStoryState} */ st) {
  if (st.step !== 1) return null;
  if (st.cordPickedUp) return null;
  return { ...st, step: 2, cordPickedUp: true, flags: st.flags | FLAG.CORD_DROPPED };
}

/** Mark bell as taken (day 3 completion). @returns {VeniceStoryState | null} */
export function takeBell(/** @type {VeniceStoryState} */ st) {
  if (st.step !== 2) return null;
  if (st.bellTaken) return null;
  return { ...st, step: 3, bellTaken: true, flags: st.flags | FLAG.GLASS_READY };
}

/** Mark bell as hung, story complete. @returns {VeniceStoryState | null} */
export function hangBell(/** @type {VeniceStoryState} */ st) {
  if (st.step !== 3) return null;
  if (st.bellHung) return null;
  return { ...st, step: 4, bellHung: true, flags: st.flags | FLAG.BELL_RUNG };
}

/** Story is finished after the gondola ride. @returns {VeniceStoryState | null} */
export function finishStory(/** @type {VeniceStoryState} */ st) {
  if (st.step !== 4) return null;
  return { ...st, step: 5 };
}

/** Reconstruct state from a saved record. */
export function readState(/** @type {{ step: number, flags: number, slot: number[] }} */ rec) {
  const step = Math.min(rec.step, 5);
  const flags = rec.flags || 0;
  const slot = rec.slot || [];
  return {
    step,
    flags,
    day: dayOf({ step, flags, day: 0, lampsLit: 0, cordPickedUp: false, bellTaken: false, bellHung: false }),
    lampsLit: slot[0] ?? 0,
    cordPickedUp: !!(slot[1] ?? 0),
    bellTaken: !!(slot[2] ?? 0),
    bellHung: !!(slot[3] ?? 0),
  };
}

/** Flatten state to save slots. */
export function slotsOf(/** @type {VeniceStoryState} */ st) {
  return [st.lampsLit, st.cordPickedUp ? 1 : 0, st.bellTaken ? 1 : 0, st.bellHung ? 1 : 0];
}
