// Pines's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/pines.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('pines', 'pines-egg', 'egg', ['agility', 'heart']),
  R('pines', 'pines-owl', 'owl', ['courage', 'stealth']),
  R('pines', 'pines-frog', 'frog', ['speed', 'senses']),
];

export const WORDS = {
  'pines.job.egg.premise': 'A duck egg rolled into the lake, and the ducks are worried.',
  'pines.job.egg.finish': 'The egg is safe in the nest. Soon it will hatch!',
  'job.name.pines.egg': 'the runaway egg',
  'pines.job.owl.premise': 'A sleepy owl dropped a feather by its tree. Tiptoe in and fetch it!',
  'pines.job.owl.finish': 'The feather rests on the stones. Hoo-hoo, says the owl!',
  'job.name.pines.owl': "the owl's feather",
  'pines.job.frog.premise': 'A frog has hopped away from the bog. Catch up with it and see where it goes!',
  'pines.job.frog.finish': 'Three frogs sing together. What a croaky song!',
  'job.name.pines.frog': 'the runaway frog',
};

registerJobPlace('pines', ROWS, WORDS);
