// The saved record of the new place stories (docs/story-host.md): ONE shape for all of them, state.placeStories, one record per
// place she has started. This file is start-up code, pure, and holds only what loading a save needs; writing a record is
// change.js (lazy, with the host) and merging two devices' is merge.js (lazy, with catmerge.js).
//
//   state.placeStories = { <place>: { step, done, flags, keeps, best: [4], time: [4], slot: [8] } }
//
//   step   0..99   how far the story is; only moves forward
//   done   0 | 1   the story is told (what it opened stays open)
//   flags  30 bits things that stay done: puzzles solved, a passage open, boards hung, a leg-up learned; only turn on
//   keeps  30 bits keepsakes she has; only turn on (list.js `wear` says which of them are things to wear)
//   best   4 numbers, 0..999999, larger is better
//   time   4 numbers, milliseconds, smaller is better, 0 = none yet
//   seen   30 bits (optional, written only when non-zero) cut scenes watched; only turn on (docs/save-format.md has the bit map)
//   slot   8 numbers, 0..255, the story's own place-marker (what she holds, which drawing, lost shows). May go either way.
//
// No text is saved. A save without the key reads as {}.
import { PLACE_STORIES } from './list.js';
import { RESERVED_PLACE_IDS } from '../reservedplaces.js';

/** @typedef {import('../types/placestory.js').PlaceStoryRecord} PlaceStoryRecord */
/** @typedef {import('../types/placestory.js').PlaceStories} PlaceStories */
/** @typedef {import('../types/placestory.js').PlaceStoryChange} PlaceStoryChange */

export const STORY_PLACE_IDS = Object.freeze(['neighborhood', 'park', 'seaside', 'docks', 'farm', 'market', 'greenhouse', 'house', 'fair', 'lighthouse', 'roofs', 'longdry', 'mochi', 'snowville', ...RESERVED_PLACE_IDS]); // snowville: Pocket and the Snow (snowville/index.js, behind ?pocket=1); longdry: the clan territories' one story (longdry/rules.js); mochi: Mochi Grows Up (mochi/index.js), on by default (?mochi=0 turns it off)
export const LIMITS = Object.freeze({ step: 99, bits: 0x3fffffff, best: 999999, time: 3600000, slot: 255, bests: 4, slots: 8 });

export const whole = (/** @type {unknown} */ v, /** @type {number} */ hi) => (Number.isInteger(v) && Number(v) > 0 ? Math.min(Number(v), hi) : 0);
export const bits = (/** @type {unknown} */ v) => (Number.isSafeInteger(v) && Number(v) > 0 ? Number(v) & LIMITS.bits : 0);
const numbers = (/** @type {unknown} */ v, /** @type {number} */ n, /** @type {number} */ hi) => Array.from({ length: n }, (_, i) => whole(Array.isArray(v) ? v[i] : 0, hi));
const plain = (/** @type {unknown} */ v) => /** @type {Record<string, unknown>} */ (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

/** @param {unknown} v @returns {PlaceStoryRecord} */
export function cleanRecord(v) {
  const r = plain(v);
  const seen = bits(r.seen);
  return {
    step: whole(r.step, LIMITS.step), done: r.done === 1 ? 1 : 0, flags: bits(r.flags), keeps: bits(r.keeps),
    best: numbers(r.best, LIMITS.bests, LIMITS.best), time: numbers(r.time, LIMITS.bests, LIMITS.time), slot: numbers(r.slot, LIMITS.slots, LIMITS.slot),
    ...(seen ? { seen } : {}),
  };
}
// A story she has really begun: a record holding only `seen` (a cut scene watched) is not one.
export const storyBegun = (/** @type {PlaceStoryRecord | undefined} */ r) => !!(r && (r.step || r.done || r.flags || r.keeps));
const blank = (/** @type {PlaceStoryRecord} */ r) => !(r.step || r.done || r.flags || r.keeps || r.seen) && [...r.best, ...r.time, ...r.slot].every((n) => n === 0);

// An untrusted save's records: the known places only, in a fixed order, a blank record left out.
/** @param {unknown} v @returns {PlaceStories} */
export function cleanPlaceStories(v) {
  const from = plain(v);
  const out = /** @type {PlaceStories} */ ({});
  for (const id of STORY_PLACE_IDS) {
    if (!Object.hasOwn(from, id)) continue;
    const rec = cleanRecord(from[id]);
    if (!blank(rec)) out[id] = rec;
  }
  return out;
}

// The things to wear the records say are hers.
/** @param {PlaceStories} stories @returns {string[]} */
export const storyWearOwned = (stories, rows = PLACE_STORIES) => Object.entries(rows)
  .flatMap(([place, row]) => (row.wear ?? []).filter((w) => (stories[place]?.keeps ?? 0) & (1 << w.bit)).map((w) => w.id));

// Their catalogue entries (progression.js): prizes, never sold, never lying about to be found.
export const storyAccessories = (rows = PLACE_STORIES) => Object.fromEntries(Object.entries(rows)
  .flatMap(([place, row]) => (row.wear ?? []).map((w) => [w.id, { name: w.name, slot: w.slot, price: 0, prize: true, story: place }])));
