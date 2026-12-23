// LIVELY PLAN: LAKEFEN (a dusk lake and a fen with lanterns, 76 x 76 m). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The story ground stays clear: the lake and the fen pools, the boardwalk and its lanterns, the lily-pad ring, the jetty, the camp fire and tents, the paths.
// The small things go on the dry ground round them: the camp lawn by the start, the west and east banks, the north-east shore.
// Nothing scary, no writing; it is dusk and quiet.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'lakefen',
  family: 'wet',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 33.08, z: 27.96, yaw: -2.08, pieces: [['boulder', -0.3, -0.05, { s: 1.03, yaw: 0.49 }], ['stump', 0.55, 0.05, { s: 0.93, yaw: -0.42 }], ['reeds', -0.9, 0.45, { s: 0.84, yaw: 0.12 }], ['pebbles', 0.2, 0.75, { s: 0.8, yaw: 0.71 }]] },
    { x: -19.82, z: 23.44, yaw: 2.66, pieces: [['logs', -0.3, -0.05, { s: 1.07, yaw: -0.57 }], ['reeds', 0.55, 0.05, { s: 0.87, yaw: 0.27 }], ['mossrock', -0.9, 0.45, { s: 0.91, yaw: 0.43 }], ['driftwood', 0.2, 0.75, { s: 0.75, yaw: -0.62 }]] },
    { x: -17.77, z: 35.01, yaw: -2.63, pieces: [['logs', -0.3, -0.05, { s: 1.07, yaw: 0.41 }], ['stump', 0.55, 0.05, { s: 0.85, yaw: 0.78 }], ['mossrock', -0.9, 0.45, { s: 0.79, yaw: 0.11 }], ['driftwood', 0.2, 0.75, { s: 0.77, yaw: 0.29 }]] },
    { x: 23.12, z: 34.73, yaw: 1.91, pieces: [['logs', -0.3, -0.05, { s: 0.96, yaw: -0.3 }], ['mossrock', 0.55, 0.05, { s: 0.77, yaw: -0.33 }], ['stump', -0.9, 0.45, { s: 0.9, yaw: -0.59 }], ['driftwood', 0.2, 0.75, { s: 0.87, yaw: -0.68 }]] },
    { x: 18.64, z: -16.82, yaw: -1.44, pieces: [['logs', -0.3, -0.05, { s: 0.92, yaw: 0.48 }], ['mossrock', 0.55, 0.05, { s: 0.89, yaw: -0.67 }], ['reeds', -0.9, 0.45, { s: 0.8, yaw: -0.51 }], ['pebbles', 0.2, 0.75, { s: 0.97, yaw: -0.59 }]] },
    { x: -35.25, z: 3.6, yaw: 1.79, pieces: [['boulder', -0.3, -0.05, { s: 1.08, yaw: -0.56 }], ['reeds', 0.55, 0.05, { s: 0.82, yaw: 0.5 }], ['stump', -0.9, 0.45, { s: 0.84, yaw: -0.12 }], ['pebbles', 0.2, 0.75, { s: 0.72, yaw: 0.38 }]] },
    { x: 35.22, z: 21.29, yaw: -2.3, pieces: [['logs', -0.3, -0.05, { s: 1.01, yaw: -0.57 }], ['reeds', 0.55, 0.05, { s: 0.8, yaw: 0.5 }], ['stump', -0.9, 0.45, { s: 0.92, yaw: -0.67 }], ['pebbles', 0.2, 0.75, { s: 0.71, yaw: 0.2 }]] },
    { x: 34.59, z: 35.01, yaw: -3.05, pieces: [['boulder', -0.3, -0.05, { s: 1.03, yaw: 0.7 }], ['mossrock', 0.55, 0.05, { s: 0.83, yaw: 0.07 }], ['reeds', -0.9, 0.45, { s: 0.81, yaw: -0.43 }], ['pebbles', 0.2, 0.75, { s: 0.83, yaw: -0.33 }]] },
  ],
  stacks: [
    { id: 'sw-low', x: -26, z: 30, kind: 'low' },
    { id: 'sw-high', x: -27.6, z: 30.8, kind: 'high', label: 'the tent crates', vantage: true },
    { id: 's-bales', x: 14, z: 36, kind: 'bales' },
    { id: 'w-bales', x: -28, z: 16, kind: 'bales' },
    { id: 'e-low', x: 25, z: 20.5, kind: 'low' },
    { id: 'e-high', x: 26.6, z: 21.3, kind: 'high', label: 'the hay stack', vantage: true },
    { id: 'e-bales', x: 25, z: 4, kind: 'bales' },
    { id: 'nw-low', x: -30, z: -2, kind: 'low' },
    { id: 'nw-high', x: -31.6, z: -1.2, kind: 'high', label: 'the west crates', vantage: true },
    { id: 'n-bales', x: 20, z: -17, kind: 'bales' },
  ],
  finds: [
    { id: 'lakefen-lantern', x: 0, z: 0, on: 'sw-high', label: 'a tiny lantern' },
    { id: 'lakefen-spoon', x: 0, z: 0, on: 'e-high', label: 'a wooden spoon' },
    { id: 'lakefen-rope', x: 0, z: 0, on: 'nw-high', label: 'a coil of rope' },
    { id: 'lakefen-pebble', x: -14, z: 30, label: 'a smooth pebble' },
    { id: 'lakefen-feather', x: -8, z: 36, label: 'a heron feather' },
    { id: 'lakefen-button', x: 22, z: 30, label: 'a brass button' },
    { id: 'lakefen-shell', x: 25, z: 10, label: 'a tiny shell' },
    { id: 'lakefen-cork', x: 24, z: -9, label: 'a bottle cork' },
    { id: 'lakefen-leaf', x: -31, z: 10, label: 'a golden leaf' },
    { id: 'lakefen-crumb', x: -16, z: -17, label: 'a bread crust' },
  ],
  scenics: [
    { id: 'lakefen-lake', x: -4, z: 14, label: 'the still lake' },
    { id: 'lakefen-camp', x: 8, z: 26, label: 'the fire by the tents' },
    { id: 'lakefen-reeds', x: -16, z: -12, label: 'the tall reeds' },
    { id: 'lakefen-fen', x: 10, z: -20, label: 'the lantern fen' },
    { id: 'lakefen-jetty', x: 1.5, z: 12, label: 'the little jetty' },
    { id: 'lakefen-woods', x: -33, z: 24, label: 'the dark pines' },
  ],
  animals: [
    { type: 'rabbit', x: -22, z: 32 }, { type: 'rabbit', x: 22, z: 28 }, { type: 'rabbit', x: -30, z: 8 },
    { type: 'bird', x: -10, z: 33 }, { type: 'bird', x: 26, z: 14 }, { type: 'bird', x: -31, z: -8 }, { type: 'bird', x: 22, z: -16 },
    { type: 'butterfly', x: -20, z: 28 }, { type: 'butterfly', x: 24, z: 24 }, { type: 'butterfly', x: 25, z: -8 }, { type: 'butterfly', x: -14, z: -15 },
    { type: 'squirrel', x: -34, z: 20 }, { type: 'mouse', x: 26, z: 6 }, { type: 'mouse', x: -4, z: 37 },
  ],
  moments: [
    { id: 'lakefen-bank-rabbit', label: 'a rabbit on the bank', x: -30, z: 6, from: { x: -32, z: 8.5 }, type: 'rabbit' },
    { id: 'lakefen-east-mouse', label: 'a mouse by the bales', x: 26, z: 6, from: { x: 24, z: 8 }, type: 'mouse' },
  ],
  tips: [
    { x: -12, z: 36, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 20, z: 32, piece: 'basket', prompt: 'Push the basket' },
    { x: 24, z: 16, piece: 'bucket', prompt: 'Tip the pail' },
    { x: -29, z: 12, piece: 'float', prompt: 'Roll the float' },
  ],
  boxes: [{ x: -16, z: 30 }, { x: 26, z: 0 }],
  yarn: [{ x: -6, z: 34 }, { x: 22, z: 8 }],
  playthings: [ // things that answer (../playkinds.js): a ball by the start, a bell, chimes, a pile of leaves and stones by the water
    { id: 'lakefen-ball', kind: 'ball', x: -3, z: 33, roam: 3, c: 0xd04a4a },
    { id: 'lakefen-bell', kind: 'bell', x: -16, z: 26, yaw: Math.PI / 2 },
    { id: 'lakefen-chimes', kind: 'chimes', x: 24, z: 26 },
    { id: 'lakefen-pile', kind: 'pile', x: 25, z: -8 },
    { id: 'lakefen-stones', kind: 'stones', x: -31, z: 14 },
  ],
  strayCap: 3,
  strayHomes: [{ x: -18, z: 30, roam: 4 }, { x: 22, z: 22, roam: 4 }, { x: -30, z: 2, roam: 4 }],
};
Object.freeze(PLAN);
