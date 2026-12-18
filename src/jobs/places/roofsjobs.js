// Roofs's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/roofs.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('roofs', 'roofs-pigeon', 'pigeon', ['agility', 'heart']),
  R('roofs', 'roofs-kite', 'kite', ['speed', 'courage']),
  R('roofs', 'roofs-chimneys', 'chimneys', ['senses', 'agility']),
  R('roofs', 'roofs-long-leap', 'longleap', ['agility', 'courage']),
];

export const WORDS = {
  'roofs.job.pigeon.premise': 'The youngest pigeon got lost on the clock tower and cannot fly home.',
  'roofs.job.pigeon.finish': 'Home to the loft! The pigeons coo a thank-you.',
  'job.name.roofs.pigeon': 'the lost pigeon',
  'roofs.job.kite.premise': 'A kite snagged on a chimney, and the wind keeps tugging it loose.',
  'roofs.job.kite.finish': 'The kite floats down to a happy wave from the street!',
  'roofs.job.chimneys.premise': 'The pigeons play follow-the-pigeon across the chimneys. Can you copy them?',
  'roofs.job.chimneys.finish': 'You copied every chimney! The pigeons coo and the smoke curls round.',
  'roofs.job.longleap.premise': 'A pigeon dropped something shiny on a far roof.',
  'roofs.job.longleap.finish': 'The pigeon has its thimble back. A magpie is eyeing the lantern roof.',
  'job.name.roofs.kite': 'the snagged kite',
  'job.name.roofs.chimneys': 'the chimney game',
  'job.name.roofs.longleap': 'the long leap',
};

registerJobPlace('roofs', ROWS, WORDS);
