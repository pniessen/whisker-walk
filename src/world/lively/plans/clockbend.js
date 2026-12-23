// LIVELY PLAN: CLOCKBEND (a grey, drizzled river town: embankment and bus, the wide railed river she never enters, two iron footbridges, a swan pond, a raven keep, the clock tower). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Rulings from the place's own plan (clockbendplan.js): the river is looked across and never entered (the wall keeps her out), the tower is nothing to climb, the bus, the tide and the story are later slices.
// So the small things are a town's: market crates, a street sweeper's broom, a lamp-man's lantern, a lost glove button, sea-glass on the foreshore. Clear of the paths, the bus, the hall posts, the lamps, the bridges and the pond.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'clockbend',
  clusters: [
    { x: -34, z: 22, yaw: 0.2, pieces: [['crate', 0, 0], ['sack', 0.9, 0.2], ['bucket', -0.7, 0.3]] },
    { x: -22, z: 26, pieces: [['barrel', 0, 0], ['plank', 0.9, 0.2, { yaw: 0.4 }], ['rope', -0.7, 0.3], ['tool', 0.1, -0.8]] },
    { x: -10, z: 22, yaw: -0.3, pieces: [['basket', 0, 0], ['jar', 0.8, 0.2], ['pot', -0.7, 0.4]] },
    { x: 4, z: 28, yaw: 0.1, pieces: [['stool', 0, 0], ['lantern', 0.7, 0.2], ['broom', -0.7, 0.3]] },
    { x: 8, z: 35, pieces: [['crate', 0, 0], ['box', 0.9, 0.2], ['sign', -0.6, 0.5]] },
    { x: -26, z: 34, yaw: 0.3, pieces: [['bale', 0, 0], ['basket', 0.9, 0.2], ['bucket', -0.7, 0.3]] },
    { x: -40, z: 30, pieces: [['wheel', 0, 0], ['sack', 0.9, 0.2], ['tool', -0.7, 0.4]] },
    { x: 40, z: 26, yaw: -0.2, pieces: [['crate', 0, 0], ['rope', 0.8, 0.3], ['jar', -0.7, 0.2]] },
    { x: 20, z: 34, pieces: [['barrel', 0, 0], ['bucket', 0.9, 0.2], ['plank', -0.7, 0.3]] },
    { x: -30, z: -16, yaw: 0.2, pieces: [['basket', 0, 0], ['pot', 0.8, 0.2], ['broom', -0.7, 0.4]] },
    { x: -12, z: -20, pieces: [['crate', 0, 0], ['lantern', 0.8, 0.2], ['sack', -0.7, 0.3]] },
    { x: 12, z: -20, yaw: -0.2, pieces: [['stool', 0, 0], ['jar', 0.7, 0.2], ['bucket', -0.7, 0.4]] },
    { x: 36, z: -22, yaw: 0.3, pieces: [['bale', 0, 0], ['tool', 0.9, 0.3], ['basket', -0.8, 0.1]] },
    { x: -6, z: -34, pieces: [['logs', 0, 0], ['sack', 0.9, 0.3], ['rope', -0.8, 0.1]] },
    { x: 24, z: -34, yaw: -0.3, pieces: [['crate', 0, 0], ['pot', 0.8, 0.2], ['tool', -0.7, 0.4], ['bucket', 0.1, -0.8]] },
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
  strayCap: 3,
  strayHomes: [{ x: -10, z: 24, roam: 4 }, { x: 34, z: 34, roam: 4 }, { x: -10, z: -30, roam: 4 }],
};
Object.freeze(PLAN);
