// LIVELY PLAN: THE FJORD (open country, about 9,800 m² she can walk). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The fjord's water fills the middle, so the small things go on the shores around it: the west shore and the ridge, the east shore by the hut and the
// trees, the south beach round the village (clear of the drying racks), and the north strip. Clear of the gulls, the dipper and the otter (fjordlifeplan.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'fjord',
  clusters: [
    { x: -11, z: -50, pieces: [['net', 0, 0], ['float', 0.6, 0.3], ['float', -0.5, 0.4, { c: 0x3a6fb0 }], ['rope', 0.2, -0.6]] },
    { x: -16.2, z: 32, pieces: [['crate', 0, 0, { s: 0.7 }], ['rope', 0.7, 0], ['bucket', -0.6, 0.2]] },
    { x: -32, z: -20, pieces: [['logs', 0, 0], ['tool', 0.9, 0.2], ['bucket', -0.8, 0]] },
    { x: -33, z: 15, yaw: 0.6, pieces: [['crate', 0, 0], ['rope', 0.8, 0], ['float', -0.7, 0.2]] },
    { x: 13, z: -50, pieces: [['net', 0, 0], ['float', 0.5, -0.4], ['basket', -0.7, 0]] },
    { x: 33, z: -30, yaw: -0.4, pieces: [['crate', 0, 0], ['barrel', 0.9, 0], ['crate', 0.2, 0.8, { s: 0.7 }]] },
    { x: 33, z: 10, pieces: [['bale', 0, 0], ['bucket', 1, 0.2], ['tool', -0.9, 0]] },
    { x: -6, z: 50, yaw: 0.3, pieces: [['float', 0, 0], ['float', 0.5, 0.2, { c: 0xd8a23a }], ['net', -0.6, -0.2], ['wheel', 1.1, -0.2]] },
    { x: 16, z: 68, pieces: [['crate', 0, 0, { s: 0.8 }], ['net', 0.8, 0], ['float', -0.6, 0]] },
    { x: -33, z: 68, pieces: [['net', 0, 0], ['float', 0.6, 0.1], ['rope', -0.7, 0]] },
    { x: -5, z: -69.4, pieces: [['logs', 0, 0], ['tool', 1, 0], ['bucket', -0.9, 0.5]] },
    { x: 5, z: -69.4, pieces: [['crate', 0, 0], ['crate', 0.75, 0, { s: 0.8 }], ['sack', -0.7, 0]] },
  ],
  stacks: [
    { id: 'w-bales', x: -28.4, z: 11.4, kind: 'bales' },
    { id: 'w-logs', x: -30, z: -10, kind: 'logs' },
    { id: 'w-low', x: -25.4, z: -39.4, kind: 'low' },
    { id: 'w-high', x: -27, z: -40, kind: 'high', label: 'the net store', vantage: true },
    { id: 'e-bales', x: 28, z: 0, kind: 'bales', label: 'the hay bales', vantage: true },
    { id: 'e-low', x: 30, z: -20, kind: 'low' },
    { id: 'e-high', x: 31.6, z: -20.8, kind: 'high', label: 'the fish crates', vantage: true },
    { id: 'e-barrel', x: 20, z: -28, kind: 'barrel' },
    { id: 's-logs', x: -10, z: 60, kind: 'logs' },
    { id: 's-low', x: 8, z: 66, kind: 'low' },
    { id: 's-high', x: 9.6, z: 67, kind: 'high', label: 'the boat crates', vantage: true },
    { id: 's-barrel', x: -28, z: 64, kind: 'barrel' },
    { id: 'n-bales', x: -25, z: -68, kind: 'bales' },
    { id: 'n-logs', x: 25, z: -68, kind: 'logs' },
  ],
  finds: [
    { id: 'fjord-float', x: 0, z: 0, on: 'w-high', label: 'a glass float' },
    { id: 'fjord-shell', x: 0, z: 0, on: 's-high', label: 'a pink shell' },
    { id: 'fjord-mitten', x: -33, z: -55, label: 'a lost mitten' },
    { id: 'fjord-stone', x: -20, z: 30, label: 'a smooth stone' },
    { id: 'fjord-cone', x: -13, z: 0, label: 'a pine cone' },
    { id: 'fjord-feather', x: 33, z: 40, label: 'a long feather' },
    { id: 'fjord-whistle', x: 30, z: -55, label: 'a tin whistle' },
    { id: 'fjord-cap', x: 0, z: 69, label: 'a bottle cap' },
  ],
  scenics: [
    { id: 'fjord-still', x: -33, z: 0, label: 'the still water' },
    { id: 'fjord-ridge', x: -13, z: -12, label: 'the ridge path' },
    { id: 'fjord-falls', x: 30, z: 30, label: 'the far falls' },
    { id: 'fjord-cliffs', x: 16, z: -60, label: 'the high cliffs' },
    { id: 'fjord-sea', x: -5, z: 68, label: 'the open sea' },
    { id: 'fjord-stones', x: -30, z: 45, label: 'the shore stones' },
  ],
  animals: [
    { type: 'seagull', x: -30, z: 20 }, { type: 'seagull', x: 30, z: -5 }, { type: 'seagull', x: 28, z: 62 }, { type: 'seagull', x: -20, z: 66 },
    { type: 'rabbit', x: -28, z: -20 }, { type: 'rabbit', x: 26, z: -50 }, { type: 'rabbit', x: -30, z: 35 },
    { type: 'duck', x: -33, z: -30 }, { type: 'duck', x: 33, z: 25 },
    { type: 'bird', x: -18, z: 40 }, { type: 'bird', x: 30, z: -62 },
    { type: 'butterfly', x: -28, z: 58 }, { type: 'butterfly', x: 22, z: 5 },
    { type: 'goat', x: -30, z: -60 }, { type: 'squirrel', x: 20, z: 12 },
  ],
  moments: [
    { id: 'fjord-west-rabbit', label: 'a rabbit in the grass', x: -28, z: -45, from: { x: -32, z: -50 }, type: 'rabbit' },
    { id: 'fjord-east-rabbit', label: 'a rabbit on the bank', x: 28, z: -10, from: { x: 33, z: -14 }, type: 'rabbit' },
  ],
  tips: [
    { x: -26, z: -6, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 27, z: 64, piece: 'float', prompt: 'Roll the float' },
    { x: -18, z: 62, piece: 'basket', prompt: 'Push the basket' },
    { x: 24, z: -22, piece: 'bucket', prompt: 'Tip the pail' },
  ],
  boxes: [{ x: -24, z: 20 }, { x: 26, z: 40 }],
  yarn: [{ x: -22, z: 0 }, { x: 24, z: -6 }],
  strayCap: 4,
  strayHomes: [{ x: -30, z: -35, roam: 4 }, { x: 31, z: 45, roam: 4 }, { x: -10, z: 66, roam: 4 }, { x: -25, z: 25, roam: 4 }],
};
Object.freeze(PLAN);
