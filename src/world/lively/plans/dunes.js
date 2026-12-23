// LIVELY PLAN: THE DUNE OASIS (about 8,000 m² of open sand). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is what a small caravan leaves lying about: jars, sacks, baskets, rope, crates, a lantern. No cliffs, no holes, nothing a camel stands on.
// Clear of the camp floor and its camels (dunesplan.js CAMP, TROUGH), the pool, the ruined gate, and the whole slide: the crest, the board, the fork sign,
// the three runs and the three dig mounds (dunesboardplan.js) keep the ground west of x -10 between z -27 and z 5 to themselves.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'dunes',
  noCast: true,
  clusters: [
    { x: 8, z: 31, pieces: [['crate', 0, 0, { s: 0.7 }], ['sack', 0.7, 0.1], ['basket', -0.7, 0], ['rope', 0.1, -0.7]] },
    { x: -8, z: 29, yaw: 0.6, pieces: [['jar', 0, 0], ['jar', 0.5, 0.2, { s: 0.8 }], ['pot', -0.5, 0.1]] },
    { x: 14, z: 30, pieces: [['bucket', 0, 0], ['basket', 0.6, 0.1], ['sack', -0.6, 0, { s: 0.85 }], ['tool', 0.1, -0.6]] },
    { x: 36, z: 30, yaw: 1.2, pieces: [['crate', 0, 0], ['crate', 0.6, 0.3, { s: 0.7 }], ['sack', -0.6, 0.1], ['rope', 0, -0.7]] },
    { x: 37, z: 4, pieces: [['jar', 0, 0], ['pot', 0.5, 0.1], ['basket', -0.6, 0], ['jar', 0.1, 0.6, { s: 0.7 }]] },
    { x: 12, z: 0, pieces: [['sack', 0, 0], ['sack', 0.6, 0.2, { s: 0.8 }], ['bucket', -0.6, 0], ['lantern', 0.2, -0.6]] },
    { x: -8, z: -10, pieces: [['basket', 0, 0], ['rope', 0.7, 0], ['jar', -0.6, 0.2]] },
    { x: 4, z: -16, pieces: [['crate', 0, 0, { s: 0.8 }], ['pot', 0.7, 0], ['stool', -0.7, 0.1]] },
    { x: 8, z: -30, yaw: 0.4, pieces: [['sack', 0, 0], ['basket', 0.6, 0.1], ['jar', -0.6, 0], ['plank', 0.1, 0.7]] },
    { x: -40, z: -34, pieces: [['crate', 0, 0], ['barrel', 0.8, 0.1, { s: 0.8 }], ['sack', -0.6, 0.2], ['rope', 0, -0.7]] },
    { x: 38, z: -6, pieces: [['pot', 0, 0], ['jar', 0.5, 0.1], ['basket', -0.5, 0.1], ['bucket', 0.1, 0.6]] },
    { x: -8, z: 9, pieces: [['jar', 0, 0], ['pot', 0.5, 0.1, { s: 0.8 }], ['broom', -0.6, 0]] },
    { x: 10, z: 22, pieces: [['bucket', 0, 0], ['rope', 0.6, 0.1], ['basket', -0.6, 0.1]] },
    { x: -10, z: 25, pieces: [['sack', 0, 0], ['crate', 0.6, 0.1, { s: 0.6 }], ['lantern', -0.5, 0.2]] },
  ],
  stacks: [
    { id: 'court-low', x: -6, z: 22, kind: 'low' },
    { id: 'court-high', x: -7.6, z: 22.8, kind: 'high', label: 'the caravan crates', vantage: true },
    { id: 'pool-low', x: 34, z: 7, kind: 'low' },
    { id: 'pool-high', x: 35.6, z: 7.9, kind: 'high' },
    { id: 'mid-low', x: -6, z: -14, kind: 'low' },
    { id: 'mid-high', x: -7.4, z: -15, kind: 'high' },
    { id: 'north-low', x: 10, z: -16, kind: 'low' },
    { id: 'north-barrel', x: 12.2, z: -17.6, kind: 'barrel' },
    { id: 'east-low', x: 36, z: -9, kind: 'low' },
    { id: 'east-high', x: 37.6, z: -9.9, kind: 'high', label: 'the far dune crates', vantage: true },
    { id: 'west-bales', x: -40, z: 28, kind: 'bales' },
    { id: 'south-barrel', x: 2, z: 8, kind: 'barrel' },
  ],
  finds: [
    { id: 'dunes-bell', x: 0, z: 0, on: 'court-high', label: 'a little brass bell' },
    { id: 'dunes-bead', x: 0, z: 0, on: 'east-high', label: 'a blue glass bead' },
    { id: 'dunes-sandal', x: -4, z: 14, label: 'a lost sandal' },
    { id: 'dunes-coin', x: 16, z: 33, label: 'a brass coin' },
    { id: 'dunes-shell', x: 30, z: 2, label: 'a shell, far from the sea' },
    { id: 'dunes-scarf', x: -20, z: 36, label: 'a red scarf' },
    { id: 'dunes-ribbon', x: 6, z: -24, label: 'a green ribbon' },
    { id: 'dunes-thimble', x: 0, z: 0, on: 'mid-high', label: 'a tiny silver thimble' },
  ],
  scenics: [
    { id: 'dunes-pool', x: 10, z: 17, label: 'the pool in the sun' },
    { id: 'dunes-crest', x: -34, z: -31, label: 'the great dune' },
    { id: 'dunes-gate', x: 22, z: -12, label: 'the old gate from afar' },
    { id: 'dunes-camp', x: -10, z: 13, label: 'the tents and their warm lamp' },
    { id: 'dunes-ripples', x: 14, z: -6, label: 'the wind ripples' },
  ],
  animals: [
    { type: 'bird', x: 12, z: 10 }, { type: 'bird', x: 22, z: 27 }, { type: 'bird', x: -2, z: -6 }, { type: 'bird', x: 28, z: -6 },
    { type: 'mouse', x: 4, z: 2 }, { type: 'mouse', x: -14, z: 32 }, { type: 'mouse', x: 20, z: -8 }, { type: 'mouse', x: 40, z: 22 },
    { type: 'butterfly', x: 13, z: 14 }, { type: 'butterfly', x: 26, z: 8 }, { type: 'butterfly', x: -4, z: 26 },
    { type: 'rabbit', x: 4, z: -22 }, { type: 'rabbit', x: -26, z: 36 }, { type: 'rabbit', x: 42, z: -26 },
  ],
  moments: [
    { id: 'dunes-mouse-run', label: 'a mouse across the sand', x: 6, z: 4, from: { x: 1, z: 4 }, type: 'mouse' },
    { id: 'dunes-hare-hop', label: 'a hare from the dune', x: 6, z: -20, from: { x: 2, z: -25 }, type: 'rabbit' },
    { id: 'dunes-bird-bath', label: 'a bird at the pool', x: 10, z: 13, from: { x: 8, z: 8 }, type: 'bird' },
  ],
  tips: [
    { x: 6.5, z: 29, piece: 'jar', prompt: 'Knock the jar' },
    { x: 36, z: 2.5, piece: 'pot', prompt: 'Tip the pot' },
    { x: 2.5, z: -17.5, piece: 'basket', prompt: 'Push the basket' },
    { x: -10, z: 11, piece: 'bucket', prompt: 'Tip the bucket' },
  ],
  boxes: [{ x: 14, z: 27 }, { x: 40, z: -2 }, { x: -2, z: -2 }],
  yarn: [{ x: 18, z: 33 }, { x: 8, z: -8 }],
  strayCap: 3,
  strayHomes: [{ x: 8, z: 26, roam: 3 }, { x: 30, z: 2, roam: 3 }, { x: 2, z: -12, roam: 3 }],
};
Object.freeze(PLAN);
