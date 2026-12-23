// LIVELY PLAN: THE REDWOOD HOLLOW (a warm foggy grove, about 8,000 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything here is a thing a ranger or a picnicking family might leave in a grove: baskets, jars, kindling, tools, a rope, a bell on a post.
// Nothing dark, nothing scary, no night: the fog stays warm white. Small things sit out in the open clear of the five big trunks, the door tree,
// the creek's bank, the logs and the cabin, and clear of the jay and the slugs (redwoodfoglifeplan.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'redwoodfog',
  family: 'wild',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 31.76, z: -25.15, yaw: -2.88, pieces: [['boulder', -0.3, -0.05, { s: 0.96, yaw: -0.56 }], ['snag', 0.55, 0.05, { s: 0.77, yaw: 0.41 }], ['mossrock', -0.9, 0.45, { s: 0.78, yaw: 0.43 }], ['mushrooms', 0.2, 0.75, { s: 0.85, yaw: -0.23 }]] },
    { x: 38.92, z: -25.19, yaw: 0.17, pieces: [['logs', -0.3, -0.05, { s: 0.94, yaw: -0.64 }], ['stump', 0.55, 0.05, { s: 0.88, yaw: 0.61 }], ['snag', -0.9, 0.45, { s: 0.85, yaw: 0.65 }], ['mushrooms', 0.2, 0.75, { s: 0.84, yaw: 0.52 }]] },
    { x: 27.02, z: -19.73, yaw: 0.4, pieces: [['boulder', -0.3, -0.05, { s: 0.92, yaw: 0.47 }], ['snag', 0.55, 0.05, { s: 0.95, yaw: -0.03 }], ['mossrock', -0.9, 0.45, { s: 0.94, yaw: 0.62 }], ['mushrooms', 0.2, 0.75, { s: 0.78, yaw: -0.43 }]] },
    { x: 8.15, z: -32.03, yaw: -1.61, pieces: [['logs', -0.3, -0.05, { s: 0.97, yaw: 0.22 }], ['mossrock', 0.55, 0.05, { s: 0.9, yaw: -0.55 }], ['stump', -0.9, 0.45, { s: 0.93, yaw: -0.43 }], ['branch', 0.2, 0.75, { s: 0.96, yaw: 0.4 }]] },
    { x: 35.11, z: -33.24, yaw: -2.83, pieces: [['boulder', -0.3, -0.05, { s: 0.97, yaw: -0.63 }], ['snag', 0.55, 0.05, { s: 0.81, yaw: -0.44 }], ['mossrock', -0.9, 0.45, { s: 0.79, yaw: 0.66 }], ['stone', 0.2, 0.75, { s: 0.93, yaw: 0.67 }]] },
    { x: 27.02, z: -34.66, yaw: -0.11, pieces: [['boulder', -0.3, -0.05, { s: 1.04, yaw: -0.02 }], ['stump', 0.55, 0.05, { s: 0.86, yaw: -0.27 }], ['snag', -0.9, 0.45, { s: 0.83, yaw: -0.19 }], ['branch', 0.2, 0.75, { s: 0.89, yaw: 0.75 }]] },
    { x: -34.98, z: 4.67, yaw: -2.5, pieces: [['boulder', -0.3, -0.05, { s: 0.98, yaw: 0.07 }], ['stump', 0.55, 0.05, { s: 0.79, yaw: 0.64 }], ['mossrock', -0.9, 0.45, { s: 0.81, yaw: -0.43 }], ['cones', 0.2, 0.75, { s: 0.76, yaw: -0.49 }]] },
    { x: -19.25, z: -33.65, yaw: -1.3, pieces: [['boulder', -0.3, -0.05, { s: 0.9, yaw: 0.37 }], ['stump', 0.55, 0.05, { s: 0.94, yaw: 0.07 }], ['snag', -0.9, 0.45, { s: 0.78, yaw: 0.32 }], ['fern', 0.2, 0.75, { s: 0.94, yaw: -0.09 }]] },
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
