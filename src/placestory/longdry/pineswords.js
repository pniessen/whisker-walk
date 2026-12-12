// The Pines chapter's lines (pines.js; lazy with it). Short, one toast each, for a young reader. Group, rank and clan words come
// from the set in use, so no line here names the series. The start card's "where to go" line is in words.js.
import { addPhrases, phrase } from '../../clanphrases.js';
import { rankWord, RANK_KEYS } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const kit = () => rankWord(RANK_KEYS.kit);

addPhrases({
  'longdry.pines.look': 'E — see what is wrong',
  'longdry.pines.listen': 'E — listen',
  'longdry.pines.mentor1': () => `Mentor: The swamp is rising. It has flooded our ${kit()}s’ nests!`,
  'longdry.pines.mentor2': () => `Mentor: From today you are ${a(rankWord(RANK_KEYS.apprentice))}. This job is yours.`,
  'longdry.pines.mentor3': () => `Mentor: Carry each ${kit()} along the logs to dry ground. Don’t step off!`,
  'longdry.pines.visit1': 'Mother: The swamp is rising. It has flooded our nests!',
  'longdry.pines.visit2': () => `Mother: My ${kit()}s are on the rock. Carry them to me along the logs.`,
  'longdry.pines.go': () => `Walk along the logs to the rock, and pick up a ${kit()}.`,
  'longdry.pines.young.grey': () => `grey ${kit()}`,
  'longdry.pines.young.black': () => `black ${kit()}`,
  'longdry.pines.young.brown': () => `brown ${kit()}`,
  'longdry.pines.take.grey': () => `E — pick up the grey ${kit()}`,
  'longdry.pines.take.black': () => `E — pick up the black ${kit()}`,
  'longdry.pines.take.brown': () => `E — pick up the brown ${kit()}`,
  'longdry.pines.splash': () => `Splash! The ${kit()} is back on the rock. Stay on the logs and try again.`,
  'longdry.pines.wet': () => `Get up on the pale rock first, then pick up a ${kit()}.`,
  'longdry.pines.two': () => `One ${kit()} is safe! Two to go.`,
  'longdry.pines.one': () => `Two ${kit()}s are safe! One to go.`,
  'longdry.pines.allSafe': 'Mother: All safe! But where is this water coming from? Follow the pale spots.',
  'longdry.pines.inlet': 'Mother: Go and find where the water runs in.',
  'longdry.pines.clue': 'Water is pouring in here! So this is where the missing water is going.',
  'longdry.pines.trust': (/** @type {string} */ territory) => `${clanName(territory)} trusts you now. Your journal keeps the clue.`,
  'longdry.pines.award': 'Long Dry: the Pines',
  'longdry.pines.past': 'Too far! Drag the screen to turn round.',
  'longdry.pines.now.listen': 'Stay by the mother and hear her out.',
  'longdry.pines.now.carry': (/** @type {number} */ left) => `Carry each ${kit()} along the logs to its mother. ${left} to go.`,
  'longdry.pines.now.inlet': 'Follow the pale spots to where the water runs in.',
});

const COLOURS = Object.freeze(['grey', 'black', 'brown']);
const KIT = [() => phrase('longdry.pines.young.grey'), () => phrase('longdry.pines.young.black'), () => phrase('longdry.pines.young.brown')];
const TAKE = [() => phrase('longdry.pines.take.grey'), () => phrase('longdry.pines.take.black'), () => phrase('longdry.pines.take.brown')];

export const pinesWords = () => ({
  colours: COLOURS,
  prologue: () => [phrase('longdry.pines.mentor1'), phrase('longdry.pines.mentor2'), phrase('longdry.pines.mentor3')],
  visit: () => [phrase('longdry.pines.visit1'), phrase('longdry.pines.visit2')],
  kit: (/** @type {number} */ i) => KIT[i](),
  take: (/** @type {number} */ i) => TAKE[i](),
  look: () => phrase('longdry.pines.look'),
  listen: () => phrase('longdry.pines.listen'),
  go: () => phrase('longdry.pines.go'),
  splash: () => phrase('longdry.pines.splash'),
  wet: () => phrase('longdry.pines.wet'),
  two: () => phrase('longdry.pines.two'),
  one: () => phrase('longdry.pines.one'),
  allSafe: () => phrase('longdry.pines.allSafe'),
  inlet: () => phrase('longdry.pines.inlet'),
  clue: () => phrase('longdry.pines.clue'),
  trust: (territory = 'pines') => phrase('longdry.pines.trust', territory),
  award: () => phrase('longdry.pines.award'),
  past: () => phrase('longdry.pines.past'),
  nowListen: () => phrase('longdry.pines.now.listen'),
  nowCarry: (/** @type {number} */ left) => phrase('longdry.pines.now.carry', left),
  nowInlet: () => phrase('longdry.pines.now.inlet'),
});
