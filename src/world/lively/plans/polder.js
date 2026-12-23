// LIVELY PLAN: TULIP POLDER (a spring polder with a dyke, a mill, a canal and four tulip fields, 120 x 100 m). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The design's rulings stay: no real names, nothing on the mill's sails, the ditches and canal are never entered, and the walk is gentle.
// Everything small goes on dry grass: the south-east lawn by the start, the barn's lee, the meadow, the corridors between the fields, the west lawn by the mill.
// It stays clear of the fields and their ditches, the canal and its bank path, the farm track, the mill, the barn, the quay, the stork pole and the winch post.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'polder',
  family: 'farm',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 29.38, z: 41.73, yaw: 0.14, pieces: [['applecrate', -0.3, -0.05, { s: 0.98, yaw: -0.19 }], ['milkcan', 0.55, 0.05, { s: 0.82, yaw: 0.79 }], ['sack', -0.9, 0.45, { s: 0.93, yaw: -0.2 }], ['stone', 0.2, 0.75, { s: 0.78, yaw: 0.58 }]] },
    { x: 18.07, z: 45.64, yaw: -2.46, pieces: [['applecrate', -0.3, -0.05, { s: 1.07, yaw: -0.36 }], ['pumpkin', 0.55, 0.05, { s: 0.8, yaw: -0.68 }], ['milkcan', -0.9, 0.45, { s: 0.84, yaw: 0.2 }], ['stone', 0.2, 0.75, { s: 0.74, yaw: 0.53 }]] },
    { x: -1.37, z: 45.41, yaw: 2.64, pieces: [['bale', -0.3, -0.05, { s: 1.07, yaw: -0.54 }], ['milkcan', 0.55, 0.05, { s: 0.83, yaw: 0.42 }], ['pumpkin', -0.9, 0.45, { s: 0.84, yaw: 0.17 }], ['stone', 0.2, 0.75, { s: 0.95, yaw: 0.35 }]] },
    { x: 12.64, z: 30.82, yaw: -1.7, pieces: [['applecrate', -0.3, -0.05, { s: 1.03, yaw: -0.02 }], ['milkcan', 0.55, 0.05, { s: 0.89, yaw: 0.38 }], ['sack', -0.9, 0.45, { s: 0.85, yaw: 0.57 }], ['stone', 0.2, 0.75, { s: 0.9, yaw: 0.04 }]] },
    { x: 25.15, z: 47.9, yaw: -0.71, pieces: [['applecrate', -0.3, -0.05, { s: 0.93, yaw: 0.1 }], ['sack', 0.55, 0.05, { s: 0.85, yaw: -0.13 }], ['pumpkin', -0.9, 0.45, { s: 0.85, yaw: -0.2 }], ['stone', 0.2, 0.75, { s: 0.82, yaw: 0.4 }]] },
    { x: 34.32, z: 47.67, yaw: 1.08, pieces: [['applecrate', -0.3, -0.05, { s: 1, yaw: -0.03 }], ['sack', 0.55, 0.05, { s: 0.9, yaw: 0.43 }], ['pumpkin', -0.9, 0.45, { s: 0.77, yaw: 0.41 }], ['stone', 0.2, 0.75, { s: 0.88, yaw: 0.2 }]] },
    { x: 37.74, z: 36.77, yaw: 1.46, pieces: [['bale', -0.3, -0.05, { s: 1.01, yaw: 0.39 }], ['sack', 0.55, 0.05, { s: 0.87, yaw: -0.39 }], ['milkcan', -0.9, 0.45, { s: 0.85, yaw: -0.44 }], ['pumpkin', 0.2, 0.75, { s: 0.7, yaw: -0.31 }]] },
    { x: 10.69, z: 46.31, yaw: -1.9, pieces: [['applecrate', -0.3, -0.05, { s: 1.09, yaw: -0.02 }], ['pumpkin', 0.55, 0.05, { s: 0.81, yaw: 0 }], ['milkcan', -0.9, 0.45, { s: 0.78, yaw: 0.34 }], ['stone', 0.2, 0.75, { s: 0.75, yaw: 0.61 }]] },
  ],
  stacks: [
    { id: 'se-bales', x: 36.5, z: 44.5, kind: 'bales' },
    { id: 'se-low', x: 45, z: 20, kind: 'low' },
    { id: 'se-high', x: 46.6, z: 20.8, kind: 'high', label: 'the hay stack', vantage: true },
    { id: 's-bales', x: 22, z: 44, kind: 'bales' },
    { id: 'mid-bales', x: 14, z: 31, kind: 'bales' },
    { id: 'sw-low', x: -20, z: 28, kind: 'low' },
    { id: 'sw-high', x: -21.6, z: 28.8, kind: 'high', label: 'the meadow crates', vantage: true },
    { id: 'w-bales', x: -32, z: 18, kind: 'bales' },
    { id: 'mill-bales', x: -30, z: -3, kind: 'bales' },
    { id: 'n-low', x: -8, z: -19, kind: 'low' },
    { id: 'n-high', x: -6.4, z: -18.2, kind: 'high', label: 'the field crates', vantage: true },
    { id: 'e-bales', x: 30, z: -18, kind: 'bales' },
  ],
  finds: [
    { id: 'polder-tulip-tag', x: 0, z: 0, on: 'se-high', label: 'a tiny bulb label' },
    { id: 'polder-clog', x: 0, z: 0, on: 'sw-high', label: 'a toy clog' },
    { id: 'polder-ribbon', x: 0, z: 0, on: 'n-high', label: 'a blue ribbon' },
    { id: 'polder-feather', x: 42, z: 31, label: 'a stork feather' },
    { id: 'polder-button', x: 18, z: 26, label: 'a brass button' },
    { id: 'polder-pebble', x: 2, z: 36, label: 'a smooth pebble' },
    { id: 'polder-wool', x: -6, z: 30, label: 'a tuft of wool' },
    { id: 'polder-bell', x: -38, z: 28, label: 'a lamb bell' },
    { id: 'polder-seed', x: -28, z: 10, label: 'a packet of seeds' },
    { id: 'polder-crust', x: -14, z: -11, label: 'a bread crust' },
    { id: 'polder-shell', x: 20, z: -11, label: 'a tiny shell' },
  ],
  scenics: [
    { id: 'polder-windmill', x: -34, z: -11, label: 'the windmill' },
    { id: 'polder-storks', x: 38, z: 22, label: 'the stork pole' },
    { id: 'polder-fields', x: -5, z: -10.5, label: 'the tulip fields' },
    { id: 'polder-canal', x: 12.5, z: 20, label: 'the still canal' },
    { id: 'polder-dyke', x: -42, z: 10, label: 'the long dyke' },
    { id: 'polder-bridge', x: 3, z: -17, label: 'the lifting bridge' },
  ],
  animals: [
    { type: 'rabbit', x: -26, z: 32 }, { type: 'rabbit', x: 17, z: 35 }, { type: 'rabbit', x: -34, z: 8 }, { type: 'rabbit', x: 40, z: 22 },
    { type: 'bird', x: 40, z: 40 }, { type: 'bird', x: 2, z: 30 }, { type: 'bird', x: -36, z: -6 }, { type: 'bird', x: 22, z: -12 },
    { type: 'butterfly', x: 44, z: 30 }, { type: 'butterfly', x: -12, z: 38 }, { type: 'butterfly', x: -30, z: 14 }, { type: 'butterfly', x: -3, z: -12 },
    { type: 'squirrel', x: -44, z: 40 }, { type: 'mouse', x: 31, z: -16 }, { type: 'mouse', x: 12, z: 44 },
  ],
  moments: [
    { id: 'polder-meadow-rabbit', label: 'a rabbit in the meadow', x: -26, z: 38, from: { x: -28, z: 40 }, type: 'rabbit' },
    { id: 'polder-bales-mouse', label: 'a mouse by the bales', x: 31, z: -19, from: { x: 29, z: -20 }, type: 'mouse' },
    { id: 'polder-lawn-bird', label: 'a bird on the lawn', x: 2, z: 38, from: { x: 0, z: 40 }, type: 'bird' },
  ],
  tips: [
    { x: 16, z: 40, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 45, z: 32, piece: 'basket', prompt: 'Push the basket' },
    { x: -24, z: 40, piece: 'bucket', prompt: 'Tip the pail' },
    { x: -10, z: -11, piece: 'float', prompt: 'Roll the float' },
    { x: 40, z: -11, piece: 'basket', prompt: 'Nudge the basket' },
  ],
  boxes: [{ x: 41, z: 31 }, { x: -18, z: 40 }, { x: 14, z: -11 }],
  yarn: [{ x: 30, z: 22 }, { x: -36, z: 22 }],
  playthings: [ // things that answer (../playkinds.js): a ball by the start, a bell, chimes, a drum, a toy windmill, a seesaw, leaves and stones
    { id: 'polder-ball', kind: 'ball', x: 43, z: 41, roam: 3, c: 0xd04a4a },
    { id: 'polder-bellplay', kind: 'bell', x: -14, z: 34, yaw: Math.PI / 2 },
    { id: 'polder-chimes', kind: 'chimes', x: 33, z: -10.5 },
    { id: 'polder-drum', kind: 'drum', x: 1, z: 26 },
    { id: 'polder-windmill-toy', kind: 'windmill', x: -34, z: -3 },
    { id: 'polder-seesaw', kind: 'seesaw', x: -6, z: 43 },
    { id: 'polder-pile', kind: 'pile', x: -30, z: 22 },
    { id: 'polder-stones', kind: 'stones', x: -1, z: -19 },
  ],
  strayCap: 5,
  strayHomes: [{ x: -22, z: 32, roam: 4 }, { x: 15, z: 29, roam: 4 }, { x: 42, z: 29, roam: 4 }, { x: -32, z: 2, roam: 4 }, { x: 22, z: -17, roam: 4 }],
};
Object.freeze(PLAN);
