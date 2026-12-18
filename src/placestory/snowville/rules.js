// POCKET AND THE SNOW, Snowville's bonus story (docs/superpowers/specs/2026-12-09-bonus-episodes-design.md, episode C): the state, as pure
// functions of the saved record and the date. One stage a calendar day; what is saved is Snowville's own story record (id `snowville`,
// placestory/save.js: the one new record id of this episode, save format 10).
//
//   step   0 not begun, 1 the burrow, 2 the pond, 3 the snowman, 4 the fox cub, 5 told
//   done   1 after her turn
//   flags  bits 0..4 a stage done cleanly (stages 0..4), bit 5 the cub met (day 4)
//   keeps  bit 0 the Hare's Scarf
//   slot   [0] the day the last stage was done (days since 2026-01-01, % 255 + 1; 0 none), [1] 1 once the scarf is hers
export { dayStamp, daysSince, softly, GENTLE, MOVING } from '../park/rules.js';

export const STEP = Object.freeze({ NEW: 0, BURROW: 1, POND: 2, SNOWMAN: 3, CUB: 4, TOLD: 5 });
export const CUB_MET = 32;

// ?pocketday=1: every walk is a new day, for builders and playtests.
/** @type {boolean | null} */ let forced = null;
export const setPocketDayForced = (/** @type {boolean | null} */ v) => { forced = v; };
export const pocketDayAlways = () => forced ?? new URLSearchParams(globalThis.location?.search ?? '').get('pocketday') === '1';

/** The stage that may be played on this walk (0..4), or -1: today's is done, or the story is over. */
export function stageDue(/** @type {{ step: number, done: number, slot: number[] }} */ rec, /** @type {number} */ today, always = false) {
  if (rec.step >= STEP.TOLD || rec.done) return -1;
  return always || rec.slot[0] !== today ? rec.step : -1;
}
export const cleanBit = (/** @type {number} */ stage) => (stage >= 0 && stage <= 4 ? 1 << stage : 0);
/** Whether Pocket's prints lead from the burrow to the pond (after day 1 and until the snowman's day is done). */
export const printsShown = (/** @type {number} */ step) => step >= STEP.BURROW && step < STEP.CUB;
