// Neighborhood's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/neighborhood.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('neighborhood', 'neighborhood-glasses', 'glasses', ['stealth', 'courage']),
  R('neighborhood', 'neighborhood-gate', 'gate', ['agility', 'senses']),
  R('neighborhood', 'neighborhood-seed', 'seed', ['speed', 'heart']),
];

export const WORDS = {
  'neighborhood.job.seed.premise': 'A squirrel ran off with the bird seed, and the little birds are hungry.',
  'neighborhood.job.seed.finish': 'The birds are eating again. They sing just for you!',
  'job.name.neighborhood.seed': 'the stolen bird seed',
  'neighborhood.job.glasses.premise': "Grandpa's glasses fell into the dog's yard, and the dog is dozing right there.",
  'neighborhood.job.glasses.finish': 'Grandpa puts his glasses on and smiles. The dog sleeps on!',
  'neighborhood.job.gate.premise': "A boy's garden key is stuck behind the gate. Only a cat fits through the flap.",
  'neighborhood.job.gate.finish': 'Click! The boy has his key, and the garden gate swings open.',
  'job.name.neighborhood.glasses': "Grandpa's glasses",
  'job.name.neighborhood.gate': 'the key behind the gate',
};

registerJobPlace('neighborhood', ROWS, WORDS);
