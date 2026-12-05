// The Gathering's lines (gathering.js; lazy with the Pines). Short, one toast each, for a 9-year-old. Group and rank words come
// from the set in use. The plan's "truce" is a word only the family's own tables may hold, so both sets say the island's peace.
import { addPhrases, phrase } from '../../clanphrases.js';
import { rankWord, RANK_KEYS } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

addPhrases({
  'longdry.gather.truce': (/** @type {string} */ who) => `${who}: Under the island’s peace, nobody fights. Show us what you found.`,
  'longdry.gather.how': 'Meow to lay down your clues, one at a time.',
  'longdry.gather.lay': 'E — lay down a clue',
  'longdry.gather.wait': 'They are waiting by the tall rock, over the plank bridge.',
  'longdry.gather.stick': 'A stick with tooth marks. Somebody has been chewing wood.',
  'longdry.gather.print': 'A print with a flat tail. Somebody swam along the river.',
  'longdry.gather.ripples': 'A loud slap, and rings on the water. Something big dived.',
  'longdry.gather.swamp': 'The swamp is rising. So the missing water is going there.',
  'longdry.gather.pond': 'A new pond on the Moor. Something built a wall to hold it.',
  'longdry.gather.beavers': 'Teeth, flat tail, slap, wall... Beavers! Beavers built a dam!',
  'longdry.gather.go': 'Next walk, go to the Moor and find the beaver family.',
  'longdry.gather.now.go': 'Go to the cats round the tall rock on the island.',
  'longdry.gather.now.lay': (/** @type {number} */ left) => `Meow to lay down your clues. ${left} to go.`,
});

export const gatheringWords = () => ({
  truce: (/** @type {string} */ territory) => phrase('longdry.gather.truce', `${clanName(territory)} ${rankWord(RANK_KEYS.leader)}`),
  how: () => phrase('longdry.gather.how'),
  lay: () => phrase('longdry.gather.lay'),
  wait: () => phrase('longdry.gather.wait'),
  // the clues, in the territories' order (rules.js)
  clue: (/** @type {number} */ i) => [
    () => phrase('longdry.gather.stick'),
    () => phrase('longdry.gather.print'),
    () => phrase('longdry.gather.ripples'),
    () => phrase('longdry.gather.swamp'),
    () => phrase('longdry.gather.pond'),
  ][i](),
  beavers: () => phrase('longdry.gather.beavers'),
  go: () => phrase('longdry.gather.go'),
  nowGo: () => phrase('longdry.gather.now.go'),
  nowLay: (/** @type {number} */ left) => phrase('longdry.gather.now.lay', left),
});
