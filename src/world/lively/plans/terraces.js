// LIVELY PLAN: ANDEAN TERRACES (an invented mist-terrace place, 60 x 60 m). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Small things for a quiet hill farm: crates, bales, buckets, tools and planks on the terraces' flat tops; finds a condor or a llama might leave; frogs at the pool,
// vizcachas (the rabbit) in the walls, small birds in the ichu grass. Everything stands on a terrace top (the ground's own height), clear of the copings, the stairs, the bridge,
// the groves, the pen, the store and the standing stone (terracesplan.js). Rulings of the design (docs/superpowers/specs/2026-12-09-andean-terraces-design.md) kept: nothing
// frightens her, no drop she could fall from, no religious object as a toy, a perch, a find or a thing to tip, no real names.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'terraces',
  family: 'pueblo',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 12.02, z: -11.87, yaw: 1.05, pieces: [['mossrock', -0.3, -0.05], ['stone', -0.3, 1, { s: 0.74, yaw: -0.21 }], ['broom', 0.6, -0.35, { yaw: 0.15 }]] },
    { x: -9.85, z: 5.05, yaw: 1.52, pieces: [['crate', -0.3, -0.05, { s: 1, yaw: 0.24 }], ['stone', -0.3, 1, { s: 0.97, yaw: 0.78 }], ['broom', 0.6, -0.35, { yaw: -0.76 }]] },
    { x: 14.31, z: 26.21, yaw: 0.25, pieces: [['mossrock', -0.3, -0.05], ['stone', -0.3, 1, { s: 0.97, yaw: 0.13 }], ['broom', 0.6, -0.35, { yaw: 0.26 }]] },
    { x: 16.8, z: 4.35, yaw: -2.22, pieces: [['mossrock', -0.3, -0.05], ['stone', -0.3, 1, { s: 0.98, yaw: 0.61 }], ['broom', 0.6, -0.35, { yaw: -0.28 }]] },
    { x: 16.23, z: -4.77, yaw: 0.18, pieces: [['crate', -0.3, -0.05, { s: 0.93, yaw: -0.12 }], ['stone', 0.9, 0.6, { s: 0.84, yaw: 0.26 }], ['broom', 0.6, -0.35, { yaw: -0.06 }]] },
    { x: -16.15, z: -3.02, yaw: 0.71, pieces: [['mossrock', -0.3, -0.05], ['stone', -0.3, 1, { s: 1, yaw: -0.12 }], ['broom', 0.6, -0.35, { yaw: -0.58 }]] },
    { x: 10.62, z: 7.67, yaw: 1.79, pieces: [['mossrock', -0.3, -0.05], ['stone', -0.3, 1, { s: 0.99, yaw: -0.65 }], ['broom', 0.6, -0.35, { yaw: 0.3 }]] },
    { x: -13.88, z: 15.27, yaw: 1.31, pieces: [['jar', -0.3, -0.05, { s: 0.96, yaw: 0.47 }], ['stone', -0.3, 1, { s: 0.91, yaw: -0.61 }], ['broom', 0.6, -0.35, { yaw: -0.32 }]] },
  ],
  stacks: [
    { id: 'a-low', x: -21, z: 4, kind: 'low' },
    { id: 'a-high', x: -19.4, z: 4.8, kind: 'high', label: 'the terrace crates', vantage: true },
    { id: 'b-low', x: 3, z: -22, kind: 'low' },
    { id: 'b-high', x: 4.6, z: -22.8, kind: 'high', label: 'the high terrace crates', vantage: true },
    { id: 't1-bales', x: 14, z: 25, kind: 'low' },
    { id: 't1-barrel', x: -24, z: 27, kind: 'barrel' },
    { id: 't3-low', x: 16, z: -6, kind: 'low' },
    { id: 't4-low', x: -14, z: -15, kind: 'low' },
  ],
  finds: [
    { id: 'tl-feather', x: 0, z: 0, on: 'b-high', label: 'a condor feather' },
    { id: 'tl-maize', x: 0, z: 0, on: 'a-high', label: 'a blue maize kernel' },
    { id: 'tl-pebble', x: -4, z: 19, label: 'a round river pebble' },
    { id: 'tl-quinoa', x: 4, z: 3, label: 'a head of quinoa' },
    { id: 'tl-wool', x: -3, z: -11.5, label: 'a tuft of llama wool' },
    { id: 'tl-cord', x: -12, z: -1.5, label: 'a bit of plaited cord' },
    { id: 'tl-ichu', x: 26, z: 17, label: 'a knot of ichu grass' },
    { id: 'tl-shell', x: -18, z: 26, label: 'a smooth pool stone' },
  ],
  scenics: [
    { id: 'tl-pool', x: -9, z: 25, label: 'the pool on the water terrace' },
    { id: 'tl-bridge', x: -4, z: -1, label: 'the rope bridge over the gap' },
    { id: 'tl-pen', x: 0, z: -10.5, label: 'the llama pen' },
    { id: 'tl-store', x: 15, z: 9, label: 'the maize store' },
    { id: 'tl-high', x: 0, z: -20.5, label: 'the high terrace and the mist' },
  ],
  animals: [
    { type: 'frog', x: -18, z: 20 }, { type: 'frog', x: -12, z: 24.5 }, { type: 'frog', x: -10, z: 19 },
    { type: 'rabbit', x: -2, z: 7.5 }, { type: 'rabbit', x: 22, z: 8 }, { type: 'rabbit', x: -3, z: -12.5 },
    { type: 'mouse', x: 22, z: 26 }, { type: 'mouse', x: 8, z: -21 },
    { type: 'bird', x: 0, z: 18 }, { type: 'bird', x: 14, z: -17 },
    { type: 'butterfly', x: -14, z: 9 }, { type: 'butterfly', x: -24, z: 22 },
  ],
  moments: [
    { id: 'tl-vizcacha', label: 'a vizcacha peeping out of the wall', x: 5, z: 3.5, from: { x: 2, z: 5.5 }, type: 'rabbit' },
    { id: 'tl-frog-plop', label: 'a frog plopping into the pool', x: -17, z: 23, from: { x: -12, z: 27 }, type: 'frog' },
  ],
  tips: [
    { x: 3, z: 22, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -9, z: 9, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -5, z: -13.5, piece: 'bucket', prompt: 'Roll the bucket' },
  ],
  boxes: [{ x: 10, z: 26 }, { x: -22, z: 9.5 }],
  yarn: [{ x: -6, z: 6 }, { x: 6, z: 19 }],
  playthings: [ // a bell by the start, a ball, a pump by the pool, wind chimes, a heap of straw, a telescope on the high terrace
    { id: 'tl-bell', kind: 'bell', x: -6, z: 23 },
    { id: 'tl-ball', kind: 'ball', x: 8, z: 19, roam: 3 },
    { id: 'tl-pump', kind: 'pump', x: -22, z: 22 },
    { id: 'tl-chimes', kind: 'chimes', x: 10, z: 3.5 },
    { id: 'tl-pile', kind: 'pile', x: 7, z: -5.5, c: 0xc9a85c },
  ],
  strayCap: 3,
  strayHomes: [{ x: 22, z: 20, roam: 3 }, { x: -2, z: 4, roam: 3 }, { x: -4, z: -12, roam: 3 }],
};
Object.freeze(PLAN);
