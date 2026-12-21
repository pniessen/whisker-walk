// Park's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/park.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('park', 'park-feathers', 'feathers', ['senses', 'heart']),
  R('park', 'park-butterfly', 'butterfly', ['stealth', 'heart']),
  R('park', 'park-picnic', 'picnic', ['speed', 'heart']),
];

export const WORDS = {
  'park.job.picnic.premise': 'A squirrel stole the picnic sandwich, and a little girl is hungry.',
  'park.job.picnic.finish': 'Lunch is saved. She shares the crust with you!',
  'job.name.park.picnic': 'the stolen sandwich',
  'park.job.feathers.premise': 'A little girl is making a feather crown and needs three more feathers.',
  'park.job.feathers.finish': 'The crown is whole. She wears it proudly and shows you!',
  'park.job.butterfly.premise': 'An old woman lost her straw hat, and a butterfly keeps circling it.',
  'park.job.butterfly.finish': 'The hat is back on her head. The butterfly dances away!',
  'job.name.park.feathers': 'the feather crown',
  'job.name.park.butterfly': 'the hat and the butterfly',
};

registerJobPlace('park', ROWS, WORDS);
