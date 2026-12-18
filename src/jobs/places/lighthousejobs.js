// Lighthouse's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/lighthouse.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, H } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('lighthouse', 'lighthouse-glasses', 'glasses', ['senses', 'speed']),
  H('lighthouse', 'lighthouse', 'kitten', ['heart', 'senses']),
  H('lighthouse', 'lighthouse', 'lamp', ['courage', 'agility']),
];

export const WORDS = {
  'lighthouse.job.glasses.premise': 'The keeper lost her glasses, and a crab is carrying them off!',
  'lighthouse.job.glasses.finish': 'The keeper can see again, and Biscuit purrs.',
  'job.name.lighthouse.glasses': "the keeper's glasses",
  'job.name.lighthouse.kitten': 'the missing kitten',
  'job.name.lighthouse.lamp': 'the dark lamp',
};

registerJobPlace('lighthouse', ROWS, WORDS);
