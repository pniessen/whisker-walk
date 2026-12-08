// THE BLACKBIRDS' TREE, the Park's story (docs/superpowers/specs/2026-12-07-next-arcs-design.md part B): the state, as pure
// functions of the saved record and the date. One stage a calendar day; what is saved is the Park's ordinary story record
// (placestory/save.js), nothing new.
//
//   step   0 not met, 1 met, 2 nest built, 3 eggs guarded, 4 chicks seen, 5 fledglings safe, 6 flown
//   done   1 after the first flight
//   flags  bits 0..2 the three nest things delivered, bits 3..7 a stage done cleanly (stages 0..4), bit 8 a second brood
//   keeps  bit 0 the blackbird feather
//   slot   [0] the day the last stage was done (days since 2026-01-01, % 255 + 1; 0 none), [1] the brood (1 first)

export const STEP = Object.freeze({ NEW: 0, MET: 1, NEST: 2, EGGS: 3, CHICKS: 4, FLEDGED: 5, FLOWN: 6 });
export const THING = Object.freeze({ wool: 1, moss: 2, feather: 4 });
export const THINGS = /** @type {const} */ (['wool', 'moss', 'feather']);
export const ALL_THINGS = 7;
export const BROOD2 = 256;
export const GENTLE = 1.4; // metres a second: walking softly (the same pace as errands/stalk.js; the sneak pace is softer still)
export const MOVING = 0.3; // metres a second: more than this is not keeping still

const DAY_MS = 86400000;
const EPOCH = Date.UTC(2026, 0, 1);
/** The day, as the record keeps it: 1..255. */
export const dayStamp = (/** @type {Date} */ date = new Date()) => (Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - EPOCH) / DAY_MS) % 255 + 1 + 255) % 255 || 255;
/** Whole days from the record's day to today, 0..254 (a stamp of 0 is never: the first stage waits for nothing). */
export const daysSince = (/** @type {number} */ then, /** @type {number} */ today) => (then ? (today - then + 255) % 255 : 255);

// ?nestday=1: every walk is a new day, for builders and playtests.
/** @type {boolean | null} */ let forced = null;
export const setNestDayForced = (/** @type {boolean | null} */ v) => { forced = v; };
export const nestDayAlways = () => forced ?? new URLSearchParams(globalThis.location?.search ?? '').get('nestday') === '1';

/** @typedef {{ step: number, done: number, flags: number, slot: number[] }} Rec */

/** The stage that may be played on this walk (0..5), or -1: today's is done, or the season is over. */
export function stageDue(/** @type {Rec} */ rec, /** @type {number} */ today, always = false) {
  if (rec.step >= STEP.FLOWN || rec.done) return -1;
  return always || rec.slot[0] !== today ? rec.step : -1;
}
export const delivered = (/** @type {number} */ flags) => THINGS.filter((id) => flags & THING[id]);
export const cleanBit = (/** @type {number} */ stage) => (stage >= 0 && stage <= 4 ? 8 << stage : 0);
/** Moving softly: slow enough, or creeping. */
export const softly = (/** @type {number} */ speed, stalking = false) => stalking || speed <= GENTLE;

/**
 * What the oak shows: the nest's parts from the step and whether a stage is open today (a change is seen as it happens: the
 * eggs are not there the day the nest is finished, and are there the next morning).
 * @returns {{ half: boolean, whole: boolean, eggs: boolean, chicks: boolean, grown: number }} `grown`: 0..3 nest things in
 */
export function nestLook(/** @type {number} */ step, /** @type {number} */ flags, /** @type {boolean} */ open) {
  return {
    half: step >= STEP.MET && step < STEP.NEST,
    whole: step >= STEP.NEST,
    eggs: step === STEP.EGGS || (step === STEP.NEST && open),
    chicks: step === STEP.CHICKS || (step === STEP.EGGS && open),
    grown: step >= STEP.NEST ? 3 : delivered(flags).length,
  };
}
