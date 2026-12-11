// The dam walk's lines (dam.js) and the lodge's (pines.js). Short, one toast each, for a young reader, the same in both word sets
// but for the group word.
import { addPhrases, phrase } from '../../clanphrases.js';
import { words } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

addPhrases({
  'longdry.dam.look': 'E — say hello to the beavers',
  'longdry.dam.listen': 'E — listen',
  'longdry.dam.mother': 'Mother beaver: We only wanted a safe pond for our little ones.',
  'longdry.dam.ask': 'Mother beaver: Is there a wet, quiet place with room for us?',
  'longdry.dam.lead': 'Yes, the pine swamp! Lead them west along the river.',
  'longdry.dam.coming': 'The beavers waddle after you.',
  'longdry.dam.arrived': 'Off they go to the pine swamp: wide, wet and quiet. Just right!',
  'longdry.dam.sticks': () => `Cats from every ${words().CLAN_SUFFIX.toLowerCase()} carry sticks for the new lodge.`,
  'longdry.dam.back': 'Now go back to the wall of sticks, and watch the water!',
  'longdry.dam.watch': 'Drag the screen to look at the wall of sticks!',
  'longdry.dam.open': 'The old dam gives way. Whoosh! The water is coming back!',
  'longdry.dam.full': 'The river and the woods will be full again.',
  'longdry.dam.home': (/** @type {string} */ mine) => `Next walk, go home. Your ${words().CLAN_SUFFIX.toLowerCase()} is waiting at ${phrase('map.camp', clanName(mine)).trim()}.`,
  'longdry.dam.lodge': 'The beavers’ new lodge. They look very happy here.',
  'longdry.dam.past': 'Too far! Drag the screen to turn round.',
  'longdry.dam.now.listen': 'Stay by the beavers and hear the mother out.',
  'longdry.dam.now.lead': 'Lead the beavers west along the river, to the pine swamp.',
  'longdry.dam.now.back': 'Go back to the wall of sticks and watch the water.',
  'longdry.dam.now.open': 'The old dam is giving way. Watch the water come back!',
});

export const damWords = () => ({
  talk: () => [phrase('longdry.dam.mother'), phrase('longdry.dam.ask'), phrase('longdry.dam.lead')],
  look: () => phrase('longdry.dam.look'),
  listen: () => phrase('longdry.dam.listen'),
  coming: () => phrase('longdry.dam.coming'),
  arrived: () => phrase('longdry.dam.arrived'),
  sticks: () => phrase('longdry.dam.sticks'),
  back: () => phrase('longdry.dam.back'),
  watch: () => phrase('longdry.dam.watch'),
  open: () => phrase('longdry.dam.open'),
  full: () => phrase('longdry.dam.full'),
  home: (/** @type {string} */ mine = '') => phrase('longdry.dam.home', mine),
  lodge: () => phrase('longdry.dam.lodge'),
  past: () => phrase('longdry.dam.past'),
  nowListen: () => phrase('longdry.dam.now.listen'),
  nowLead: () => phrase('longdry.dam.now.lead'),
  nowBack: () => phrase('longdry.dam.now.back'),
  nowOpen: () => phrase('longdry.dam.now.open'),
});
