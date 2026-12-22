// Scent Meadow: every line it says (the action button's words). Lazy: the trails' life brings it. The same in both word sets (a meadow, a hedgehog, a mouse and a basket: nothing from the series),
// so the word sets carry no entry of their own (the Hollow's way, src/placestory/hollow/words.js). Nobody talks and nothing is counted: the endings are shown, not told.
import { addPhrases } from '../clanphrases.js';

export const SCENTMEADOW_LINES = Object.freeze({
  'scentmeadow.prompt.sniff': 'E — sniff the trail',
  'scentmeadow.prompt.wait': 'E — sit quietly and wait',
  'scentmeadow.prompt.lid': 'E — nose the lid',
  'scentmeadow.prompt.lidshut': 'E — close the lid',
});
addPhrases(SCENTMEADOW_LINES);
