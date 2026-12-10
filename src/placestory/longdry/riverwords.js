// The River chapter's lines (river.js; lazy with it). Short, one toast each, for a young reader. Group, rank, clan and landmark words
// come from the set in use, so no line here names the series.
import { addPhrases, phrase } from '../../clanphrases.js';
import { rankWord, RANK_KEYS } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const Elder = () => rankWord(RANK_KEYS.elder).replace(/^./, (/** @type {string} */ c) => c.toUpperCase());
const rocks = () => phrase('landmark.river.warmRocks');

addPhrases({
  'longdry.river.look': 'E — see what is wrong',
  'longdry.river.listen': 'E — listen',
  'longdry.river.mentor1': () => 'Mentor: Our reeds are cracking dry, and a heron is eating our last fish.',
  'longdry.river.mentor2': () => `Mentor: From today you are ${a(rankWord(RANK_KEYS.apprentice))}. This job is yours.`,
  'longdry.river.mentor3': () => `Mentor: It is over the deep water, by the ${rocks()}. Run right at it!`,
  'longdry.river.visit1': () => `${Elder()}: Our reeds are dry, and a heron is eating our very last fish!`,
  'longdry.river.visit2': () => `${Elder()}: It is over the deep water, by the ${rocks()}. Run right at it!`,
  'longdry.river.stones': 'Follow the pale blue spots. The stepping stones keep your paws dry.',
  'longdry.river.swim': 'Follow the pale blue spots. Swim across, or use the stepping stones.',
  'longdry.river.cheer': () => `${Elder()}: Go on! Cross the water, and chase that heron!`,
  'longdry.river.early': 'A heron! The old cats by the stepping stones should hear about this.',
  'longdry.river.stays': 'The heron does not mind. Back off, then run right at it!',
  'longdry.river.flies': 'Flap, flap! The heron is gone. The fish are safe.',
  'longdry.river.print': 'It left something in the mud by the water. Go and touch it.',
  'longdry.river.clue': 'A wide, flat tail print! That is no heron. Who made it?',
  'longdry.river.trust': (/** @type {string} */ territory) => `${clanName(territory)} trusts you now. Your journal keeps the clue.`,
  'longdry.river.award': 'Long Dry: the River',
  'longdry.river.now.listen': 'Stay by the old cats and hear them out.',
  'longdry.river.now.chase': 'Cross the water and run right at the heron.',
  'longdry.river.now.print': 'The heron is gone. Touch the print in the mud.',
});

export const riverWords = () => ({
  prologue: () => [phrase('longdry.river.mentor1'), phrase('longdry.river.mentor2'), phrase('longdry.river.mentor3')],
  visit: () => [phrase('longdry.river.visit1'), phrase('longdry.river.visit2')],
  look: () => phrase('longdry.river.look'),
  listen: () => phrase('longdry.river.listen'),
  stones: () => phrase('longdry.river.stones'),
  swim: () => phrase('longdry.river.swim'),
  cheer: () => phrase('longdry.river.cheer'),
  early: () => phrase('longdry.river.early'),
  stays: () => phrase('longdry.river.stays'),
  flies: () => phrase('longdry.river.flies'),
  print: () => phrase('longdry.river.print'),
  clue: () => phrase('longdry.river.clue'),
  trust: (territory = 'river') => phrase('longdry.river.trust', territory),
  award: () => phrase('longdry.river.award'),
  nowListen: () => phrase('longdry.river.now.listen'),
  nowChase: () => phrase('longdry.river.now.chase'),
  nowPrint: () => phrase('longdry.river.now.print'),
});
