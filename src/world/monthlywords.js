// The monthly events' words (src/monthly.js). A lazy file: the lines join the phrase table (addPhrases) when the holiday chunk
// arrives, so the start-up download does not carry them. Plain words, the same in every word set (neither set rewords them).
// Kind: no timer, nothing lost; what a walk finds is kept, and the next walk goes on from there.
import { addPhrases, phrase } from '../clanphrases.js';

export const MONTHLY_LINES = Object.freeze({
  'monthly.intro.mitten': (n) => `This month: ${n} lost mittens to find, over as many walks as you like! 🧤`,
  'monthly.intro.note': (n) => `This month: ${n} kind notes to find in the Market, over as many walks as you like! 💌`,
  'monthly.intro.clover': (n) => `This month: ${n} lucky clovers to find in the Park, over as many walks as you like! 🍀`,
  'monthly.intro.egg': (n) => `This month: ${n} spring eggs to find in the Farm, over as many walks as you like! 🥚`,
  'monthly.intro.petal': (n) => `This month: ${n} flower petals to find in the Park, over as many walks as you like! 🌸`,
  'monthly.intro.shell': (n) => `This month: ${n} shells to find in the Seaside, over as many walks as you like! 🐚`,
  'monthly.intro.firefly': (n) => `This month: ${n} fireflies to find in the Neighborhood, over as many walks as you like! ✨`,
  'monthly.intro.kite': (n) => `This month: ${n} lost kites to find in the Fairground, over as many walks as you like! 🪁`,
  'monthly.intro.acorn': (n) => `This month: ${n} acorns to find in the Treehouse village, over as many walks as you like! 🌰`,
  'monthly.intro.pumpkin': (n) => `This month: ${n} little pumpkins to find in the Farm, over as many walks as you like! 🎃`,
  'monthly.intro.leaf': (n) => `This month: ${n} bright leaves to find in the Park, over as many walks as you like! 🍂`,
  'monthly.find.mitten': (k, n) => `A lost mitten! That is ${k} of ${n}. 🧤`,
  'monthly.find.note': (k, n) => `A kind note! That is ${k} of ${n}. 💌`,
  'monthly.find.clover': (k, n) => `A lucky clover! That is ${k} of ${n}. 🍀`,
  'monthly.find.egg': (k, n) => `A spring egg! That is ${k} of ${n}. 🥚`,
  'monthly.find.petal': (k, n) => `A flower petal! That is ${k} of ${n}. 🌸`,
  'monthly.find.shell': (k, n) => `A pretty shell! That is ${k} of ${n}. 🐚`,
  'monthly.find.firefly': (k, n) => `A glowing firefly! That is ${k} of ${n}. ✨`,
  'monthly.find.kite': (k, n) => `A lost kite! That is ${k} of ${n}. 🪁`,
  'monthly.find.acorn': (k, n) => `An acorn! That is ${k} of ${n}. 🌰`,
  'monthly.find.pumpkin': (k, n) => `A little pumpkin! That is ${k} of ${n}. 🎃`,
  'monthly.find.leaf': (k, n) => `A bright leaf! That is ${k} of ${n}. 🍂`,
  'monthly.done': (name) => `That is all of them! The ${name} is yours for keeps. 🌟`,
  'monthly.partner': (name) => `${name} found one, and it counts for you both.`,
});
addPhrases(MONTHLY_LINES);
