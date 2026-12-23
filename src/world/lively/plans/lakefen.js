// LIVELY PLAN: LAKEFEN (a dusk lake and a fen with lanterns, 76 x 76 m). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The story ground stays clear: the lake and the fen pools, the boardwalk and its lanterns, the lily-pad ring, the jetty, the camp fire and tents, the paths.
// The small things go on the dry ground round them: the camp lawn by the start, the west and east banks, the north-east shore.
// Nothing scary, no writing; it is dusk and quiet.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'lakefen',
  clusters: [
    { x: -18, z: 34, pieces: [['crate', 0, 0], ['plank', 0.8, 0.1], ['tool', -0.7, 0.2]] },
    { x: -3, z: 36, yaw: 0.3, pieces: [['bale', 0, 0], ['broom', 0.8, 0.2], ['net', -0.7, 0]] },
    { x: 24, z: 34, pieces: [['crate', 0, 0], ['tool', 0.7, 0.1], ['plank', -0.7, 0.3]] },
    { x: -20, z: 24, yaw: -0.2, pieces: [['bale', 0, 0], ['bale', 0.6, 0.3], ['tool', -0.7, 0]] },
    { x: 24, z: 12, pieces: [['plank', 0, 0], ['crate', 0.8, 0.2, { s: 0.8 }], ['net', -0.7, 0.1]] },
    { x: 25, z: -4, yaw: 0.4, pieces: [['crate', 0, 0], ['broom', 0.7, 0.1], ['tool', -0.7, 0.2]] },
    { x: 24, z: -14, pieces: [['bale', 0, 0], ['net', 0.8, 0.1], ['plank', -0.7, 0.2]] },
    { x: -30, z: 4, yaw: 0.2, pieces: [['crate', 0, 0], ['plank', 0.7, 0.2], ['tool', -0.7, 0]] },
    { x: -30, z: -6, pieces: [['bale', 0, 0], ['broom', 0.8, 0.2], ['net', -0.7, 0.1]] },
    { x: 14, z: -16, yaw: -0.3, pieces: [['crate', 0, 0], ['tool', 0.7, 0.1], ['plank', -0.8, 0.2]] },
    { x: -14, z: -17, pieces: [['bale', 0, 0], ['tool', 0.8, 0.1], ['broom', -0.7, 0.3]] },
    { x: 33, z: 28, pieces: [['crate', 0, 0], ['plank', 0.7, 0.2], ['net', -0.7, 0]] },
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
