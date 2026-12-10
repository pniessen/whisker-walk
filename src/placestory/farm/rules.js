// GAFFER'S ROUND-UP, the Farm's bonus story (docs/superpowers/specs/2026-12-09-bonus-episodes-design.md, episode A): the state, as pure
// functions of the saved record and the date. One stage a calendar day; what is saved is the Farm's ordinary story record
// (placestory/save.js), nothing new.
//
//   step   0 not begun, 1 the gap plugged, 2 four hens in, 3 the fifth home, 4 told
//   done   1 after the round-up
//   flags  bits 0..2 the three straw tufts set in the gap, bits 3..6 a stage done cleanly (stages 0..3)
//   keeps  bit 0 the Shepherd's Bell
//   slot   [0] the day the last stage was done (days since 2026-01-01, % 255 + 1; 0 none), [1] 1 once the bell is hers
export { dayStamp, daysSince, softly, GENTLE, MOVING } from '../park/rules.js';

export const STEP = Object.freeze({ NEW: 0, GAP: 1, FOUR: 2, FIVE: 3, TOLD: 4 });
export const TUFT = Object.freeze([1, 2, 4]);
export const ALL_TUFTS = 7;

// ?roundupday=1: every walk is a new day, for builders and playtests.
/** @type {boolean | null} */ let forced = null;
export const setRoundupDayForced = (/** @type {boolean | null} */ v) => { forced = v; };
export const roundupDayAlways = () => forced ?? new URLSearchParams(globalThis.location?.search ?? '').get('roundupday') === '1';

/** The stage that may be played on this walk (0..3), or -1: today's is done, or the round-up is over. */
export function stageDue(/** @type {{ step: number, done: number, slot: number[] }} */ rec, /** @type {number} */ today, always = false) {
  if (rec.step >= STEP.TOLD || rec.done) return -1;
  return always || rec.slot[0] !== today ? rec.step : -1;
}
export const cleanBit = (/** @type {number} */ stage) => (stage >= 0 && stage <= 3 ? 8 << stage : 0);
/** How many hens are home in the run when no stage is open (the change of the day is seen as it happens). */
export const homeHens = (/** @type {number} */ step) => (step >= STEP.FIVE ? 5 : step >= STEP.FOUR ? 4 : 0);
