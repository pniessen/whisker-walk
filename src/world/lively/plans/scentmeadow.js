// LIVELY PLAN: SCENT MEADOW (a walled summer meadow, about 5,600 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Lavender rows, a herb patch, bees, a picnic and a mouse's haycock: the small things are a farmer's leavings (jars, baskets, sacks, bales) and the meadow's own (tufts, flowers,
// stumps, pebbles). Clear of the oak, the hawthorn, the log, the haycocks, the rug and basket, the gate and the hedge.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'scentmeadow',
  clusters: [
    { x: -14, z: 12, pieces: [['basket', 0, 0], ['flower', 0.7, 0.2], ['flower', -0.6, 0.3, { c: 0x8a6ad0 }], ['tuft', 0.2, -0.7]] },
    { x: 12, z: 12, yaw: 0.4, pieces: [['jar', 0, 0], ['jar', 0.5, 0.2, { c: 0xd8a23a }], ['pot', -0.7, 0], ['tuft', 0.1, 0.8]] },
    { x: -22, z: -4, pieces: [['stump', 0, 0], ['branch', 0.8, 0.3], ['tuft', -0.6, 0.4], ['pebbles', 0.3, -0.7]] },
    { x: 20, z: -12, yaw: -0.3, pieces: [['sack', 0, 0], ['sack', 0.7, 0.1, { s: 0.8 }], ['tool', -0.8, 0.2]] },
    { x: -8, z: -14, pieces: [['bucket', 0, 0], ['flower', 0.7, 0], ['flower', 0.9, 0.5, { c: 0xf0e060 }], ['rock', -0.8, 0.3]] },
    { x: 6, z: -22, pieces: [['stool', 0, 0], ['basket', 0.8, 0.1], ['jar', -0.6, 0.3], ['tuft', 0.3, -0.7]] },
    { x: -26, z: 18, yaw: 0.5, pieces: [['rope', 0, 0], ['rock', 0.8, 0.1], ['tuft', -0.7, 0.2], ['pebbles', 0.2, 0.8]] },
    { x: 26, z: 26, pieces: [['bale', 0, 0], ['tool', 0.9, 0.2], ['tuft', -0.8, 0], ['flower', 0.2, 0.8]] },
    { x: 0, z: 6, pieces: [['pebbles', 0, 0], ['flower', 0.6, 0.2, { c: 0x8a6ad0 }], ['flower', -0.5, 0.3], ['tuft', 0.1, -0.6]] },
    { x: -4, z: 22, yaw: -0.2, pieces: [['broom', 0, 0], ['bucket', 0.8, 0.1], ['tuft', -0.7, 0.3]] },
  ],
  stacks: [
    { id: 'm-bales', x: -20, z: -10, kind: 'bales' },
    { id: 'm-logs', x: 14, z: -6, kind: 'logs' },
    { id: 'm-a-low', x: -14, z: 18, kind: 'low' },
    { id: 'm-a-high', x: -15.6, z: 18.8, kind: 'high', label: 'the seed boxes', vantage: true },
    { id: 'm-b-low', x: 14, z: 22, kind: 'low' },
    { id: 'm-b-high', x: 15.6, z: 22.8, kind: 'high', label: 'the apple crates', vantage: true },
    { id: 'm-barrel', x: -24, z: 6, kind: 'barrel' },
    { id: 'm-hay', x: 8, z: -24, kind: 'bales', label: 'the hay bales', vantage: true },
    { id: 'm-logs2', x: -12, z: -28, kind: 'logs' },
    { id: 'm-bales2', x: 22, z: 4, kind: 'bales' },
  ],
  finds: [
    { id: 'meadow-seed', x: 0, z: 0, on: 'm-a-high', label: 'a packet of seeds' },
    { id: 'meadow-apple', x: 0, z: 0, on: 'm-b-high', label: 'a red apple' },
    { id: 'meadow-feather', x: -26, z: 14, label: 'a blue feather' },
    { id: 'meadow-acorn', x: 6, z: -14, label: 'a tiny acorn' },
    { id: 'meadow-lid', x: -6, z: -22, label: 'a honey jar lid' },
    { id: 'meadow-button', x: 18, z: -12, label: 'a silver button' },
    { id: 'meadow-snail', x: 10, z: 12, label: 'a snail shell' },
    { id: 'meadow-spoon', x: -8, z: 10, label: 'a wooden spoon' },
  ],
  scenics: [
    { id: 'meadow-lavender', x: -14, z: 8, label: 'the lavender rows' },
    { id: 'meadow-herbs', x: 12, z: 8, label: 'the herb patch' },
    { id: 'meadow-oak', x: 18, z: -14, label: 'the old oak' },
    { id: 'meadow-hawthorn', x: -24, z: -16, label: 'the hawthorn' },
    { id: 'meadow-bees', x: 0, z: -18, label: 'the bee meadow' },
  ],
  animals: [
    { type: 'rabbit', x: -10, z: -14 }, { type: 'rabbit', x: 20, z: 10 }, { type: 'rabbit', x: 0, z: -26 },
    { type: 'bird', x: -6, z: 16 }, { type: 'bird', x: 14, z: -20 }, { type: 'bird', x: -20, z: 22 },
    { type: 'butterfly', x: -16, z: 12 }, { type: 'butterfly', x: 8, z: 6 }, { type: 'butterfly', x: -4, z: -8 },
    { type: 'squirrel', x: 20, z: -8 }, { type: 'squirrel', x: -22, z: -8 },
    { type: 'squirrel', x: 24, z: 24 },
  ],
  moments: [
    { id: 'meadow-west-rabbit', label: 'a rabbit in the clover', x: -14, z: -18, from: { x: -17, z: -16 }, type: 'rabbit' },
    { id: 'meadow-east-rabbit', label: 'a rabbit by the hay', x: 24, z: 22, from: { x: 22, z: 24 }, type: 'rabbit' },
  ],
  tips: [
    { x: -10, z: 4, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 10, z: -8, piece: 'basket', prompt: 'Push the basket' },
    { x: -20, z: -20, piece: 'jar', prompt: 'Roll the jar' },
  ],
  boxes: [{ x: -8, z: -6 }, { x: 12, z: -16 }],
  yarn: [{ x: -4, z: 14 }, { x: 6, z: 20 }],
  playthings: [ // things that answer (../playkinds.js), scattered so something answers within a short walk; one within sight of the start
    { id: 'scen-ball-1', kind: 'ball', x: -9, z: 21.5, roam: 2.5 },
    { id: 'scen-pile-2', kind: 'pile', x: -4, z: 3.5 },
    { id: 'scen-branch-3', kind: 'branch', x: 22.5, z: -5.5 },
    { id: 'scen-kite-4', kind: 'kite', x: -32.5, z: 17.5 },
    { id: 'scen-windmill-5', kind: 'windmill', x: -30, z: -3 },
    { id: 'scen-chimes-6', kind: 'chimes', x: -3.5, z: -27.5 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -22, z: 24, roam: 4 }, { x: 20, z: -4, roam: 4 }, { x: -8, z: -24, roam: 4 }, { x: 26, z: 8, roam: 4 }],
};
Object.freeze(PLAN);
