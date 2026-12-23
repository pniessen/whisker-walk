// LIVELY PLAN: THE REDWOOD HOLLOW (a warm foggy grove, about 8,000 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything here is a thing a ranger or a picnicking family might leave in a grove: baskets, jars, kindling, tools, a rope, a bell on a post.
// Nothing dark, nothing scary, no night: the fog stays warm white. Small things sit out in the open clear of the five big trunks, the door tree,
// the creek's bank, the logs and the cabin, and clear of the jay and the slugs (redwoodfoglifeplan.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'redwoodfog',
  clusters: [
    { x: -36, z: 36, pieces: [['basket', 0, 0], ['jar', 0.6, 0.1, { s: 0.8 }], ['stool', -0.7, 0.2, { s: 0.8 }]] },
    { x: -26, z: 31, yaw: 0.4, pieces: [['crate', 0, 0, { s: 0.8 }], ['tool', 0.8, 0], ['bucket', -0.7, 0.2]] },
    { x: 12, z: 26, pieces: [['sack', 0, 0], ['crate', 0.7, 0, { s: 0.7 }], ['bucket', -0.7, 0.1]] },
    { x: 40, z: 18, pieces: [['barrel', 0, 0], ['crate', 0.9, 0, { s: 0.7 }], ['sack', -0.7, 0.3]] },
    { x: -40, z: -6, pieces: [['basket', 0, 0], ['jar', 0.6, 0.2, { s: 0.8 }], ['stool', -0.7, 0, { s: 0.8 }]] },
    { x: -30, z: -28, yaw: 0.5, pieces: [['rope', 0, 0], ['crate', 0.8, 0.1, { s: 0.8 }], ['bucket', -0.7, 0.2]] },
    { x: 0, z: -32, pieces: [['logs', 0, 0], ['tool', 1, 0.1], ['basket', -0.8, 0]] },
    { x: 32, z: -25, pieces: [['bucket', 0, 0], ['tool', 0.7, 0.1], ['stool', -0.7, 0.2, { s: 0.8 }]] },
  ],
  walls: [
    { x0: 36, z0: -27.9, x1: 40, z1: -27.9, nx: 0, nz: 1, y0: 0.9, y1: 1.9, kinds: ['hook', 'peg', 'bracket', 'plate', 'handle'] },
    { x0: 40.6, z0: -31.5, x1: 40.6, z1: -28.5, nx: 1, nz: 0, y0: 0.9, y1: 1.9, kinds: ['hook', 'peg', 'bracket', 'plate'] },
  ],
  stacks: [
    { id: 'sw-low', x: -20, z: 36, kind: 'low' },
    { id: 'sw-high', x: -18.4, z: 36.8, kind: 'high', label: 'the woodpile', vantage: true },
    { id: 'mid-bales', x: -12, z: 36, kind: 'bales' },
    { id: 'e-low', x: 30, z: 10, kind: 'low' },
    { id: 'e-high', x: 31.6, z: 10.8, kind: 'high', label: 'the kindling stack', vantage: true },
    { id: 'nw-low', x: -40, z: -14, kind: 'low' },
    { id: 'nw-high', x: -38.4, z: -14.8, kind: 'high', label: 'the stacked logs', vantage: true },
    { id: 'n-logs', x: -18, z: -34, kind: 'logs' },
  ],
  finds: [
    { id: 'redwoodfog-cone', x: 0, z: 0, on: 'sw-high', label: 'a fat pine cone' },
    { id: 'redwoodfog-feather', x: 0, z: 0, on: 'nw-high', label: 'a red feather' },
    { id: 'redwoodfog-acorn', x: -34, z: 28, label: 'an acorn' },
    { id: 'redwoodfog-pebble', x: -8, z: 34, label: 'a smooth pebble' },
    { id: 'redwoodfog-button', x: 18, z: 20, label: 'a wooden button' },
    { id: 'redwoodfog-whistle', x: 38, z: 8, label: 'a bark whistle' },
    { id: 'redwoodfog-fern', x: -44, z: -22, label: 'a curled fern' },
    { id: 'redwoodfog-mitten', x: -10, z: -38, label: 'a small mitten' },
    { id: 'redwoodfog-shell', x: 20, z: -34, label: 'a creek shell' },
  ],
  scenics: [
    { id: 'redwoodfog-fog', x: -30, z: 38, label: 'the golden fog' },
    { id: 'redwoodfog-trunks', x: -14, z: 14, label: 'the tall trunks' },
    { id: 'redwoodfog-bend', x: 10, z: 20, label: 'the creek bend' },
    { id: 'redwoodfog-ferns', x: -24, z: -22, label: 'the fern slope' },
    { id: 'redwoodfog-rays', x: 8, z: -36, label: 'the light through the fog' },
    { id: 'redwoodfog-cabin', x: 32, z: -18, label: 'the little cabin' },
  ],
  animals: [
    { type: 'bird', x: -32, z: 30 }, { type: 'bird', x: -8, z: 22 }, { type: 'bird', x: 26, z: 14 }, { type: 'bird', x: -20, z: -30 },
    { type: 'squirrel', x: -16, z: 32 }, { type: 'squirrel', x: 18, z: 12 }, { type: 'squirrel', x: -42, z: -10 }, { type: 'squirrel', x: 40, z: -8 },
    { type: 'rabbit', x: 8, z: 34 }, { type: 'rabbit', x: -34, z: -20 }, { type: 'rabbit', x: 36, z: 24 },
    { type: 'frog', x: -36, z: 16 }, { type: 'frog', x: 14, z: -12 },
    { type: 'butterfly', x: -26, z: 24 }, { type: 'butterfly', x: 0, z: 24 }, { type: 'butterfly', x: 24, z: -30 },
    { type: 'mouse', x: -22, z: -14 }, { type: 'mouse', x: 30, z: 20 },
  ],
  moments: [
    { id: 'redwoodfog-squirrel', label: 'a squirrel on a log', x: -24, z: 36, from: { x: -27, z: 38 }, type: 'squirrel' },
    { id: 'redwoodfog-rabbit', label: 'a rabbit in the ferns', x: 34, z: 2, from: { x: 37, z: 5 }, type: 'rabbit' },
    { id: 'redwoodfog-frog', label: 'a frog by the creek', x: -44, z: 8, from: { x: -42, z: 11 }, type: 'frog' },
  ],
  tips: [
    { x: -28, z: 28, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -4, z: 34, piece: 'basket', prompt: 'Push the basket' },
    { x: 26, z: 24, piece: 'barrel', prompt: 'Roll the barrel' },
    { x: 20, z: -2, piece: 'bucket', prompt: 'Tip the pail' },
    { x: -34, z: -2, piece: 'crate', prompt: 'Push the crate' },
  ],
  boxes: [{ x: -16, z: 26 }, { x: 14, z: 14 }, { x: -32, z: -14 }],
  yarn: [{ x: -38, z: 22 }, { x: 4, z: 22 }],
  playthings: [ // a bell on a post by the landing, a swing and chimes among the trunks, a leaf pile, a branch to bend, a seesaw log, a ball, and a telescope
    { id: 'redwoodfog-bell', kind: 'bell', x: -36, z: 31, yaw: Math.PI / 2 },
    { id: 'redwoodfog-chimes', kind: 'chimes', x: -4, z: 26, yaw: 0.4 },
    { id: 'redwoodfog-pile', kind: 'pile', x: 22, z: 20, c: 0xc89040 },
    { id: 'redwoodfog-branch', kind: 'branch', x: -34, z: -10 },
    { id: 'redwoodfog-telescope', kind: 'telescope', x: -12, z: -6, yaw: Math.PI, looks: ['redwoodfog-trunks', 'redwoodfog-rays', 'redwoodfog-ferns'] },
  ],
  strayCap: 4,
  strayHomes: [{ x: -30, z: 36, roam: 4 }, { x: 12, z: 30, roam: 4 }, { x: -28, z: -20, roam: 4 }, { x: 34, z: 8, roam: 4 }],
};
Object.freeze(PLAN);
