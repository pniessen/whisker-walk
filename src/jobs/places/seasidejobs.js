// Seaside's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/seaside.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('seaside', 'seaside-flag', 'flag', ['agility', 'speed']),
  R('seaside', 'seaside-lunch', 'lunch', ['courage', 'agility']),
  R('seaside', 'seaside-ball', 'ball', ['speed', 'heart']),
];

export const WORDS = {
  'seaside.job.flag.premise': 'A gull stole the flag off a sand castle, and the little boy is sad.',
  'seaside.job.flag.finish': 'The castle has its flag again. Best castle on the beach!',
  'job.name.seaside.flag': 'the sandcastle flag',
  'seaside.job.lunch.premise': "The fisherman's lunch fell in the sea, and the gulls are circling it.",
  'seaside.job.lunch.finish': 'Lunch is saved! The fisherman waves his thanks.',
  'seaside.job.ball.premise': "The wind took the kids' beach ball, and it is bouncing down the beach!",
  'seaside.job.ball.finish': 'The kids toss the ball again. What a game!',
  'job.name.seaside.lunch': "the fisherman's lunch",
  'job.name.seaside.ball': 'the runaway beach ball',
};

registerJobPlace('seaside', ROWS, WORDS);
