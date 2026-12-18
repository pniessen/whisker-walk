// Market's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/market.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, H } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('market', 'market-cheese', 'cheese', ['speed', 'agility']),
  H('market', 'market', 'mouse', ['stealth', 'senses']),
  H('market', 'market', 'glove', ['heart', 'senses']),
  H('market', 'market', 'pigeons', ['speed', 'courage']),
  H('market', 'market', 'bell', ['speed', 'agility']),
  H('market', 'market', 'stray', ['heart', 'courage']),
  H('market', 'market', 'fiddle', ['senses', 'heart']),
];

export const WORDS = {
  'market.job.cheese.premise': 'A cheese rolled off the cheese stall, and it is still rolling!',
  'market.job.cheese.finish': 'The cheese is home. You get a tiny nibble!',
  'job.name.market.cheese': 'the rolling cheese',
  'job.name.market.mouse': 'the playful mouse',
  'job.name.market.glove': 'the dropped glove',
  'job.name.market.pigeons': 'the cafe pigeons',
  'job.name.market.bell': 'the bicycle bell',
  'job.name.market.stray': 'the thin cat',
  'job.name.market.fiddle': "the fiddler's song",
};

registerJobPlace('market', ROWS, WORDS);
