// The monthly events' words (src/monthly.js). A lazy file: the lines join the phrase table (addPhrases) when the holiday chunk
// arrives, so the start-up download does not carry them. Plain words, the same in every word set (neither set rewords them).
// Kind: no timer, nothing lost; what a walk finds is kept, and the next walk goes on from there.
import { addPhrases, phrase } from '../clanphrases.js';

export const MONTHLY_LINES = Object.freeze({
  'monthly.intro.mitten': (n) => `This month: ${n} lost mittens to find, over as many walks as you like! 🧤`,
  'monthly.intro.note': (n) => `This month: ${n} kind notes to find in the Market, over as many walks as you like! 💌`,
  'monthly.intro.clover': (n) => `This month: ${n} lucky clovers to find in the Park, over as many walks as you like! 🍀`,
  'monthly.find.mitten': (k, n) => `A lost mitten! That is ${k} of ${n}. 🧤`,
  'monthly.find.note': (k, n) => `A kind note! That is ${k} of ${n}. 💌`,
  'monthly.find.clover': (k, n) => `A lucky clover! That is ${k} of ${n}. 🍀`,
  'monthly.done': (name) => `That is all of them! The ${name} is yours for keeps. 🌟`,
  'monthly.partner': (name) => `${name} found one, and it counts for you both.`,
});
addPhrases(MONTHLY_LINES);
