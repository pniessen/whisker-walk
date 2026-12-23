// LIVELY PLAN: KETTLE QUAY (a dusk harbour town of lanes, steps, a tea garden and terraces, about 8,000 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Plain labels only: no new spoken lines, no dialect (the six shopkeepers' lines stay as they are). Nothing here is a place of worship, a real name, a brand or a script.
// Small things are everyday quay things (crates, baskets, jars, rope, tea glasses, a ball of wool); the animals are gulls, pigeons, butterflies and mice, and none is ever chased or hurt.
// Stacks stand on open ground well clear of the rails, the ferry, the house blocks and the spawn.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'kettlequay',
  family: 'harbour',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -13.52, z: 15.36, yaw: 1.29, pieces: [['crate', -0.3, -0.05, { s: 0.97, yaw: -0.55 }], ['bollard', 0.55, 0.05, { s: 0.83, yaw: -0.69 }], ['sack', -0.9, 0.45, { s: 0.94, yaw: 0.32 }], ['rope', 0.2, 0.75, { s: 0.83, yaw: -0.17 }]] },
    { x: -36.26, z: 6.26, yaw: 1.45, pieces: [['barrel', -0.3, -0.05, { s: 0.98, yaw: -0.15 }], ['net', 0.55, 0.05, { s: 0.76, yaw: 0.36 }], ['sack', -0.9, 0.45, { s: 0.77, yaw: 0.1 }], ['stone', 0.2, 0.75, { s: 0.84, yaw: 0.32 }]] },
    { x: 20.63, z: 23.74, yaw: 0.08, pieces: [['crate', -0.3, -0.05, { s: 1, yaw: 0.62 }], ['net', 0.55, 0.05, { s: 0.79, yaw: -0.7 }], ['sack', -0.9, 0.45, { s: 0.79, yaw: -0.36 }], ['rope', 0.2, 0.75, { s: 0.95, yaw: 0.51 }]] },
    { x: 3.26, z: -8.87, yaw: -1.47, pieces: [['crate', -0.3, -0.05, { s: 1.01, yaw: -0.26 }], ['net', 0.55, 0.05, { s: 0.92, yaw: 0.27 }], ['sack', -0.9, 0.45, { s: 0.86, yaw: 0.18 }], ['float', 0.2, 0.75, { s: 0.73, yaw: 0.02 }], ['stone', 0.9, 0.6, { s: 0.92, yaw: 0.31 }], ['stone', -0.3, 1, { s: 0.95, yaw: 0.01 }], ['tool', 0.6, -0.35, { yaw: -0.36 }]] },
    { x: 36.63, z: 1.1, yaw: 1.89, pieces: [['barrel', -0.3, -0.05, { s: 1.1, yaw: -0.06 }], ['bollard', 0.55, 0.05, { s: 0.85, yaw: -0.08 }], ['net', -0.9, 0.45, { s: 0.75, yaw: -0.22 }], ['float', 0.2, 0.75, { s: 0.9, yaw: -0.01 }]] },
    { x: 36.64, z: 29.85, yaw: -1.68, pieces: [['crate', -0.3, -0.05, { s: 1.03, yaw: -0.06 }], ['bollard', 0.55, 0.05, { s: 0.92, yaw: 0.23 }], ['net', -0.9, 0.45, { s: 0.84, yaw: 0.76 }], ['stone', 0.2, 0.75, { s: 0.91, yaw: 0.41 }], ['float', 0.9, 0.6, { s: 0.94, yaw: -0.35 }], ['rope', -0.3, 1, { s: 0.98, yaw: 0.57 }]] },
    { x: 19.76, z: -0.98, yaw: -0.01, pieces: [['barrel', -0.3, -0.05, { s: 0.98, yaw: 0.78 }], ['net', 0.55, 0.05, { s: 0.87, yaw: -0.76 }], ['sack', -0.9, 0.45, { s: 0.78, yaw: -0.61 }], ['stone', 0.2, 0.75, { s: 0.91, yaw: -0.59 }]] },
    { x: 25.36, z: 29.23, yaw: -0.56, pieces: [['crate', -0.3, -0.05, { s: 0.92, yaw: 0.37 }], ['bollard', 0.55, 0.05, { s: 0.86, yaw: -0.31 }], ['net', -0.9, 0.45, { s: 0.81, yaw: 0.78 }], ['float', 0.2, 0.75, { s: 0.89, yaw: -0.63 }], ['rope', 0.9, 0.6, { s: 0.94, yaw: 0.79 }], ['stone', -0.3, 1, { s: 0.72, yaw: 0.78 }]] },
    { x: -27.57, z: 28.94, yaw: 2.58, pieces: [['barrel', -0.3, -0.05, { s: 1.04, yaw: 0.7 }], ['sack', 0.55, 0.05, { s: 0.88, yaw: 0.33 }], ['bollard', -0.9, 0.45, { s: 0.82, yaw: 0 }], ['float', 0.2, 0.75, { s: 0.73, yaw: 0.28 }]] },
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
