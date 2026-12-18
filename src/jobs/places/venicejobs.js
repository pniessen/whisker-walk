// Venice's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/venice.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('venice', 'venice-lamp', 'lamp', ['speed', 'heart']),
  R('venice', 'venice-parcel', 'parcel', ['agility', 'speed']),
  R('venice', 'venice-pigeons', 'pigeons', ['senses', 'courage']),
];

export const WORDS = {
  'venice.job.lamp.premise': 'A lamp drifts by the quay, and the ducks know where it goes.',
  'venice.job.lamp.finish': 'The lamp hangs lit, and the whole square gleams in the evening!',
  'venice.job.parcel.premise': 'A baker has a parcel that needs delivering across the bridges.',
  'venice.job.parcel.finish': 'The delivery is done! The baker nods their thanks.',
  'venice.job.pigeons.premise': 'The pigeons scatter across the square. Follow them to the well and sit.',
  'venice.job.pigeons.finish': 'The pigeons settle round the well, and you sit and watch them coo.',
  'job.name.venice.lamp': 'the lost lamp',
  'job.name.venice.parcel': 'the parcel to deliver',
  'job.name.venice.pigeons': 'the pigeon flock',
};

registerJobPlace('venice', ROWS, WORDS);
