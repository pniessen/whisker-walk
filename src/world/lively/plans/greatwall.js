// LIVELY PLAN: THE GREAT WALL (the south shoulder under the wall, the garden court, the deck above and the tower stairs). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Rulings kept (the design doc): a made-up place, no real names, no readable words, no flag, nothing sacred, no leaps and no falls (every stack is a low hop on the shoulder, none on the deck's edge).
// Everything is the watch's daily things: baskets, buckets, lamps and rope. Clear of the Gate, the tower stairs, the court's pond, bench and plum, the pines and the spawn.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'greatwall',
  lean: true,
  clusters: [
    { x: -44, z: 8, pieces: [['basket', 0, 0], ['jar', 0.5, 0.1, { s: 0.8 }], ['broom', -0.5, 0]] },
    { x: -34, z: 13, pieces: [['crate', 0, 0, { s: 0.7 }], ['sack', 0.6, 0], ['bucket', -0.6, 0.1]] },
    { x: -14, z: 8, pieces: [['pot', 0, 0], ['basket', 0.5, 0.1], ['rope', -0.5, 0]] },
    { x: -4, z: 14, pieces: [['bucket', 0, 0], ['lantern', 0.6, 0.2], ['jar', -0.6, 0, { s: 0.8 }]] },
    { x: 2, z: 6, pieces: [['crate', 0, 0, { s: 0.7 }], ['rope', 0.5, 0], ['stool', -0.5, 0.1]] },
    { x: 30, z: 8, pieces: [['sack', 0, 0], ['broom', 0.6, 0], ['pot', -0.6, 0.1, { s: 0.8 }]] },
    { x: 40, z: 18, pieces: [['basket', 0, 0], ['bucket', 0.5, 0.1], ['jar', -0.5, 0]] },
    { x: 48, z: 8, pieces: [['crate', 0, 0, { s: 0.7 }], ['lantern', 0.5, 0], ['sack', -0.5, 0.1]] },
    { x: -30, z: -4, pieces: [['bucket', 0, 0], ['rope', 0.6, 0.1], ['lantern', -0.6, 0]] },
    { x: -2, z: -4, pieces: [['basket', 0, 0], ['jar', 0.5, 0], ['stool', -0.5, 0.1]] },
    { x: 20, z: -4, pieces: [['crate', 0, 0, { s: 0.7 }], ['broom', 0.6, 0], ['pot', -0.6, 0.1]] },
    { x: 46, z: -4, pieces: [['sack', 0, 0], ['bucket', 0.5, 0.1], ['rope', -0.5, 0]] },
  ],
  walls: [
    { x0: -40, z0: -1.5, x1: -28, z1: -1.5, nx: 0, nz: 1, y0: 2.8, y1: 4.6, every: 2 },
    { x0: 0, z0: -1.5, x1: 14, z1: -1.5, nx: 0, nz: 1, y0: 7.2, y1: 8.8, every: 2 },
    { x0: 38, z0: -1.5, x1: 50, z1: -1.5, nx: 0, nz: 1, y0: 11, y1: 12.6, every: 2 },
  ],
  playthings: [ // things that answer (../playkinds.js): a lid by the start, bells on the shoulder, a drum, stones, a lamp and chimes toward the east
    { id: 'gw-lid', kind: 'lid', x: -45, z: 19, c: 0xb8643a },
    { id: 'gw-bells', kind: 'bells', x: -26, z: 16, yaw: Math.PI / 2 },
    { id: 'gw-drum', kind: 'drum', x: -8, z: 12, c: 0x8a4a2a },
    { id: 'gw-stones', kind: 'stones', x: 16, z: 14 },
    { id: 'gw-lamp', kind: 'lamp', x: 36, z: 13, c: 0x6a4a20 },
    { id: 'gw-pump', kind: 'pump', x: 18, z: 20, c: 0x2f6a78 },
  ],
  stacks: [
    { id: 'gw-w-low', x: -40, z: 19, kind: 'low' },
    { id: 'gw-barrel-1', x: -30, z: 6, kind: 'barrel' },
    { id: 'gw-barrel-2', x: 0, z: 18, kind: 'barrel' },
    { id: 'gw-barrel-3', x: 28, z: 20, kind: 'barrel' },
    { id: 'gw-barrel-4', x: 38, z: 8, kind: 'barrel' },
    { id: 'gw-w-high', x: -41.2, z: 20.2, kind: 'high', label: 'the gate crates', vantage: true },
    { id: 'gw-m-low', x: -12, z: 19, kind: 'low' },
    { id: 'gw-m-high', x: -13.2, z: 20.2, kind: 'high', label: 'the watch crates', vantage: true },
    { id: 'gw-e-low', x: 46, z: 21, kind: 'low' },
    { id: 'gw-e-high', x: 47.2, z: 22.2, kind: 'high', label: 'the east crates', vantage: true },
  ],
  finds: [
    { id: 'gw-bead', x: 0, z: 0, on: 'gw-w-high', label: 'a blue bead' },
    { id: 'gw-marble', x: 0, z: 0, on: 'gw-m-high', label: 'a glass marble' },
    { id: 'gw-reel', x: 0, z: 0, on: 'gw-e-high', label: 'a reel of thread' },
    { id: 'gw-cork', x: -44, z: 12, label: 'a cork' },
    { id: 'gw-spoon', x: -22, z: 16, label: 'a wooden spoon' },
    { id: 'gw-ribbon', x: 8, z: 12, label: 'a red ribbon' },
    { id: 'gw-button', x: 30, z: 14, label: 'a shiny button' },
    { id: 'gw-shell', x: 50, z: 12, label: 'a little shell' },
    { id: 'gw-clip', x: -10, z: -4, label: 'a bright hair clip' },
    { id: 'gw-kite', x: 26, z: -4, label: 'a paper kite' },
  ],
  scenics: [
    { id: 'gw-ridge', x: 0, z: -4, label: 'the misty ridge' },
    { id: 'gw-court', x: 18, z: 13.6, label: 'the garden court' },
    { id: 'gw-towers', x: 40, z: -4, label: 'the far towers' },
    { id: 'gw-gate', x: -46, z: 10, label: 'the gate' },
    { id: 'gw-pines', x: -28, z: 20, label: 'the pines' },
  ],
  animals: [
    { type: 'bird', x: -44, z: 14 }, { type: 'bird', x: -26, z: 10 }, { type: 'bird', x: -6, z: 12 }, { type: 'bird', x: 14, z: 20 },
    { type: 'bird', x: 36, z: 12 }, { type: 'bird', x: -20, z: -4 }, { type: 'bird', x: 12, z: -4 },
    { type: 'mouse', x: -36, z: 16 }, { type: 'mouse', x: -2, z: 10 }, { type: 'mouse', x: 24, z: 18 }, { type: 'mouse', x: 46, z: 20 },
    { type: 'butterfly', x: -32, z: 8 }, { type: 'butterfly', x: 4, z: 20 }, { type: 'butterfly', x: 32, z: 16 },
  ],
  moments: [
    { id: 'gw-gate-mouse', label: 'a mouse by the gate', x: -38, z: 12, from: { x: -42, z: 10 }, type: 'mouse' },
    { id: 'gw-court-mouse', label: 'a mouse in the court', x: 22, z: 12, from: { x: 22, z: 15 }, type: 'mouse' },
    { id: 'gw-east-mouse', label: 'a mouse by the crates', x: 36, z: 16, from: { x: 38, z: 12 }, type: 'mouse' },
  ],
  tips: [
    { x: -36, z: 8, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -8, z: 10, piece: 'basket', prompt: 'Push the basket' },
    { x: 8, z: 18, piece: 'jar', prompt: 'Knock the jar' },
    { x: 34, z: 20, piece: 'pot', prompt: 'Tip the pot' },
  ],
  boxes: [{ x: -26, z: 14 }, { x: 6, z: 8 }, { x: 38, z: 22 }],
  yarn: [{ x: -18, z: 12 }, { x: 24, z: 8 }],
  strayCap: 3,
  strayHomes: [{ x: -36, z: 18, roam: 3 }, { x: -6, z: 16, roam: 3 }, { x: 34, z: 18, roam: 3 }],
};
Object.freeze(PLAN);
