// LIVELY PLAN: HARVEST HOLLOW (a 60 m square of orchard, pumpkin patch and cart lane). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is a farm's own small stuff: apple crates, sacks, baskets, bales, a barrow, a bell on a post. Clear of the orchard trunks, the pumpkins, the leaf
// piles, the scarecrow, the burrow and the great oak (hollowplan.js), and of Burdock and the squirrel (hollowlifeplan.js). No water here, and no people.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'hollow',
  clusters: [
    { x: -3, z: 23, pieces: [['crate', 0, 0, { s: 0.8 }], ['sack', 0.8, 0.1], ['basket', -0.7, 0.2]] },
    { x: 5.5, z: 21, yaw: 0.4, pieces: [['bale', 0, 0], ['bucket', 0.9, 0.2], ['tool', -0.8, 0]] },
    { x: -8, z: 14.5, pieces: [['barrel', 0, 0], ['crate', 0.9, 0.1, { s: 0.7 }], ['rope', -0.7, 0.3]] },
    { x: 3, z: 3.5, pieces: [['wheel', 0, 0], ['crate', 0.9, 0.2], ['sack', -0.8, 0.2], ['tool', 0.2, 0.9]] },
    { x: -15, z: -12.5, yaw: 0.3, pieces: [['logs', 0, 0], ['tool', 0.9, 0.2], ['bucket', -0.8, 0]] },
    { x: 12, z: -12.5, pieces: [['bale', 0, 0], ['basket', 0.9, 0], ['sack', -0.7, 0.3]] },
    { x: -2, z: -11, pieces: [['crate', 0, 0], ['broom', 0.8, 0.2], ['jar', -0.6, 0.1]] },
    { x: -20, z: 21, yaw: -0.5, pieces: [['barrel', 0, 0], ['crate', 0.8, 0], ['sack', 0, 0.8]] },
    { x: 18.5, z: 21.5, pieces: [['wheel', 0, 0], ['bale', 0.9, 0.1], ['tool', -0.8, 0.2]] },
    { x: -9.5, z: -19, pieces: [['basket', 0, 0], ['pot', 0.7, 0.2], ['stool', -0.8, 0]] },
    { x: 10, z: -22, pieces: [['logs', 0, 0], ['barrel', 0.9, 0.3], ['bucket', -0.7, 0.4]] },
    { x: 20, z: 5, yaw: 0.2, pieces: [['sign', 0, 0], ['basket', 0.8, 0.3], ['crate', -0.8, 0.2, { s: 0.7 }]] },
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
    { id: 'hollow-oak', x: 0, z: -15, label: 'the great oak' },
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
