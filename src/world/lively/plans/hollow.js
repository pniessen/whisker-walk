// LIVELY PLAN: HARVEST HOLLOW (a 60 m square of orchard, pumpkin patch and cart lane). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is a farm's own small stuff: apple crates, sacks, baskets, bales, a barrow, a bell on a post. Clear of the orchard trunks, the pumpkins, the leaf
// piles, the scarecrow, the burrow and the oak (hollowplan.js), and of Burdock and the squirrel (hollowlifeplan.js). No water here, and no people.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'hollow',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -5.51, z: 24.72, yaw: 2.62, pieces: [['bale', -0.3, -0.05, { s: 0.99, yaw: 0.38 }], ['pumpkin', 0.55, 0.05, { s: 0.95, yaw: -0.06 }], ['milkcan', -0.9, 0.45, { s: 0.92, yaw: 0.58 }], ['stone', 0.2, 0.75, { s: 0.8, yaw: -0.39 }], ['stone', 0.9, 0.6, { s: 0.88, yaw: 0.72 }], ['stone', -0.3, 1, { s: 0.98, yaw: -0.4 }], ['broom', 0.6, -0.35, { yaw: -0.03 }]] },
    { x: -8.92, z: -19.45, yaw: -1.12, pieces: [['applecrate', -0.3, -0.05, { s: 1.03, yaw: -0.11 }], ['pumpkin', 0.55, 0.05, { s: 0.77, yaw: -0.06 }], ['milkcan', -0.9, 0.45, { s: 0.83, yaw: -0.28 }], ['stone', 0.2, 0.75, { s: 0.97, yaw: -0.23 }], ['stone', 0.9, 0.6, { s: 0.94, yaw: 0.6 }], ['stone', -0.3, 1, { s: 0.81, yaw: -0.45 }], ['broom', 0.6, -0.35, { yaw: 0.32 }]] },
    { x: -8.33, z: 15.63, yaw: 2.44, pieces: [['applecrate', -0.3, -0.05, { s: 1.07, yaw: -0.17 }], ['milkcan', 0.55, 0.05, { s: 0.92, yaw: -0.56 }], ['sack', -0.9, 0.45, { s: 0.81, yaw: -0.1 }], ['pumpkin', 0.2, 0.75, { s: 0.84, yaw: 0.14 }], ['stone', 0.9, 0.6, { s: 0.88, yaw: 0.67 }]] },
    { x: 11.17, z: -10.26, yaw: 2.62, pieces: [['bale', -0.3, -0.05, { s: 1, yaw: 0.36 }], ['milkcan', 0.55, 0.05, { s: 0.76, yaw: 0.3 }], ['sack', -0.9, 0.45, { s: 0.91, yaw: -0.46 }], ['stone', 0.2, 0.75, { s: 0.73, yaw: 0.24 }], ['pumpkin', 0.9, 0.6, { s: 0.77, yaw: -0.26 }], ['stone', -0.3, 1, { s: 0.85, yaw: 0.19 }], ['tool', 0.6, -0.35, { yaw: 0.54 }]] },
    { x: -12.87, z: -9.78, yaw: -2.3, pieces: [['applecrate', -0.3, -0.05, { s: 0.92, yaw: 0.63 }], ['milkcan', 0.55, 0.05, { s: 0.75, yaw: -0.02 }], ['pumpkin', -0.9, 0.45, { s: 0.8, yaw: -0.72 }], ['stone', 0.2, 0.75, { s: 0.87, yaw: 0 }], ['stone', 0.9, 0.6, { s: 0.95, yaw: 0.44 }], ['stone', -0.3, 1, { s: 0.95, yaw: 0.44 }], ['broom', 0.6, -0.35, { yaw: -0.13 }]] },
    { x: 20.73, z: 4.63, yaw: 1.92, pieces: [['bale', -0.3, -0.05, { s: 0.94, yaw: -0.47 }], ['milkcan', 0.55, 0.05, { s: 0.78, yaw: 0.55 }], ['sack', -0.9, 0.45, { s: 0.8, yaw: 0.01 }], ['pumpkin', 0.2, 0.75, { s: 0.87, yaw: -0.22 }], ['stone', 0.9, 0.6, { s: 0.74, yaw: 0.12 }], ['stone', -0.3, 1, { s: 0.99, yaw: -0.32 }], ['tool', 0.6, -0.35, { yaw: 0.29 }]] },
    { x: -4.78, z: -9.33, yaw: 2.4, pieces: [['bale', -0.3, -0.05, { s: 0.91, yaw: 0.47 }], ['pumpkin', 0.55, 0.05, { s: 0.85, yaw: -0.52 }], ['sack', -0.9, 0.45, { s: 0.88, yaw: 0.05 }], ['stone', 0.2, 0.75, { s: 0.78, yaw: 0.16 }], ['stone', 0.9, 0.6, { s: 0.79, yaw: -0.59 }], ['stone', -0.3, 1, { s: 0.85, yaw: 0.57 }], ['tool', 0.6, -0.35, { yaw: 0.05 }]] },
    { x: 9.17, z: -24.33, yaw: 0.27, pieces: [['applecrate', -0.3, -0.05, { s: 0.98, yaw: -0.38 }], ['pumpkin', 0.55, 0.05, { s: 0.78, yaw: -0.16 }], ['milkcan', -0.9, 0.45, { s: 0.87, yaw: 0.43 }], ['stone', 0.2, 0.75, { s: 0.91, yaw: -0.44 }], ['stone', 0.9, 0.6, { s: 0.86, yaw: 0.21 }], ['stone', -0.3, 1, { s: 0.72, yaw: 0.6 }], ['tool', 0.6, -0.35, { yaw: 0.52 }]] },
  ],
  stacks: [
    { id: 'hollow-bales', x: -8, z: 22, kind: 'bales' },
    { id: 'hollow-logs', x: 8.5, z: 17, kind: 'logs' },
    { id: 'hollow-low', x: -14, z: 12, kind: 'low' },
    { id: 'hollow-high', x: -15.4, z: 12.8, kind: 'high', label: 'the apple crates', vantage: true },
    { id: 'hollow-barrel', x: 6, z: -1.5, kind: 'barrel' },
    { id: 'hollow-bales2', x: -4, z: -4, kind: 'bales' },
    { id: 'hollow-low2', x: 14, z: 14, kind: 'low' },
    { id: 'hollow-high2', x: 15.4, z: 14.8, kind: 'high', label: 'the hay cart', vantage: true },
    { id: 'hollow-logs2', x: -20, z: -15, kind: 'logs' },
    { id: 'hollow-barrel2', x: 15, z: -17, kind: 'barrel' },
  ],
  finds: [
    { id: 'hollow-apple', x: 0, z: 0, on: 'hollow-high', label: 'a red apple' },
    { id: 'hollow-key', x: 0, z: 0, on: 'hollow-high2', label: 'a brass barn key' },
    { id: 'hollow-acorn', x: -8, z: -14, label: 'a fat acorn' },
    { id: 'hollow-feather', x: 12, z: 22, label: 'a crow feather' },
    { id: 'hollow-button', x: -21, z: 4, label: 'a coat button' },
    { id: 'hollow-seed', x: 22, z: -2, label: 'a pumpkin seed' },
    { id: 'hollow-pear', x: -17, z: -4, label: 'a windfall pear' },
    { id: 'hollow-ribbon', x: 2, z: -17, label: 'a blue ribbon' },
  ],
  scenics: [
    { id: 'hollow-lane', x: 0, z: 14, label: 'the cart lane' },
    { id: 'hollow-rows', x: -15, z: -6, label: 'the apple rows' },
    { id: 'hollow-patch', x: 17, z: 12, label: 'the pumpkin patch' },
    { id: 'hollow-oak', x: 0, z: -15, label: 'the oak' },
    { id: 'hollow-hills', x: 22, z: 18, label: 'the gold hills' },
  ],
  animals: [
    { type: 'rabbit', x: -20, z: 18 }, { type: 'rabbit', x: 20, z: -14 }, { type: 'rabbit', x: 4, z: -12 },
    { type: 'squirrel', x: -22, z: 6 }, { type: 'squirrel', x: 12, z: -6 },
    { type: 'mouse', x: 5, z: -9 }, { type: 'mouse', x: -12, z: -16 },
    { type: 'bird', x: -10, z: 24 }, { type: 'bird', x: 12, z: -20 }, { type: 'bird', x: 22, z: 12 },
    { type: 'butterfly', x: 16, z: 18 }, { type: 'butterfly', x: -6, z: 12 },
  ],
  moments: [
    { id: 'hollow-orchard-rabbit', label: 'a rabbit in the long grass', x: -8, z: -18, from: { x: -9, z: -14 }, type: 'rabbit' },
    { id: 'hollow-patch-rabbit', label: 'a rabbit by the pumpkins', x: 12, z: 20, from: { x: 13, z: 17 }, type: 'rabbit' },
  ],
  tips: [
    { x: -10, z: 6, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 6, z: 14, piece: 'basket', prompt: 'Push the basket' },
    { x: -3, z: -14, piece: 'bucket', prompt: 'Tip the pail' },
  ],
  boxes: [{ x: -21, z: 12 }, { x: 11, z: -18 }],
  yarn: [{ x: 3, z: 12 }, { x: -15, z: -16 }],
  playthings: [ // a farm bell near the start, a ball on the lane, a hay pile, a windmill and a pump in the orchard, a swing from the old trees, a seesaw by the patch
    { id: 'hollow-bell', kind: 'bell', x: -3.5, z: 17.5, yaw: Math.PI / 2 },
    { id: 'hollow-ball', kind: 'ball', x: 4, z: 8, roam: 2, c: 0xd04030 },
    { id: 'hollow-hay', kind: 'pile', x: 10, z: 25, c: 0xd8b860 },
    { id: 'hollow-pump', kind: 'pump', x: -22, z: 8 },
    { id: 'hollow-swing', kind: 'swing', x: -13, z: -19 },
    { id: 'hollow-windmill', kind: 'windmill', x: 19, z: -19, s: 1.2, c: 0xc84030 },
    { id: 'hollow-seesaw', kind: 'seesaw', x: 21, z: 14, c: 0x9a7040 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -20, z: 20, roam: 4 }, { x: 20, z: 20, roam: 4 }, { x: -22, z: -16, roam: 4 }, { x: 14, z: -20, roam: 4 }],
};
Object.freeze(PLAN);
