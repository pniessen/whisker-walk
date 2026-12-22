// Red Rock Desert's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/redrockdesert.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported. Plain words, the same in both word sets:
// no clan or series word, nothing from any show, nothing a child could take for a scare, and nothing that hunts, scares or feeds an animal. Each line is 90 characters or fewer (test/jobsfinish.test.js).
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('redrockdesert', 'redrockdesert-run', 'run', ['speed', 'senses']),
  R('redrockdesert', 'redrockdesert-wash', 'wash', ['agility', 'heart']),
  R('redrockdesert', 'redrockdesert-window', 'window', ['senses', 'agility']),
  R('redrockdesert', 'redrockdesert-pools', 'pools', ['senses', 'heart']),
];

export const WORDS = {
  'redrockdesert.job.run.premise': 'A young roadrunner is dashing across the flat. Follow it past the three cairns.',
  'redrockdesert.job.run.finish': 'The roadrunner stops, folds its tail, and looks out over the red desert.',
  'redrockdesert.job.wash.premise': 'A branch has fallen in the dry wash. Carry it up onto the high bank.',
  'redrockdesert.job.wash.finish': 'The branch lies on the high bank, and the wash is clear again.',
  'redrockdesert.job.window.premise': 'A young wren sings at a narrow slot. Follow it to the little stone window.',
  'redrockdesert.job.window.finish': 'You stand at the little stone window, and the wren sings beside it.',
  'redrockdesert.job.pools.premise': 'The rain has filled the potholes. Go and look into the shining water.',
  'redrockdesert.job.pools.finish': 'Tiny bright things drift in the quiet pool, and the sky shines in it.',
  'job.name.redrockdesert.run': 'the young roadrunner\'s dash',
  'job.name.redrockdesert.wash': 'the branch in the dry wash',
  'job.name.redrockdesert.window': 'the little stone window',
  'job.name.redrockdesert.pools': 'the full potholes',
};

registerJobPlace('redrockdesert', ROWS, WORDS);
