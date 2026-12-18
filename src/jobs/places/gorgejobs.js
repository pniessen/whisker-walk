// Gorge's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/gorge.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';
import { RANK_KEYS } from '../../wordids.js';
import { rankWord } from '../../wordset.js';

export const ROWS = [
  R('gorge', 'gorge-echo', 'echo', ['agility', 'courage']),
  R('gorge', 'gorge-glitter', 'glitter', ['courage', 'senses']),
  R('gorge', 'gorge-toy', 'toy', ['agility', 'heart']),
];

export const WORDS = {
  'gorge.job.echo.premise': () => `A young ${rankWord(RANK_KEYS.apprentice)} is lost in the caves, and her mew echoes.`,
  'gorge.job.echo.finish': 'Up on the ledge, safe at home. What a climb!',
  'job.name.gorge.echo': 'the echo in the caves',
  'gorge.job.glitter.premise': 'Something glitters at the back of the Glitter Cave. Copy its chimes to reach it!',
  'gorge.job.glitter.finish': 'The whole cave glows gold and sings you a little tune!',
  'job.name.gorge.glitter': 'the glittering cave',
  'gorge.job.toy.premise': "A kitten's toy mouse fell in the stream. Keep pace with it and rescue it!",
  'gorge.job.toy.finish': 'Squeak! Safe and sound. A tiny paw waves from up high.',
  'job.name.gorge.toy': 'the floating toy mouse',
};

registerJobPlace('gorge', ROWS, WORDS);
