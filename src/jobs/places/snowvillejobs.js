// Snowville's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/snowville.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, E } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('snowville', 'snowville-ginger', 'ginger', ['senses', 'heart']),
  E('snowville', 'cones', ['senses', 'heart']),
  E('snowville', 'otter', ['agility', 'speed']),
  E('snowville', 'button', ['stealth', 'courage']),
  E('snowville', 'cup', ['heart', 'agility']),
  E('snowville', 'lights', ['speed', 'senses']),
];

export const WORDS = {
  'snowville.job.ginger.premise': "The baker's gingerbread went missing, and there are crumbs in the snow.",
  'snowville.job.ginger.finish': 'The gingerbread is back. The baker gives you a warm crumb!',
  'job.name.snowville.ginger': 'the gingerbread cat',
  'job.name.snowville.cones': 'the fir cones',
  'job.name.snowville.otter': 'the sliding otter',
  'job.name.snowville.button': 'the lost button',
  'job.name.snowville.cup': 'the warm cup',
  'job.name.snowville.lights': 'the village lights',
};

registerJobPlace('snowville', ROWS, WORDS);
