// LIVELY PLAN: CASTLE HILL (a sunny meadow, a garden ruin on a hill, a courtyard, a wall walk). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The place's rulings (docs/superpowers/specs/2026-12-10-castle-hill-design.md): a garden ruin, nothing warlike or spooky (no weapon, soldier, cannon, cell or ghost), no fall,
// jackdaws are life and never harmed, the bell is the story's later slice. So the small things are a gardener's and a picnicker's: baskets, pots, sacks of bulbs, a barrow wheel,
// apples, buttons, a jackdaw's feather. Clear of the winding path, the bench, the well, the gate pillars, the hay and leaf hop-downs and the nooks (castlehillplan.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'castlehill',
  family: 'farm',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -14.36, z: -5.51, yaw: 0.03, pieces: [['applecrate', -0.3, -0.05, { s: 0.97, yaw: -0.39 }], ['milkcan', 0.55, 0.05, { s: 0.87, yaw: 0.12 }], ['sack', -0.9, 0.45, { s: 0.77, yaw: 0.28 }], ['pumpkin', 0.2, 0.75, { s: 0.85, yaw: -0.28 }]] },
    { x: 11.74, z: -17.12, yaw: -2.92, pieces: [['bale', -0.3, -0.05, { s: 1.02, yaw: -0.55 }], ['sack', 0.55, 0.05, { s: 0.92, yaw: -0.28 }], ['pumpkin', -0.9, 0.45, { s: 0.75, yaw: -0.31 }], ['stone', 0.2, 0.75, { s: 0.79, yaw: -0.57 }]] },
    { x: -17.59, z: 23.49, yaw: -0.84, pieces: [['bale', -0.3, -0.05, { s: 1.06, yaw: 0.76 }], ['pumpkin', 0.55, 0.05, { s: 0.85, yaw: 0.69 }], ['sack', -0.9, 0.45, { s: 0.84, yaw: 0.44 }], ['stone', 0.2, 0.75, { s: 0.94, yaw: 0.09 }]] },
    { x: -9.85, z: 30.18, yaw: 0.65, pieces: [['bale', -0.3, -0.05, { s: 0.94, yaw: 0.58 }], ['pumpkin', 0.55, 0.05, { s: 0.8, yaw: 0.65 }], ['milkcan', -0.9, 0.45, { s: 0.84, yaw: 0.32 }], ['stone', 0.2, 0.75, { s: 0.99, yaw: 0.08 }]] },
    { x: 5.48, z: -9.27, yaw: 1.11, pieces: [['applecrate', -0.3, -0.05, { s: 0.97, yaw: 0 }], ['sack', 0.55, 0.05, { s: 0.87, yaw: -0.49 }], ['milkcan', -0.9, 0.45, { s: 0.77, yaw: 0.27 }], ['pumpkin', 0.2, 0.75, { s: 0.9, yaw: 0.21 }]] },
    { x: -7.31, z: -5.26, yaw: 1.16, pieces: [['bale', -0.3, -0.05, { s: 0.91, yaw: -0.26 }], ['milkcan', 0.55, 0.05, { s: 0.94, yaw: 0.51 }], ['sack', -0.9, 0.45, { s: 0.87, yaw: -0.43 }], ['stone', 0.2, 0.75, { s: 0.78, yaw: 0.64 }]] },
    { x: -2.9, z: 31.08, yaw: -2.9, pieces: [['applecrate', -0.3, -0.05, { s: 0.99, yaw: 0.59 }], ['sack', 0.55, 0.05, { s: 0.88, yaw: 0.37 }], ['milkcan', -0.9, 0.45, { s: 0.76, yaw: 0.31 }], ['pumpkin', 0.2, 0.75, { s: 0.87, yaw: 0.09 }]] },
    { x: 30.25, z: 29.07, yaw: -0.83, pieces: [['bale', -0.3, -0.05, { s: 1.01, yaw: 0.31 }], ['pumpkin', 0.55, 0.05, { s: 0.85, yaw: 0.08 }], ['milkcan', -0.9, 0.45, { s: 0.82, yaw: 0.39 }], ['stone', 0.2, 0.75, { s: 0.79, yaw: -0.04 }]] },
  ],
  walls: [
    { x0: -19, z0: -26, x1: -19, z1: -4, nx: 1, nz: 0, y0: 0.4, y1: 2.4, every: 3.3, kinds: ['crack', 'patch', 'hook', 'peg'] },
    { x0: 19, z0: -26, x1: 19, z1: -4, nx: -1, nz: 0, y0: 0.4, y1: 2.4, every: 3.3, kinds: ['crack', 'patch', 'hook', 'peg'] },
  ],
  stacks: [
    { id: 'castle-bales-s', x: -30, z: 33, kind: 'bales' },
    { id: 'castle-low-w', x: -36, z: 20, kind: 'low' },
    { id: 'castle-high-w', x: -37.6, z: 20.8, kind: 'high', label: 'the garden crates', vantage: true },
    { id: 'castle-barrel-e', x: 36, z: 22, kind: 'barrel' },
    { id: 'castle-logs-e', x: 38, z: 8, kind: 'logs' },
    { id: 'castle-low-e', x: 34, z: -10, kind: 'low' },
    { id: 'castle-high-e', x: 35.6, z: -10.8, kind: 'high', label: 'the orchard crates', vantage: true },
    { id: 'castle-bales-n', x: -34, z: -20, kind: 'bales' },
    { id: 'castle-court-low', x: -12, z: -14, kind: 'low' },
    { id: 'castle-court-high', x: -13.6, z: -14.8, kind: 'high', label: 'the courtyard crates', vantage: true },
    { id: 'castle-barrel-court', x: 12, z: -16, kind: 'barrel' },
  ],
  finds: [
    { id: 'castle-ring', x: 0, z: 0, on: 'castle-high-w', label: 'a silver ring' },
    { id: 'castle-key', x: 0, z: 0, on: 'castle-court-high', label: 'an old brass key' },
    { id: 'castle-bead', x: 0, z: 0, on: 'castle-high-e', label: 'a blue bead' },
    { id: 'castle-apple', x: -11, z: -3.5, label: 'a windfall apple' },
    { id: 'castle-feather', x: -20, z: 33, label: 'a jackdaw feather' },
    { id: 'castle-button', x: 22, z: 20, label: 'a bright button' },
    { id: 'castle-marble', x: -38, z: -4, label: 'a clay marble' },
  ],
  scenics: [
    { id: 'castle-view', x: 8, z: 33, label: 'the castle on its hill' },
    { id: 'castle-bridge', x: 0, z: 9.5, label: 'the old drawbridge' },
    { id: 'castle-meadow', x: -36, z: 0, label: 'the long meadow' },
    { id: 'castle-flowers', x: 30, z: 18, label: 'the wild flowers' },
    { id: 'castle-oak', x: -30, z: 26, label: 'the old oak' },
    { id: 'castle-tower', x: -14, z: -22, label: 'the bell tower' },
  ],
  animals: [
    { type: 'rabbit', x: -32, z: 24 }, { type: 'rabbit', x: 34, z: 16 }, { type: 'rabbit', x: -38, z: -14 },
    { type: 'bird', x: -8, z: -18 }, { type: 'bird', x: 16, z: -24 }, { type: 'bird', x: 40, z: -6 }, { type: 'bird', x: 6, z: 31 },
    { type: 'butterfly', x: 24, z: 22 }, { type: 'butterfly', x: -22, z: 19 },
    { type: 'mouse', x: -6, z: -14 },
    { type: 'squirrel', x: -20, z: 15.5 }, { type: 'squirrel', x: 12, z: 18 },
  ],
  moments: [
    { id: 'castle-rabbit-hedge', label: 'a rabbit in the long grass', x: -34, z: 10, from: { x: -30, z: 14 }, type: 'rabbit' },
    { id: 'castle-jackdaw-yard', label: 'a jackdaw on the well', x: 8, z: -12, from: { x: 12, z: -9 }, type: 'bird' },
  ],
  tips: [
    { x: -14, z: 30, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 26, z: 12, piece: 'basket', prompt: 'Push the basket' },
    { x: -4, z: -18, piece: 'jar', prompt: 'Tip the jar' },
    { x: -36, z: -8, piece: 'pot', prompt: 'Tip the pot' },
  ],
  boxes: [{ x: 30, z: 6 }, { x: 10, z: -24 }],
  yarn: [{ x: -14, z: 34 }, { x: 18, z: 4 }],
  playthings: [ // things that answer (../playkinds.js): a swing off the start path, a windmill, a seesaw, a kite, a pulley at the courtyard, a pile of leaves
    { id: 'castle-swing', kind: 'swing', x: -6, z: 34 },
    { id: 'castle-windmill', kind: 'windmill', x: 26, z: 28 },
    { id: 'castle-seesaw', kind: 'seesaw', x: 34, z: 24 },
    { id: 'castle-kite', kind: 'kite', x: -30, z: 8 },
    { id: 'castle-pulley', kind: 'pulley', x: 4, z: -14 },
    { id: 'castle-leaves', kind: 'pile', x: -26, z: -6 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -14, z: 32, roam: 4 }, { x: 22, z: 22, roam: 4 }, { x: -34, z: 12, roam: 4 }, { x: 4, z: -16, roam: 4 }],
};
Object.freeze(PLAN);
