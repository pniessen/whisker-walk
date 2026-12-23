// Scent Meadow: every line it says (the action button's words). Lazy: the trails' life brings it. The same in both word sets (a meadow, a hedgehog, a mouse and a basket: nothing from the series),
// so the word sets carry no entry of their own (the Hollow's way, src/placestory/hollow/words.js). Nobody talks; the story card (scentmeadowcue.js) counts the trails and says the next step.
import { addPhrases } from '../clanphrases.js';

export const SCENTMEADOW_LINES = Object.freeze({
  'scentmeadow.prompt.sniff': 'E — sniff the trail',
  'scentmeadow.prompt.wait': 'E — sit quietly and wait',
  'scentmeadow.prompt.lid': 'E — nose the lid',
  'scentmeadow.prompt.lidshut': 'E — close the lid',
});
/** The story card's words (scentmeadowcue.js): the count, and the next step under it. */
export const SCENTMEADOW_CARD = Object.freeze({
  'scentmeadow.cue.count': (/** @type {number} */ n) => `Follow a scent trail: ${n} of 3`,
  'scentmeadow.cue.prints': 'Press E at the paw prints, and follow them',
  'scentmeadow.cue.to.hedgehog': 'Follow the prints to the hawthorn hedge',
  'scentmeadow.cue.to.mouse': 'Follow the prints to the haycocks',
  'scentmeadow.cue.to.basket': 'Follow the prints to the picnic rug under the oak',
  'scentmeadow.cue.hedgehog': 'Sit still and wait: waiting for the hedgehogs to peep out',
  'scentmeadow.cue.mouse': 'Sit still and wait: waiting for the mouse to come out',
  'scentmeadow.cue.lid': 'Press E at the basket lid, on the picnic rug',
  'scentmeadow.cue.rug': 'Waiting: the family is coming to the picnic rug',
});
addPhrases(SCENTMEADOW_LINES);
addPhrases(SCENTMEADOW_CARD);
