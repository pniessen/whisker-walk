// LIVELY PLAN: BONEBROOK VALLEY (a 68 x 64 m warm valley of cliffs, a shallow brook, tree ferns and a dig). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is the dig's own small stuff: fragment crates, sieves, brushes, rope, planks, a camp bell, a lamp, a telescope on the rock. No people, and no new bones: the
// great ribs, the skeleton and the frame are the valley's own (bonebrookplan.js). Clear of the tree ferns, the tent, the frame, the ribs, the nest, the lookout, the brook,
// the herd's meadows and Digby, and of the footprint trail and the dig's story spots (src/placestory/bonebrook/spots.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'bonebrook',
  clusters: [
    { x: -4, z: 22, pieces: [['crate', 0, 0, { s: 0.8 }], ['sack', 0.8, 0.1], ['basket', -0.7, 0.2]] },
    { x: 5, z: 22.5, yaw: 0.4, pieces: [['bucket', 0, 0], ['tool', 0.9, 0.2], ['plank', -0.8, 0.1]] },
    { x: -10, z: 14, pieces: [['logs', 0, 0], ['tool', 0.9, 0.2], ['bucket', -0.8, 0]] },
    { x: 11, z: 14, yaw: -0.3, pieces: [['crate', 0, 0], ['ladder', 0.9, 0.1], ['sack', -0.7, 0.3]] },
    { x: -12, z: 2, pieces: [['crate', 0, 0], ['sack', 0.8, 0.2], ['jar', -0.6, 0.2], ['tool', 0.2, 0.9]] },
    { x: 6, z: 0, pieces: [['basket', 0, 0], ['rope', 0.8, 0.2], ['bucket', -0.8, 0.1]] },
    { x: -5, z: -15, yaw: 0.3, pieces: [['plank', 0, 0], ['crate', 0.9, 0.1], ['lantern', -0.7, 0.2]] },
    { x: -22, z: -7, pieces: [['logs', 0, 0], ['tool', 0.9, 0.2], ['bucket', -0.8, 0]] },
    { x: -6, z: -22, pieces: [['crate', 0, 0, { s: 0.8 }], ['jar', 0.7, 0.2], ['lantern', -0.7, 0.1], ['plank', 0, 0.9]] },
    { x: 27, z: -6, pieces: [['barrel', 0, 0], ['sack', 0.9, 0.2], ['rope', -0.7, 0.4]] },
    { x: 27, z: 10, yaw: 0.2, pieces: [['basket', 0, 0], ['pot', 0.8, 0.2], ['sack', -0.8, 0.2], ['bale', 0.2, 0.9]] },
    { x: -27, z: 2, pieces: [['bale', 0, 0], ['crate', 0.9, 0.2], ['tool', -0.8, 0.3]] },
  ],
  stacks: [
    { id: 'bb-bales', x: -4, z: 26.5, kind: 'bales' },
    { id: 'bb-logs', x: 12, z: 18.5, kind: 'logs' },
    { id: 'bb-barrel', x: -12, z: 12.5, kind: 'barrel' },
    { id: 'bb-low', x: -22, z: 3.5, kind: 'low', family: 'dig' },
    { id: 'bb-high', x: -23.4, z: 4.3, kind: 'high', family: 'dig', label: 'the fragment crates', vantage: true },
    { id: 'bb-bales2', x: 4, z: 1, kind: 'bales' },
    { id: 'bb-low2', x: 23, z: 1.5, kind: 'low', family: 'dig' },
    { id: 'bb-high2', x: 24.4, z: 2.3, kind: 'high', family: 'dig', label: 'the tent crates', vantage: true },
    { id: 'bb-logs2', x: -8, z: -17, kind: 'logs' },
    { id: 'bb-barrel2', x: -3, z: -24, kind: 'barrel' },
    { id: 'bb-bales3', x: -27.5, z: -2, kind: 'bales' },
  ],
  finds: [
    { id: 'bb-tooth', x: 0, z: 0, on: 'bb-high', label: 'a sharp fossil tooth' },
    { id: 'bb-trowel', x: 0, z: 0, on: 'bb-high2', label: 'a brass trowel' },
    { id: 'bb-pebble', x: -3, z: 16, label: 'a smooth river pebble' },
    { id: 'bb-shell', x: 15, z: -9, label: 'a spiral shell' },
    { id: 'bb-feather', x: -18, z: -9, label: 'a long blue feather' },
    { id: 'bb-whistle', x: 10, z: -25.5, label: 'a tin whistle' },
    { id: 'bb-amber', x: -26, z: -20, label: 'a lump of amber' },
    { id: 'bb-fern', x: 20, z: 17, label: 'a curled fern leaf' },
  ],
  scenics: [
    { id: 'bb-trail', x: 0, z: 21, label: 'the lakeside trail' },
    { id: 'bb-stones', x: 0, z: 12, label: 'the stepping stones' },
    { id: 'bb-ribs', x: 10, z: -12, label: 'the great ribs' },
    { id: 'bb-skeleton', x: -17, z: -23, label: 'the old skeleton' },
    { id: 'bb-cliff', x: -8, z: -24, label: 'the dig cliff' },
  ],
  animals: [
    { type: 'frog', x: -6, z: 12 }, { type: 'frog', x: 8, z: 12.5 },
    { type: 'mouse', x: -9, z: 1 }, { type: 'mouse', x: 14, z: -12 }, { type: 'mouse', x: -2, z: -20 },
    { type: 'bird', x: -20, z: 12 }, { type: 'bird', x: 22, z: 22 }, { type: 'bird', x: 2, z: -14 },
    { type: 'butterfly', x: -10, z: 20 }, { type: 'butterfly', x: 14, z: 20 },
    { type: 'rabbit', x: 24, z: -12 }, { type: 'rabbit', x: -26, z: 14 },
  ],
  moments: [
    { id: 'bb-brook-frog', label: 'a frog by the brook', x: -8, z: 12.5, from: { x: -8, z: 15.5 }, type: 'frog' },
    { id: 'bb-fern-rabbit', label: 'a rabbit in the ferns', x: 14, z: -8, from: { x: 11, z: -6 }, type: 'rabbit' },
  ],
  tips: [
    { x: -6, z: 16, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 7, z: 5, piece: 'basket', prompt: 'Push the basket' },
    { x: -12, z: -6, piece: 'bucket', prompt: 'Tip the pail' },
  ],
  boxes: [{ x: -3, z: -17 }, { x: 10, z: 26 }],
  yarn: [{ x: 4, z: 16 }, { x: -14, z: -14 }],
  playthings: [ // a camp bell near the start, a stone ball, a sand pile, a pulley, a lamp, a telescope by the lookout, chimes and a cairn
    { id: 'bb-bell', kind: 'bell', x: 4, z: 19, yaw: Math.PI / 2 },
    { id: 'bb-ball', kind: 'ball', x: -6, z: 18, roam: 2, c: 0xd8c8a0 },
    { id: 'bb-sand', kind: 'pile', x: 0, z: -11, c: 0xd8b880 },
    { id: 'bb-pulley', kind: 'pulley', x: -18, z: -17 },
    { id: 'bb-lamp', kind: 'lamp', x: 29, z: -8.5 },
    { id: 'bb-telescope', kind: 'telescope', x: 21, z: -14 },
    { id: 'bb-chimes', kind: 'chimes', x: -29, z: 16 },
    { id: 'bb-cairn', kind: 'stones', x: 11, z: 2 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -10, z: 25, roam: 4 }, { x: 12, z: 26, roam: 4 }, { x: -24, z: -8, roam: 4 }, { x: 14, z: -8, roam: 4 }],
};
Object.freeze(PLAN);
