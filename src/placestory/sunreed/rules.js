// Sunreed's story, "The Grain Watch" (design 2026-12-09 section 6): pure rules, no THREE, no clock. Four stages; the saved step 0..4 is how many are told.
//   1 Sit the Watch           sit beside Mishmish on the mat in the grain yard; a sack has a hole and grain is spilled
//   2 Follow the Grain        walk the trail to the soaked reed nest by the Reed Bank path
//   3 Reeds by the River      take a reed bundle from jetty C and carry it up to a dry corner of the grain yard
//   4 Lamps and the Long Look the mice follow her home (they wait when she stops), then she sits with Mishmish at the lookout and the lamps light
// The record (src/placestory/save.js): step; flags (only turn on); slot[0] the mice are home (0 or 1). Nothing else is kept; the reserved id's record, so no save key.
export const FLAG = Object.freeze({ SIT: 1, NEST: 2, REEDS: 4, LAMPS: 8 });
/** The stage that is open now (1..4), or 0 when the story is told. */
export const stageOf = (/** @type {number} */ step) => (step >= 0 && step < 4 ? step + 1 : 0);

/** @param {{ step: number, flags: number, slot: number[] }} rec */
export function readState(rec) {
  const slot = rec.slot ?? [];
  return { step: Math.max(0, Math.min(4, rec.step | 0)), flags: rec.flags | 0, home: (slot[0] ?? 0) === 1 };
}
/** @typedef {ReturnType<typeof readState>} SunreedState */
export const slotsOf = (/** @type {SunreedState} */ s) => [s.home ? 1 : 0];
