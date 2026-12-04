// The Magpie's Stash: every line the story says (card lines, prompts, what a thing is called). Lazy: the story and the start
// card bring it. Plain words, the same in both word sets; a set that words a line its own way puts the id in its PHRASES, and
// that wins (clanphrases.js).
import { addPhrases, phrase } from '../../clanphrases.js';

export const MAGPIE_LINES = Object.freeze({
  'magpie.title': 'The Magpie’s Stash',
  'magpie.card': 'A magpie stole the pigeons’ bell!',
  'magpie.card.nest': 'It has taken its treasure up to the lantern roof.',
  'magpie.card.lured': 'The foil flashes in the sun. The nest is not guarded.',
  'magpie.card.down': 'The nest is tipped. There are things to take home.',
  'magpie.card.bell': 'The bell is back in the pigeon loft.',
  'magpie.card.eye': 'The eyepiece is back in the telescope.',
  'magpie.foil': 'scrap of foil',
  'magpie.bell': 'little brass bell',
  'magpie.eyepiece': 'brass eyepiece',
  'magpie.cock': 'little weathercock',
  'magpie.take': (/** @type {string} */ what) => `E — pick up the ${what}`,
  'magpie.swap': (/** @type {string} */ what) => `E — take the ${what} instead`,
  'magpie.foil.put': 'E — put the foil down here',
  'magpie.tip': 'E — tip the nest',
  'magpie.bell.hang': 'E — hang up the bell',
  'magpie.eyepiece.fit': 'E — fit the eyepiece',
  'magpie.cock.set': 'E — set it on the spike',
  'magpie.paid.bell': 'a happy coo from the pigeons',
  'magpie.paid.eyepiece': 'a clear look through the telescope',
  'magpie.paid.cock': 'a proud spin from the weathercock',
  'magpie.award': 'The Magpie’s Stash',
});
addPhrases(MAGPIE_LINES);

/** What each thing is called, by its id. */
export const NAMES = Object.freeze(/** @type {Record<string, () => string>} */ ({
  foil: () => phrase('magpie.foil'), bell: () => phrase('magpie.bell'), eyepiece: () => phrase('magpie.eyepiece'), cock: () => phrase('magpie.cock'),
}));
/** The line in the paws earned for bringing a thing home. */
export const PAID = Object.freeze(/** @type {Record<string, () => string>} */ ({
  bell: () => phrase('magpie.paid.bell'), eyepiece: () => phrase('magpie.paid.eyepiece'), cock: () => phrase('magpie.paid.cock'),
}));
