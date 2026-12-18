// Treehouse's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/treehouse.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, E } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('treehouse', 'treehouse-kite', 'kite', ['agility', 'speed']),
  E('treehouse', 'parcel', ['senses', 'heart']),
  E('treehouse', 'stamp', ['agility', 'speed']),
  E('treehouse', 'lanterns', ['stealth', 'courage']),
  E('treehouse', 'postcard', ['heart', 'agility']),
  E('treehouse', 'acorns', ['speed', 'senses']),
];

export const WORDS = {
  'treehouse.job.kite.premise': "The children's kite is stuck high in the treetops.",
  'treehouse.job.kite.finish': 'The kite flies again! The children wave to you.',
  'job.name.treehouse.kite': 'the stuck kite',
  'job.name.treehouse.parcel': 'the parcel to deliver',
  'job.name.treehouse.stamp': 'the missing stamp',
  'job.name.treehouse.lanterns': 'the village lanterns',
  'job.name.treehouse.postcard': 'the postcard',
  'job.name.treehouse.acorns': 'the scattered acorns',
};

registerJobPlace('treehouse', ROWS, WORDS);
