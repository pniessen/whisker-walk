// Woods's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/woods.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('woods', 'woods-kitten', 'kitten', ['senses', 'heart']),
  R('woods', 'woods-border', 'border', ['courage', 'senses']),
  R('woods', 'woods-elders', 'elders', ['stealth', 'heart']),
];

export const WORDS = {
  'woods.job.kitten.premise': 'A little kitten has wandered off, and its mother is calling.',
  'woods.job.kitten.finish': 'Safe at last! Mother licks her kitten clean.',
  'woods.job.border.premise': 'Something smells strange on the north path, and a cat is bristling.',
  'woods.job.border.finish': 'The stranger is gone, and the border is safe again.',
  'woods.job.elders.premise': 'The old cats are hungry, and the brambles are full of mice.',
  'woods.job.elders.finish': 'The old cats feast and purr. Thank you!',
  'job.name.woods.kitten': 'the wandering kitten',
  'job.name.woods.border': 'the strange smell on the path',
  'job.name.woods.elders': 'the hungry old cats',
};

registerJobPlace('woods', ROWS, WORDS);
