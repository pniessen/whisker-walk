// Castle Hill's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/castlehill.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported. Plain words, the same in both word sets:
// no clan or series word, nothing from any show, nothing warlike or a scare, and nothing that hunts, scares or feeds an animal. Each line is 90 characters or fewer (test/jobsfinish.test.js).
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('castlehill', 'castlehill-flag', 'flag', ['speed', 'heart']),
  R('castlehill', 'castlehill-apples', 'apples', ['senses', 'heart']),
  R('castlehill', 'castlehill-pads', 'pads', ['agility', 'senses']),
];

export const WORDS = {
  'castlehill.job.flag.premise': 'The wind took Clover\'s little flag across the meadow. Bring it back to Clover.',
  'castlehill.job.flag.finish': 'Clover waves the little flag, and it flutters in the breeze.',
  'castlehill.job.apples.premise': 'Three red apples rolled into the long grass. Find all three for Bramble.',
  'castlehill.job.apples.finish': 'Bramble purrs. Three shiny red apples, all in a row.',
  'castlehill.job.pads.premise': 'Daisy made a hopping game. Watch the pads light up, then hop them the same way.',
  'castlehill.job.pads.finish': 'Hop, hop, hop! Daisy rolls in the grass, happy.',
  'job.name.castlehill.flag': 'the little flag',
  'job.name.castlehill.apples': 'the three red apples',
  'job.name.castlehill.pads': 'the hopping game',
};

registerJobPlace('castlehill', ROWS, WORDS);
