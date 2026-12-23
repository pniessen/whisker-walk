// =============================================================================
// PLACE JOBS, NIGHT MARKET: THE THREE JOBS (lazy place chunk; built with the light kit, docs/light-jobs.md). Nothing here is like the story
// (the crate, the roof's basket, the bell down the drainpipe, the lantern wave and Kumquat): these are lane errands for three cats who are not in it.
//   nightmarket-parcel  Parcel in the Alley   listen (Sesame calls), carry (the little parcel in the tea alley), carry (back to Sesame)
//   nightmarket-beads   Beads on the Lane     listen (Lychee calls), search (three blue beads along the west lane), reach (back to Lychee)
//   nightmarket-pads    Tap the Pads          listen (Plum calls), repeat (three coloured pads light in an order; she taps them the same)
// No timer, no way to fail. The words are in nightmarketjobs.js (never imported here: docs/new-world.md).
// =============================================================================
import { carryJob, findJob, rhythmJob } from './lightkit.js';
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';

const SESAME = { who: 'sesame', name: 'Sesame', coat: { eyes: 'green', base: 0x2b2b30, belly: 0xf4f0e8, accent: 0x15151a, scale: 1 }, at: { x: 33, z: 7 }, faces: { x: 24, z: 6 } };
const LYCHEE = { who: 'lychee', name: 'Lychee', coat: { eyes: 'tabby', base: 0xe0a060, belly: 0xfff0dc, accent: 0xb06a2c, scale: 1, stripes: true }, at: { x: -26, z: 6 }, faces: { x: -30, z: 6 } };
const PLUM = { who: 'plum', name: 'Plum', coat: { eyes: 'green', base: 0x9aa0aa, belly: 0xe8eaee, accent: 0x6a707a, scale: 1 }, at: { x: -14, z: -25 }, faces: { x: -14, z: -18 } };

export const PARCEL_JOB = carryJob({
  place: 'nightmarket', short: 'parcel', icon: '📦', asker: SESAME, itemKind: 'parcel', itemAt: { x: 16, z: -10 }, thing: 'parcel', big: 4.5,
  askSight: 'Sesame, a black and white cat at the lane\'s east end, calls; a column of light stands on a little parcel',
});
export const BEADS_JOB = findJob({
  place: 'nightmarket', short: 'beads', icon: '🔵', asker: LYCHEE, items: [{ x: -33, z: 6 }, { x: -30, z: 6 }, { x: -23, z: 6 }],
  area: { x: -28, z: 6, r: 6 }, look: 'bead', color: 0x3a7ae0, things: 'beads',
  askSight: 'Lychee, a ginger tabby on the west lane, calls; columns of light stand on blue beads along the lane',
});
export const PADS_JOB = rhythmJob({
  place: 'nightmarket', short: 'pads', icon: '🎵', asker: PLUM, pads: [{ x: -15, z: -21 }, { x: -13, z: -18 }, { x: -15, z: -15 }], mid: { x: -14, z: -18 }, order: [1, 2, 0],
  askSight: 'Plum, a grey cat in the north lane, calls; three coloured pads glow on the stones past the cat',
});

// The words, ids written out (test/clanphrases.test.js reads every phrase id as a literal).
registerJobText({
  'nightmarket.job.parcel.premise': () => phrase('nightmarket.job.parcel.premise'), 'nightmarket.job.parcel.finish': () => phrase('nightmarket.job.parcel.finish'),
  'nightmarket.job.beads.premise': () => phrase('nightmarket.job.beads.premise'), 'nightmarket.job.beads.finish': () => phrase('nightmarket.job.beads.finish'),
  'nightmarket.job.pads.premise': () => phrase('nightmarket.job.pads.premise'), 'nightmarket.job.pads.finish': () => phrase('nightmarket.job.pads.finish'),
});

export const RECIPES = Object.freeze([PARCEL_JOB, BEADS_JOB, PADS_JOB]);
