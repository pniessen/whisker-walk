// The Sunset Savanna's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/savanna.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported. No clan or series word.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('savanna', 'savanna-count', 'count', ['senses', 'courage']),
  R('savanna', 'savanna-calf', 'calf', ['agility', 'heart']),
  R('savanna', 'savanna-butterfly', 'butterfly', ['stealth', 'senses']),
  R('savanna', 'savanna-race', 'race', ['speed', 'agility']),
];

export const WORDS = {
  'savanna.job.count.premise': 'Three herds are out on the plain. Climb the tall rock and watch them from the top.',
  'savanna.job.count.finish': 'You saw them all: the wildebeest, the zebras and the gazelles!',
  'savanna.job.calf.premise': 'A young wildebeest has strayed from its herd, and it is calling.',
  'savanna.job.calf.finish': 'The calf is home, and the whole herd lows for joy.',
  'savanna.job.butterfly.premise': 'A butterfly is dancing over the tall grass. Creep up quietly and look at it close.',
  'savanna.job.butterfly.finish': 'It lets you look, then flutters off, golden in the evening light.',
  'savanna.job.race.premise': 'A young gazelle wants to race along the ribbon line. Nobody loses.',
  'savanna.job.race.finish': 'You both reach the ribbon together, and the gazelle bounces for joy!',
  'job.name.savanna.count': 'the herds from the tall rock',
  'job.name.savanna.calf': 'the calf that strayed',
  'job.name.savanna.butterfly': 'the butterfly in the tall grass',
  'job.name.savanna.race': 'the gazelle race',
};

registerJobPlace('savanna', ROWS, WORDS);
