// LIVELY PLAN: CLOCKBEND (a grey, drizzled river town: embankment and bus, the wide railed river she never enters, two iron footbridges, a swan pond, a raven keep, the clock tower). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Rulings from the place's own plan (clockbendplan.js): the river is looked across and never entered (the wall keeps her out), the tower is nothing to climb, the bus, the tide and the story are later slices.
// So the small things are a town's: market crates, a street sweeper's broom, a lamp-man's lantern, a lost glove button, sea-glass on the foreshore. Clear of the paths, the bus, the hall posts, the lamps, the bridges and the pond.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'clockbend',
  family: 'village',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 40.12, z: 21.14, yaw: 0.11, pieces: [['crate', -0.3, -0.05, { s: 1.01, yaw: 0.53 }], ['jar', 0.55, 0.05, { s: 0.8, yaw: 0.79 }], ['sack', -0.9, 0.45, { s: 0.87, yaw: 0.21 }], ['rope', 0.2, 0.75, { s: 0.97, yaw: 0.64 }]] },
    { x: -7.24, z: -22.1, yaw: -1.14, pieces: [['barrel', -0.3, -0.05, { s: 0.93, yaw: -0.01 }], ['basket', 0.55, 0.05, { s: 0.92, yaw: -0.63 }], ['jar', -0.9, 0.45, { s: 0.87, yaw: -0.37 }], ['rope', 0.2, 0.75, { s: 0.76, yaw: 0.2 }]] },
    { x: -35.96, z: -16.99, yaw: 1.17, pieces: [['barrel', -0.3, -0.05, { s: 1.05, yaw: -0.17 }], ['jar', 0.55, 0.05, { s: 0.84, yaw: -0.37 }], ['sack', -0.9, 0.45, { s: 0.82, yaw: -0.78 }], ['pot', 0.2, 0.75, { s: 0.87, yaw: 0.28 }]] },
    { x: -16.41, z: 28.93, yaw: -2.77, pieces: [['crate', -0.3, -0.05, { s: 1, yaw: 0.55 }], ['jar', 0.55, 0.05, { s: 0.91, yaw: 0.32 }], ['sack', -0.9, 0.45, { s: 0.82, yaw: 0.78 }], ['rope', 0.2, 0.75, { s: 0.82, yaw: -0.76 }]] },
    { x: 8.87, z: -26, yaw: 0.63, pieces: [['barrel', -0.3, -0.05, { s: 1.08, yaw: -0.03 }], ['sack', 0.55, 0.05, { s: 0.88, yaw: -0.07 }], ['basket', -0.9, 0.45, { s: 0.85, yaw: 0.18 }], ['bucket', 0.2, 0.75, { s: 0.76, yaw: 0.67 }]] },
    { x: 28.98, z: -23.01, yaw: 1.58, pieces: [['crate', -0.3, -0.05, { s: 1.01, yaw: 0.69 }], ['jar', 0.55, 0.05, { s: 0.75, yaw: 0.63 }], ['sack', -0.9, 0.45, { s: 0.86, yaw: 0.02 }], ['bucket', 0.2, 0.75, { s: 0.82, yaw: -0.62 }]] },
    { x: -0.92, z: 33.15, yaw: 2.24, pieces: [['barrel', -0.3, -0.05, { s: 1.05, yaw: -0.74 }], ['jar', 0.55, 0.05, { s: 0.77, yaw: 0.62 }], ['sack', -0.9, 0.45, { s: 0.8, yaw: -0.73 }], ['rope', 0.2, 0.75, { s: 0.95, yaw: -0.56 }]] },
    { x: -1.13, z: -28.77, yaw: -2.35, pieces: [['crate', -0.3, -0.05, { s: 1.04, yaw: 0.12 }], ['jar', 0.55, 0.05, { s: 0.87, yaw: -0.51 }], ['sack', -0.9, 0.45, { s: 0.86, yaw: -0.15 }], ['pot', 0.2, 0.75, { s: 0.93, yaw: 0.04 }]] },
    { x: -17.47, z: -24.64, yaw: 0.77, pieces: [['crate', -0.3, -0.05, { s: 1.08, yaw: 0.79 }], ['jar', 0.55, 0.05, { s: 0.84, yaw: -0.29 }], ['basket', -0.9, 0.45, { s: 0.93, yaw: -0.25 }], ['bucket', 0.2, 0.75, { s: 0.83, yaw: -0.7 }]] },
    { x: 15.13, z: -32.21, yaw: 1.75, pieces: [['barrel', -0.3, -0.05, { s: 1.04, yaw: 0.5 }], ['sack', 0.55, 0.05, { s: 0.95, yaw: 0.27 }], ['basket', -0.9, 0.45, { s: 0.77, yaw: -0.16 }], ['pot', 0.2, 0.75, { s: 0.84, yaw: -0.36 }]] },
  ],
  walls: [],
  stacks: [
    { id: 'clock-low-sw', x: -34, z: 30, kind: 'low' },
    { id: 'clock-high-sw', x: -35.6, z: 30.8, kind: 'high', label: 'the market crates', vantage: true },
    { id: 'clock-barrel-s', x: -16, z: 30, kind: 'barrel' },
    { id: 'clock-bales-s', x: -2, z: 34, kind: 'bales' },
    { id: 'clock-logs-s', x: 30, z: 36, kind: 'logs' },
    { id: 'clock-barrel-se', x: 40, z: 20, kind: 'barrel' },
    { id: 'clock-low-n', x: -14, z: -34, kind: 'low' },
    { id: 'clock-high-n', x: -15.6, z: -34.8, kind: 'high', label: 'the keeper\'s crates' },
    { id: 'clock-bales-ne', x: 38, z: -34, kind: 'bales' },
    { id: 'clock-barrel-n', x: 14, z: -32, kind: 'barrel' },
    { id: 'clock-low-e', x: 38, z: -14, kind: 'low' },
  ],
  finds: [
    { id: 'clock-ring', x: -35.6, z: 30.8, on: 'clock-high-sw', label: 'a little brass ring' },
    { id: 'clock-key', x: -15.6, z: -34.8, on: 'clock-high-n', label: 'a brass key' },
    { id: 'clock-button', x: -20, z: 17, label: 'a lost button' },
    { id: 'clock-glass', x: -30, z: 6.5, label: 'a piece of sea-glass' },
    { id: 'clock-feather', x: -38, z: 16, label: 'a pigeon feather' },
    { id: 'clock-marble', x: 36, z: 17, label: 'a glass marble' },
    { id: 'clock-acorn', x: 16, z: -24, label: 'an acorn' },
  ],
  scenics: [
    { id: 'clock-tower', x: 26, z: -14.5, label: 'the clock tower' },
    { id: 'clock-bus', x: 12, z: 20.5, label: 'the red bus' },
    { id: 'clock-river', x: -10, z: 10.6, label: 'the grey river' },
    { id: 'clock-keep', x: -4.2, z: -19.5, label: 'the raven keep' },
    { id: 'clock-pond', x: -30, z: -16.5, label: 'the swan pond' },
    { id: 'clock-hall', x: 24, z: 19.8, label: 'the glass market' },
  ],
  animals: [
    { type: 'bird', x: -24, z: 20 }, { type: 'bird', x: 6, z: 22 }, { type: 'bird', x: 30, z: 34 }, { type: 'bird', x: -6, z: -18 },
    { type: 'squirrel', x: 8, z: -16 }, { type: 'squirrel', x: -20, z: -16 }, { type: 'squirrel', x: -34, z: -32 },
    { type: 'mouse', x: -30, z: 28 }, { type: 'mouse', x: 36, z: 24 },
    { type: 'frog', x: -22, z: -24 }, { type: 'frog', x: -26, z: -18 },
    { type: 'rat', x: -40, z: 20 },
  ],
  moments: [
    { id: 'clock-pigeon-bus', label: 'a pigeon on the bus', x: 6, z: 20.5, from: { x: 2, z: 24 }, type: 'bird' },
    { id: 'clock-squirrel-lawn', label: 'a squirrel on the keep lawn', x: 8, z: -18, from: { x: 4, z: -14 }, type: 'squirrel' },
  ],
  tips: [
    { x: -36, z: 18, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 24, z: 35, piece: 'basket', prompt: 'Push the basket' },
    { x: -6, z: -28, piece: 'jar', prompt: 'Tip the jar' },
    { x: 36, z: -18, piece: 'pot', prompt: 'Tip the pot' },
  ],
  boxes: [{ x: -20, z: 31 }, { x: 34, z: -30 }],
  yarn: [{ x: -6, z: 16 }, { x: 16, z: -16 }],
  playthings: [ // things that answer (../playkinds.js): chimes by the landing, a lamp on the embankment, a bell, a drum at the market, a kite and a ball in the park
    { id: 'clock-chimes', kind: 'chimes', x: 5, z: 14 },
    { id: 'clock-lamp', kind: 'lamp', x: -8, z: 13.5 },
    { id: 'clock-bell', kind: 'bell', x: 16, z: 15 },
    { id: 'clock-drum', kind: 'drum', x: -26, z: 24 },
    { id: 'clock-kite', kind: 'kite', x: 8, z: -22 },
    { id: 'clock-ball', kind: 'ball', x: -20, z: -10, roam: 2.5 },
  ],
  strayCap: 3,
  strayHomes: [{ x: -10, z: 24, roam: 4 }, { x: 34, z: 34, roam: 4 }, { x: -10, z: -30, roam: 4 }],
};
Object.freeze(PLAN);
