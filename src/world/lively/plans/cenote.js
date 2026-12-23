// LIVELY PLAN: CENOTE PUEBLO (a 90 x 100 m whitewashed hill village, a lane, a plaza and a swimming hole). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is the village's own small stuff: pots, jars, baskets, buckets, brooms, stools, washing lines, sacks, crates, a pump, a windmill, a swing. No people, no church or
// chapel, no altar, shrine or offering, no candles, no marigold lanes, no Day-of-the-Dead things, no writing, no real names (docs/superpowers/specs/2026-12-10-cenote-pueblo-design.md,
// rules C1 to C6). The well-bell post on the plaza is left alone. Clear of the houses, the lane, the pool and its steps, the plaza, the dog's doorway and the iguana wall.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'cenote',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -31.42, z: -13.98, yaw: 1.43, pieces: [['crate', -0.3, -0.05, { s: 1.02, yaw: 0.17 }], ['jar', 0.55, 0.05, { s: 0.93, yaw: 0.41 }], ['agave', -0.9, 0.45, { s: 0.89, yaw: 0.49 }], ['pebbles', 0.2, 0.75, { s: 0.98, yaw: 0.06 }], ['stone', 0.9, 0.6, { s: 0.85, yaw: 0.35 }], ['stone', -0.3, 1, { s: 0.8, yaw: -0.56 }]] },
    { x: -5.74, z: -37.12, yaw: -1.1, pieces: [['crate', -0.3, -0.05, { s: 1.07, yaw: -0.24 }], ['agave', 0.55, 0.05, { s: 0.78, yaw: 0.53 }], ['pot', -0.9, 0.45, { s: 0.79, yaw: 0.03 }], ['pebbles', 0.2, 0.75, { s: 0.98, yaw: -0.58 }], ['stone', 0.9, 0.6, { s: 0.75, yaw: -0.12 }]] },
    { x: -14.31, z: 17.26, yaw: -0.24, pieces: [['jar', -0.3, -0.05, { s: 1.09, yaw: 0.34 }], ['agave', 0.55, 0.05, { s: 0.89, yaw: 0.18 }], ['pot', -0.9, 0.45, { s: 0.86, yaw: 0.48 }], ['stone', 0.2, 0.75, { s: 0.96, yaw: 0.19 }], ['stone', 0.9, 0.6, { s: 0.97, yaw: -0.13 }]] },
    { x: -15.02, z: -8.09, yaw: -0.84, pieces: [['jar', -0.3, -0.05, { s: 1, yaw: -0.03 }], ['pot', 0.55, 0.05, { s: 0.82, yaw: 0.53 }], ['agave', -0.9, 0.45, { s: 0.78, yaw: -0.36 }], ['stone', 0.2, 0.75, { s: 0.73, yaw: -0.7 }], ['stone', 0.9, 0.6, { s: 0.89, yaw: -0.07 }]] },
    { x: -3.73, z: 22.86, yaw: 0.12, pieces: [['jar', -0.3, -0.05, { s: 1.1, yaw: -0.36 }], ['pot', 0.55, 0.05, { s: 0.79, yaw: -0.74 }], ['agave', -0.9, 0.45, { s: 0.88, yaw: -0.64 }], ['pebbles', 0.2, 0.75, { s: 0.71, yaw: -0.52 }]] },
    { x: 10.9, z: 16.54, yaw: 2.04, pieces: [['jar', -0.3, -0.05, { s: 1.07, yaw: -0.76 }], ['agave', 0.55, 0.05, { s: 0.78, yaw: 0.28 }], ['pot', -0.9, 0.45, { s: 0.94, yaw: 0.07 }], ['stone', 0.2, 0.75, { s: 0.82, yaw: 0.55 }], ['stone', 0.9, 0.6, { s: 0.86, yaw: 0.48 }]] },
    { x: -24.57, z: -10.96, yaw: -2.3, pieces: [['crate', -0.3, -0.05, { s: 1.06, yaw: -0.45 }], ['agave', 0.55, 0.05, { s: 0.76, yaw: 0.55 }], ['pot', -0.9, 0.45, { s: 0.79, yaw: 0.1 }], ['stone', 0.2, 0.75, { s: 0.97, yaw: -0.63 }], ['stone', 0.9, 0.6, { s: 0.93, yaw: -0.51 }], ['stone', -0.3, 1, { s: 0.85, yaw: 0 }]] },
    { x: 3.14, z: 0.78, yaw: -3.02, pieces: [['crate', -0.3, -0.05, { s: 1.09, yaw: 0.48 }], ['pot', 0.55, 0.05, { s: 0.84, yaw: -0.78 }], ['jar', -0.9, 0.45, { s: 0.83, yaw: -0.41 }], ['pebbles', 0.2, 0.75, { s: 0.73, yaw: 0.35 }]] },
    { x: -7.98, z: -43.85, yaw: 3.13, pieces: [['crate', -0.3, -0.05, { s: 0.9, yaw: -0.77 }], ['jar', 0.55, 0.05, { s: 0.8, yaw: -0.48 }], ['agave', -0.9, 0.45, { s: 0.91, yaw: -0.75 }], ['stone', 0.2, 0.75, { s: 0.89, yaw: 0.27 }], ['stone', 0.9, 0.6, { s: 0.94, yaw: -0.41 }], ['stone', -0.3, 1, { s: 0.77, yaw: 0.62 }], ['tool', 0.6, -0.35, { yaw: 0.36 }]] },
    { x: -7.12, z: 16.35, yaw: 2.91, pieces: [['jar', -0.3, -0.05, { s: 1, yaw: 0.15 }], ['agave', 0.55, 0.05, { s: 0.81, yaw: -0.63 }], ['pot', -0.9, 0.45, { s: 0.86, yaw: 0.23 }], ['stone', 0.2, 0.75, { s: 0.73, yaw: 0.58 }], ['stone', 0.9, 0.6, { s: 0.86, yaw: -0.12 }]] },
    { x: 8.36, z: 9.69, yaw: -0.17, pieces: [['jar', -0.3, -0.05, { s: 0.92, yaw: 0.01 }], ['agave', 0.55, 0.05, { s: 0.94, yaw: -0.64 }], ['pot', -0.9, 0.45, { s: 0.78, yaw: 0.51 }], ['pebbles', 0.2, 0.75, { s: 0.88, yaw: -0.19 }]] },
    { x: -8.36, z: -10.3, yaw: 0.17, pieces: [['crate', -0.3, -0.05, { s: 0.98, yaw: 0.59 }], ['agave', 0.55, 0.05, { s: 0.94, yaw: 0.53 }], ['pot', -0.9, 0.45, { s: 0.9, yaw: -0.01 }], ['stone', 0.2, 0.75, { s: 0.99, yaw: -0.68 }], ['stone', 0.9, 0.6, { s: 0.89, yaw: 0.48 }]] },
    { x: -3.71, z: 4.14, yaw: -2.95, pieces: [['jar', -0.3, -0.05, { s: 1.01, yaw: -0.79 }], ['agave', 0.55, 0.05, { s: 0.84, yaw: -0.78 }], ['pot', -0.9, 0.45, { s: 0.95, yaw: 0.47 }], ['stone', 0.2, 0.75, { s: 0.95, yaw: -0.78 }], ['stone', 0.9, 0.6, { s: 0.92, yaw: -0.24 }]] },
  ],
  stacks: [
    { id: 'cp-bales', x: -3.9, z: 21.5, kind: 'bales' },
    { id: 'cp-logs', x: -14, z: 16, kind: 'logs' },
    { id: 'cp-barrel', x: 13, z: 12, kind: 'barrel' },
    { id: 'cp-low', x: -22, z: 6, kind: 'low' },
    { id: 'cp-high', x: -23.4, z: 6.8, kind: 'high', label: 'the garden crates', vantage: true },
    { id: 'cp-low2', x: 14, z: -2, kind: 'low' },
    { id: 'cp-high2', x: 15.4, z: -1.2, kind: 'high', label: 'the sunny crates', vantage: true },
    { id: 'cp-bales2', x: -14, z: -9, kind: 'bales' },
    { id: 'cp-logs2', x: 28, z: -12, kind: 'logs' },
    { id: 'cp-barrel2', x: -28, z: -26, kind: 'barrel' },
    { id: 'cp-bales3', x: 3.9, z: -28, kind: 'bales' },
  ],
  finds: [
    { id: 'cp-feather', x: 0, z: 0, on: 'cp-high', label: 'a bright green feather' },
    { id: 'cp-fig', x: 0, z: 0, on: 'cp-high2', label: 'a ripe purple fig' },
    { id: 'cp-pebble', x: 8, z: 31.5, label: 'a smooth white pebble' },
    { id: 'cp-petal', x: -3, z: 18, label: 'a pink bougainvillea petal' },
    { id: 'cp-tile', x: 5, z: -2, label: 'a blue tile piece' },
    { id: 'cp-shell', x: -6, z: -13, label: 'a little snail shell' },
    { id: 'cp-seed', x: 18, z: -16, label: 'a striped sunflower seed' },
    { id: 'cp-button', x: -14, z: -30, label: 'a shiny clay bead' },
  ],
  scenics: [
    { id: 'cp-pool', x: 0, z: 30.5, label: 'the swimming hole' },
    { id: 'cp-lane', x: 0, z: 0, label: 'the white lane' },
    { id: 'cp-plaza', x: 0, z: -33, label: 'the plaza' },
    { id: 'cp-roofs', x: 2.5, z: -14, label: 'the terracotta roofs' },
    { id: 'cp-iguanas', x: 22, z: -17, label: 'the iguana wall' },
  ],
  animals: [
    { type: 'frog', x: -7, z: 33 }, { type: 'frog', x: 7, z: 33 },
    { type: 'mouse', x: -6, z: 12 }, { type: 'mouse', x: 6, z: -10 }, { type: 'mouse', x: -20, z: -12 },
    { type: 'bird', x: -18, z: 18 }, { type: 'bird', x: 20, z: 14 }, { type: 'bird', x: 2, z: -26 },
    { type: 'butterfly', x: -12, z: 28 }, { type: 'butterfly', x: 12, z: 26 }, { type: 'butterfly', x: 8, z: -30 },
    { type: 'rabbit', x: 26, z: 4 }, { type: 'rabbit', x: -26, z: -4 },
  ],
  moments: [
    { id: 'cp-pool-frog', label: 'a frog by the pool', x: -6, z: 31.5, from: { x: -6, z: 28.5 }, type: 'frog' },
    { id: 'cp-wall-rabbit', label: 'a rabbit by the garden', x: 24, z: 3, from: { x: 21, z: 5 }, type: 'rabbit' },
  ],
  tips: [
    { x: -6.5, z: 10, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 6.5, z: -12, piece: 'basket', prompt: 'Push the basket' },
    { x: -6.5, z: -16, piece: 'pot', prompt: 'Tip the pot' },
  ],
  boxes: [{ x: 6, z: 23 }, { x: -6, z: -6 }],
  yarn: [{ x: 4, z: 8 }, { x: -12, z: -18 }],
  playthings: [ // a ball by the pool steps, a pump, a windmill, a swing, a lamp, chimes, a telescope on the east side
    { id: 'cp-ball', kind: 'ball', x: -5, z: 28, roam: 2, c: 0xd8c8a0 },
    { id: 'cp-pump', kind: 'pump', x: 6.5, z: 14 },
    { id: 'cp-windmill', kind: 'windmill', x: -22, z: 18 },
    { id: 'cp-swing', kind: 'swing', x: 25, z: 16 },
    { id: 'cp-lamp', kind: 'lamp', x: 6.5, z: -3 },
    { id: 'cp-telescope', kind: 'telescope', x: 24, z: -8 },
    { id: 'cp-chimes', kind: 'chimes', x: -26, z: -6 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -6, z: 29, roam: 4 }, { x: 14, z: 8, roam: 4 }, { x: -19, z: -10, roam: 4 }, { x: 8, z: -32, roam: 4 }],
};
Object.freeze(PLAN);
