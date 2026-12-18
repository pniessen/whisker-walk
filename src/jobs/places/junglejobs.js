// Jungle's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/jungle.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, E } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('jungle', 'jungle-chick', 'chick', ['heart', 'agility']),
  E('jungle', 'umbrella', ['senses', 'heart']),
  E('jungle', 'frog', ['agility', 'speed']),
  E('jungle', 'boat', ['stealth', 'courage']),
  E('jungle', 'vines', ['heart', 'agility']),
  E('jungle', 'rain', ['speed', 'senses']),
  E('jungle', 'slipper', ['courage', 'heart']),
];

export const WORDS = {
  'jungle.job.chick.premise': 'A baby parrot fell from its nest, and the parrots are calling.',
  'jungle.job.chick.finish': 'Back in the nest! The parrots sing a jungle song.',
  'job.name.jungle.chick': 'the fallen parrot chick',
  'job.name.jungle.umbrella': 'the lost umbrella',
  'job.name.jungle.frog': 'the singing frog',
  'job.name.jungle.boat': 'the little boat',
  'job.name.jungle.vines': 'the tangled vines',
  'job.name.jungle.rain': 'the rain song',
  'job.name.jungle.slipper': 'the lost slipper',
};

registerJobPlace('jungle', ROWS, WORDS);
