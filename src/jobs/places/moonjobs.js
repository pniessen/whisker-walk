// Moon's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/moon.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, E } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('moon', 'moon-moonling', 'moonling', ['heart', 'agility']),
  E('moon', 'pebbles', ['senses', 'heart']),
  E('moon', 'rounds', ['agility', 'speed']),
  E('moon', 'guest', ['stealth', 'courage']),
  E('moon', 'bound', ['heart', 'agility']),
  E('moon', 'rocket', ['speed', 'senses']),
  E('moon', 'glove', ['courage', 'heart']),
];

export const WORDS = {
  'moon.job.moonling.premise': 'A little moonling bounced away, and its mum is calling from the crater.',
  'moon.job.moonling.finish': 'Home! The moonlings glow brighter, just for you.',
  'job.name.moon.moonling': 'the bouncing moonling',
  'job.name.moon.pebbles': 'the moon pebbles',
  'job.name.moon.rounds': 'the base rounds',
  'job.name.moon.guest': 'the moon guest',
  'job.name.moon.bound': 'the big bounce',
  'job.name.moon.rocket': 'the little rocket',
  'job.name.moon.glove': 'the lost glove',
};

registerJobPlace('moon', ROWS, WORDS);
