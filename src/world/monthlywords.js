// The monthly events' words (src/monthly.js). A lazy file: the lines join the phrase table (addPhrases) when the holiday chunk
// arrives, so the start-up download does not carry them. Plain words, the same in every word set (neither set rewords them).
// Kind: no timer, nothing lost; a walk that finds only some simply starts the hunt again next time.
import { addPhrases, phrase } from '../clanphrases.js';

export const MONTHLY_LINES = Object.freeze({
  'monthly.intro.mitten': (n, name) => `This month's hunt: ${n} lost mittens are hidden around here. Find them all on one walk to win the ${name}! 🧤`,
  'monthly.intro.note': (n, name) => `This month's hunt: ${n} kind notes are tucked around the Market. Find them all on one walk to win the ${name}! 💌`,
  'monthly.intro.clover': (n, name) => `This month's hunt: ${n} lucky clovers are hiding in the Park. Find them all on one walk to win the ${name}! 🍀`,
  'monthly.find.mitten': (k, n) => `A lost mitten! That is ${k} of ${n}. 🧤`,
  'monthly.find.note': (k, n) => `A kind note! That is ${k} of ${n}. 💌`,
  'monthly.find.clover': (k, n) => `A lucky clover! That is ${k} of ${n}. 🍀`,
  'monthly.done': (name) => `That is all of them! The ${name} is yours for keeps. 🌟`,
  'monthly.partner': (name) => `${name} found one, and it counts for you both.`,
});
addPhrases(MONTHLY_LINES);
