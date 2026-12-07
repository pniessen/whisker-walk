// Mochi's start-up half: the bits of her record that the home screen, the world map, the hook and the walk's end read
// (docs/mochi.md). Pure, tiny, imports nothing (the callers ask the switch, hook.js mochiOn); her story code is the lazy chunk beside it.
//
//   flags  bit 0 Up learned, bit 1 Hush learned; the Firsts: bit 6 + n seen, bit 12 + n done, bit 18 + n clean (n 0 = the Hayloft)
//   keeps  bit n the keepsake of First n (0 = the corn-husk mouse)
//   slot   [0] the open lesson (1 Up, 2 Hush), [1] its half-steps, [2] the keepsakes that stand on her shelf (bit n)

export const FLAG_UP = 1;
export const FLAG_HUSH = 2;
export const HAYLOFT = Object.freeze({ seen: 1 << 6, done: 1 << 12, clean: 1 << 18 });
export const KEEP_MOUSE = 1;
export const SLOT_SHELF = 2;

/** @typedef {{ placeStories?: Record<string, { flags?: number, keeps?: number, slot?: number[] }>, kitten?: { stage?: number } } | null | undefined} State */

const home = (/** @type {State} */ s) => (s?.kitten?.stage ?? 0) >= 2;
const rec = (/** @type {State} */ s) => s?.placeStories?.mochi;

// The Hayloft waits: she is home, has learned Up, and has not done it yet.
/** @param {State} s */
export const mochiHayloftWaits = (s) => home(s) && ((rec(s)?.flags ?? 0) & FLAG_UP) !== 0 && ((rec(s)?.flags ?? 0) & HAYLOFT.done) === 0;

// Where she wants to go, on the home screen and the map: the Farm while the Hayloft waits, else nowhere.
/** @param {State} s @returns {{ place: string } | null} */
export const mochiNext = (s) => (mochiHayloftWaits(s) ? { place: 'farm' } : null);

// A keepsake is in her basket and not yet on her shelf: the den walk shows her putting it there.
/** @param {State} s */
export const mochiShelfDue = (s) => home(s) && (((rec(s)?.keeps ?? 0) & ~(rec(s)?.slot?.[SLOT_SHELF] ?? 0)) !== 0);
