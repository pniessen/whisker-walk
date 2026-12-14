// =============================================================================
// VENICE S4 WORDS: the names of the four special places and the three finds (a lost mask, a brass button, an old coin). A lazy file: it joins the phrase
// table (src/clanphrases.js, addPhrases) when Venice's chunk arrives, so start-up does not carry it. The lines are the same in every word set: they name
// things in the town, not the family's words, so no set needs its own (a set that did would put the id in its PHRASES and that would win).
// Every line is plain English: no Italian word is added here (the PR body's word table is empty for S4).
// =============================================================================
import { addPhrases, phrase } from '../clanphrases.js';

export const VENICE_LINES = Object.freeze({
  'venice.scenic.column': 'the winged cat on its column',
  'venice.scenic.tower': 'the foot of the bell tower',
  'venice.scenic.well': 'the old well',
  'venice.scenic.workshop': 'the glass workshop window',
  'venice.find.mask': 'a lost mask',
  'venice.find.button': 'a brass button',
  'venice.find.coin': 'an old coin',
});
addPhrases(VENICE_LINES);

/** The shown name of each S4 thing, by its id in veniceplan.js (read when the place is built, so the word set in use is the one shown). @returns {Record<string, string>} */
export function veniceLabels() {
  return {
    'venice-column': phrase('venice.scenic.column'),
    'venice-tower': phrase('venice.scenic.tower'),
    'venice-well': phrase('venice.scenic.well'),
    'venice-workshop': phrase('venice.scenic.workshop'),
    'venice-mask': phrase('venice.find.mask'),
    'venice-button': phrase('venice.find.button'),
    'venice-coin': phrase('venice.find.coin'),
  };
}
