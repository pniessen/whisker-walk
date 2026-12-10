// The Gorge chapter's lines (gorge.js; lazy with it). Short, one toast each, for a young reader. Group, rank and clan words come
// from the set in use, so no line here names the series.
import { addPhrases, phrase } from '../../clanphrases.js';
import { words, rankWord, RANK_KEYS } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const elder = () => rankWord(RANK_KEYS.elder).replace(/^./, (/** @type {string} */ c) => c.toUpperCase());
const group = () => words().CLAN_SUFFIX.toLowerCase();

addPhrases({
  'longdry.gorge.look': 'E — see what is wrong',
  'longdry.gorge.ask': 'E — ask to pass',
  'longdry.gorge.listen': 'E — listen',
  'longdry.gorge.tell': 'E — tell about the water',
  'longdry.gorge.west': 'E — look out west',
  'longdry.gorge.mentor1': 'Mentor: Our spring is only a drip now, and nobody knows why.',
  'longdry.gorge.mentor2': () => `Mentor: From today you are ${a(rankWord(RANK_KEYS.apprentice))}. This job is yours.`,
  'longdry.gorge.mentor3': 'Mentor: Climb with me to the Lookout Ledge. See what you can see.',
  'longdry.gorge.guard1': () => `Guard: Stop. Our ${group()} does not trust cats from down below.`,
  'longdry.gorge.guard2': 'Guard: Climb to the Lookout Ledge. Then we will listen. Follow me.',
  'longdry.gorge.coming': 'This way! Up the path.',
  'longdry.gorge.heard': () => `${elder()}: You climbed all that way. Now we will listen.`,
  'longdry.gorge.edge': () => `${elder()}: The water is going? Come to the edge and look west.`,
  'longdry.gorge.clue': 'A new pond on the Moor! It was not there before.',
  'longdry.gorge.trust': (/** @type {string} */ territory) => `${clanName(territory)} trusts you now. Your journal keeps the clue.`,
  'longdry.gorge.award': 'Long Dry: the Gorge',
  'longdry.gorge.now.listen': 'Stay at the foot of the climb and hear them out.',
  'longdry.gorge.now.climb': () => `Climb the path to the Lookout Ledge, and tell the old ${rankWord(RANK_KEYS.elder)}.`,
  'longdry.gorge.now.view': 'Go to the edge of the ledge and look out west.',
});

export const gorgeWords = () => ({
  prologue: () => [phrase('longdry.gorge.mentor1'), phrase('longdry.gorge.mentor2'), phrase('longdry.gorge.mentor3')],
  visit: () => [phrase('longdry.gorge.guard1'), phrase('longdry.gorge.guard2')],
  look: () => phrase('longdry.gorge.look'),
  ask: () => phrase('longdry.gorge.ask'),
  listen: () => phrase('longdry.gorge.listen'),
  tell: () => phrase('longdry.gorge.tell'),
  west: () => phrase('longdry.gorge.west'),
  coming: () => phrase('longdry.gorge.coming'),
  heard: () => phrase('longdry.gorge.heard'),
  edge: () => phrase('longdry.gorge.edge'),
  clue: () => phrase('longdry.gorge.clue'),
  trust: (territory = 'gorge') => phrase('longdry.gorge.trust', territory),
  award: () => phrase('longdry.gorge.award'),
  nowListen: () => phrase('longdry.gorge.now.listen'),
  nowClimb: () => phrase('longdry.gorge.now.climb'),
  nowView: () => phrase('longdry.gorge.now.view'),
});
