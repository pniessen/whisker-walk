// The Woods chapter's lines (woods.js; lazy with it). Short, one toast each, for a 9-year-old. Group, rank and clan words come
// from the set in use, so no line here names the series.
import { addPhrases, phrase } from '../../clanphrases.js';
import { rankWord, RANK_KEYS } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const elder = () => rankWord(RANK_KEYS.elder);
const Elder = () => elder().replace(/^./, (c) => c.toUpperCase());

addPhrases({
  'longdry.woods.look': 'E — see what is wrong',
  'longdry.woods.listen': 'E — listen',
  'longdry.woods.mentor1': () => `Mentor: The brook has dried to mud. Our ${elder()}s are very thirsty.`,
  'longdry.woods.mentor2': () => `Mentor: From today you are ${a(rankWord(RANK_KEYS.apprentice))}. This job is yours.`,
  'longdry.woods.mentor3': () => `Mentor: I smell damp moss. Follow the pale spots, and bring our ${elder()}s.`,
  'longdry.woods.visit1': () => `${Elder()}: Our brook is only mud now. We are so thirsty.`,
  'longdry.woods.visit2': () => `${Elder()}: Your nose is young. Find water, and we will follow you.`,
  'longdry.woods.coming': () => `${Elder()}: We are coming!`,
  'longdry.woods.water': 'Water! A little spring, hiding here all along.',
  'longdry.woods.stick': 'Something is floating in the spring. Go and touch it.',
  'longdry.woods.clue': 'A stick covered in tooth marks! Who has been chewing it?',
  'longdry.woods.trust': (/** @type {string} */ territory) => `${clanName(territory)} trusts you now. Your journal keeps the clue.`,
  'longdry.woods.award': 'Long Dry: the Woods',
});

const one = (/** @type {string} */ key) => (/** @type {string} */ territory = 'woods') => phrase(`longdry.woods.${key}`, territory);

export const woodsWords = () => ({
  prologue: () => ['mentor1', 'mentor2', 'mentor3'].map((k) => one(k)()),
  visit: () => ['visit1', 'visit2'].map((k) => one(k)()),
  look: one('look'),
  listen: one('listen'),
  coming: one('coming'),
  water: one('water'),
  stick: one('stick'),
  clue: one('clue'),
  trust: one('trust'),
  award: one('award'),
});
