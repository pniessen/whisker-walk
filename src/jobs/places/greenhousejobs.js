// Greenhouse's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/greenhouse.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, H } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('greenhouse', 'greenhouse-hat', 'hat', ['agility', 'speed']),
  H('greenhouse', 'greenhouse', 'seeds', ['senses', 'agility']),
  H('greenhouse', 'greenhouse', 'water', ['heart', 'senses']),
];

export const WORDS = {
  'greenhouse.job.hat.premise': "A little bird took the gardener's straw hat for a nest!",
  'greenhouse.job.hat.finish': 'The gardener has her hat back. Thank you, cat!',
  'job.name.greenhouse.hat': "the gardener's hat",
  'job.name.greenhouse.seeds': 'the lost seeds',
  'job.name.greenhouse.water': 'the thirsty plants',
};

registerJobPlace('greenhouse', ROWS, WORDS);
