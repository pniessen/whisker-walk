// LIVELY PLAN: BONEBROOK VALLEY (a 68 x 64 m warm valley of cliffs, a shallow brook, tree ferns and a dig). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is the dig's own small stuff: fragment crates, sieves, brushes, rope, planks, a camp bell, a lamp, a telescope on the rock. No people, and no new bones: the
// great ribs, the skeleton and the frame are the valley's own (bonebrookplan.js). Clear of the tree ferns, the tent, the frame, the ribs, the nest, the lookout, the brook,
// the herd's meadows and Digby, and of the footprint trail and the dig's story spots (src/placestory/bonebrook/spots.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'bonebrook',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 24.2, z: -4.96, yaw: 2.08, family: 'dig', pieces: [['crate', -0.3, -0.05, { s: 0.93, yaw: 0.08 }], ['sack', 0.55, 0.05, { s: 0.78, yaw: -0.05 }], ['bucket', -0.9, 0.45, { s: 0.93, yaw: -0.05 }], ['lantern', 0.2, 0.75, { s: 0.92, yaw: 0.57 }], ['jar', 0.9, 0.6, { s: 0.71, yaw: 0.73 }], ['stone', -0.3, 1, { s: 0.74, yaw: -0.66 }]] },
    { x: 5.12, z: 0.21, yaw: 2.18, pieces: [['logs', -0.3, -0.05, { s: 1.1, yaw: -0.06 }], ['snag', 0.55, 0.05, { s: 0.9, yaw: -0.35 }], ['stump', -0.9, 0.45, { s: 0.87, yaw: 0.55 }], ['fern', 0.2, 0.75, { s: 0.96, yaw: -0.19 }], ['branch', 0.9, 0.6, { s: 0.96, yaw: -0.6 }], ['cones', -0.3, 1, { s: 0.96, yaw: -0.32 }]] },
    { x: -3.83, z: -23.2, yaw: -0.81, pieces: [['boulder', -0.3, -0.05, { s: 0.93, yaw: 0.36 }], ['snag', 0.55, 0.05, { s: 0.79, yaw: 0.48 }], ['mossrock', -0.9, 0.45, { s: 0.92, yaw: 0.36 }], ['stone', 0.2, 0.75, { s: 0.83, yaw: 0.41 }], ['cones', 0.9, 0.6, { s: 0.76, yaw: -0.57 }], ['mushrooms', -0.3, 1, { s: 0.86, yaw: -0.57 }], ['stick', 0.6, -0.35, { yaw: -0.78 }]] },
    { x: -11.16, z: 13.29, yaw: 0.82, pieces: [['boulder', -0.3, -0.05, { s: 0.91, yaw: 0.71 }], ['snag', 0.55, 0.05, { s: 0.93, yaw: 0.27 }], ['mossrock', -0.9, 0.45, { s: 0.79, yaw: -0.32 }], ['cones', 0.2, 0.75, { s: 0.79, yaw: -0.54 }], ['branch', 0.9, 0.6, { s: 0.81, yaw: 0.09 }], ['fern', -0.3, 1, { s: 0.9, yaw: 0.48 }], ['stick', 0.6, -0.35, { yaw: -0.49 }]] },
    { x: -27.23, z: -0.66, yaw: 0.2, pieces: [['logs', -0.3, -0.05, { s: 0.95, yaw: 0.74 }], ['mossrock', 0.55, 0.05, { s: 0.87, yaw: -0.24 }], ['stump', -0.9, 0.45, { s: 0.89, yaw: 0.25 }], ['branch', 0.2, 0.75, { s: 0.92, yaw: -0.68 }], ['fern', 0.9, 0.6, { s: 0.92, yaw: 0.49 }], ['stone', -0.3, 1, { s: 0.92, yaw: -0.74 }], ['stick', 0.6, -0.35, { yaw: 0.72 }]] },
    { x: -6.9, z: -16.3, yaw: 1, pieces: [['logs', -0.3, -0.05, { s: 0.92, yaw: 0.57 }], ['snag', 0.55, 0.05, { s: 0.76, yaw: 0.18 }], ['mossrock', -0.9, 0.45, { s: 0.83, yaw: -0.01 }], ['mushrooms', 0.2, 0.75, { s: 0.94, yaw: -0.51 }], ['cones', 0.9, 0.6, { s: 0.97, yaw: -0.24 }]] },
    { x: 8.82, z: 15.06, yaw: 1.98, pieces: [['boulder', -0.3, -0.05, { s: 0.97, yaw: 0.36 }], ['snag', 0.55, 0.05, { s: 0.81, yaw: -0.67 }], ['stump', -0.9, 0.45, { s: 0.78, yaw: 0.27 }], ['stone', 0.2, 0.75, { s: 0.83, yaw: -0.48 }], ['fern', 0.9, 0.6, { s: 0.98, yaw: -0.19 }], ['branch', -0.3, 1, { s: 0.77, yaw: 0.65 }], ['stick', 0.6, -0.35, { yaw: -0.04 }]] },
    { x: 29.46, z: 10.2, yaw: -1.33, pieces: [['logs', -0.3, -0.05, { s: 1.08, yaw: 0.62 }], ['snag', 0.55, 0.05, { s: 0.95, yaw: 0.7 }], ['mossrock', -0.9, 0.45, { s: 0.82, yaw: 0.39 }], ['branch', 0.2, 0.75, { s: 0.9, yaw: -0.79 }], ['stone', 0.9, 0.6, { s: 0.94, yaw: -0.15 }], ['fern', -0.3, 1, { s: 0.85, yaw: 0.23 }], ['stick', 0.6, -0.35, { yaw: -0.14 }]] },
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
