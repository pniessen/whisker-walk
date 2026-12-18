// The Moor chapter's lines (moor.js; lazy with it). Short, one toast each, for a young reader. Group and rank words come from the
// set in use, so no line here names the series. Nothing here is hostile: it is a quarrel she talks down. No line starts "You can":
// a phone's toast drops a leading "You" before a small word (ui/hud.js).
import { addPhrases, phrase } from '../../clanphrases.js';
import { rankWord, RANK_KEYS } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const a = (/** @type {string} */ word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;
const gale = () => clanName('moor');
const dusk = () => clanName('pines');
const head = () => rankWord(RANK_KEYS.leader);

addPhrases({
  'longdry.moor.look': 'E — see what is wrong',
  'longdry.moor.listen': 'E — listen',
  'longdry.moor.mentor1': () => `Mentor: Our water is failing, and ${dusk()}’s swamp keeps rising.`,
  'longdry.moor.mentor2': () => `Mentor: From today you are ${a(rankWord(RANK_KEYS.apprentice))}. Help me stop a fight.`,
  'longdry.moor.mentor3': 'Mentor: Race! Up the sandy path, then west to the dark pines.',
  'longdry.moor.visit1': () => `${gale()} runner: Our water is failing. We think ${dusk()} took it.`,
  'longdry.moor.visit2': () => `${gale()} runner: Race! Up the sandy path, then west to the dark pines.`,
  'longdry.moor.way': 'Runner: This way!',
  'longdry.moor.half': 'Arguing voices ahead! Keep going west.',
  'longdry.moor.intime': 'In time! They are still only talking.',
  'longdry.moor.late': 'They are still waiting for you. Nothing has happened.',
  'longdry.moor.own': 'These are your own cats. Stand with them, and calm both sides.',
  'longdry.moor.galecross': () => `${gale()} ${head()}: You took our water!`,
  'longdry.moor.duskcross': () => `${dusk()} ${head()}: We took nothing. Our nests are flooding!`,
  'longdry.moor.calmthem': () => `Meow to the ${head()} of each side, to calm them down.`,
  'longdry.moor.far': () => `Too far to hear you! Walk right up to the ${head()} with the gold arrow.`,
  'longdry.moor.talk': () => `E — meow to the ${head()}`,
  'longdry.moor.galeown': () => `${gale()} ${head()}: You are one of us. If you say wait, we wait.`,
  'longdry.moor.galeother': () => `${gale()} ${head()}: We are so thirsty... Very well. We will listen.`,
  'longdry.moor.duskown': () => `${dusk()} ${head()}: You are one of us. For you, we will stay calm.`,
  'longdry.moor.duskother': () => `${dusk()} ${head()}: Our little ones are wet and cold... Very well. We will wait.`,
  'longdry.moor.calm': 'Nobody fights today. Both sides sit down.',
  'longdry.moor.slap': 'SLAP... SLAP! Something hits the water, back along the river.',
  'longdry.moor.clue': 'Big rings on the water, by a wall of sticks. Who slapped it?',
  'longdry.moor.trust': (/** @type {string} */ territory) => `${clanName(territory)} trusts you now. Your journal keeps the clue.`,
  'longdry.moor.award': 'Long Dry: the Moor',
  'longdry.moor.now.listen': 'Stay by the runner and hear them out.',
  'longdry.moor.now.race': 'The race is on! Up the sandy path, then west to the dark pines.',
  'longdry.moor.now.one': 'One side is calm. Now meow to the other side.',
  'longdry.moor.now.slap': 'Both sides are calm. Find what slapped the water, along the river.',
});

export const moorWords = () => ({
  prologue: () => [phrase('longdry.moor.mentor1'), phrase('longdry.moor.mentor2'), phrase('longdry.moor.mentor3')],
  visit: () => [phrase('longdry.moor.visit1'), phrase('longdry.moor.visit2')],
  look: () => phrase('longdry.moor.look'),
  listen: () => phrase('longdry.moor.listen'),
  way: () => phrase('longdry.moor.way'),
  half: () => phrase('longdry.moor.half'),
  intime: () => phrase('longdry.moor.intime'),
  late: () => phrase('longdry.moor.late'),
  own: () => phrase('longdry.moor.own'),
  galecross: () => phrase('longdry.moor.galecross'),
  duskcross: () => phrase('longdry.moor.duskcross'),
  calmthem: () => phrase('longdry.moor.calmthem'),
  talk: () => phrase('longdry.moor.talk'),
  far: () => phrase('longdry.moor.far'),
  galeown: () => phrase('longdry.moor.galeown'),
  galeother: () => phrase('longdry.moor.galeother'),
  duskown: () => phrase('longdry.moor.duskown'),
  duskother: () => phrase('longdry.moor.duskother'),
  calm: () => phrase('longdry.moor.calm'),
  slap: () => phrase('longdry.moor.slap'),
  clue: () => phrase('longdry.moor.clue'),
  trust: (territory = 'moor') => phrase('longdry.moor.trust', territory),
  award: () => phrase('longdry.moor.award'),
  nowListen: () => phrase('longdry.moor.now.listen'),
  nowRace: () => phrase('longdry.moor.now.race'),
  nowOne: () => phrase('longdry.moor.now.one'),
  nowSlap: () => phrase('longdry.moor.now.slap'),
});
