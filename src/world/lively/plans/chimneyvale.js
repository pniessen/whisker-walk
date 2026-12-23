// LIVELY PLAN: CHIMNEYVALE (a pale soft-rock valley at first light, 96 x 84 m). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The valley's story ground stays clear: the launch field and its rings, the bakery bench, the pottery, the pigeon wall and the winding lane.
// The small things go on the open ground round them: the south meadow by the start, the south-east, the east strip, the north-west and the north edge.
// Nothing real is named, no writing, nothing scary (docs/superpowers/specs/2026-12-10-cappadocia-valley-design.md).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'chimneyvale',
  family: 'pueblo',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -21.99, z: -36.05, yaw: -2.96, pieces: [['jar', -0.3, -0.05, { s: 0.97, yaw: 0.3 }], ['agave', 0.55, 0.05, { s: 0.82, yaw: 0.2 }], ['pot', -0.9, 0.45, { s: 0.88, yaw: -0.06 }], ['stone', 0.2, 0.75, { s: 0.99, yaw: -0.75 }]] },
    { x: -40.67, z: -26.91, yaw: 1.86, pieces: [['crate', -0.3, -0.05, { s: 0.92, yaw: -0.16 }], ['agave', 0.55, 0.05, { s: 0.94, yaw: -0.74 }], ['pot', -0.9, 0.45, { s: 0.79, yaw: 0.05 }], ['pebbles', 0.2, 0.75, { s: 0.85, yaw: 0.09 }]] },
    { x: 10.23, z: -35.81, yaw: 1.98, pieces: [['crate', -0.3, -0.05, { s: 0.95, yaw: 0.02 }], ['pot', 0.55, 0.05, { s: 0.79, yaw: -0.1 }], ['jar', -0.9, 0.45, { s: 0.94, yaw: -0.09 }], ['pebbles', 0.2, 0.75, { s: 0.94, yaw: 0.54 }]] },
    { x: -30.72, z: 28.49, yaw: 1.2, pieces: [['crate', -0.3, -0.05, { s: 0.92, yaw: 0.19 }], ['pot', 0.55, 0.05, { s: 0.78, yaw: 0.26 }], ['jar', -0.9, 0.45, { s: 0.89, yaw: -0.38 }], ['pebbles', 0.2, 0.75, { s: 0.72, yaw: 0.27 }]] },
    { x: -34, z: -22.18, yaw: -2.46, pieces: [['crate', -0.3, -0.05, { s: 1.01, yaw: 0.09 }], ['jar', 0.55, 0.05, { s: 0.77, yaw: -0.55 }], ['pot', -0.9, 0.45, { s: 0.94, yaw: -0.28 }], ['pebbles', 0.2, 0.75, { s: 0.97, yaw: -0.56 }]] },
    { x: -14.89, z: -37.92, yaw: -2.04, pieces: [['jar', -0.3, -0.05, { s: 0.92, yaw: -0.22 }], ['agave', 0.55, 0.05, { s: 0.82, yaw: 0.53 }], ['pot', -0.9, 0.45, { s: 0.93, yaw: -0.58 }], ['pebbles', 0.2, 0.75, { s: 0.95, yaw: -0.42 }]] },
    { x: -29.36, z: -27.51, yaw: -2.4, pieces: [['crate', -0.3, -0.05, { s: 1.1, yaw: -0.65 }], ['agave', 0.55, 0.05, { s: 0.83, yaw: 0.16 }], ['jar', -0.9, 0.45, { s: 0.83, yaw: -0.23 }], ['pebbles', 0.2, 0.75, { s: 0.89, yaw: -0.71 }]] },
    { x: 40.86, z: 0.94, yaw: 2.46, pieces: [['crate', -0.3, -0.05, { s: 1.06, yaw: 0.01 }], ['pot', 0.55, 0.05, { s: 0.75, yaw: 0.2 }], ['jar', -0.9, 0.45, { s: 0.81, yaw: -0.68 }], ['stone', 0.2, 0.75, { s: 0.97, yaw: -0.73 }]] },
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
