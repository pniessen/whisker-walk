// Farm's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/farm.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, H } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('farm', 'farm-kitten', 'kitten', ['senses', 'heart']),
  H('farm', 'farm', 'chicks', ['senses', 'speed']),
  H('farm', 'farm', 'cow', ['heart', 'agility']),
  H('farm', 'farm', 'goat', ['speed', 'agility']),
  H('farm', 'farm', 'mice', ['stealth', 'speed']),
];

export const WORDS = {
  'farm.job.kitten.premise': "The barn cat's kitten wandered into the wheat, and she is calling for it.",
  'farm.job.kitten.finish': 'Back in the hayloft, safe and warm with Mum.',
  'job.name.farm.kitten': "the barn cat's kitten",
  'job.name.farm.chicks': 'the lost chicks',
  'job.name.farm.cow': "the cow's walk",
  'job.name.farm.goat': 'the goat and the hat',
  'job.name.farm.mice': 'the mice in the grain',
};

registerJobPlace('farm', ROWS, WORDS);
