// LIVELY PLAN: BAMBOO MIST (an 84 x 66 m foggy grove: a boardwalk loop, a stream, a pond and a little stilt hut). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything is the grove keeper's own plain small stuff: baskets, jars, pots, buckets, ropes, planks, sacks, crates, brooms, stools. No people, no temple parts (no gate, lantern, shrine, koi,
// raked sand, tea ceremony, gong, prayer bell or flags), no ride-or-climb chain, no writing, plain English names, no bell of any kind (docs/superpowers/specs/2026-12-10-bamboo-mist-design.md).
// Everything sits beside the boardwalk, never on it, clear of the stream, the pond, the hut's clearing, the chime posts, the heron post, the lookout and the five boulders.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'bamboo',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -5.09, z: 6.35, yaw: -0.38, pieces: [['boulder', -0.3, -0.05, { s: 0.93, yaw: -0.74 }], ['stump', 0.55, 0.05, { s: 0.82, yaw: -0.44 }], ['mossrock', -0.9, 0.45, { s: 0.9, yaw: 0.77 }], ['fern', 0.2, 0.75, { s: 0.8, yaw: -0.16 }], ['stone', 0.9, 0.6, { s: 0.71, yaw: 0.12 }], ['mushrooms', -0.3, 1, { s: 0.95, yaw: 0.14 }]] },
    { x: 6.54, z: -7.26, yaw: 2.74, pieces: [['boulder', -0.3, -0.05, { s: 1.06, yaw: 0.48 }], ['stump', 0.55, 0.05, { s: 0.82, yaw: -0.11 }], ['mossrock', -0.9, 0.45, { s: 0.93, yaw: -0.47 }], ['stone', 0.2, 0.75, { s: 0.89, yaw: -0.46 }], ['mushrooms', 0.9, 0.6, { s: 0.94, yaw: 0.07 }], ['stone', -0.3, 1, { s: 0.88, yaw: -0.33 }], ['stick', 0.6, -0.35, { yaw: 0.09 }]] },
    { x: 28.88, z: -8.27, yaw: -1.81, pieces: [['crate', -0.3, -0.05, { s: 0.96, yaw: 0.46 }], ['stump', 0.55, 0.05, { s: 0.9, yaw: -0.48 }], ['mossrock', -0.9, 0.45, { s: 0.86, yaw: -0.66 }], ['mushrooms', 0.2, 0.75, { s: 0.8, yaw: -0.51 }], ['stone', 0.9, 0.6, { s: 0.93, yaw: -0.5 }], ['stone', -0.3, 1, { s: 0.86, yaw: 0.54 }], ['broom', 0.6, -0.35, { yaw: 0.54 }]] },
    { x: -9.99, z: -2.59, yaw: -2.11, pieces: [['boulder', -0.3, -0.05, { s: 0.95, yaw: -0.77 }], ['stump', 0.55, 0.05, { s: 0.91, yaw: 0.52 }], ['jar', -0.9, 0.45, { s: 0.93, yaw: -0.23 }], ['fern', 0.2, 0.75, { s: 0.88, yaw: 0.21 }], ['stone', 0.9, 0.6, { s: 0.73, yaw: 0.31 }], ['stone', -0.3, 1, { s: 0.87, yaw: 0.11 }]] },
    { x: 24.96, z: 23.31, yaw: 2.69, pieces: [['boulder', -0.3, -0.05, { s: 1.09, yaw: 0.78 }], ['stump', 0.55, 0.05, { s: 0.76, yaw: -0.45 }], ['mossrock', -0.9, 0.45, { s: 0.84, yaw: -0.12 }], ['mushrooms', 0.2, 0.75, { s: 0.94, yaw: -0.39 }], ['fern', 0.9, 0.6, { s: 0.93, yaw: -0.2 }], ['stone', -0.3, 1, { s: 0.73, yaw: -0.11 }]] },
    { x: -9.97, z: 12.87, yaw: -0.84, pieces: [['crate', -0.3, -0.05, { s: 0.97, yaw: 0.61 }], ['jar', 0.55, 0.05, { s: 0.9, yaw: -0.71 }], ['mossrock', -0.9, 0.45, { s: 0.87, yaw: 0.51 }], ['fern', 0.2, 0.75, { s: 0.87, yaw: -0.69 }], ['stone', 0.9, 0.6, { s: 0.84, yaw: 0.31 }], ['mushrooms', -0.3, 1, { s: 0.72, yaw: 0.13 }]] },
    { x: -30.75, z: 8.37, yaw: 0.7, pieces: [['boulder', -0.3, -0.05, { s: 0.99, yaw: 0.59 }], ['stump', 0.55, 0.05, { s: 0.91, yaw: 0.46 }], ['jar', -0.9, 0.45, { s: 0.92, yaw: 0.75 }], ['mushrooms', 0.2, 0.75, { s: 0.82, yaw: -0.32 }], ['fern', 0.9, 0.6, { s: 0.74, yaw: 0.25 }]] },
    { x: -24.62, z: 15.78, yaw: -2.67, pieces: [['boulder', -0.3, -0.05, { s: 0.91, yaw: 0.46 }], ['mossrock', 0.55, 0.05, { s: 0.9, yaw: 0.52 }], ['jar', -0.9, 0.45, { s: 0.9, yaw: -0.56 }], ['mushrooms', 0.2, 0.75, { s: 0.97, yaw: 0.44 }], ['fern', 0.9, 0.6, { s: 0.73, yaw: 0.33 }]] },
    { x: 20.31, z: 5.79, yaw: -0.49, pieces: [['boulder', -0.3, -0.05, { s: 0.94, yaw: 0.13 }], ['stump', 0.55, 0.05, { s: 0.93, yaw: 0.38 }], ['mossrock', -0.9, 0.45, { s: 0.82, yaw: 0.16 }], ['mushrooms', 0.2, 0.75, { s: 0.89, yaw: -0.54 }], ['fern', 0.9, 0.6, { s: 0.98, yaw: -0.12 }], ['stone', -0.3, 1, { s: 0.8, yaw: -0.2 }]] },
    { x: 20.12, z: 28.8, yaw: -0.07, pieces: [['boulder', -0.3, -0.05, { s: 0.98, yaw: -0.35 }], ['jar', 0.55, 0.05, { s: 0.91, yaw: -0.21 }], ['stump', -0.9, 0.45, { s: 0.8, yaw: 0.03 }], ['fern', 0.2, 0.75, { s: 0.75, yaw: 0.7 }], ['stone', 0.9, 0.6, { s: 0.94, yaw: 0.54 }], ['stone', -0.3, 1, { s: 0.84, yaw: -0.11 }]] },
    { x: 14.22, z: 9.36, yaw: 2.31, pieces: [['boulder', -0.3, -0.05, { s: 0.99, yaw: 0.34 }], ['mossrock', 0.55, 0.05, { s: 0.81, yaw: -0.37 }], ['stump', -0.9, 0.45, { s: 0.8, yaw: -0.14 }], ['fern', 0.2, 0.75, { s: 0.71, yaw: 0.62 }], ['stone', 0.9, 0.6, { s: 0.86, yaw: -0.15 }], ['stone', -0.3, 1, { s: 0.88, yaw: 0.34 }], ['broom', 0.6, -0.35, { yaw: 0.08 }]] },
  ],
  stacks: [
    { id: 'bb-low', x: -38, z: 10, kind: 'low' },
    { id: 'bb-high', x: -39.4, z: 10.8, kind: 'high', label: 'the mossy crates', vantage: true },
    { id: 'bb-bales', x: -24, z: 17, kind: 'bales' },
    { id: 'bb-logs', x: -9, z: 12, kind: 'logs' },
    { id: 'bb-barrel', x: -9, z: -2, kind: 'barrel' },
    { id: 'bb-low2', x: -20, z: -8, kind: 'low' },
    { id: 'bb-high2', x: -21.4, z: -7.2, kind: 'high', label: 'the quiet crates', vantage: true },
    { id: 'bb-bales2', x: 6, z: -6, kind: 'bales' },
    { id: 'bb-logs2', x: 3, z: -21, kind: 'logs' },
    { id: 'bb-barrel2', x: 30, z: -8, kind: 'barrel' },
    { id: 'bb-bales3', x: 31, z: 10, kind: 'bales' },
  ],
  finds: [
    { id: 'bb-feather', x: 0, z: 0, on: 'bb-high', label: 'a speckled feather' },
    { id: 'bb-seedpod', x: 0, z: 0, on: 'bb-high2', label: 'a round seed pod' },
    { id: 'bb-leaf', x: -29, z: 17.5, label: 'a long bamboo leaf' },
    { id: 'bb-pebble', x: -10, z: 6.5, label: 'a smooth river pebble' },
    { id: 'bb-fern', x: 4, z: 17, label: 'a curled fern tip' },
    { id: 'bb-shell', x: 24, z: -4, label: 'a little snail shell' },
    { id: 'bb-sprout', x: -2, z: -19, label: 'a pale bamboo shoot' },
    { id: 'bb-moss', x: 16, z: -9, label: 'a soft green moss tuft' },
  ],
  scenics: [
    { id: 'bb-stream', x: -10, z: 8, label: 'the shallow stream' },
    { id: 'bb-fog', x: 12, z: -11, label: 'the fog bank' },
    { id: 'bb-pond', x: 8, z: 17, label: 'the quiet pond' },
    { id: 'bb-hut', x: 17, z: 29, label: 'the little hut' },
    { id: 'bb-lookout', x: -2, z: -21, label: 'the grove lookout' },
  ],
  animals: [
    { type: 'frog', x: 9, z: 21 }, { type: 'frog', x: 19, z: 21 }, { type: 'duck', x: 14, z: 17 },
    { type: 'bird', x: -30, z: -5 }, { type: 'bird', x: 20, z: -20 }, { type: 'bird', x: -20, z: 22 },
    { type: 'butterfly', x: -12, z: 15 }, { type: 'butterfly', x: 8, z: 8 }, { type: 'butterfly', x: 28, z: 20 },
    { type: 'mouse', x: -24, z: -2 }, { type: 'mouse', x: 10, z: -18 }, { type: 'mouse', x: 30, z: -14 },
  ],
  moments: [
    { id: 'bb-pond-frog', label: 'a frog by the pond', x: 9, z: 21.5, from: { x: 7, z: 24 }, type: 'frog' },
    { id: 'bb-stream-bird', label: 'a bird by the stream', x: -9, z: 7, from: { x: -10, z: 10 }, type: 'bird' },
  ],
  tips: [
    { x: -19, z: 20, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 13, z: -6, piece: 'basket', prompt: 'Push the basket' },
    { x: -15, z: -14, piece: 'pot', prompt: 'Tip the pot' },
  ],
  boxes: [{ x: -27, z: 22 }, { x: 9, z: -3 }],
  yarn: [{ x: -6, z: 16 }, { x: 26, z: -11 }],
  playthings: [ // a ball on the landing's grass, a pump, a pulley, a windmill, a seesaw, a springy branch and a pile of leaves
    { id: 'bb-ball', kind: 'ball', x: -30, z: 21, roam: 2, c: 0xc8d4a0 },
    { id: 'bb-pump', kind: 'pump', x: -8, z: 9 },
    { id: 'bb-pulley', kind: 'pulley', x: -26, z: 6 },
    { id: 'bb-windmill', kind: 'windmill', x: 18, z: -5 },
    { id: 'bb-seesaw', kind: 'seesaw', x: 30, z: 15 },
    { id: 'bb-branch', kind: 'branch', x: 8, z: -14 },
    { id: 'bb-pile', kind: 'pile', x: -5, z: 24 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -26, z: 24, roam: 4 }, { x: -8, z: 6, roam: 4 }, { x: 18, z: -9, roam: 4 }, { x: 8, z: 12, roam: 4 }],
};
Object.freeze(PLAN);
