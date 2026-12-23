// LIVELY PLAN: LAVENDER VALLEY (a summer hill farm, about 9,000 m² over three terraces). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is farm things on the open grass of each terrace, away from the stone risers (z 15 and -12), the dry stream (x about 0), the farmhouse, the barn and the
// hive's hedge. Nothing can hurt the cat: no water, no sting, no drop. The animals are the ones the world already draws (butterflies, birds, a mouse, a rabbit).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'lavender',
  clusters: [
    { x: 38, z: 34, yaw: 0.5, pieces: [['basket', 0, 0], ['crate', 0.8, 0.2, { s: 0.7 }], ['bucket', -0.7, 0.1, { s: 0.8 }]] },
    { x: 14, z: 38, pieces: [['sack', 0, 0], ['basket', 0.7, 0.1], ['sack', -0.6, 0.3, { s: 0.8 }], ['tool', 0.1, -0.6]] },
    { x: -10, z: 38, yaw: -0.4, pieces: [['crate', 0, 0, { s: 0.8 }], ['jar', 0.7, 0.2], ['jar', 0.4, -0.5, { s: 0.7 }]] },
    { x: -24, z: 30, pieces: [['bucket', 0, 0], ['basket', 0.8, 0], ['broom', -0.6, 0.3]] },
    { x: 24, z: 24, yaw: 1.2, pieces: [['wheel', 0, 0], ['sack', 0.9, 0.2], ['basket', -0.7, 0.4, { s: 0.8 }]] },
    { x: -18, z: 6, pieces: [['basket', 0, 0], ['basket', 0.6, 0.2, { s: 0.8 }], ['bucket', -0.7, 0], ['rope', 0.2, -0.6]] },
    { x: 18, z: 6, yaw: 0.3, pieces: [['crate', 0, 0], ['jar', 0.7, 0.1], ['sack', -0.7, 0.2, { s: 0.8 }]] },
    { x: 40, z: 10, pieces: [['stool', 0, 0], ['basket', 0.7, 0.2], ['bucket', -0.6, 0.1, { s: 0.7 }]] },
    { x: -6, z: -32, yaw: -0.8, pieces: [['sack', 0, 0], ['sack', 0.6, 0.4, { s: 0.8 }], ['tool', -0.7, 0.1], ['basket', 0.2, -0.7]] },
    { x: 12, z: -28, pieces: [['barrel', 0, 0, { s: 0.7 }], ['crate', 0.8, 0.1, { s: 0.7 }], ['rope', -0.6, 0.4]] },
    { x: 36, z: -30, yaw: 0.6, pieces: [['basket', 0, 0], ['jar', 0.6, 0.2], ['broom', -0.6, 0.1]] },
    { x: -20, z: -36, pieces: [['bucket', 0, 0], ['crate', 0.7, 0.1, { s: 0.8 }], ['sack', -0.7, 0.2, { s: 0.8 }]] },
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
