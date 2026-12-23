// Pirate Cove's job rows and job words (the job set's rows for this place, and the lines the jobs chunk adds to the phrase table for them).
// A lazy file, loaded with the place's recipes (places/piratecove.js) and by the map card and the next-job pointer (allrows.js); it registers itself when imported. Plain words, the same in both word sets:
// no clan or series word, nothing from any show, nothing a child could take for a scare, and nothing that hunts, scares or feeds an animal. Each line is 90 characters or fewer (test/jobsfinish.test.js).
import { R } from '../rowkit.js';
import { registerJobPlace } from '../jobset.js';

export const ROWS = [
  R('piratecove', 'piratecove-kite', 'kite', ['speed', 'heart']),
  R('piratecove', 'piratecove-shells', 'shells', ['senses', 'heart']),
  R('piratecove', 'piratecove-pads', 'pads', ['agility', 'senses']),
];

export const WORDS = {
  'piratecove.job.kite.premise': 'The wind blew Pebble\'s kite up the beach. Bring it back to Pebble.',
  'piratecove.job.kite.finish': 'Pebble has the kite again, and its long tail flaps in the sea breeze.',
  'piratecove.job.shells.premise': 'Sandy saw three big pink shells on the sand. Find all three.',
  'piratecove.job.shells.finish': 'Sandy purrs. Three pink shells, as pretty as can be.',
  'piratecove.job.pads.premise': 'Bubbles made a hopping game. Watch the pads light up, then hop them the same way.',
  'piratecove.job.pads.finish': 'Hop, hop, hop! Bubbles does a happy spin on the sand.',
  'job.name.piratecove.kite': 'the kite on the sand',
  'job.name.piratecove.shells': 'the three pink shells',
  'job.name.piratecove.pads': 'the hopping game',
};

registerJobPlace('piratecove', ROWS, WORDS);
