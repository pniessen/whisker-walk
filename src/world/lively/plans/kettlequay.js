// LIVELY PLAN: KETTLE QUAY (a dusk harbour town of lanes, steps, a tea garden and terraces, about 8,000 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Plain labels only: no new spoken lines, no dialect (the six shopkeepers' lines stay as they are). Nothing here is a place of worship, a real name, a brand or a script.
// Small things are everyday quay things (crates, baskets, jars, rope, tea glasses, a ball of wool); the animals are gulls, pigeons, butterflies and mice, and none is ever chased or hurt.
// Stacks stand on open ground well clear of the rails, the ferry, the house blocks and the spawn.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'kettlequay',
  clusters: [
    { x: 0, z: 30.6, pieces: [['crate', 0, 0, { s: 0.8 }], ['rope', 0.7, 0.1], ['bucket', -0.6, 0.2, { s: 0.8 }]] },
    { x: 32, z: 31.2, yaw: 0.4, pieces: [['basket', 0, 0], ['net', 0.8, 0.1, { s: 0.8 }], ['float', -0.6, 0.3]] },
    { x: -30, z: 23.2, pieces: [['sack', 0, 0], ['jar', 0.6, 0.2], ['basket', -0.6, 0.2, { s: 0.8 }]] },
    { x: -23, z: 22.6, yaw: 0.8, pieces: [['crate', 0, 0, { s: 0.7 }], ['pot', 0.6, 0.1], ['jar', -0.5, 0.3, { s: 0.8 }]] },
    { x: -12.8, z: 15.5, yaw: 1.2, pieces: [['basket', 0, 0, { s: 0.8 }], ['jar', 0.5, 0.2], ['sack', -0.5, 0.3, { s: 0.8 }]] },
    { x: -35.6, z: 8, pieces: [['pot', 0, 0], ['broom', 0.6, 0.1], ['bucket', -0.5, 0.3, { s: 0.8 }]] },
    { x: 20, z: 4, yaw: -0.3, pieces: [['stool', 0, 0, { s: 0.8 }], ['jar', 0.6, 0.1], ['pot', -0.5, 0.3, { s: 0.8 }]] },
    { x: 40, z: 2, pieces: [['basket', 0, 0, { s: 0.8 }], ['pot', 0.6, 0.2], ['jar', -0.5, 0.2, { s: 0.8 }]] },
    { x: 21, z: 25.8, yaw: 0.5, pieces: [['crate', 0, 0, { s: 0.7 }], ['sack', 0.6, 0.1, { s: 0.8 }], ['bucket', -0.5, 0.3, { s: 0.8 }]] },
    { x: -24, z: -10, pieces: [['pot', 0, 0], ['basket', 0.6, 0.2, { s: 0.8 }], ['broom', -0.5, 0.3]] },
    { x: 0, z: -9, yaw: 0.6, pieces: [['crate', 0, 0, { s: 0.7 }], ['jar', 0.6, 0.1], ['rope', -0.5, 0.3]] },
    { x: 14, z: -22, pieces: [['bucket', 0, 0, { s: 0.8 }], ['pot', 0.6, 0.1], ['tool', -0.5, 0.3]] },
    { x: -20, z: -32, yaw: -0.4, pieces: [['sack', 0, 0, { s: 0.8 }], ['jar', 0.6, 0.2], ['basket', -0.6, 0.1, { s: 0.8 }]] },
  ],
  walls: [],
  stacks: [
    { id: 'quay-low', x: 2, z: 29, kind: 'low' },
    { id: 'quay-high', x: 3.6, z: 29, kind: 'high', label: 'the quay crates', vantage: true },
    { id: 'quay-bales', x: 38, z: 30, kind: 'bales' },
    { id: 'west-low', x: -42, z: 24, kind: 'low' },
    { id: 'west-high', x: -43.6, z: 24, kind: 'high', label: 'the west walk crates', vantage: true },
    { id: 'lane-barrel', x: -16, z: 29, kind: 'barrel' },
    { id: 'steps-low', x: -35.6, z: 13, kind: 'low' },
    { id: 'steps-high', x: -35.6, z: 14.6, kind: 'high', label: 'the steps crates', vantage: true },
    { id: 'garden-low', x: 18, z: 10, kind: 'low' },
    { id: 'garden-high', x: 19.6, z: 10, kind: 'high', label: 'the tea garden crates', vantage: true },
    { id: 'terrace-bales', x: -14, z: -8, kind: 'bales' },
    { id: 'terrace-barrel', x: 22, z: -12, kind: 'barrel' },
  ],
  finds: [
    { id: 'quay-glass', x: 0, z: 0, on: 'quay-high', label: 'a tulip tea glass' },
    { id: 'quay-ring', x: 0, z: 0, on: 'west-high', label: 'a bread ring' },
    { id: 'quay-wool', x: 0, z: 0, on: 'steps-high', label: 'a ball of wool' },
    { id: 'quay-key', x: 0, z: 0, on: 'garden-high', label: 'a small brass key' },
    { id: 'quay-feather', x: 10, z: 31, label: 'a grey feather' },
    { id: 'quay-shell', x: -34, z: 27.4, label: 'a pale shell' },
    { id: 'quay-olive', x: -8, z: 8, label: 'a jar of olives' },
    { id: 'quay-button', x: 24, z: 12, label: 'a blue button' },
    { id: 'quay-stone', x: -6, z: -10, label: 'a smooth stone' },
  ],
  scenics: [
    { id: 'quay-strait', x: 6, z: 31, label: 'the strait at dusk from the quay' },
    { id: 'quay-ferry', x: -30, z: 27.6, label: 'the ferry at its berth' },
    { id: 'quay-steps', x: -26, z: 10, label: 'the washing steps and their lines' },
    { id: 'quay-garden', x: 26, z: 8, label: 'the tea garden lamps' },
    { id: 'quay-roofs', x: 0, z: -10, label: 'the town roofs from the terrace' },
  ],
  animals: [
    { type: 'bird', x: 8, z: 32 }, { type: 'bird', x: 24, z: 32 }, { type: 'bird', x: -20, z: 27 }, { type: 'bird', x: 44, z: 30 }, { type: 'bird', x: 12, z: -10 },
    { type: 'butterfly', x: 28, z: 2 }, { type: 'butterfly', x: 40, z: 8 }, { type: 'butterfly', x: -30, z: 14 }, { type: 'butterfly', x: -22, z: -14 },
    { type: 'mouse', x: -12, z: 18 }, { type: 'mouse', x: -34, z: 8 }, { type: 'mouse', x: 18, z: -20 },
  ],
  moments: [
    { id: 'quay-crate-mouse', label: 'a mouse by the crates', x: -12.4, z: 12, from: { x: -11, z: 12 }, type: 'mouse' },
    { id: 'quay-rail-bird', label: 'a gull on the rail', x: 20, z: 33, from: { x: 20, z: 32 }, type: 'bird' },
    { id: 'quay-garden-butterfly', label: 'a butterfly by the tables', x: 28, z: 3, from: { x: 30, z: 3 }, type: 'butterfly' },
  ],
  tips: [
    { x: 0, z: 28.4, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -40, z: 28, piece: 'jar', prompt: 'Knock the jar' },
    { x: 22, z: 6, piece: 'basket', prompt: 'Push the basket' },
    { x: -4, z: -10, piece: 'crate', prompt: 'Nudge the crate' },
  ],
  boxes: [{ x: 30, z: 28 }, { x: -30, z: 8 }, { x: 18, z: -26 }],
  yarn: [{ x: 12, z: 31 }, { x: 34, z: 4 }],
  playthings: [ // things that answer (../playkinds.js)
    { id: 'quay-bell', kind: 'bell', x: 14, z: 30 },
    { id: 'quay-pulley', kind: 'pulley', x: -20, z: 24 },
    { id: 'quay-lamp', kind: 'lamp', x: -10, z: 4 },
    { id: 'quay-ball', kind: 'ball', x: 30, z: 14, roam: 3 },
    { id: 'quay-awning', kind: 'awning', x: 4, z: -4 },
    { id: 'quay-telescope', kind: 'telescope', x: 8, z: 28, looks: ['quay-strait', 'quay-roofs'] },
  ],
  strayCap: 3,
  strayHomes: [{ x: 8, z: 31, roam: 3 }, { x: -30, z: 12, roam: 3 }, { x: 28, z: 6, roam: 3 }],
};
Object.freeze(PLAN);
