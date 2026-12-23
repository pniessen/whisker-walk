// The Scottish Highlands' job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/scottishhighlands.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported. Plain words, the same in both word sets.
// Each line is 90 characters or fewer (test/jobsfinish.test.js).
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('scottishhighlands', 'scottishhighlands-peat', 'peat', ['heart', 'agility']),
  R('scottishhighlands', 'scottishhighlands-heron', 'heron', ['senses', 'heart']),
];

export const WORDS = {
  'scottishhighlands.job.peat.premise': 'Two blocks of peat lie in a heap. Carry them to the stack beside the bothy.',
  'scottishhighlands.job.peat.finish': 'The stack is full and the bothy is ready for the next walker.',
  'scottishhighlands.job.heron.premise': 'A heron is calling by the loch. Follow it along the shore.',
  'scottishhighlands.job.heron.finish': 'The bobbin of wick is home, ready for the lantern.',
  'job.name.scottishhighlands.peat': 'the peat stack',
  'job.name.scottishhighlands.heron': 'the heron on the shore',
  'job.item.peat': 'the peat',
  'job.item.bobbin': 'the bobbin',
};

registerJobPlace('scottishhighlands', ROWS, WORDS);
