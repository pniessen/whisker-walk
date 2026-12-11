// The Woods chapter's lines (woods.js; lazy with it). Short, one toast each, for a young reader. Group, rank and clan words come
// from the set in use, so no line here names the series.
import { addPhrases, phrase } from '../../clanphrases.js';
import { rankWord, RANK_KEYS } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const elder = () => rankWord(RANK_KEYS.elder);
const Elder = () => elder().replace(/^./, (/** @type {string} */ c) => c.toUpperCase());

addPhrases({
  'longdry.woods.look': 'E — see what is wrong',
  'longdry.woods.listen': 'E — listen',
  'longdry.woods.mentor1': () => `Mentor: Our brook is shrinking away. Our ${elder()}s are very thirsty.`,
  'longdry.woods.mentor2': () => `Mentor: From today you are ${a(rankWord(RANK_KEYS.apprentice))}. This job is yours.`,
  'longdry.woods.mentor3': () => `Mentor: I smell damp moss behind you. Follow the pale spots, and bring our ${elder()}s.`,
  'longdry.woods.visit1': () => `${Elder()}: Our brook is shrinking to mud. We are so thirsty.`,
  'longdry.woods.visit2': () => `${Elder()}: Water is behind you. Follow the pale spots. We will come.`,
  'longdry.woods.coming': () => `${Elder()}: We are coming!`,
  'longdry.woods.water': 'Water! A little spring, hiding here all along.',
  'longdry.woods.stick': 'Something is floating in the spring. Go and touch it.',
  'longdry.woods.clue': 'A stick covered in tooth marks! Who has been chewing it?',
  'longdry.woods.trust': (/** @type {string} */ territory) => `${clanName(territory)} trusts you now. Your journal keeps the clue.`,
  'longdry.woods.award': 'Long Dry: the Woods',
  'longdry.woods.now.listen': 'Stay by the old cats and hear them out.',
  'longdry.woods.now.follow': 'Follow the pale spots to water. The old cats come behind you.',
  'longdry.woods.now.stick': 'You found a spring! Touch what is floating in it.',
});

export const woodsWords = () => ({
  prologue: () => [phrase('longdry.woods.mentor1'), phrase('longdry.woods.mentor2'), phrase('longdry.woods.mentor3')],
  visit: () => [phrase('longdry.woods.visit1'), phrase('longdry.woods.visit2')],
  look: () => phrase('longdry.woods.look'),
  listen: () => phrase('longdry.woods.listen'),
  coming: () => phrase('longdry.woods.coming'),
  water: () => phrase('longdry.woods.water'),
  stick: () => phrase('longdry.woods.stick'),
  clue: () => phrase('longdry.woods.clue'),
  trust: (territory = 'woods') => phrase('longdry.woods.trust', territory),
  award: () => phrase('longdry.woods.award'),
  nowListen: () => phrase('longdry.woods.now.listen'),
  nowFollow: () => phrase('longdry.woods.now.follow'),
  nowStick: () => phrase('longdry.woods.now.stick'),
});
