// LIVELY PLAN: SCENT MEADOW (a walled summer meadow, about 5,600 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Lavender rows, a herb patch, bees, a picnic and a mouse's haycock: the small things are a farmer's leavings (jars, baskets, sacks, bales) and the meadow's own (tufts, flowers,
// stumps, pebbles). Clear of the oak, the hawthorn, the log, the haycocks, the rug and basket, the gate and the hedge.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'scentmeadow',
  family: 'wild',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 0.65, z: -31.95, yaw: -0.03, pieces: [['stump', 0.55, 0.05, { s: 0.81, yaw: -0.12 }], ['stone', 0.2, 0.75, { s: 0.81, yaw: -0.65 }], ['cones', 0.9, 0.6, { s: 0.94, yaw: -0.18 }], ['stone', -0.3, 1, { s: 0.85, yaw: -0.58 }], ['stick', 0.6, -0.35, { yaw: -0.08 }]] },
    { x: -0.03, z: 1.21, yaw: 0.37, pieces: [['boulder', -0.3, -0.05, { s: 1.01, yaw: 0.76 }], ['mossrock', 0.55, 0.05, { s: 0.88, yaw: 0.62 }], ['stump', -0.9, 0.45, { s: 0.86, yaw: 0.62 }], ['stone', 0.2, 0.75, { s: 0.79, yaw: 0.49 }], ['branch', 0.9, 0.6, { s: 0.94, yaw: -0.06 }], ['cones', -0.3, 1, { s: 0.71, yaw: 0.34 }], ['stick', 0.6, -0.35, { yaw: -0.16 }]] },
    { x: -5.43, z: 31.96, yaw: 3.03, pieces: [['boulder', -0.3, -0.05, { s: 1.02, yaw: 0.66 }], ['stump', 0.55, 0.05, { s: 0.88, yaw: 0.06 }], ['fern', 0.2, 0.75, { s: 0.74, yaw: -0.33 }], ['cones', 0.9, 0.6, { s: 0.97, yaw: 0.69 }], ['branch', -0.3, 1, { s: 0.78, yaw: -0.7 }], ['stick', 0.6, -0.35, { yaw: -0.1 }]] },
    { x: 27.53, z: 14.06, yaw: -2.91, pieces: [['boulder', -0.3, -0.05, { s: 0.9, yaw: 0.71 }], ['mossrock', 0.55, 0.05, { s: 0.8, yaw: 0.41 }], ['mushrooms', 0.2, 0.75, { s: 0.99, yaw: -0.59 }], ['stone', 0.9, 0.6, { s: 0.77, yaw: -0.38 }], ['branch', -0.3, 1, { s: 0.89, yaw: -0.13 }], ['stick', 0.6, -0.35, { yaw: -0.17 }]] },
    { x: 26.79, z: -32.04, yaw: -0.33, pieces: [['stump', 0.55, 0.05, { s: 0.78, yaw: -0.34 }], ['mossrock', -0.9, 0.45, { s: 0.8, yaw: -0.46 }], ['mushrooms', 0.2, 0.75, { s: 0.99, yaw: 0.06 }], ['cones', 0.9, 0.6, { s: 0.81, yaw: 0.06 }], ['fern', -0.3, 1, { s: 0.89, yaw: -0.08 }], ['stick', 0.6, -0.35, { yaw: 0.05 }]] },
    { x: -12.38, z: -29.24, yaw: -2.85, pieces: [['mossrock', 0.55, 0.05, { s: 0.91, yaw: 0.22 }], ['stump', -0.9, 0.45, { s: 0.81, yaw: 0.13 }], ['fern', 0.2, 0.75, { s: 0.82, yaw: -0.29 }], ['mushrooms', 0.9, 0.6, { s: 0.78, yaw: -0.48 }], ['branch', -0.3, 1, { s: 0.8, yaw: 0.1 }], ['stick', 0.6, -0.35, { yaw: 0.41 }]] },
    { x: 24.07, z: 31.96, yaw: -3.06, pieces: [['mossrock', 0.55, 0.05, { s: 0.93, yaw: 0.06 }], ['mushrooms', 0.2, 0.75, { s: 0.9, yaw: -0.71 }], ['branch', 0.9, 0.6, { s: 0.82, yaw: 0.71 }], ['cones', -0.3, 1, { s: 0.97, yaw: -0.37 }], ['stick', 0.6, -0.35, { yaw: 0.46 }]] },
    { x: -36.95, z: 16.91, yaw: 1.56, pieces: [['stump', 0.55, 0.05, { s: 0.78, yaw: -0.04 }], ['mossrock', -0.9, 0.45, { s: 0.87, yaw: -0.52 }], ['mushrooms', 0.2, 0.75, { s: 0.92, yaw: -0.17 }], ['cones', 0.9, 0.6, { s: 0.97, yaw: -0.34 }], ['stone', -0.3, 1, { s: 0.79, yaw: -0.77 }], ['stick', 0.6, -0.35, { yaw: 0.42 }]] },
  ],
  stacks: [
    { id: 'm-bales', x: -20, z: -10, kind: 'bales' },
    { id: 'm-logs', x: 14, z: -6, kind: 'logs' },
    { id: 'm-a-low', x: -14, z: 18, kind: 'low' },
    { id: 'm-a-high', x: -15.6, z: 18.8, kind: 'high', label: 'the seed boxes', vantage: true },
    { id: 'm-b-low', x: 14, z: 22, kind: 'low' },
    { id: 'm-b-high', x: 15.6, z: 22.8, kind: 'high', label: 'the apple crates', vantage: true },
    { id: 'm-barrel', x: -24, z: 6, kind: 'barrel' },
    { id: 'm-hay', x: 8, z: -24, kind: 'bales', label: 'the hay bales', vantage: true },
    { id: 'm-logs2', x: -12, z: -28, kind: 'logs' },
    { id: 'm-bales2', x: 22, z: 4, kind: 'bales' },
  ],
  finds: [
    { id: 'meadow-seed', x: 0, z: 0, on: 'm-a-high', label: 'a packet of seeds' },
    { id: 'meadow-apple', x: 0, z: 0, on: 'm-b-high', label: 'a red apple' },
    { id: 'meadow-feather', x: -26, z: 14, label: 'a blue feather' },
    { id: 'meadow-acorn', x: 6, z: -14, label: 'a tiny acorn' },
    { id: 'meadow-lid', x: -6, z: -22, label: 'a honey jar lid' },
    { id: 'meadow-button', x: 18, z: -12, label: 'a silver button' },
    { id: 'meadow-snail', x: 10, z: 12, label: 'a snail shell' },
    { id: 'meadow-spoon', x: -8, z: 10, label: 'a wooden spoon' },
  ],
  scenics: [
    { id: 'meadow-lavender', x: -14, z: 8, label: 'the lavender rows' },
    { id: 'meadow-herbs', x: 12, z: 8, label: 'the herb patch' },
    { id: 'meadow-oak', x: 18, z: -14, label: 'the old oak' },
    { id: 'meadow-hawthorn', x: -24, z: -16, label: 'the hawthorn' },
    { id: 'meadow-bees', x: 0, z: -18, label: 'the bee meadow' },
  ],
  animals: [
    { type: 'rabbit', x: -10, z: -14 }, { type: 'rabbit', x: 20, z: 10 }, { type: 'rabbit', x: 0, z: -26 },
    { type: 'bird', x: -6, z: 16 }, { type: 'bird', x: 14, z: -20 }, { type: 'bird', x: -20, z: 22 },
    { type: 'butterfly', x: -16, z: 12 }, { type: 'butterfly', x: 8, z: 6 }, { type: 'butterfly', x: -4, z: -8 },
    { type: 'squirrel', x: 20, z: -8 }, { type: 'squirrel', x: -22, z: -8 },
    { type: 'squirrel', x: 24, z: 24 },
  ],
  moments: [
    { id: 'meadow-west-rabbit', label: 'a rabbit in the clover', x: -14, z: -18, from: { x: -17, z: -16 }, type: 'rabbit' },
    { id: 'meadow-east-rabbit', label: 'a rabbit by the hay', x: 24, z: 22, from: { x: 22, z: 24 }, type: 'rabbit' },
  ],
  tips: [
    { x: -10, z: 4, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 10, z: -8, piece: 'basket', prompt: 'Push the basket' },
    { x: -20, z: -20, piece: 'jar', prompt: 'Roll the jar' },
  ],
  boxes: [{ x: -8, z: -6 }, { x: 12, z: -16 }],
  yarn: [{ x: -4, z: 14 }, { x: 6, z: 20 }],
  playthings: [ // things that answer (../playkinds.js), scattered so something answers within a short walk; one within sight of the start
    { id: 'scen-ball-1', kind: 'ball', x: -9, z: 21.5, roam: 2.5 },
    { id: 'scen-pile-2', kind: 'pile', x: -4, z: 3.5 },
    { id: 'scen-branch-3', kind: 'branch', x: 22.5, z: -5.5 },
    { id: 'scen-kite-4', kind: 'kite', x: -32.5, z: 17.5 },
    { id: 'scen-windmill-5', kind: 'windmill', x: -30, z: -3 },
    { id: 'scen-chimes-6', kind: 'chimes', x: -3.5, z: -27.5 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -22, z: 24, roam: 4 }, { x: 20, z: -4, roam: 4 }, { x: -8, z: -24, roam: 4 }, { x: 26, z: 8, roam: 4 }],
};
Object.freeze(PLAN);
