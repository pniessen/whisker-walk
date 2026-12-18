// Crystal's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/crystal.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, E } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('crystal', 'crystal-bat', 'bat', ['heart', 'courage']),
  E('crystal', 'glints', ['senses', 'heart']),
  E('crystal', 'relight', ['agility', 'speed']),
  E('crystal', 'follow', ['stealth', 'courage']),
  E('crystal', 'change', ['heart', 'agility']),
  E('crystal', 'bug', ['speed', 'senses']),
  E('crystal', 'glove', ['courage', 'heart']),
  E('crystal', 'tune', ['senses', 'heart']),
  E('crystal', 'prisms', ['agility', 'speed']),
  E('crystal', 'moss', ['stealth', 'courage']),
  E('crystal', 'hide', ['heart', 'agility']),
];

export const WORDS = {
  'crystal.job.bat.premise': 'A baby bat is lost in the dark, and its mother is squeaking.',
  'crystal.job.bat.finish': 'Mother and baby, together again. The crystals shine!',
  'job.name.crystal.bat': 'the lost bat pup',
  'job.name.crystal.glints': 'the missing glints',
  'job.name.crystal.relight': 'the dim crystals',
  'job.name.crystal.follow': 'the little light',
  'job.name.crystal.change': 'the changing crystal',
  'job.name.crystal.bug': 'the glow bugs',
  'job.name.crystal.glove': 'the lost glove',
  'job.name.crystal.tune': 'the humming wall',
  'job.name.crystal.prisms': 'the turning prisms',
  'job.name.crystal.moss': 'the glow moss',
  'job.name.crystal.hide': 'the hiding game',
};

registerJobPlace('crystal', ROWS, WORDS);
