// =============================================================================
// PLACE JOBS, PIRATE COVE: THE THREE JOBS (lazy place chunk; built with the light kit, docs/light-jobs.md). Nothing here is like the story
// (the gulls, the old map and its three X marks): these are beach errands for three cove cats who are not in the story.
//   piratecove-kite    Kite on the Sand      listen (Pebble calls), carry (the kite blown up the west beach), carry (back to Pebble)
//   piratecove-shells  Shells by the Cliff   listen (Sandy calls), search (three big pink shells on the east sand), reach (back to Sandy)
//   piratecove-pads    Hop the Pads          listen (Bubbles calls), repeat (three coloured pads light in an order; she hops them the same)
// No timer, no way to fail. The words are in piratecovejobs.js (never imported here: docs/new-world.md).
// =============================================================================
import { carryJob, findJob, rhythmJob } from './lightkit.js';
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';

const PEBBLE = { who: 'pebble', name: 'Pebble', coat: { eyes: 'green', base: 0x9a9a96, belly: 0xf2efe8, accent: 0x5e5e5a, scale: 1 }, at: { x: -28, z: 20 }, faces: { x: -28, z: -6 } };
const SANDY = { who: 'sandy', name: 'Sandy', coat: { eyes: 'tabby', base: 0xe0b77a, belly: 0xfaf0dc, accent: 0xa87a3e, scale: 1, stripes: true }, at: { x: 28, z: 22 }, faces: { x: 24, z: 12 } };
const BUBBLES = { who: 'bubbles', name: 'Bubbles', coat: { eyes: 'green', base: 0x2e2a2a, belly: 0xf4f1ea, accent: 0x1a1717, scale: 1 }, at: { x: 8, z: 22 }, faces: { x: 10, z: 16 } };

export const KITE_JOB = carryJob({
  place: 'piratecove', short: 'kite', icon: '🪁', asker: PEBBLE, itemKind: 'kite', itemAt: { x: -28, z: -6 }, thing: 'kite', big: 9,
  askSight: 'Pebble, a grey cat on the west beach, calls; a column of light stands on a kite far up the sand',
});
export const SHELLS_JOB = findJob({
  place: 'piratecove', short: 'shells', icon: '🐚', asker: SANDY, items: [{ x: 20, z: 8 }, { x: 28, z: 6 }, { x: 22, z: 16 }],
  area: { x: 24, z: 12, r: 8 }, look: 'shell', color: 0xff9ec4, things: 'shells',
  askSight: 'Sandy, a sandy cat by the east cliff, calls; columns of light stand on big pink shells nearby',
});
export const PADS_JOB = rhythmJob({
  place: 'piratecove', short: 'pads', icon: '🎵', asker: BUBBLES, pads: [{ x: 6, z: 16 }, { x: 10, z: 14 }, { x: 14, z: 17 }], mid: { x: 10, z: 16 }, order: [1, 0, 2],
  askSight: 'Bubbles, a black-and-white cat on the sand, calls; three coloured pads glow just past the cat',
});

// The words, ids written out (test/clanphrases.test.js reads every phrase id as a literal).
registerJobText({
  'piratecove.job.kite.premise': () => phrase('piratecove.job.kite.premise'), 'piratecove.job.kite.finish': () => phrase('piratecove.job.kite.finish'),
  'piratecove.job.shells.premise': () => phrase('piratecove.job.shells.premise'), 'piratecove.job.shells.finish': () => phrase('piratecove.job.shells.finish'),
  'piratecove.job.pads.premise': () => phrase('piratecove.job.pads.premise'), 'piratecove.job.pads.finish': () => phrase('piratecove.job.pads.finish'),
});

export const RECIPES = Object.freeze([KITE_JOB, SHELLS_JOB, PADS_JOB]);
