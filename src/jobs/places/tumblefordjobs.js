// Tumbleford's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/tumbleford.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported. Plain words, the same in both word sets:
// no clan or series word, nothing from any show, nothing a child could take for a scare, and nothing that hunts, scares or feeds an animal. Each line is 90 characters or fewer (test/jobsfinish.test.js).
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('tumbleford', 'tumbleford-roundup', 'roundup', ['speed', 'agility']),
  R('tumbleford', 'tumbleford-calf', 'calf', ['heart', 'senses']),
  R('tumbleford', 'tumbleford-milk', 'milk', ['heart', 'agility']),
];

export const WORDS = {
  'tumbleford.job.roundup.premise': 'Three tumbleweeds are rolling loose. Follow each one to the little pen by the corral.',
  'tumbleford.job.roundup.finish': 'All three tumbleweeds rest in the pen, and the flats are tidy again.',
  'tumbleford.job.calf.premise': 'A little calf is mooing by the cactus garden. Walk it back to the corral.',
  'tumbleford.job.calf.finish': 'The calf trots up to the corral and gives a happy moo.',
  'tumbleford.job.milk.premise': 'A parcel of milk waits at the General Store. Carry it to the Milk Bar.',
  'tumbleford.job.milk.finish': 'The milk is at the Milk Bar, cool and ready for cocoa.',
  'job.name.tumbleford.roundup': 'the tumbleweed round-up',
  'job.name.tumbleford.calf': 'the calf on the trail',
  'job.name.tumbleford.milk': 'the milk for the Milk Bar',
};

registerJobPlace('tumbleford', ROWS, WORDS);
