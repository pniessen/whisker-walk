// House's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/house.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('house', 'house-toymouse', 'toymouse', ['stealth', 'senses']),
  R('house', 'house-robin', 'robin', ['heart', 'agility']),
  R('house', 'house-cheese', 'cheese', ['courage', 'speed']),
];

export const WORDS = {
  'house.job.toymouse.premise': 'Mochi lost her toy mouse, and she will not nap without it.',
  'house.job.toymouse.finish': 'Mochi curls up with her mouse and falls asleep.',
  'job.name.house.toymouse': "Mochi's toy mouse",
  'house.job.robin.premise': 'A robin flew into the house and cannot find the way out.',
  'house.job.robin.finish': 'Out the window it flies, singing all the way.',
  'house.job.cheese.premise': 'A mouse took the cheese down to the cellar, and Mochi is too scared to go.',
  'house.job.cheese.finish': 'Mochi has her cheese back, and the little mouse is safe.',
  'job.name.house.robin': 'the lost robin',
  'job.name.house.cheese': "Mochi's cheese",
};

registerJobPlace('house', ROWS, WORDS);
