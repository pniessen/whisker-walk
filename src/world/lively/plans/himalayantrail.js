// LIVELY PLAN: HIMALAYAN TRAIL (a made-up high-country trail, animals only, no people). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Only what a herding village leaves about: wool hanks, firewood, hay for the yaks, baskets, sacks and buckets. No religious object is ever a toy, a perch,
// a find or a thing to tip (no flags, wheels, shrines, cairns or bells), and no sound but the world's own. Everything stands on the wide ground
// (the spawn shelf, the landings, the village flat and the far lookout) and never on a two-metre trail.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'himalayantrail',
  clusters: [
    { x: -38, z: 26, pieces: [['basket', 0, 0], ['jar', 0.6, 0.1, { s: 0.8 }], ['stool', -0.7, 0.2, { s: 0.8 }]] },
    { x: -31, z: 31, yaw: 0.3, pieces: [['sack', 0, 0], ['bucket', 0.8, 0.1], ['rope', -0.7, 0.3]] },
    { x: -37, z: 31, pieces: [['crate', 0, 0, { s: 0.8 }], ['tool', 0.8, 0], ['broom', -0.7, 0.2]] },
    { x: 17, z: -5, pieces: [['basket', 0, 0], ['sack', 0.8, 0.2], ['pot', -0.7, 0, { s: 0.8 }]] },
    { x: 23, z: -8, yaw: -0.3, pieces: [['bucket', 0, 0], ['crate', 0.8, 0, { s: 0.7 }], ['rope', -0.7, 0.3]] },
    { x: 31, z: -9, pieces: [['sack', 0, 0], ['bale', 0.9, 0.2, { s: 0.8 }], ['broom', -0.8, 0]] },
    { x: 36, z: -14, pieces: [['basket', 0, 0], ['jar', 0.6, 0.1, { s: 0.8 }], ['bucket', -0.7, 0.2]] },
    { x: 35, z: 2, pieces: [['sack', 0, 0], ['stool', 0.8, 0.1, { s: 0.8 }], ['pot', -0.7, 0.2, { s: 0.8 }]] },
  ],
  stacks: [
    { id: 'ht-shelf-low', x: -33, z: 22.5, kind: 'low' },
    { id: 'ht-shelf-high', x: -31.4, z: 23.3, kind: 'high', label: 'the wool sacks', vantage: true },
    { id: 'ht-shelf-logs', x: -29, z: 30.5, kind: 'logs' },
    { id: 'ht-vil-bales', x: 18, z: -9.5, kind: 'bales' },
    { id: 'ht-vil-low', x: 29, z: -4, kind: 'low' },
    { id: 'ht-vil-high', x: 30.6, z: -4.8, kind: 'high', label: 'the hay stack', vantage: true },
    { id: 'ht-vil-barrel', x: 25, z: -3, kind: 'barrel' },
    { id: 'ht-look-logs', x: 20, z: -12.5, kind: 'logs' },
  ],
  finds: [
    { id: 'himalayantrail-wool', x: 0, z: 0, on: 'ht-shelf-high', label: 'a hank of wool' },
    { id: 'himalayantrail-spoon', x: 0, z: 0, on: 'ht-vil-high', label: 'a horn spoon' },
    { id: 'himalayantrail-pebble', x: -33, z: 30, label: 'a smooth pebble' },
    { id: 'himalayantrail-feather', x: 3, z: -8, label: 'a chough feather' },
    { id: 'himalayantrail-button', x: -24, z: 1.5, label: 'a bone button' },
    { id: 'himalayantrail-needle', x: 21, z: -4, label: 'a wooden needle' },
    { id: 'himalayantrail-seed', x: 33, z: -12, label: 'a pine seed' },
    { id: 'himalayantrail-cone', x: 35, z: 0.5, label: 'a pine cone' },
  ],
  scenics: [
    { id: 'himalayantrail-shelf-view', x: -39, z: 28, label: 'the valley below' },
    { id: 'himalayantrail-turn-view', x: -9, z: 12, label: 'the trail turning back' },
    { id: 'himalayantrail-flat-view', x: 24, z: -5, label: 'the village roofs' },
    { id: 'himalayantrail-pen-view', x: 34, z: -3, label: 'the yak pen' },
    { id: 'himalayantrail-ridge-view', x: 34, z: 2, label: 'the far ridge' },
  ],
  animals: [
    { type: 'bird', x: -36, z: 28 }, { type: 'bird', x: 20, z: -6 }, { type: 'bird', x: 36, z: 3 }, { type: 'bird', x: -10, z: 4 },
    { type: 'butterfly', x: -31, z: 27 }, { type: 'butterfly', x: 28, z: -8 }, { type: 'butterfly', x: -20, z: 1.5 },
    { type: 'mouse', x: -39, z: 31 }, { type: 'mouse', x: 22, z: -10 }, { type: 'mouse', x: -9, z: 12 },
    { type: 'rabbit', x: -32, z: 30 }, { type: 'rabbit', x: 34, z: -10 },
    { type: 'goat', x: 19, z: -3 }, { type: 'goat', x: -18, z: 17 },
  ],
  moments: [
    { id: 'himalayantrail-goat', label: 'a goat on the hay', x: 27, z: -4, from: { x: 27, z: -6 }, type: 'goat' },
    { id: 'himalayantrail-rabbit', label: 'a rabbit by the sacks', x: -37, z: 28, from: { x: -35, z: 28 }, type: 'rabbit' },
    { id: 'himalayantrail-bird', label: 'a bird on the rail', x: 36, z: 1, from: { x: 36, z: 3 }, type: 'bird' },
  ],
  tips: [
    { x: -33, z: 25, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -34, z: 31, piece: 'basket', prompt: 'Push the basket' },
    { x: 20, z: -7, piece: 'crate', prompt: 'Push the crate' },
    { x: 26, z: -9, piece: 'barrel', prompt: 'Roll the barrel' },
    { x: 31, z: -13, piece: 'bucket', prompt: 'Tip the pail' },
  ],
  boxes: [{ x: -30, z: 29 }, { x: 22, z: -3 }, { x: 33, z: -14 }],
  yarn: [{ x: -36, z: 26 }, { x: 28, z: -6 }],
  playthings: [ // a hay pile at the start, a ball in the village, a branch on the shelf, a pulley at the yak shed and a telescope at the lookout
    { id: 'himalayantrail-pile', kind: 'pile', x: -31, z: 26, c: 0xd8b860 },
    { id: 'himalayantrail-ball', kind: 'ball', x: 17.5, z: -3, roam: 2, c: 0xc8503c },
    { id: 'himalayantrail-branch', kind: 'branch', x: -38, z: 29.5 },
    { id: 'himalayantrail-pulley', kind: 'pulley', x: 29, z: -8 },
    { id: 'himalayantrail-telescope', kind: 'telescope', x: 36, z: 2.5, yaw: Math.PI, looks: ['himalayantrail-ridge-view', 'himalayantrail-flat-view', 'himalayantrail-pen-view'] },
  ],
  strayCap: 4,
  strayHomes: [{ x: -34, z: 26, roam: 3 }, { x: 22, z: -5, roam: 3 }, { x: 32, z: -7, roam: 3 }, { x: 36, z: 4, roam: 3 }],
};
Object.freeze(PLAN);
