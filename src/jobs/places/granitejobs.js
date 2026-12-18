// Granite Valley's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/granite.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported. Plain words, the same in both word sets:
// no clan or series word, nothing from any show, and nothing that feeds a wild animal. Each line is 90 characters or fewer (test/jobsfinish.test.js).
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('granite', 'granite-snack', 'snack', ['senses', 'agility']),
  R('granite', 'granite-fish', 'fish', ['senses', 'heart']),
  R('granite', 'granite-hay', 'hay', ['stealth', 'heart']),
];

export const WORDS = {
  'granite.job.snack.premise': 'A pika ran off with the locker\'s jar. Follow it and put the jar back.',
  'granite.job.snack.finish': 'The jar is home, the lid shuts, and Bramwell laughs.',
  'granite.job.fish.premise': 'Rings are spreading on the pool. Find the trout, then take the basket home.',
  'granite.job.fish.finish': 'Supper at the campsite: Bramwell and Wick share the trout with you.',
  'granite.job.hay.premise': 'The pikas\' hay is on the nap rock, and the bear sleeps there. Creep up and fetch it.',
  'granite.job.hay.finish': 'The hay is in the pikas\' box, and Bramwell never woke.',
  'job.name.granite.snack': 'the jar and the locker',
  'job.name.granite.fish': 'supper from the falls pool',
  'job.name.granite.hay': 'hay for the pikas',
};

registerJobPlace('granite', ROWS, WORDS);
