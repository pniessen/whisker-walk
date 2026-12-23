// Andean Terraces' job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/terraces.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported. Plain words, the same in both word sets:
// no clan or series word, nothing from any show, and nothing a child could take for a scare. Each line is 90 characters or fewer (test/jobsfinish.test.js).
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('terraces', 'terraces-lead', 'lead', ['heart', 'speed']),
  R('terraces', 'terraces-maize', 'maize', ['agility', 'heart']),
  R('terraces', 'terraces-sun', 'sun', ['senses', 'courage']),
  R('terraces', 'terraces-door', 'door', ['heart', 'courage']),
];

export const WORDS = {
  'terraces.job.lead.premise': 'The llamas in the fourth-terrace pen are thirsty. Walk them down the stairs to the pool.',
  'terraces.job.lead.finish': 'The whole family drinks at the pool, and the mother llama hums.',
  'terraces.job.maize.premise': 'Maize lies by the store hut, low down. Carry it up to the hungry llamas in the pen.',
  'terraces.job.maize.finish': 'The maize is in the trough, and the llamas crowd round to eat.',
  'terraces.job.sun.premise': 'The tall stone on the third terrace has a groove. Wait for the sun to find it.',
  'terraces.job.sun.finish': 'The shadow lies along the groove, and the stone rings like a bell.',
  'terraces.job.door.premise': 'A stone door with a sun on it is in the back wall by the llama pen. Two cats may open it.',
  'terraces.job.door.finish': 'The door slides down, and there are golden maize cobs in a warm little room.',
  'job.name.terraces.door': 'the little stone door',
  'job.name.terraces.lead': 'the llamas, down to the pool',
  'job.name.terraces.maize': 'maize for the pen',
  'job.name.terraces.sun': 'the sun-stone\'s shadow',
};

registerJobPlace('terraces', ROWS, WORDS);
