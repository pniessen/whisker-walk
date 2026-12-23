// LIVELY PLAN: TEMPLE GARDEN (a made-up calm walled garden, about 3,300 m², animals only, no people). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Only what a gardener leaves about: rakes and brooms, baskets, pots and buckets, a pile of leaves, bamboo offcuts. Nothing sacred is ever a toy, a perch, a find or a thing
// to tip (no lanterns, bells, shrines or stones set for prayer), nothing belongs to a festival or a holiday, and no sound is added. Everything stands on open ground,
// clear of the pond, the bamboo path, the tea house and the walls.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'templegarden',
  family: 'grove',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 27.7, z: -6.92, yaw: 1.81, pieces: [['crate', -0.3, -0.05, { s: 1.07, yaw: 0.43 }], ['jar', 0.55, 0.05, { s: 0.79, yaw: 0.26 }], ['stump', -0.9, 0.45, { s: 0.82, yaw: -0.27 }], ['stone', 0.2, 0.75, { s: 0.85, yaw: 0.51 }], ['stone', 0.9, 0.6, { s: 0.93, yaw: -0.52 }]] },
    { x: 25.22, z: 2.63, yaw: 0.19, pieces: [['boulder', -0.3, -0.05, { s: 1.04, yaw: -0.18 }], ['mossrock', 0.55, 0.05, { s: 0.87, yaw: 0.04 }], ['jar', -0.9, 0.45, { s: 0.83, yaw: 0.1 }], ['stone', 0.2, 0.75, { s: 0.94, yaw: -0.53 }]] },
    { x: 5.53, z: -15.3, yaw: -2.15, pieces: [['boulder', -0.3, -0.05, { s: 0.94, yaw: 0.75 }], ['stump', 0.55, 0.05, { s: 0.87, yaw: 0.5 }], ['mossrock', -0.9, 0.45, { s: 0.9, yaw: -0.37 }], ['stone', 0.2, 0.75, { s: 0.82, yaw: -0.71 }], ['mushrooms', 0.9, 0.6, { s: 0.82, yaw: 0.61 }]] },
    { x: -14.56, z: -10.8, yaw: -2.27, pieces: [['crate', -0.3, -0.05, { s: 1.04, yaw: 0.18 }], ['mossrock', 0.55, 0.05, { s: 0.78, yaw: -0.19 }], ['jar', -0.9, 0.45, { s: 0.89, yaw: -0.48 }], ['mushrooms', 0.2, 0.75, { s: 0.85, yaw: -0.21 }]] },
    { x: 9.73, z: 23.87, yaw: 2.01, pieces: [['boulder', -0.3, -0.05, { s: 1.07, yaw: 0.56 }], ['jar', 0.55, 0.05, { s: 0.81, yaw: -0.05 }], ['stump', -0.9, 0.45, { s: 0.76, yaw: 0.21 }], ['fern', 0.2, 0.75, { s: 0.85, yaw: 0.27 }]] },
    { x: -27.41, z: 14.84, yaw: 2.67, pieces: [['crate', -0.3, -0.05, { s: 1.03, yaw: 0.41 }], ['mossrock', 0.55, 0.05, { s: 0.77, yaw: 0.01 }], ['stump', -0.9, 0.45, { s: 0.86, yaw: -0.67 }], ['fern', 0.2, 0.75, { s: 0.76, yaw: 0.04 }], ['stone', 0.9, 0.6, { s: 0.75, yaw: 0.62 }], ['stone', -0.3, 1, { s: 0.89, yaw: -0.43 }]] },
    { x: -22.87, z: -15.46, yaw: 1.13, pieces: [['boulder', -0.3, -0.05, { s: 1.06, yaw: -0.68 }], ['jar', 0.55, 0.05, { s: 0.87, yaw: 0.08 }], ['mossrock', -0.9, 0.45, { s: 0.93, yaw: 0.14 }], ['stone', 0.2, 0.75, { s: 0.7, yaw: -0.07 }], ['stone', 0.9, 0.6, { s: 0.78, yaw: -0.14 }], ['stone', -0.3, 1, { s: 1, yaw: 0.36 }]] },
    { x: -9.93, z: 5.79, yaw: -2.64, pieces: [['crate', -0.3, -0.05, { s: 0.94, yaw: -0.76 }], ['stump', 0.55, 0.05, { s: 0.86, yaw: 0.29 }], ['jar', -0.9, 0.45, { s: 0.91, yaw: -0.13 }], ['fern', 0.2, 0.75, { s: 0.92, yaw: -0.33 }]] },
  ],
  stacks: [
    { id: 'tg-low-w', x: -14, z: 20, kind: 'low' },
    { id: 'tg-high-w', x: -12.4, z: 20.8, kind: 'high', label: 'the leaf baskets', vantage: true },
    { id: 'tg-bales', x: 10, z: 14, kind: 'bales' },
    { id: 'tg-logs', x: -28, z: 16, kind: 'logs' },
    { id: 'tg-low-e', x: 24, z: 10, kind: 'low' },
    { id: 'tg-high-e', x: 25.6, z: 10.8, kind: 'high', label: 'the bamboo bundles', vantage: true },
    { id: 'tg-barrel', x: -4, z: -14, kind: 'barrel' },
    { id: 'tg-low-n', x: -24, z: -16, kind: 'low' },
  ],
  finds: [
    { id: 'templegarden-leaf', x: 0, z: 0, on: 'tg-high-w', label: 'a red maple leaf' },
    { id: 'templegarden-shell', x: 0, z: 0, on: 'tg-high-e', label: 'a snail shell' },
    { id: 'templegarden-pebble', x: 6, z: 20, label: 'a round pebble' },
    { id: 'templegarden-cone', x: -22, z: 4, label: 'a pine cone' },
    { id: 'templegarden-feather', x: 0, z: -10, label: 'a heron feather' },
    { id: 'templegarden-acorn', x: 20, z: -4, label: 'a little acorn' },
    { id: 'templegarden-shoot', x: -30, z: -6, label: 'a bamboo shoot' },
    { id: 'templegarden-spoon', x: 28, z: 18, label: 'a wooden spoon' },
  ],
  scenics: [
    { id: 'templegarden-pond-view', x: 0, z: 10, label: 'the quiet pond' },
    { id: 'templegarden-bamboo-view', x: -24, z: 2, label: 'the bamboo grove' },
    { id: 'templegarden-sand-view', x: 22, z: 18, label: 'the raked sand' },
    { id: 'templegarden-veranda-view', x: 19, z: -9, label: 'the tea house veranda' },
    { id: 'templegarden-wall-view', x: -28, z: -20, label: 'the low garden wall' },
  ],
  animals: [
    { type: 'bird', x: -16, z: 14 }, { type: 'bird', x: 14, z: 8 }, { type: 'bird', x: 2, z: -12 }, { type: 'bird', x: -26, z: -8 },
    { type: 'butterfly', x: -4, z: 18 }, { type: 'butterfly', x: 26, z: 14 }, { type: 'butterfly', x: -20, z: 8 },
    { type: 'frog', x: -9, z: 9 }, { type: 'frog', x: 15, z: 9 },
    { type: 'mouse', x: -22, z: 24 }, { type: 'mouse', x: 28, z: -2 },
    { type: 'rabbit', x: 8, z: 20 }, { type: 'rabbit', x: -28, z: 4 },
    { type: 'squirrel', x: -14, z: -8 },
  ],
  moments: [
    { id: 'templegarden-frog', label: 'a frog on the bank', x: -10, z: 9, from: { x: -8, z: 11 }, type: 'frog' },
    { id: 'templegarden-rabbit', label: 'a rabbit by the baskets', x: -24, z: 12, from: { x: -22, z: 14 }, type: 'rabbit' },
    { id: 'templegarden-bird', label: 'a bird on the rail', x: 28, z: 22, from: { x: 26, z: 22 }, type: 'bird' },
  ],
  tips: [
    { x: -6, z: 16, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 8, z: 10, piece: 'basket', prompt: 'Push the basket' },
    { x: -20, z: -8, piece: 'crate', prompt: 'Push the crate' },
    { x: 20, z: 20, piece: 'barrel', prompt: 'Roll the barrel' },
    { x: -30, z: 20, piece: 'bucket', prompt: 'Tip the pail' },
  ],
  boxes: [{ x: -22, z: 18 }, { x: 2, z: -8 }, { x: 28, z: 10 }],
  yarn: [{ x: -16, z: 6 }, { x: 18, z: 14 }],
  playthings: [ // a pile of leaves at the start, a ball by the baskets, a branch in the grove, a seesaw plank by the sand and a telescope at the wall
    { id: 'templegarden-pile', kind: 'pile', x: 4, z: 18, c: 0xc86a30 },
    { id: 'templegarden-ball', kind: 'ball', x: -16, z: 10, roam: 2, c: 0x6a9a58 },
    { id: 'templegarden-branch', kind: 'branch', x: -24, z: -4 },
    { id: 'templegarden-seesaw', kind: 'seesaw', x: 20, z: 24 },
    { id: 'templegarden-telescope', kind: 'telescope', x: -4, z: -18, yaw: 0, looks: ['templegarden-pond-view', 'templegarden-sand-view', 'templegarden-veranda-view'] },
  ],
  strayCap: 4,
  strayHomes: [{ x: -20, z: 18, roam: 4 }, { x: 12, z: 18, roam: 4 }, { x: 28, z: -4, roam: 4 }, { x: -26, z: -16, roam: 4 }],
};
Object.freeze(PLAN);
