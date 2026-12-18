// Reef's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/reef.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported.
import { R, E } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('reef', 'reef-hatchling', 'hatchling', ['senses', 'heart']),
  R('reef', 'reef-camera', 'camera', ['agility', 'senses']),
  R('reef', 'reef-lanterns', 'lanterns', ['courage', 'senses']),
  E('reef', 'glass', ['senses', 'heart']),
  E('reef', 'school', ['agility', 'speed']),
  E('reef', 'shell', ['stealth', 'courage']),
  E('reef', 'rings', ['heart', 'agility']),
  E('reef', 'snail', ['speed', 'senses']),
  E('reef', 'glove', ['courage', 'heart']),
];

export const WORDS = {
  'reef.job.hatchling.premise': 'Sela keeps circling the kelp. Her little one is missing.',
  'reef.job.hatchling.finish': 'The little turtle snuggles under Sela. Safe and sound!',
  'reef.job.camera.premise': "Something is flashing by the octopus. It looks like a diver's camera!",
  'reef.job.camera.finish': 'Click! The divers take her picture. What a catch!',
  'reef.job.lanterns.premise': 'The lantern corals have gone dark, and the Glow Cave is shining.',
  'reef.job.lanterns.finish': 'The lanterns light up and the whole reef celebrates!',
  'job.name.reef.hatchling': "Sela's little one",
  'job.name.reef.camera': "the diver's camera",
  'job.name.reef.lanterns': 'the dark lanterns',
  'job.name.reef.glass': 'the sea glass',
  'job.name.reef.school': 'the shy fish school',
  'job.name.reef.shell': 'the lost shell',
  'job.name.reef.rings': 'the bubble rings',
  'job.name.reef.snail': 'the slow snail',
  'job.name.reef.glove': 'the lost glove',
};

registerJobPlace('reef', ROWS, WORDS);
