// The Ginger Show-off, the Fairground story (docs/story-drafts/fairground.md): the numbers, pure. No THREE, no DOM, no save.
// Two tricks, each 0 to 3 ribbons. Nothing here is taken from the Fair's own modules (they live in the place's chunk);
// test/placestoryfair.contract.test.js ("rules") holds the copies equal.

/** The stall game's own reach of its pad (fairgames.js GAME.PAD_R): a pounce this near has hit it. */
export const HIT_R = 1.0;
/** Seconds for one turn of the merry-go-round (fairsim.js RIDE.MGR_TURN). */
export const MGR_TURN = 13;
/** Lost shows after which the middle of the pad and the star's window grow, for her only. */
export const HELP_AFTER = 3;

const NEED_BASE = 5.4;   // m of run-up for the second ribbon ("about 5.5 m"; the stall's own bell rings from here)
const NEED_STAR = 0.3;   // m less for each Speed star above 2
const MIDDLE = 0.55;     // m: she comes down on the painted pad itself
const MIDDLE_HELPED = 0.8;
const WINDOWS = Object.freeze([0.25, 0.6, 1.1]); // s either side of the star: 3 (about half a second in all), 2, 1
const WIDEN_STAR = 0.04; // s more for each Agility star above 2
const HELPED = 1.6;

const above = (/** @type {number} */ stars) => Math.max(0, (Number.isFinite(stars) ? stars : 2) - 2);

/** Metres of run-up that earn the full-run ribbon, by her Speed stars. */
export const runNeeded = (/** @type {number} */ speedStars) => NEED_BASE - NEED_STAR * above(speedStars);
export const middleRadius = (/** @type {boolean} */ helped) => (helped ? MIDDLE_HELPED : MIDDLE);

/**
 * One go at Ding!: nearest = how near the pounce brought her to the pad's middle, landed = how far from it she came down,
 * run = metres of run-up behind her as it began.
 * @param {{ nearest: number, landed: number, run: number }} go @param {{ need: number, middle: number }} rule
 */
export function dingRibbons({ nearest, landed, run }, { need, middle }) {
  if (!(nearest < HIT_R)) return 0;
  return 1 + (run >= need ? 1 : 0) + (landed <= middle ? 1 : 0);
}

/** The star's windows for 3, 2 and 1 ribbons, in seconds either side. @returns {[number, number, number]} */
export function hopWindows(/** @type {number} */ agilityStars, /** @type {boolean} */ helped) {
  const k = helped ? HELPED : 1;
  const add = WIDEN_STAR * above(agilityStars);
  return [(WINDOWS[0] + add) * k, (WINDOWS[1] + add) * k, (WINDOWS[2] + add) * k];
}
export function hopRibbons(/** @type {number} */ offBy, /** @type {readonly number[]} */ windows) {
  const i = windows.findIndex((w) => offBy <= w);
  return i < 0 ? 0 : 3 - i;
}
/** How many seconds of the ride's turn her horse (at `angle` about the middle) was from the star's `star`. */
export function hopOffBy(/** @type {number} */ angle, /** @type {number} */ star) {
  const d = angle - star;
  return (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / (Math.PI * 2)) * MGR_TURN;
}

/** His ribbons for one trick: 2 half the time, else 1 or 3. */
export function rollTrick(/** @type {() => number} */ rng) {
  const r = rng();
  return r < 0.5 ? 2 : r < 0.75 ? 1 : 3;
}
/** His show, rolled before he starts (and so never to make her lose). */
export function rollShow(/** @type {() => number} */ rng) {
  const ding = rollTrick(rng);
  return { ding, hop: rollTrick(rng) };
}
/** @returns {'win' | 'tie' | 'lose'} hers against his */
export const verdict = (/** @type {number} */ his, /** @type {number} */ hers) => (hers > his ? 'win' : hers === his ? 'tie' : 'lose');
