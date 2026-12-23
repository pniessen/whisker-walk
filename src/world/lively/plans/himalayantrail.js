// LIVELY PLAN: HIMALAYAN TRAIL (a made-up high-country trail, animals only, no people). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Only what a herding village leaves about: wool hanks, firewood, hay for the yaks, baskets, sacks and buckets. No religious object is ever a toy, a perch,
// a find or a thing to tip (no flags, wheels, shrines, cairns or bells), and no sound but the world's own. Everything stands on the wide ground
// (the spawn shelf, the landings, the village flat and the far lookout) and never on a two-metre trail.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'himalayantrail',
  family: 'wild',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -39.96, z: 23.26, yaw: -2.04, pieces: [['logs', -0.3, -0.05, { s: 1.05, yaw: 0.76 }], ['snag', 0.55, 0.05, { s: 0.77, yaw: -0.43 }], ['mossrock', -0.9, 0.45, { s: 0.83, yaw: 0.37 }], ['mushrooms', 0.2, 0.75, { s: 0.86, yaw: -0.35 }]] },
    { x: -38.86, z: 33.85, yaw: -0.94, pieces: [['boulder', -0.3, -0.05, { s: 0.95, yaw: -0.3 }], ['mossrock', 0.55, 0.05, { s: 0.91, yaw: 0.04 }], ['stump', -0.9, 0.45, { s: 0.93, yaw: -0.63 }], ['stone', 0.2, 0.75, { s: 0.93, yaw: -0.54 }]] },
    { x: 16.95, z: -10.38, yaw: -2.27, pieces: [['logs', -0.3, -0.05, { s: 1.01, yaw: -0.27 }], ['snag', 0.55, 0.05, { s: 0.8, yaw: 0.58 }], ['mossrock', -0.9, 0.45, { s: 0.83, yaw: 0.23 }], ['cones', 0.2, 0.75, { s: 0.89, yaw: -0.27 }]] },
    { x: 25.06, z: -13.33, yaw: -2.17, pieces: [['logs', -0.3, -0.05, { s: 1.01, yaw: 0.15 }], ['stump', 0.55, 0.05, { s: 0.93, yaw: -0.23 }], ['snag', -0.9, 0.45, { s: 0.93, yaw: 0.05 }], ['stone', 0.2, 0.75, { s: 0.78, yaw: 0.44 }]] },
    { x: -26.42, z: 27.07, yaw: 1.66, pieces: [['boulder', -0.3, -0.05, { s: 0.92, yaw: 0.29 }], ['stump', 0.55, 0.05, { s: 0.88, yaw: -0.23 }], ['mossrock', -0.9, 0.45, { s: 0.89, yaw: 0.29 }], ['cones', 0.2, 0.75, { s: 0.81, yaw: 0.7 }]] },
    { x: 25.91, z: -2.3, yaw: 0.91, pieces: [['boulder', -0.3, -0.05, { s: 0.96, yaw: 0.79 }], ['stump', 0.55, 0.05, { s: 0.92, yaw: 0.55 }], ['mossrock', -0.9, 0.45, { s: 0.8, yaw: -0.11 }], ['branch', 0.2, 0.75, { s: 0.77, yaw: -0.04 }]] },
    { x: -33.18, z: 20.43, yaw: 2.84, pieces: [['logs', -0.3, -0.05, { s: 0.91, yaw: -0.65 }], ['mossrock', 0.55, 0.05, { s: 0.94, yaw: 0.2 }], ['stump', -0.9, 0.45, { s: 0.79, yaw: -0.41 }], ['cones', 0.2, 0.75, { s: 0.84, yaw: 0.2 }]] },
    { x: 35.71, z: -21.51, yaw: -0.05, pieces: [['logs', -0.3, -0.05, { s: 1.02, yaw: -0.12 }], ['snag', 0.55, 0.05, { s: 0.85, yaw: 0.29 }], ['mossrock', -0.9, 0.45, { s: 0.81, yaw: -0.58 }], ['mushrooms', 0.2, 0.75, { s: 0.97, yaw: 0.18 }]] },
  ],
  stacks: [
    { id: 'ht-shelf-low', x: -30.6, z: 25.3, kind: 'low' },
    { id: 'ht-shelf-high', x: -30, z: 27, kind: 'high', label: 'the wool sacks', vantage: true },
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
