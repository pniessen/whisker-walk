// Night Market's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/nightmarket.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported. Plain words, the same in both word sets:
// no clan or series word, nothing from any show, nothing warlike or a scare, and nothing that hunts, scares or feeds an animal. Each line is 90 characters or fewer (test/jobsfinish.test.js).
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('nightmarket', 'nightmarket-parcel', 'parcel', ['speed', 'heart']),
  R('nightmarket', 'nightmarket-beads', 'beads', ['senses', 'heart']),
  R('nightmarket', 'nightmarket-pads', 'pads', ['agility', 'senses']),
];

export const WORDS = {
  'nightmarket.job.parcel.premise': 'Sesame\'s little parcel slid off a cart in the tea alley. Bring it back to Sesame.',
  'nightmarket.job.parcel.finish': 'Sesame pats the little parcel and purrs. Thank you!',
  'nightmarket.job.beads.premise': 'Three blue beads rolled down the west lane. Find all three for Lychee.',
  'nightmarket.job.beads.finish': 'Lychee lines up the three blue beads. They shine like tiny moons.',
  'nightmarket.job.pads.premise': 'Plum made a tapping game. Watch the pads light up, then tap them the same way.',
  'nightmarket.job.pads.finish': 'Tap, tap, tap! Plum swishes a happy tail.',
  'job.name.nightmarket.parcel': 'the little parcel',
  'job.name.nightmarket.beads': 'the three blue beads',
  'job.name.nightmarket.pads': 'the tapping game',
};

registerJobPlace('nightmarket', ROWS, WORDS);
