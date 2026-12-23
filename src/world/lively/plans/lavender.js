// LIVELY PLAN: LAVENDER VALLEY (a summer hill farm, about 9,000 m² over three terraces). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is farm things on the open grass of each terrace, away from the stone risers (z 15 and -12), the dry stream (x about 0), the farmhouse, the barn and the
// hive's hedge. Nothing can hurt the cat: no water, no sting, no drop. The animals are the ones the world already draws (butterflies, birds, a mouse, a rabbit).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'lavender',
  family: 'farm',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -9.9, z: 37.28, yaw: -3.07, pieces: [['bale', -0.3, -0.05, { s: 1.02, yaw: -0.08 }], ['milkcan', 0.55, 0.05, { s: 0.84, yaw: -0.68 }], ['sack', -0.9, 0.45, { s: 0.75, yaw: -0.75 }], ['stone', 0.2, 0.75, { s: 0.97, yaw: -0.69 }], ['pumpkin', 0.9, 0.6, { s: 0.94, yaw: 0.71 }], ['stone', -0.3, 1, { s: 0.82, yaw: -0.16 }], ['broom', 0.6, -0.35, { yaw: -0.51 }]] },
    { x: 40.33, z: 10.64, yaw: -2.69, pieces: [['bale', -0.3, -0.05, { s: 1.07, yaw: 0.14 }], ['milkcan', 0.55, 0.05, { s: 0.86, yaw: -0.49 }], ['sack', -0.9, 0.45, { s: 0.89, yaw: 0.25 }], ['pumpkin', 0.2, 0.75, { s: 0.96, yaw: 0.22 }], ['stone', 0.9, 0.6, { s: 0.95, yaw: 0.48 }], ['stone', -0.3, 1, { s: 0.79, yaw: 0.48 }], ['broom', 0.6, -0.35, { yaw: -0.32 }]] },
    { x: -24.92, z: 31.49, yaw: 2.63, pieces: [['bale', -0.3, -0.05, { s: 1.03, yaw: -0.14 }], ['sack', 0.55, 0.05, { s: 0.9, yaw: -0.42 }], ['pumpkin', -0.9, 0.45, { s: 0.86, yaw: -0.43 }], ['stone', 0.2, 0.75, { s: 0.98, yaw: -0.12 }], ['stone', 0.9, 0.6, { s: 0.95, yaw: 0.58 }], ['stone', -0.3, 1, { s: 0.73, yaw: 0.1 }], ['broom', 0.6, -0.35, { yaw: 0.07 }]] },
    { x: -7.47, z: -29.26, yaw: 2.74, pieces: [['applecrate', -0.3, -0.05, { s: 0.95, yaw: -0.67 }], ['milkcan', 0.55, 0.05, { s: 0.82, yaw: 0.21 }], ['sack', -0.9, 0.45, { s: 0.78, yaw: 0.36 }], ['stone', 0.2, 0.75, { s: 1, yaw: 0.23 }], ['stone', 0.9, 0.6, { s: 0.76, yaw: 0.28 }], ['stone', -0.3, 1, { s: 0.74, yaw: -0.65 }], ['broom', 0.6, -0.35, { yaw: -0.5 }]] },
    { x: -11.84, z: 8.73, yaw: -1.8, pieces: [['applecrate', -0.3, -0.05, { s: 0.94, yaw: 0.47 }], ['milkcan', 0.55, 0.05, { s: 0.82, yaw: -0.8 }], ['sack', -0.9, 0.45, { s: 0.89, yaw: 0.06 }], ['stone', 0.2, 0.75, { s: 0.86, yaw: 0.26 }], ['stone', 0.9, 0.6, { s: 0.77, yaw: 0.22 }], ['stone', -0.3, 1, { s: 0.74, yaw: 0.35 }], ['tool', 0.6, -0.35, { yaw: -0.51 }]] },
    { x: 31.42, z: 25.18, yaw: -1.66, pieces: [['bale', -0.3, -0.05, { s: 1.05, yaw: 0.18 }], ['pumpkin', 0.55, 0.05, { s: 0.76, yaw: -0.42 }], ['milkcan', -0.9, 0.45, { s: 0.93, yaw: -0.56 }], ['stone', 0.2, 0.75, { s: 0.81, yaw: 0.1 }], ['stone', 0.9, 0.6, { s: 0.87, yaw: 0.31 }], ['stone', -0.3, 1, { s: 0.88, yaw: 0.39 }], ['broom', 0.6, -0.35, { yaw: 0.68 }]] },
    { x: -24.7, z: 9.56, yaw: 1.9, pieces: [['applecrate', -0.3, -0.05, { s: 1.04, yaw: 0.48 }], ['pumpkin', 0.55, 0.05, { s: 0.76, yaw: 0.2 }], ['milkcan', -0.9, 0.45, { s: 0.79, yaw: 0.52 }], ['stone', 0.2, 0.75, { s: 0.99, yaw: -0.51 }], ['stone', 0.9, 0.6, { s: 0.79, yaw: -0.08 }], ['stone', -0.3, 1, { s: 0.72, yaw: -0.13 }], ['broom', 0.6, -0.35, { yaw: 0.58 }]] },
    { x: 17.14, z: 31.06, yaw: -0.68, pieces: [['applecrate', -0.3, -0.05, { s: 1, yaw: 0.73 }], ['milkcan', 0.55, 0.05, { s: 0.88, yaw: -0.43 }], ['sack', -0.9, 0.45, { s: 0.75, yaw: -0.27 }], ['stone', 0.2, 0.75, { s: 0.97, yaw: -0.13 }], ['pumpkin', 0.9, 0.6, { s: 0.86, yaw: 0.28 }], ['stone', -0.3, 1, { s: 0.78, yaw: -0.36 }], ['broom', 0.6, -0.35, { yaw: -0.14 }]] },
  ],
  stacks: [
    { id: 'floor-bales', x: 18, z: 30, kind: 'bales' },
    { id: 'floor-low', x: -16, z: 34, kind: 'low' },
    { id: 'floor-high', x: -17.6, z: 34.8, kind: 'high', label: 'the hay crates', vantage: true },
    { id: 'floor-barrel', x: 6, z: 30, kind: 'barrel' },
    { id: 'mid-low', x: 28, z: 8, kind: 'low' },
    { id: 'mid-high', x: 29.6, z: 8.8, kind: 'high', label: 'the picking crates', vantage: true },
    { id: 'mid-bales', x: -26, z: 10, kind: 'bales' },
    { id: 'top-low', x: 16, z: -24, kind: 'low' },
    { id: 'top-high', x: 17.6, z: -24.8, kind: 'high', label: 'the top terrace crates', vantage: true },
    { id: 'top-bales', x: -8, z: -28, kind: 'bales' },
  ],
  finds: [
    { id: 'lavender-charm', x: 0, z: 0, on: 'floor-high', label: 'a little brass bee charm' },
    { id: 'lavender-spoon', x: 0, z: 0, on: 'mid-high', label: 'a honey spoon' },
    { id: 'lavender-bead', x: 0, z: 0, on: 'top-high', label: 'a blue glass bead' },
    { id: 'lavender-hat', x: 40, z: 22, label: 'a lost straw hat' },
    { id: 'lavender-flower', x: -28, z: 24, label: 'a pressed flower' },
    { id: 'lavender-bobbin', x: -6, z: 8, label: 'a wooden bobbin' },
    { id: 'lavender-glove', x: 30, z: -18, label: 'a picking glove' },
    { id: 'lavender-ribbon', x: -30, z: -8, label: 'a purple ribbon' },
  ],
  scenics: [
    { id: 'lavender-rows', x: -6, z: 12, label: 'the purple rows from the bridge side' },
    { id: 'lavender-stream', x: 5, z: -4, label: 'the dry stream bed' },
    { id: 'lavender-olive', x: -34, z: 22, label: 'the old olive tree' },
    { id: 'lavender-top', x: 44, z: -40, label: 'the valley from the top' },
    { id: 'lavender-hills', x: 46, z: 28, label: 'the far gold hills' },
  ],
  animals: [
    { type: 'butterfly', x: 34, z: 30 }, { type: 'butterfly', x: 8, z: 34 }, { type: 'butterfly', x: -20, z: 22 }, { type: 'butterfly', x: 22, z: 2 },
    { type: 'butterfly', x: -16, z: 2 }, { type: 'butterfly', x: 10, z: -34 },
    { type: 'bird', x: 40, z: 40 }, { type: 'bird', x: -30, z: 38 }, { type: 'bird', x: 36, z: -22 }, { type: 'bird', x: -12, z: -40 },
    { type: 'rabbit', x: 20, z: 32 }, { type: 'rabbit', x: -24, z: -14 },
    { type: 'mouse', x: -14, z: 30 }, { type: 'mouse', x: 24, z: 10 },
  ],
  moments: [
    { id: 'lavender-hay-mouse', label: 'a mouse by the hay', x: -20, z: 32, from: { x: -14, z: 28 }, type: 'mouse' },
    { id: 'lavender-top-rabbit', label: 'a rabbit on the top terrace', x: 22, z: -30, from: { x: 28, z: -34 }, type: 'rabbit' },
  ],
  tips: [
    { x: 26, z: 34, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -12, z: 2, piece: 'jar', prompt: 'Knock the jar' },
    { x: 14, z: -30, piece: 'basket', prompt: 'Push the basket' },
  ],
  boxes: [{ x: 32, z: 38 }, { x: -14, z: 26 }, { x: -14, z: -32 }],
  yarn: [{ x: 22, z: 30 }, { x: -22, z: 2 }],
  playthings: [ // things that answer (../playkinds.js)
    { id: 'lavender-windmill', kind: 'windmill', x: 38, z: 34 },
    { id: 'lavender-swing', kind: 'swing', x: -30, z: 26 },
    { id: 'lavender-branch', kind: 'branch', x: -36, z: 18 },
    { id: 'lavender-pile', kind: 'pile', x: 16, z: 10 },
    { id: 'lavender-kite', kind: 'kite', x: 30, z: -20 },
    { id: 'lavender-bells', kind: 'bells', x: -8, z: 28 },
  ],
  strayCap: 3,
  strayHomes: [{ x: 36, z: 30, roam: 4 }, { x: -16, z: 22, roam: 4 }, { x: 14, z: -6, roam: 4 }],
};
Object.freeze(PLAN);
