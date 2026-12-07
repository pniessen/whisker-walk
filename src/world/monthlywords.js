// The monthly events' words (src/monthly.js). A lazy file: the lines join the phrase table (addPhrases) when the holiday chunk
// arrives, so the start-up download does not carry them. Plain words, the same in every word set (neither set rewords them).
// Kind: no timer, nothing lost; a walk that finds only some simply starts the hunt again next time.
import { addPhrases, phrase } from '../clanphrases.js';

export const MONTHLY_LINES = Object.freeze({
  'monthly.intro.mitten': (n) => `This month: find all ${n} lost mittens on one walk! 🧤`,
  'monthly.intro.note': (n) => `This month: find all ${n} kind notes in the Market! 💌`,
  'monthly.intro.clover': (n) => `This month: find all ${n} lucky clovers in the Park! 🍀`,
  'monthly.find.mitten': (k, n) => `A lost mitten! That is ${k} of ${n}. 🧤`,
  'monthly.find.note': (k, n) => `A kind note! That is ${k} of ${n}. 💌`,
  'monthly.find.clover': (k, n) => `A lucky clover! That is ${k} of ${n}. 🍀`,
  'monthly.done': (name) => `That is all of them! The ${name} is yours for keeps. 🌟`,
  'monthly.partner': (name) => `${name} found one, and it counts for you both.`,
});
addPhrases(MONTHLY_LINES);
