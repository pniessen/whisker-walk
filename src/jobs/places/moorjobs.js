// Moor's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/moor.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';
import { RANK_KEYS } from '../../wordids.js';
import { rankWord } from '../../wordset.js';

export const ROWS = [
  R('moor', `moor-${RANK_KEYS.apprentice}`, 'lost', ['courage', 'heart']),
  R('moor', 'moor-skylark', 'skylark', ['speed', 'senses']),
  R('moor', 'moor-warren', 'warren', ['stealth', 'heart']),
];

export const WORDS = {
  'moor.job.lost.premise': () => `A young ${rankWord(RANK_KEYS.apprentice)} is lost on the heath, and a storm is coming.`,
  'moor.job.lost.finish': 'Safe at home before the rain. Well done!',
  'job.name.moor.lost': 'the lost young cat',
  'moor.job.skylark.premise': 'A skylark is singing over the heath. Run with it across the stones to the lake!',
  'moor.job.skylark.finish': 'Up, up goes the skylark, singing just for you!',
  'moor.job.warren.premise': "Baby rabbits are playing by the warren. Creep close, and don't scare them!",
  'moor.job.warren.finish': 'A baby rabbit sniffs your nose, then they all hop home.',
  'job.name.moor.skylark': 'the singing skylark',
  'job.name.moor.warren': 'the baby rabbits',
};

registerJobPlace('moor', ROWS, WORDS);
