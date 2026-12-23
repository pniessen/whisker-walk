// LIVELY PLAN: TINY TOWN (a 64 x 44 m toy train table, about 2,800 m²).
// Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md. Toy-box things only: painted blocks, spools, pegs, a tin bucket, a ball of wool.
// Everything stands on open felt, off the houses, the two hills, the pond, the stations' halls and the spawn. Small room visitors (mice, moths, a sparrow) share the table.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'tinytown',
  clusters: [
    { x: -29, z: -2, yaw: 0.3, pieces: [['crate', 0, 0], ['plank', 0.8, 0.1], ['peg', -0.6, 0.2]] },
    { x: -18, z: -16, pieces: [['box', 0, 0], ['bucket', 0.7, 0.2], ['rope', -0.7, 0.1]] },
    { x: -17, z: 3, yaw: -0.2, pieces: [['barrel', 0, 0], ['sack', 0.8, 0.1], ['tool', -0.6, 0.2]] },
    { x: -14, z: 17, pieces: [['basket', 0, 0], ['jar', 0.7, 0.1], ['peg', -0.6, 0.2]] },
    { x: -4, z: 9.5, pieces: [['pot', 0, 0], ['lantern', 0.7, 0.2], ['plate', -0.7, 0.1]] },
    { x: 4, z: -9.5, pieces: [['crate', 0, 0], ['bale', 0.8, 0.1], ['rope', -0.6, 0.2]] },
    { x: 11, z: -17, yaw: 0.4, pieces: [['sign', 0, 0], ['box', 0.8, 0.2], ['bucket', -0.7, 0.1]] },
    { x: 20, z: -12, pieces: [['wheel', 0, 0], ['plank', 0.8, 0.1], ['bolt', -0.6, 0.2]] },
    { x: 30, z: -17, pieces: [['crate', 0, 0], ['stool', 0.7, 0.1], ['peg', -0.6, 0.2]] },
    { x: 12, z: 3.5, pieces: [['barrel', 0, 0], ['sack', 0.7, 0.1], ['ladder', -0.8, 0.2]] },
    { x: 5, z: 19.5, pieces: [['jar', 0, 0], ['pot', 0.7, 0.2], ['basket', -0.7, 0.1]] },
    { x: 24, z: 20, pieces: [['crate', 0, 0], ['float', 0.7, 0.1], ['rope', -0.7, 0.2]] },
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
  strayCap: 3,
  strayHomes: [{ x: -25, z: -2, roam: 2 }, { x: 6, z: 16, roam: 2 }, { x: 22, z: -15, roam: 2 }],
};
Object.freeze(PLAN);
