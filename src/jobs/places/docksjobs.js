// Docks's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/docks.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('docks', 'docks-sardine', 'sardine', ['heart', 'senses']),
  R('docks', 'docks-key', 'key', ['stealth', 'speed']),
  R('docks', 'docks-kitten', 'kitten', ['agility', 'heart']),
];

export const WORDS = {
  'docks.job.sardine.premise': 'Old Salty is hungry, and the fish market is full of sardines.',
  'docks.job.sardine.finish': "Old Salty purrs. He'll remember that.",
  'docks.job.key.premise': "A sneaky rat has run off with the old barge's key.",
  'docks.job.key.finish': 'The barge door swings open. What a cosy surprise!',
  'docks.job.kitten.premise': 'A kitten is stuck up high, and its mother is calling.',
  'docks.job.kitten.finish': 'Safe at last! Mother nuzzles her kitten.',
  'job.name.docks.sardine': "Old Salty's sardines",
  'job.name.docks.key': 'the stolen barge key',
  'job.name.docks.kitten': 'the kitten up high',
};

registerJobPlace('docks', ROWS, WORDS);
