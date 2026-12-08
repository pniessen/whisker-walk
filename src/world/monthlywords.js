// The monthly events' words (src/monthly.js). A lazy file: the lines join the phrase table (addPhrases) when the holiday chunk
// arrives, so the start-up download does not carry them. Plain words, the same in every word set (neither set rewords them).
// Kind: no timer, nothing lost; what a walk finds is kept, and the next walk goes on from there.
import { addPhrases, phrase } from '../clanphrases.js';

export const MONTHLY_LINES = Object.freeze({
  'monthly.intro.mitten': (/** @type {number} */ n) => `This month: ${n} lost mittens to find, over as many walks as you like! 🧤`,
  'monthly.intro.note': (/** @type {number} */ n) => `This month: ${n} kind notes to find in the Market, over as many walks as you like! 💌`,
  'monthly.intro.clover': (/** @type {number} */ n) => `This month: ${n} lucky clovers to find in the Park, over as many walks as you like! 🍀`,
  'monthly.find.mitten': (/** @type {number} */ k, /** @type {number} */ n) => `A lost mitten! That is ${k} of ${n}. 🧤`,
  'monthly.find.note': (/** @type {number} */ k, /** @type {number} */ n) => `A kind note! That is ${k} of ${n}. 💌`,
  'monthly.find.clover': (/** @type {number} */ k, /** @type {number} */ n) => `A lucky clover! That is ${k} of ${n}. 🍀`,
  'monthly.done': (/** @type {string} */ name) => `That is all of them! The ${name} is yours for keeps. 🌟`,
  'monthly.partner': (/** @type {string} */ name) => `${name} found one, and it counts for you both.`,
});
addPhrases(MONTHLY_LINES);
