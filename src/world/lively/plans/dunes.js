// LIVELY PLAN: THE DUNE OASIS (about 8,000 m² of open sand). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is what a small caravan leaves lying about: jars, sacks, baskets, rope, crates, a lantern. No cliffs, no holes, nothing a camel stands on.
// Clear of the camp floor and its camels (dunesplan.js CAMP, TROUGH), the pool, the ruined gate, and the whole slide: the crest, the board, the fork sign,
// the three runs and the three dig mounds (dunesboardplan.js) keep the ground west of x -10 between z -27 and z 5 to themselves.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'dunes',
  family: 'desert',
  noCast: true,
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -5.63, z: -5.83, yaw: -2.53, pieces: [['jar', -0.3, -0.05, { s: 0.97, yaw: -0.27 }], ['fern', 0.55, 0.05, { s: 0.92, yaw: -0.71 }], ['pot', -0.9, 0.45, { s: 0.94, yaw: 0.77 }], ['pebbles', 0.2, 0.75, { s: 0.76, yaw: 0.47 }], ['stone', 0.9, 0.6, { s: 0.79, yaw: -0.52 }], ['stone', -0.3, 1, { s: 0.98, yaw: 0.49 }]] },
    { x: -14.65, z: 23.29, yaw: 1.26, pieces: [['jar', -0.3, -0.05, { s: 1.05, yaw: 0.67 }], ['agave', 0.55, 0.05, { s: 0.88, yaw: 0.58 }], ['fern', -0.9, 0.45, { s: 0.83, yaw: -0.78 }], ['pebbles', 0.2, 0.75, { s: 0.89, yaw: -0.57 }], ['stone', 0.9, 0.6, { s: 0.74, yaw: -0.77 }], ['stone', -0.3, 1, { s: 0.86, yaw: -0.14 }], ['tool', 0.6, -0.35, { yaw: -0.67 }]] },
    { x: 3.19, z: 26.64, yaw: 2.05, pieces: [['boulder', -0.3, -0.05, { s: 1.02, yaw: 0.19 }], ['fern', 0.55, 0.05, { s: 0.84, yaw: 0.03 }], ['agave', -0.9, 0.45, { s: 0.82, yaw: 0.24 }], ['pebbles', 0.2, 0.75, { s: 0.89, yaw: -0.26 }], ['stone', 0.9, 0.6, { s: 0.89, yaw: 0.67 }], ['stone', -0.3, 1, { s: 0.91, yaw: 0.36 }], ['tool', 0.6, -0.35, { yaw: -0.64 }]] },
    { x: -3.72, z: 29.34, yaw: -2.89, pieces: [['jar', -0.3, -0.05, { s: 0.99, yaw: 0.62 }], ['pot', 0.55, 0.05, { s: 0.93, yaw: -0.13 }], ['agave', -0.9, 0.45, { s: 0.79, yaw: 0.42 }], ['stone', 0.2, 0.75, { s: 0.77, yaw: 0.54 }], ['pebbles', 0.9, 0.6, { s: 0.93, yaw: 0.09 }], ['stone', -0.3, 1, { s: 0.88, yaw: 0.5 }]] },
    { x: 9.28, z: 4.78, yaw: 1.03, pieces: [['boulder', -0.3, -0.05, { s: 0.96, yaw: -0.32 }], ['pot', 0.55, 0.05, { s: 0.76, yaw: 0.26 }], ['agave', -0.9, 0.45, { s: 0.84, yaw: -0.61 }], ['stone', 0.2, 0.75, { s: 0.77, yaw: -0.08 }], ['pebbles', 0.9, 0.6, { s: 0.73, yaw: -0.14 }], ['stone', -0.3, 1, { s: 0.92, yaw: 0.44 }], ['tool', 0.6, -0.35, { yaw: -0.33 }]] },
    { x: -10.66, z: 31.92, yaw: 2.25, pieces: [['jar', -0.3, -0.05, { s: 1.05, yaw: 0.36 }], ['fern', 0.55, 0.05, { s: 0.86, yaw: -0.38 }], ['pot', -0.9, 0.45, { s: 0.91, yaw: 0.17 }], ['pebbles', 0.2, 0.75, { s: 0.9, yaw: -0.68 }], ['stone', 0.9, 0.6, { s: 0.85, yaw: 0.77 }], ['stone', -0.3, 1, { s: 0.83, yaw: 0.21 }]] },
    { x: 18.14, z: 26.85, yaw: -0.63, pieces: [['boulder', -0.3, -0.05, { s: 1, yaw: 0.6 }], ['pot', 0.55, 0.05, { s: 0.77, yaw: -0.12 }], ['fern', -0.9, 0.45, { s: 0.8, yaw: -0.19 }], ['stone', 0.2, 0.75, { s: 0.91, yaw: -0.15 }], ['pebbles', 0.9, 0.6, { s: 0.71, yaw: -0.56 }], ['stone', -0.3, 1, { s: 0.99, yaw: -0.35 }], ['tool', 0.6, -0.35, { yaw: -0.08 }]] },
    { x: 10.13, z: -14.76, yaw: 0.1, pieces: [['jar', -0.3, -0.05, { s: 1.08, yaw: -0.1 }], ['pot', 0.55, 0.05, { s: 0.84, yaw: 0.49 }], ['fern', -0.9, 0.45, { s: 0.91, yaw: 0.4 }], ['pebbles', 0.2, 0.75, { s: 0.77, yaw: -0.12 }], ['stone', 0.9, 0.6, { s: 0.71, yaw: 0.79 }], ['stone', -0.3, 1, { s: 0.83, yaw: 0.21 }]] },
    { x: 12.97, z: 20.71, yaw: -1.03, pieces: [['jar', -0.3, -0.05, { s: 0.97, yaw: 0.47 }], ['agave', 0.55, 0.05, { s: 0.82, yaw: -0.77 }], ['pot', -0.9, 0.45, { s: 0.81, yaw: 0.64 }], ['pebbles', 0.2, 0.75, { s: 0.97, yaw: -0.38 }], ['stone', 0.9, 0.6, { s: 0.97, yaw: 0.65 }], ['stone', -0.3, 1, { s: 1, yaw: 0.21 }], ['tool', 0.6, -0.35, { yaw: -0.41 }]] },
  ],
  stacks: [
    { id: 'court-low', x: -6, z: 22, kind: 'low' },
    { id: 'court-high', x: -7.6, z: 22.8, kind: 'high', label: 'the caravan crates', vantage: true },
    { id: 'pool-low', x: 34, z: 7, kind: 'low' },
    { id: 'pool-high', x: 35.6, z: 7.9, kind: 'high' },
    { id: 'mid-low', x: -6, z: -14, kind: 'low' },
    { id: 'mid-high', x: -7.4, z: -15, kind: 'high' },
    { id: 'north-low', x: 10, z: -16, kind: 'low' },
    { id: 'north-barrel', x: 12.2, z: -17.6, kind: 'barrel' },
    { id: 'east-low', x: 36, z: -9, kind: 'low' },
    { id: 'east-high', x: 37.6, z: -9.9, kind: 'high', label: 'the far dune crates', vantage: true },
    { id: 'west-bales', x: -40, z: 28, kind: 'bales' },
    { id: 'south-barrel', x: 2, z: 8, kind: 'barrel' },
  ],
  finds: [
    { id: 'dunes-bell', x: 0, z: 0, on: 'court-high', label: 'a little brass bell' },
    { id: 'dunes-bead', x: 0, z: 0, on: 'east-high', label: 'a blue glass bead' },
    { id: 'dunes-sandal', x: -4, z: 14, label: 'a lost sandal' },
    { id: 'dunes-coin', x: 16, z: 33, label: 'a brass coin' },
    { id: 'dunes-shell', x: 30, z: 2, label: 'a shell, far from the sea' },
    { id: 'dunes-scarf', x: -20, z: 36, label: 'a red scarf' },
    { id: 'dunes-ribbon', x: 6, z: -24, label: 'a green ribbon' },
    { id: 'dunes-thimble', x: 0, z: 0, on: 'mid-high', label: 'a tiny silver thimble' },
  ],
  scenics: [
    { id: 'dunes-pool', x: 10, z: 17, label: 'the pool in the sun' },
    { id: 'dunes-crest', x: -34, z: -31, label: 'the great dune' },
    { id: 'dunes-gate', x: 22, z: -12, label: 'the old gate from afar' },
    { id: 'dunes-camp', x: -10, z: 13, label: 'the tents and their warm lamp' },
    { id: 'dunes-ripples', x: 14, z: -6, label: 'the wind ripples' },
  ],
  animals: [
    { type: 'bird', x: 12, z: 10 }, { type: 'bird', x: 22, z: 27 }, { type: 'bird', x: -2, z: -6 }, { type: 'bird', x: 28, z: -6 },
    { type: 'mouse', x: 4, z: 2 }, { type: 'mouse', x: -14, z: 32 }, { type: 'mouse', x: 20, z: -8 }, { type: 'mouse', x: 40, z: 22 },
    { type: 'butterfly', x: 13, z: 14 }, { type: 'butterfly', x: 26, z: 8 }, { type: 'butterfly', x: -4, z: 26 },
    { type: 'rabbit', x: 4, z: -22 }, { type: 'rabbit', x: -26, z: 36 }, { type: 'rabbit', x: 42, z: -26 },
  ],
  moments: [
    { id: 'dunes-mouse-run', label: 'a mouse across the sand', x: 6, z: 4, from: { x: 1, z: 4 }, type: 'mouse' },
    { id: 'dunes-hare-hop', label: 'a hare from the dune', x: 6, z: -20, from: { x: 2, z: -25 }, type: 'rabbit' },
    { id: 'dunes-bird-bath', label: 'a bird at the pool', x: 10, z: 13, from: { x: 8, z: 8 }, type: 'bird' },
  ],
  tips: [
    { x: 6.5, z: 29, piece: 'jar', prompt: 'Knock the jar' },
    { x: 36, z: 2.5, piece: 'pot', prompt: 'Tip the pot' },
    { x: 2.5, z: -17.5, piece: 'basket', prompt: 'Push the basket' },
    { x: -10, z: 11, piece: 'bucket', prompt: 'Tip the bucket' },
  ],
  boxes: [{ x: 14, z: 27 }, { x: 40, z: -2 }, { x: -2, z: -2 }],
  playthings: [
    { id: 'dunes-pile', kind: 'pile', x: -6, z: 33 },
    { id: 'dunes-lamp', kind: 'lamp', x: -12, z: 6 },
    { id: 'dunes-play-bell', kind: 'bell', x: 15, z: 12 },
    { id: 'dunes-ball', kind: 'ball', x: -30, z: -21, roam: 3 },
    { id: 'dunes-stones', kind: 'stones', x: 30, z: -6 },
    { id: 'dunes-kite', kind: 'kite', x: 36, z: 24 },
  ],
  yarn: [{ x: 18, z: 33 }, { x: 8, z: -8 }],
  strayCap: 3,
  strayHomes: [{ x: 8, z: 26, roam: 3 }, { x: 30, z: 2, roam: 3 }, { x: 2, z: -12, roam: 3 }],
};
Object.freeze(PLAN);
