// LIVELY PLAN: CHIMNEYVALE (a pale soft-rock valley at first light, 96 x 84 m). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The valley's story ground stays clear: the launch field and its rings, the bakery bench, the pottery, the pigeon wall and the winding lane.
// The small things go on the open ground round them: the south meadow by the start, the south-east, the east strip, the north-west and the north edge.
// Nothing real is named, no writing, nothing scary (docs/superpowers/specs/2026-12-10-cappadocia-valley-design.md).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'chimneyvale',
  clusters: [
    { x: -34, z: 36, pieces: [['crate', 0, 0], ['plank', 0.8, 0.1], ['tool', -0.7, 0.2]] },
    { x: -26, z: 31, yaw: 0.4, pieces: [['bale', 0, 0], ['tool', 0.9, 0.2], ['broom', -0.8, 0]] },
    { x: -2, z: 33, pieces: [['crate', 0, 0], ['plank', 0.7, 0.2], ['broom', -0.8, 0.1]] },
    { x: 16, z: 28, yaw: -0.3, pieces: [['bale', 0, 0], ['bale', 0.6, 0.3], ['net', -0.7, 0]] },
    { x: 34, z: 34, yaw: 0.2, pieces: [['crate', 0, 0], ['tool', 0.7, 0.1], ['broom', -0.7, 0.3]] },
    { x: 36, z: 14, pieces: [['plank', 0, 0], ['plank', 0.2, 0.6], ['tool', 0.9, 0]] },
    { x: 26, z: 2, yaw: 0.5, pieces: [['crate', 0, 0], ['crate', 0.7, 0.1, { s: 0.8 }], ['broom', -0.6, 0.1]] },
    { x: 40, z: -8, pieces: [['bale', 0, 0], ['tool', 0.8, 0.1], ['net', -0.7, 0.3]] },
    { x: -38, z: -28, yaw: 0.2, pieces: [['plank', 0, 0], ['crate', 0.8, 0.2, { s: 0.7 }], ['tool', -0.7, 0]] },
    { x: -22, z: -38, pieces: [['bale', 0, 0], ['net', 0.7, 0.1], ['tool', -0.7, 0.2]] },
    { x: 14, z: -38, yaw: -0.2, pieces: [['crate', 0, 0], ['plank', 0.7, 0.2], ['broom', -0.7, 0.1]] },
    { x: 36, z: -36, pieces: [['bale', 0, 0], ['tool', 0.8, 0.2], ['plank', -0.8, 0]] },
  ],
  stacks: [
    { id: 'sw-bales', x: -32, z: 28, kind: 'bales' },
    { id: 's-low', x: -14, z: 36, kind: 'low' },
    { id: 's-high', x: -15.6, z: 35.2, kind: 'high', label: 'the baker’s crates', vantage: true },
    { id: 'se-low', x: 24, z: 34, kind: 'low' },
    { id: 'se-high', x: 25.6, z: 34.8, kind: 'high', label: 'the hay stack', vantage: true },
    { id: 'e-bales', x: 40, z: 2, kind: 'bales' },
    { id: 'nw-low', x: -32, z: -30, kind: 'low' },
    { id: 'nw-high', x: -33.6, z: -29.2, kind: 'high', label: 'the north crates', vantage: true },
    { id: 'n-bales', x: -8, z: -38, kind: 'bales' },
  ],
  finds: [
    { id: 'chimneyvale-handbell', x: 0, z: 0, on: 's-high', label: 'a little bell' },
    { id: 'chimneyvale-rope', x: 0, z: 0, on: 'se-high', label: 'a coil of rope' },
    { id: 'chimneyvale-spoon', x: 0, z: 0, on: 'nw-high', label: 'a wooden spoon' },
    { id: 'chimneyvale-pebble', x: -30, z: 36, label: 'a warm pebble' },
    { id: 'chimneyvale-feather', x: -6, z: 30, label: 'a dove feather' },
    { id: 'chimneyvale-button', x: 10, z: 34, label: 'a brass button' },
    { id: 'chimneyvale-shell', x: 34, z: 24, label: 'a tiny shell' },
    { id: 'chimneyvale-key', x: 40, z: -16, label: 'a small key' },
    { id: 'chimneyvale-cork', x: 24, z: -38, label: 'a bottle cork' },
    { id: 'chimneyvale-crumb', x: -40, z: -22, label: 'a bread crust' },
  ],
  scenics: [
    { id: 'chimneyvale-chimneys', x: -12, z: -26, label: 'the stone chimneys' },
    { id: 'chimneyvale-wall', x: -38, z: 0, label: 'the dove wall' },
    { id: 'chimneyvale-round', x: -20, z: -10, label: 'the round houses' },
    { id: 'chimneyvale-field', x: 12, z: -12, label: 'the balloon field' },
    { id: 'chimneyvale-pots', x: -2, z: 26, label: 'the potter’s pots' },
    { id: 'chimneyvale-orchard', x: 30, z: 20, label: 'the quiet orchard' },
  ],
  animals: [
    { type: 'rabbit', x: -36, z: 32 }, { type: 'rabbit', x: 14, z: 32 }, { type: 'rabbit', x: 38, z: 0 },
    { type: 'bird', x: -28, z: 30 }, { type: 'bird', x: 6, z: 28 }, { type: 'bird', x: 30, z: 30 }, { type: 'bird', x: -24, z: -34 },
    { type: 'butterfly', x: -38, z: 28 }, { type: 'butterfly', x: 20, z: 24 }, { type: 'butterfly', x: 38, z: -20 }, { type: 'butterfly', x: -8, z: -34 },
    { type: 'squirrel', x: -34, z: -26 }, { type: 'mouse', x: 38, z: 8 }, { type: 'mouse', x: 12, z: 36 },
  ],
  moments: [
    { id: 'chimneyvale-south-rabbit', label: 'a rabbit in the grass', x: -34, z: 34, from: { x: -37, z: 37 }, type: 'rabbit' },
    { id: 'chimneyvale-east-mouse', label: 'a mouse by the bales', x: 38, z: 3, from: { x: 36, z: 6 }, type: 'mouse' },
  ],
  tips: [
    { x: -30, z: 33, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 6, z: 32, piece: 'basket', prompt: 'Push the basket' },
    { x: 38, z: 28, piece: 'bucket', prompt: 'Tip the pail' },
    { x: -37, z: -33, piece: 'float', prompt: 'Roll the float' },
  ],
  boxes: [{ x: -28, z: 36 }, { x: 30, z: 8 }],
  yarn: [{ x: -38, z: 30 }, { x: 14, z: 30 }],
  playthings: [ // things that answer (../playkinds.js): a ball by the start, bells, chimes, a windmill, a drum and a kite
    { id: 'chimneyvale-ball', kind: 'ball', x: -36, z: 30, roam: 3, c: 0xd04a4a },
    { id: 'chimneyvale-bell', kind: 'bell', x: -8, z: 34, yaw: Math.PI / 2 },
    { id: 'chimneyvale-chimes', kind: 'chimes', x: 20, z: 30 },
    { id: 'chimneyvale-windmill', kind: 'windmill', x: 38, z: -28 },
    { id: 'chimneyvale-drum', kind: 'drum', x: -34, z: -36 },
    { id: 'chimneyvale-kite', kind: 'kite', x: 40, z: 14, c: 0x3a70c8 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -34, z: 30, roam: 4 }, { x: 10, z: 30, roam: 4 }, { x: 36, z: 4, roam: 3 }, { x: -30, z: -32, roam: 4 }],
};
Object.freeze(PLAN);
