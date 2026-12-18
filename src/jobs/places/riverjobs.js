// River's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/river.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('river', 'river-duckling', 'duckling', ['senses', 'heart']),
  R('river', 'river-kingfisher', 'kingfisher', ['senses', 'stealth']),
  R('river', 'river-dragonfly', 'dragonfly', ['agility', 'senses']),
];

export const WORDS = {
  'river.job.duckling.premise': 'A duckling drifted off into the reeds, and its mother is calling.',
  'river.job.duckling.finish': 'Back with the family! The ducks paddle home.',
  'job.name.river.duckling': 'the lost duckling',
  'river.job.kingfisher.premise': 'A kingfisher flashes between the willows. Follow it to its fishing spot!',
  'river.job.kingfisher.finish': 'Splash! The kingfisher caught a fish. What a clever bird!',
  'river.job.dragonfly.premise': 'Watch which stones the dragonflies land on. Then hop on them in the same order!',
  'river.job.dragonfly.finish': 'Up they spiral! You danced just like a dragonfly.',
  'job.name.river.kingfisher': 'the flashing kingfisher',
  'job.name.river.dragonfly': 'the dancing dragonflies',
};

registerJobPlace('river', ROWS, WORDS);
