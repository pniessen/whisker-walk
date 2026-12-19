// Fair's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/fair.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('fair', 'fair-juggler', 'juggler', ['agility', 'speed']),
  R('fair', 'fair-fortune', 'fortune', ['speed', 'heart']),
  R('fair', 'fair-tune', 'tune', ['senses', 'stealth']),
];

export const WORDS = {
  'fair.job.juggler.premise': "The juggler's pins flew everywhere, and the show starts soon.",
  'fair.job.juggler.finish': 'The show goes on, and the crowd cheers for you!',
  'job.name.fair.juggler': "the juggler's pins",
  'fair.job.fortune.premise': "The fortune teller's crystal ball rolled away down the midway!",
  'fair.job.fortune.finish': 'The ball is back on its stand. The fortune teller smiles at you!',
  'fair.job.tune.premise': "The merry-go-round's music box lost its tune. Can you play it back?",
  'fair.job.tune.finish': 'The tune is back, and the horses go round to your music!',
  'job.name.fair.fortune': 'the rolling crystal ball',
  'job.name.fair.tune': "the music box's tune",
  'fair.job.fortune.item': 'crystal ball',
};

registerJobPlace('fair', ROWS, WORDS);
