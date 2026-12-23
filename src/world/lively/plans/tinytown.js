// LIVELY PLAN: TINY TOWN (a 64 x 44 m toy train table, about 2,800 m²).
// Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md. Toy-box things only: painted blocks, spools, pegs, a tin bucket, a ball of wool.
// Everything stands on open felt, off the houses, the two hills, the pond, the stations' halls and the spawn. Small room visitors (mice, moths, a sparrow) share the table.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'tinytown',
  family: 'village',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 4.91, z: 19.73, yaw: -0.56, pieces: [['barrel', -0.3, -0.05, { s: 1.08, yaw: 0.48 }], ['jar', 0.55, 0.05, { s: 0.85, yaw: 0.66 }], ['sack', -0.9, 0.45, { s: 0.76, yaw: 0.56 }], ['rope', 0.2, 0.75, { s: 0.79, yaw: -0.36 }]] },
    { x: 10.73, z: -17.1, yaw: 2.13, pieces: [['barrel', -0.3, -0.05, { s: 0.99, yaw: 0.71 }], ['basket', 0.55, 0.05, { s: 0.85, yaw: -0.32 }], ['jar', -0.9, 0.45, { s: 0.9, yaw: -0.41 }], ['rope', 0.2, 0.75, { s: 0.88, yaw: -0.66 }]] },
    { x: -18.97, z: 1.49, yaw: 2.03, pieces: [['barrel', -0.3, -0.05, { s: 0.91, yaw: 0.51 }], ['basket', 0.55, 0.05, { s: 0.94, yaw: -0.42 }], ['jar', -0.9, 0.45, { s: 0.78, yaw: -0.56 }], ['pot', 0.2, 0.75, { s: 0.95, yaw: 0.62 }]] },
    { x: -27.75, z: 0.78, yaw: 2.94, pieces: [['crate', -0.3, -0.05, { s: 1.03, yaw: -0.6 }], ['sack', 0.55, 0.05, { s: 0.93, yaw: 0.65 }], ['basket', -0.9, 0.45, { s: 0.78, yaw: -0.73 }], ['rope', 0.2, 0.75, { s: 0.93, yaw: 0.61 }]] },
    { x: -9.95, z: 17.37, yaw: -1.88, pieces: [['barrel', -0.3, -0.05, { s: 1.05, yaw: -0.68 }], ['basket', 0.55, 0.05, { s: 0.91, yaw: -0.61 }], ['sack', -0.9, 0.45, { s: 0.78, yaw: 0.72 }], ['bucket', 0.2, 0.75, { s: 0.83, yaw: -0.26 }]] },
    { x: 19.82, z: 19.15, yaw: -1.34, pieces: [['crate', -0.3, -0.05, { s: 0.99, yaw: 0.3 }], ['sack', 0.55, 0.05, { s: 0.82, yaw: -0.31 }], ['basket', -0.9, 0.45, { s: 0.87, yaw: 0.77 }], ['pot', 0.2, 0.75, { s: 0.84, yaw: -0.79 }]] },
    { x: 18.37, z: -7.97, yaw: 2.65, pieces: [['barrel', -0.3, -0.05, { s: 0.93, yaw: -0.58 }], ['jar', 0.55, 0.05, { s: 0.91, yaw: 0.13 }], ['sack', -0.9, 0.45, { s: 0.76, yaw: 0.6 }], ['rope', 0.2, 0.75, { s: 0.86, yaw: 0.39 }]] },
    { x: 27.12, z: -13.72, yaw: 2.56, pieces: [['crate', -0.3, -0.05, { s: 0.94, yaw: -0.51 }], ['sack', 0.55, 0.05, { s: 0.8, yaw: -0.16 }], ['basket', -0.9, 0.45, { s: 0.8, yaw: -0.23 }], ['rope', 0.2, 0.75, { s: 0.86, yaw: -0.27 }]] },
  ],
  stacks: [
    { id: 'tt-dep-low', x: -28, z: 2, kind: 'low' },
    { id: 'tt-dep-high', x: -29, z: 9.5, kind: 'high', label: 'the toy shelf', vantage: true },
    { id: 'tt-dep-bales', x: -30.5, z: 8.6, kind: 'bales' },
    { id: 'tt-dep-barrel', x: -20, z: 2, kind: 'barrel' },
    { id: 'tt-west-logs', x: -18, z: -2, kind: 'logs' },
    { id: 'tt-town-low', x: -6, z: -12, kind: 'low' },
    { id: 'tt-town-barrel', x: 6, z: -10, kind: 'barrel' },
    { id: 'tt-lake-high', x: -10, z: 11, kind: 'high', label: 'the toy chest lid', vantage: true },
    { id: 'tt-lake-low', x: -8.6, z: 11.6, kind: 'low' },
    { id: 'tt-forest-low', x: 31, z: 10.5, kind: 'low' },
    { id: 'tt-pond-logs', x: 10.5, z: 18.5, kind: 'logs' },
    { id: 'tt-north-high', x: 18, z: -17, kind: 'high', label: 'the lamp shelf', vantage: true },
    { id: 'tt-north-low', x: 16.7, z: -16, kind: 'low' },
  ],
  finds: [
    { id: 'tt-button', x: 0, z: 0, on: 'tt-dep-high', label: 'a red coat button' },
    { id: 'tt-bell', x: 0, z: 0, on: 'tt-north-high', label: 'a little brass bell' },
    { id: 'tt-spool', x: 0, z: 0, on: 'tt-lake-high', label: 'a spool of thread' },
    { id: 'tt-dice', x: 0, z: 0, on: 'tt-town-barrel', label: 'a wooden die' },
    { id: 'tt-peg', x: -28, z: -2.5, label: 'a clothes peg' },
    { id: 'tt-marble', x: -18, z: -14.5, label: 'a glass marble' },
    { id: 'tt-key', x: 5, z: 10.2, label: 'a tiny wind-up key' },
    { id: 'tt-ticket', x: 11, z: 3, label: 'a paper ticket' },
    { id: 'tt-acorn', x: 20, z: -1, label: 'a toy acorn' },
    { id: 'tt-coin', x: -14, z: 18.5, label: 'a shiny play coin' },
  ],
  scenics: [
    { id: 'tt-hill', x: -9, z: -1, label: 'the big hill and its tunnel' },
    { id: 'tt-rim', x: -30, z: -16, label: 'the toy picket fence' },
    { id: 'tt-lamp', x: 18, z: -19.5, label: 'the lamp up in the ceiling' },
    { id: 'tt-mill', x: 20.6, z: 5, label: 'the windmill on its hill' },
    { id: 'tt-bridge', x: 12, z: 7.8, label: 'the plank bridge' },
  ],
  animals: [
    { type: 'mouse', x: -28, z: -12 }, { type: 'mouse', x: -5, z: 16 }, { type: 'mouse', x: 20, z: -14 }, { type: 'mouse', x: 10, z: -20 },
    { type: 'butterfly', x: -14, z: 14 }, { type: 'butterfly', x: -4, z: -9 }, { type: 'butterfly', x: 24, z: -14 },
    { type: 'bird', x: -20, z: -19 }, { type: 'bird', x: 28, z: -19 }, { type: 'bird', x: -30, z: 16 },
    { type: 'frog', x: -2, z: 19.5 }, { type: 'frog', x: 11, z: 20.5 },
  ],
  moments: [
    { id: 'tt-mouse-block', label: 'a mouse behind the blocks', x: -29, z: -3.2, from: { x: -27.5, z: -2 }, type: 'mouse' },
    { id: 'tt-sparrow-fence', label: 'a sparrow on the picket', x: 30, z: -19, from: { x: 29, z: -17.5 }, type: 'bird' },
  ],
  tips: [
    { x: -17.2, z: -14.5, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -16, z: 4.5, piece: 'basket', prompt: 'Push the basket' },
    { x: 4.8, z: -8, piece: 'barrel', prompt: 'Roll the barrel' },
    { x: 12, z: 5, piece: 'jar', prompt: 'Nudge the jar' },
  ],
  boxes: [{ x: -23, z: -9 }, { x: 8, z: 12 }, { x: 27, z: -9 }],
  yarn: [{ x: -21, z: 14 }, { x: 2, z: -19.5 }],
  playthings: [ // toy-table things that answer: a drum by the Depot, the toy-box lid, a ball by the hill, a seesaw, a telescope, a kite
    { id: 'tt-drum', kind: 'drum', x: -30, z: 4, c: 0xc03a3a },
    { id: 'tt-lid', kind: 'lid', x: -22.5, z: -6.5 },
    { id: 'tt-ball', kind: 'ball', x: -12, z: -0.5, roam: 2 },
    { id: 'tt-seesaw', kind: 'seesaw', x: -3, z: 13, s: 0.9 },
    { id: 'tt-telescope', kind: 'telescope', x: 3, z: 5.5, looks: ['tt-hill', 'tt-mill'] },
    { id: 'tt-kite', kind: 'kite', x: 21, z: -3 },
  ],
  strayCap: 3,
  strayHomes: [{ x: -25, z: -2, roam: 2 }, { x: 6, z: 16, roam: 2 }, { x: 22, z: -15, roam: 2 }],
};
Object.freeze(PLAN);
