// LIVELY PLAN: WATTLE CREEK (an invented bush place, about 92 x 80 m). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Small things for a quiet bush camp: a stockman's bales, drums and crates, buckets, ropes and planks on the red plain; finds a magpie-sized bird might drop;
// frogs at the billabong, mice and small birds in the tussocks. Rulings of the design (docs/superpowers/specs/2026-12-10-australia-design.md) kept: animals only (no people),
// nothing climbed on Leaning Rock, no rock art or dot painting, no brand or flag, no snake, spider or dingo, no fear, no real names. Clear of the bluff, the pools, the creek bed,
// the paths, the Station yard and the grove's trees (wattleplan.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'wattle',
  family: 'desert',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 8.79, z: 10.79, yaw: 0.57, pieces: [['boulder', -0.3, -0.05, { s: 0.92, yaw: 0.4 }], ['cactus', 0.55, 0.05, { s: 0.8, yaw: 0.5 }], ['agave', -0.9, 0.45, { s: 0.9, yaw: 0.19 }], ['pot', 0.2, 0.75, { s: 0.85, yaw: -0.3 }]] },
    { x: 39.04, z: -11.88, yaw: -1.7, pieces: [['jar', -0.3, -0.05, { s: 0.92, yaw: -0.03 }], ['agave', 0.55, 0.05, { s: 0.93, yaw: 0.26 }], ['pot', -0.9, 0.45, { s: 0.95, yaw: 0.7 }], ['stone', 0.2, 0.75, { s: 0.7, yaw: 0.75 }]] },
    { x: 16.06, z: -28.7, yaw: -1.04, pieces: [['jar', -0.3, -0.05, { s: 0.94, yaw: -0.52 }], ['cactus', 0.55, 0.05, { s: 0.92, yaw: -0.38 }], ['agave', -0.9, 0.45, { s: 0.8, yaw: 0.31 }], ['stone', 0.2, 0.75, { s: 0.75, yaw: -0.57 }]] },
    { x: -10.9, z: -27.69, yaw: 1.31, pieces: [['jar', -0.3, -0.05, { s: 0.95, yaw: -0.01 }], ['cactus', 0.55, 0.05, { s: 0.82, yaw: 0.32 }], ['agave', -0.9, 0.45, { s: 0.76, yaw: 0.23 }], ['pot', 0.2, 0.75, { s: 0.71, yaw: -0.61 }]] },
    { x: 18.44, z: -10.56, yaw: 1.9, pieces: [['jar', -0.3, -0.05, { s: 0.91, yaw: 0.36 }], ['pot', 0.55, 0.05, { s: 0.76, yaw: -0.41 }], ['agave', -0.9, 0.45, { s: 0.79, yaw: -0.43 }], ['stone', 0.2, 0.75, { s: 0.77, yaw: 0.12 }]] },
    { x: -4.71, z: 13.83, yaw: -2.6, pieces: [['jar', -0.3, -0.05, { s: 0.91, yaw: 0.57 }], ['pot', 0.55, 0.05, { s: 0.85, yaw: -0.2 }], ['agave', -0.9, 0.45, { s: 0.92, yaw: -0.75 }], ['pebbles', 0.2, 0.75, { s: 0.8, yaw: -0.7 }]] },
    { x: -0.85, z: -29.52, yaw: -1.07, pieces: [['jar', -0.3, -0.05, { s: 1.09, yaw: 0.53 }], ['cactus', 0.55, 0.05, { s: 0.93, yaw: 0.42 }], ['agave', -0.9, 0.45, { s: 0.81, yaw: 0.75 }], ['pebbles', 0.2, 0.75, { s: 0.91, yaw: -0.4 }]] },
    { x: 34.22, z: -17.54, yaw: -1.32, pieces: [['boulder', -0.3, -0.05, { s: 0.92, yaw: -0.37 }], ['agave', 0.55, 0.05, { s: 0.87, yaw: 0.28 }], ['pot', -0.9, 0.45, { s: 0.79, yaw: 0.17 }], ['stone', 0.2, 0.75, { s: 0.76, yaw: -0.15 }]] },
    { x: 7.16, z: -31.54, yaw: 1.19, pieces: [['boulder', -0.3, -0.05, { s: 0.94, yaw: 0.49 }], ['pot', 0.55, 0.05, { s: 0.85, yaw: -0.64 }], ['cactus', -0.9, 0.45, { s: 0.76, yaw: -0.65 }], ['pebbles', 0.2, 0.75, { s: 0.98, yaw: 0.48 }]] },
    { x: 3.73, z: -14.11, yaw: 0.68, pieces: [['boulder', -0.3, -0.05, { s: 1, yaw: 0.77 }], ['pot', 0.55, 0.05, { s: 0.86, yaw: -0.04 }], ['cactus', -0.9, 0.45, { s: 0.8, yaw: -0.8 }], ['stone', 0.2, 0.75, { s: 0.9, yaw: -0.1 }]] },
  ],
  stacks: [
    { id: 'c-low', x: -26, z: 9, kind: 'low' },
    { id: 'c-high', x: -27.6, z: 9.8, kind: 'high', label: 'the stockman’s crates', vantage: true },
    { id: 'm-bales', x: -4, z: 15, kind: 'bales' },
    { id: 'm-barrel', x: 3, z: -15, kind: 'barrel' },
    { id: 'g-low', x: 20, z: -22, kind: 'low' },
    { id: 'g-high', x: 21.6, z: -22.8, kind: 'high', label: 'the grove crates', vantage: true },
    { id: 's-bales', x: 37, z: 1, kind: 'bales' },
    { id: 'n-low', x: 6, z: -32, kind: 'low' },
  ],
  finds: [
    { id: 'wc-feather', x: 0, z: 0, on: 'c-high', label: 'a grey feather' },
    { id: 'wc-gumnut', x: 0, z: 0, on: 'g-high', label: 'a gumnut' },
    { id: 'wc-pebble', x: -8, z: 2, label: 'a red pebble' },
    { id: 'wc-bark', x: 4, z: -18, label: 'a curl of bark' },
    { id: 'wc-bead', x: 14, z: 18, label: 'a green glass bead' },
    { id: 'wc-button', x: 40, z: -20, label: 'a brass button' },
    { id: 'wc-shell', x: -40, z: 28, label: 'a creek shell' },
    { id: 'wc-seed', x: 43, z: 12, label: 'a wattle seed pod' },
  ],
  scenics: [
    { id: 'wc-bluff', x: -10, z: -20, label: 'Leaning Rock' },
    { id: 'wc-billabong', x: -8, z: 28, label: 'the billabong' },
    { id: 'wc-grove', x: 22, z: -17, label: 'the blue gum grove' },
    { id: 'wc-station', x: 18, z: 12, label: 'the windmill and the station' },
    { id: 'wc-plain', x: 40, z: 6, label: 'the long red plain' },
  ],
  animals: [
    { type: 'frog', x: -12, z: 30 }, { type: 'frog', x: -30, z: 31 }, { type: 'frog', x: -22, z: 21 },
    { type: 'mouse', x: -2, z: 4 }, { type: 'mouse', x: 12, z: -3 }, { type: 'mouse', x: -14, z: -12 },
    { type: 'bird', x: 4, z: 20 }, { type: 'bird', x: -20, z: 10 }, { type: 'bird', x: 34, z: -8 },
    { type: 'butterfly', x: 2, z: -2 }, { type: 'butterfly', x: -8, z: 18 }, { type: 'butterfly', x: 26, z: 2 },
  ],
  moments: [
    { id: 'wc-bird-laugh', label: 'a bird laughing in the gums', x: 15, z: -20, from: { x: 17, z: -16 }, type: 'bird' },
    { id: 'wc-frog-leap', label: 'a frog leaping into the pool', x: -18, z: 29, from: { x: -14, z: 25 }, type: 'frog' },
  ],
  tips: [
    { x: -9, z: 23, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 9, z: -10.5, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 15, z: -12.5, piece: 'bucket', prompt: 'Roll the bucket' },
  ],
  boxes: [{ x: -14, z: 6 }, { x: 24, z: -6 }],
  yarn: [{ x: 6, z: 14 }, { x: -2, z: -22 }],
  playthings: [ // a stock bell by the start, a ball, a pump by the billabong, a heap of gum leaves, hop stones, a telescope
    { id: 'wc-bell', kind: 'bell', x: -35, z: 9, yaw: Math.PI / 2 },
    { id: 'wc-ball', kind: 'ball', x: -31, z: 1, roam: 3 },
    { id: 'wc-pump', kind: 'pump', x: -4, z: 24 },
    { id: 'wc-pile', kind: 'pile', x: 4, z: -25, c: 0x9aa05a },
    { id: 'wc-stones', kind: 'stones', x: 12, z: 21 },
    { id: 'wc-telescope', kind: 'telescope', x: 40, z: -6, yaw: Math.PI / 2, looks: ['wc-bluff', 'wc-grove', 'wc-station'] },
  ],
  strayCap: 3,
  strayHomes: [{ x: -34, z: 14, roam: 4 }, { x: 4, z: 8, roam: 4 }, { x: 12, z: -16, roam: 4 }],
};
Object.freeze(PLAN);
