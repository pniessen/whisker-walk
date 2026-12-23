// LIVELY PLAN: THE CANAL LOCK (open country, about 8,400 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The two pounds fill the middle, so the small things go on the dry ground round them: the meadow in the west and south, the towpath's bank, the raised
// bank by the boatyard and the cottage garden, and the quiet north bank. Clear of the lock-keeper's posts, the ducks, the heron and Tansy (canallocklifeplan.js).
// Our own made-up canal: no real name, boat or brand.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'canallock',
  family: 'harbour',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 35.86, z: 34.15, yaw: -0.78, pieces: [['crate', -0.3, -0.05, { s: 1.03, yaw: -0.11 }], ['bollard', 0.55, 0.05, { s: 0.91, yaw: -0.11 }], ['net', -0.9, 0.45, { s: 0.8, yaw: -0.76 }], ['float', 0.2, 0.75, { s: 0.77, yaw: 0.09 }]] },
    { x: 28.39, z: 10.23, yaw: 0.52, pieces: [['crate', -0.3, -0.05, { s: 0.98, yaw: -0.28 }], ['bollard', 0.55, 0.05, { s: 0.81, yaw: -0.21 }], ['net', -0.9, 0.45, { s: 0.84, yaw: -0.42 }], ['stone', 0.2, 0.75, { s: 0.73, yaw: 0.63 }]] },
    { x: 31.4, z: -16.48, yaw: 2.04, pieces: [['crate', -0.3, -0.05, { s: 1.07, yaw: -0.6 }], ['sack', 0.55, 0.05, { s: 0.9, yaw: 0.78 }], ['bollard', -0.9, 0.45, { s: 0.84, yaw: 0.03 }], ['rope', 0.2, 0.75, { s: 0.88, yaw: -0.05 }]] },
    { x: 24.98, z: 16.4, yaw: 0.73, pieces: [['barrel', -0.3, -0.05, { s: 1.04, yaw: -0.6 }], ['bollard', 0.55, 0.05, { s: 0.9, yaw: -0.35 }], ['sack', -0.9, 0.45, { s: 0.9, yaw: -0.79 }], ['rope', 0.2, 0.75, { s: 0.78, yaw: 0.72 }]] },
    { x: 7.35, z: 37.77, yaw: 1.74, pieces: [['crate', -0.3, -0.05, { s: 1.03, yaw: 0.69 }], ['sack', 0.55, 0.05, { s: 0.77, yaw: 0.4 }], ['bollard', -0.9, 0.45, { s: 0.77, yaw: 0.35 }], ['rope', 0.2, 0.75, { s: 0.89, yaw: -0.69 }]] },
    { x: 39.69, z: 40.06, yaw: -2.61, pieces: [['crate', -0.3, -0.05, { s: 0.94, yaw: -0.69 }], ['bollard', 0.55, 0.05, { s: 0.87, yaw: -0.61 }], ['sack', -0.9, 0.45, { s: 0.81, yaw: -0.67 }], ['stone', 0.2, 0.75, { s: 0.71, yaw: 0.18 }]] },
    { x: -8.87, z: 6.5, yaw: -1.05, pieces: [['barrel', -0.3, -0.05, { s: 1.09, yaw: 0.44 }], ['net', 0.55, 0.05, { s: 0.85, yaw: -0.16 }], ['sack', -0.9, 0.45, { s: 0.91, yaw: -0.29 }], ['rope', 0.2, 0.75, { s: 0.87, yaw: 0.02 }]] },
    { x: 8.23, z: 30.19, yaw: -0.79, pieces: [['barrel', -0.3, -0.05, { s: 0.94, yaw: -0.18 }], ['net', 0.55, 0.05, { s: 0.94, yaw: -0.54 }], ['sack', -0.9, 0.45, { s: 0.82, yaw: 0.64 }], ['float', 0.2, 0.75, { s: 0.76, yaw: -0.32 }]] },
  ],
  stacks: [
    { id: 'w-bales', x: -44, z: 24, kind: 'bales' },
    { id: 'w-low', x: -30, z: 16, kind: 'low' },
    { id: 'w-high', x: -31.6, z: 15.2, kind: 'high', label: 'the boat crates', vantage: true },
    { id: 's-low', x: -10, z: 32, kind: 'low' },
    { id: 's-high', x: -11.6, z: 31.2, kind: 'high', label: 'the lock timber', vantage: true },
    { id: 's-bales', x: 6, z: 38, kind: 'bales' },
    { id: 'e-low', x: 44, z: 36, kind: 'low' },
    { id: 'e-high', x: 45.6, z: 36.8, kind: 'high', label: 'the boatyard stacks', vantage: true },
    { id: 'n-bales', x: 26, z: -14, kind: 'bales' },
  ],
  finds: [
    { id: 'canallock-bell', x: 0, z: 0, on: 'w-high', label: 'a brass bell' },
    { id: 'canallock-rope', x: 0, z: 0, on: 's-high', label: 'a coil of rope' },
    { id: 'canallock-crank', x: 0, z: 0, on: 'e-high', label: 'a crank handle' },
    { id: 'canallock-pebble', x: -50, z: 18, label: 'a river pebble' },
    { id: 'canallock-feather', x: -36, z: 28, label: 'a grey feather' },
    { id: 'canallock-button', x: -8, z: 16, label: 'a brass button' },
    { id: 'canallock-shell', x: 16, z: 32, label: 'a snail shell' },
    { id: 'canallock-key', x: 38, z: 26, label: 'a small key' },
    { id: 'canallock-cork', x: 20, z: -16, label: 'a bottle cork' },
    { id: 'canallock-spoon', x: -44, z: -18, label: 'a tin spoon' },
  ],
  scenics: [
    { id: 'canallock-lower', x: -40, z: 6, label: 'the still pound' },
    { id: 'canallock-gates', x: -14, z: 10, label: 'the black and white gates' },
    { id: 'canallock-weir', x: -20, z: 9, label: 'the weir' },
    { id: 'canallock-cottage', x: 40, z: 24, label: 'the keeper’s cottage' },
    { id: 'canallock-upper', x: 24, z: 14, label: 'the high water' },
    { id: 'canallock-willows', x: -24, z: 36, label: 'the old willows' },
    { id: 'canallock-mist', x: 10, z: -18, label: 'the misty far bank' },
  ],
  animals: [
    { type: 'duck', x: -42, z: 6 }, { type: 'duck', x: -26, z: 6 }, { type: 'duck', x: 30, z: 6 },
    { type: 'rabbit', x: -48, z: 22 }, { type: 'rabbit', x: -22, z: 30 }, { type: 'rabbit', x: 16, z: 34 },
    { type: 'bird', x: -34, z: 20 }, { type: 'bird', x: 8, z: 22 }, { type: 'bird', x: 50, z: 26 },
    { type: 'butterfly', x: -56, z: 24 }, { type: 'butterfly', x: -12, z: 24 }, { type: 'butterfly', x: 30, z: 30 },
    { type: 'frog', x: -36, z: 5 }, { type: 'frog', x: 40, z: 6 },
    { type: 'squirrel', x: -30, z: 38 }, { type: 'mouse', x: 24, z: 10 },
  ],
  moments: [
    { id: 'canallock-west-rabbit', label: 'a rabbit in the grass', x: -46, z: 30, from: { x: -50, z: 33 }, type: 'rabbit' },
    { id: 'canallock-east-frog', label: 'a frog on the bank', x: 36, z: 5.6, from: { x: 38, z: 8 }, type: 'frog' },
  ],
  tips: [
    { x: -38, z: 12, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -6, z: 22, piece: 'basket', prompt: 'Push the basket' },
    { x: 30, z: 28, piece: 'bucket', prompt: 'Tip the pail' },
    { x: 46, z: 30, piece: 'float', prompt: 'Roll the float' },
  ],
  boxes: [{ x: -34, z: 26 }, { x: 18, z: 26 }],
  yarn: [{ x: -46, z: 12 }, { x: 4, z: 30 }],
  playthings: [ // things that answer (../playkinds.js): a ball by the start, the bank pump, the stepping stones at the weir, the boatyard's pulley, a lock bell on the lawn, a kite and a basket lid
    { id: 'canallock-ball', kind: 'ball', x: -47, z: 24, roam: 3, c: 0xd04a4a },
    { id: 'canallock-pump', kind: 'pump', x: -32, z: 8 },
    { id: 'canallock-stones', kind: 'stones', x: -22, z: 16, yaw: Math.PI / 2 },
    { id: 'canallock-pulley', kind: 'pulley', x: 36, z: 10, c: 0x9a7040 },
    { id: 'canallock-lockbell', kind: 'bell', x: 12, z: 32, yaw: Math.PI / 2 },
    { id: 'canallock-kite', kind: 'kite', x: -12, z: 38, c: 0x3a70c8 },
    { id: 'canallock-lid', kind: 'lid', x: 50, z: 22 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -40, z: 24, roam: 4 }, { x: -18, z: 18, roam: 4 }, { x: 20, z: 32, roam: 4 }, { x: 36, z: 22, roam: 3 }],
};
Object.freeze(PLAN);
