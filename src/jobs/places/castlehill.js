// =============================================================================
// PLACE JOBS, CASTLE HILL: THE THREE JOBS (lazy place chunk; built with the light kit, docs/light-jobs.md). Nothing here is like the story
// (the jackdaws, the rope, the bell and the saucers up in the castle yard): these are meadow errands for three cats who are not in the story.
//   castlehill-flag    Flag in the Meadow    listen (Clover calls), carry (the little flag blown across the west meadow), carry (back to Clover)
//   castlehill-apples  Apples in the Grass   listen (Bramble calls), search (three red apples in the east meadow), reach (back to Bramble)
//   castlehill-pads    Hop the Pads          listen (Daisy calls), repeat (three coloured pads light in an order; she hops them the same)
// No timer, no way to fail. The words are in castlehilljobs.js (never imported here: docs/new-world.md).
// =============================================================================
import { carryJob, findJob, rhythmJob } from './lightkit.js';
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';

const CLOVER = { who: 'clover', name: 'Clover', coat: { eyes: 'green', base: 0xf1e4c8, belly: 0xfffaf0, accent: 0xc9b48a, scale: 1 }, at: { x: -30, z: 32 }, faces: { x: -36, z: 18 } };
const BRAMBLE = { who: 'bramble', name: 'Bramble', coat: { eyes: 'tabby', base: 0x7a5232, belly: 0xe8d6bc, accent: 0x4a2f1a, scale: 1, stripes: true }, at: { x: 30, z: 32 }, faces: { x: 30, z: 22 } };
const DAISY = { who: 'daisy', name: 'Daisy', coat: { eyes: 'green', base: 0xd9d4cc, belly: 0xffffff, accent: 0xe09a4a, scale: 1 }, at: { x: -20, z: 27 }, faces: { x: -18, z: 21 } };

export const FLAG_JOB = carryJob({
  place: 'castlehill', short: 'flag', icon: '🚩', asker: CLOVER, itemKind: 'flag', itemAt: { x: -36, z: 18 }, thing: 'flag', big: 6,
  askSight: 'Clover, a cream cat in the west meadow, calls; a column of light stands on a little flag in the grass',
});
export const APPLES_JOB = findJob({
  place: 'castlehill', short: 'apples', icon: '🍎', asker: BRAMBLE, items: [{ x: 26, z: 20 }, { x: 34, z: 24 }, { x: 31, z: 16 }],
  area: { x: 30, z: 21, r: 8 }, look: 'apple', color: 0xd8342c, things: 'apples',
  askSight: 'Bramble, a brown tabby in the east meadow, calls; columns of light stand on red apples in the grass',
});
export const PADS_JOB = rhythmJob({
  place: 'castlehill', short: 'pads', icon: '🎵', asker: DAISY, pads: [{ x: -22, z: 20 }, { x: -18, z: 18 }, { x: -14, z: 21 }], mid: { x: -18, z: 21 }, order: [2, 0, 1],
  askSight: 'Daisy, a white cat with ginger patches, calls; three coloured pads glow in the grass past the cat',
});

// The words, ids written out (test/clanphrases.test.js reads every phrase id as a literal).
registerJobText({
  'castlehill.job.flag.premise': () => phrase('castlehill.job.flag.premise'), 'castlehill.job.flag.finish': () => phrase('castlehill.job.flag.finish'),
  'castlehill.job.apples.premise': () => phrase('castlehill.job.apples.premise'), 'castlehill.job.apples.finish': () => phrase('castlehill.job.apples.finish'),
  'castlehill.job.pads.premise': () => phrase('castlehill.job.pads.premise'), 'castlehill.job.pads.finish': () => phrase('castlehill.job.pads.finish'),
});

export const RECIPES = Object.freeze([FLAG_JOB, APPLES_JOB, PADS_JOB]);
