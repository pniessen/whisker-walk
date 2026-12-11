// THE MOONFLOWER (the Greenhouse's bonus story; docs/superpowers/specs/2026-12-09-bonus-episodes-design.md, episode B): the state, as pure
// functions of the saved record and the date. One stage a calendar day. What is saved is the Greenhouse's ordinary story record
// (placestory/save.js), nothing new.
//
//   step   0 not begun, 1 Teasel has led her to the bud, 2 the bud is watered, 3 the fluffs are down, 4 the flower is open
//   done   1 after the bloom
//   flags  bits 0..2 the three fluffs rolled in (day 3), bits 3..6 a stage done cleanly (stages 0..3)
//   keeps  bit 0 the Moonflower Pin
//   slot   [0] the day the last stage was done (days since 2026-01-01, % 255 + 1; 0 none)
import { dayStamp, daysSince, MOVING, GENTLE } from '../park/rules.js';

export { dayStamp, daysSince, MOVING, GENTLE };
export const STEP = Object.freeze({ NEW: 0, LED: 1, WATERED: 2, FLUFFS: 3, BLOOM: 4 });
export const DAYS = 4;
export const STILL_S = 10; // seconds of keeping still beside Teasel that open the flower
export const cleanBit = (/** @type {number} */ stage) => (stage >= 0 && stage <= 3 ? 8 << stage : 0);
export const fluffBit = (/** @type {number} */ i) => 1 << i;

// ?moonday=1: every walk is a new day, for builders and playtests.
/** @type {boolean | null} */ let forced = null;
export const setMoonDayForced = (/** @type {boolean | null} */ v) => { forced = v; };
export const moonDayAlways = () => forced ?? new URLSearchParams(globalThis.location?.search ?? '').get('moonday') === '1';

/** The stage that may be played on this walk (0..3), or -1: today's is done, or the story is told. */
export function stageDue(/** @type {{ step: number, done: number, slot: number[] }} */ rec, /** @type {number} */ today, always = false) {
  if (rec.step >= STEP.BLOOM || rec.done) return -1;
  return always || rec.slot[0] !== today ? rec.step : -1;
}
/** How much of the bud's thirst a trip carries: all of it, or half if she ran with the can (it sloshes). */
export const trip = (/** @type {boolean} */ sloshed) => (sloshed ? 0.5 : 1);
/** Moving softly: slow enough, or creeping. */
export const softly = (/** @type {number} */ speed, stalking = false) => stalking || speed <= GENTLE;
/** Keeping still near Teasel fills the flower; moving there only lets it close a little; far away nothing changes. */
export function bloomStep(/** @type {number} */ b, /** @type {number} */ dt, /** @type {number} */ near, /** @type {number} */ speed, reach = 3.2) {
  if (near > reach) return b;
  return speed <= MOVING ? Math.min(1, b + dt / STILL_S) : Math.max(0, b - dt * 0.25);
}
/** The shelf's pips: ● for each day done, ○ for the rest. */
export const pips = (/** @type {number} */ step, /** @type {number} */ done) => Array.from({ length: DAYS }, (_, i) => (i < (done ? DAYS : step) ? '●' : '○')).join(' ');
