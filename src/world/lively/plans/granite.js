// LIVELY PLAN: GRANITE VALLEY (an invented big-wall valley, 110 x 76 m). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Small things for a camp-and-meadow walk: crates, bales, tools and planks by the paths, finds a jay or a deer might leave (cones, feathers, a shed antler), squirrels in the
// grove, frogs on the river's banks, marmot-country rabbits on the east meadow. Everything stands on the meadow (flat, 0 m), clear of the river, the pool, the camp, the gadgets, the hop
// stones and the paths' middles (graniteplan.js). Rulings of the design (docs/superpowers/specs/2026-12-10-yosemite-design.md) kept: no real names, nothing frightens her, no food left out
// for wild animals (no spread, no trout, no jar anywhere in this file), the bear and the pikas stay as the world's own life draws them.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'granite',
  family: 'wild',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -16.96, z: 3.96, yaw: 1.97, pieces: [['mossrock', -0.3, -0.05], ['stone', -0.3, 1, { s: 0.93, yaw: -0.74 }], ['branch', 0.6, -0.35, { yaw: -0.59 }]] },
    { x: 30.75, z: -12.93, yaw: -1.51, pieces: [['mossrock', -0.3, -0.05], ['branch', -0.3, 1, { s: 0.88, yaw: 0.78 }], ['stick', 0.6, -0.35, { yaw: 0.28 }]] },
    { x: 4.47, z: -2.64, yaw: -2.34, pieces: [['mossrock', -0.3, -0.05], ['stone', 0.2, 0.75, { s: 0.71, yaw: -0.08 }], ['stick', 0.6, -0.35, { yaw: -0.44 }]] },
    { x: 36.51, z: 4.38, yaw: -2.39, pieces: [['boulder', -0.3, -0.05, { s: 1.08, yaw: -0.41 }], ['stone', 0.9, 0.6, { s: 0.7, yaw: -0.58 }], ['stick', 0.6, -0.35, { yaw: -0.46 }]] },
    { x: 38.56, z: -16.11, yaw: -0.99, pieces: [['boulder', -0.3, -0.05, { s: 0.97, yaw: -0.02 }], ['branch', 0.9, 0.6, { s: 0.7, yaw: -0.05 }], ['stick', 0.6, -0.35, { yaw: 0.07 }]] },
    { x: -10.78, z: 7.39, yaw: -2.92, pieces: [['boulder', -0.3, -0.05, { s: 1.03, yaw: 0.42 }], ['branch', 0.2, 0.75, { s: 0.91, yaw: -0.5 }], ['stick', 0.6, -0.35, { yaw: 0.38 }]] },
    { x: 28.03, z: -19.55, yaw: 0.6, pieces: [['mossrock', -0.3, -0.05], ['branch', 0.2, 0.75, { s: 0.84, yaw: -0.05 }], ['stick', 0.6, -0.35, { yaw: -0.15 }]] },
    { x: -19.32, z: 10.61, yaw: 0.81, pieces: [['boulder', -0.3, -0.05, { s: 1.07, yaw: 0.27 }], ['branch', 0.9, 0.6, { s: 0.88, yaw: 0.16 }], ['stick', 0.6, -0.35, { yaw: -0.34 }]] },
  ],
  stacks: [
    { id: 'a-low', x: -8, z: 24, kind: 'low' },
    { id: 'a-high', x: -6.4, z: 24.8, kind: 'high', label: 'the meadow crates', vantage: true },
    { id: 'b-low', x: 40, z: 3, kind: 'low' },
    { id: 'b-high', x: 41.6, z: 3.8, kind: 'high', label: 'the east meadow crates', vantage: true },
    { id: 'bales', x: 6, z: 28, kind: 'bales' },
    { id: 'barrel', x: 30, z: 29, kind: 'barrel' },
    { id: 'low-3', x: -2, z: 9, kind: 'low' },
    { id: 'low-4', x: 32, z: -13, kind: 'low' },
    { id: 'bales-2', x: -24, z: 28, kind: 'bales' },
  ],
  finds: [
    { id: 'gr-cone', x: 0, z: 0, on: 'b-high', label: 'a big pine cone' },
    { id: 'gr-jay', x: 0, z: 0, on: 'a-high', label: 'a blue jay feather' },
    { id: 'gr-acorn', x: -34, z: 20, label: 'a shiny acorn' },
    { id: 'gr-pebble', x: 4, z: 16, label: 'a smooth river pebble' },
    { id: 'gr-antler', x: 44, z: -7, label: 'a shed deer antler' },
    { id: 'gr-flower', x: 9, z: -10, label: 'a yellow meadow flower' },
    { id: 'gr-moss', x: 20, z: 10, label: 'a mossy stone' },
    { id: 'gr-quartz', x: -40, z: 5, label: 'a sparkly bit of quartz' },
  ],
  scenics: [
    { id: 'gr-valley', x: -34, z: 23, label: 'the whole valley from the ramp' },
    { id: 'gr-wall', x: -30, z: 0, label: 'the great wall' },
    { id: 'gr-falls', x: 18, z: -24, label: 'the falls and the pool' },
    { id: 'gr-dome', x: 46, z: 4, label: 'the far dome' },
    { id: 'gr-grove', x: 38, z: 27, label: 'the grove of giant trees' },
  ],
  animals: [
    { type: 'squirrel', x: 44, z: 27 }, { type: 'squirrel', x: 31, z: 32 },
    { type: 'frog', x: -30, z: -0.5 }, { type: 'frog', x: -19, z: -0.5 }, { type: 'frog', x: 8, z: -9 },
    { type: 'rabbit', x: 22, z: 4 }, { type: 'rabbit', x: -40, z: 12 }, { type: 'rabbit', x: 36, z: 12 },
    { type: 'mouse', x: -10, z: 14 }, { type: 'mouse', x: 16, z: 24 },
    { type: 'bird', x: 0, z: 24 }, { type: 'bird', x: -22, z: 2 },
    { type: 'butterfly', x: -4, z: 4 }, { type: 'butterfly', x: 26, z: 14 },
  ],
  moments: [
    { id: 'gr-squirrel', label: 'a squirrel chattering from the grove', x: 40, z: 29, from: { x: 36, z: 24 }, type: 'squirrel' },
    { id: 'gr-frog-plop', label: 'a frog plopping into the river', x: -26, z: -0.5, from: { x: -26, z: 3 }, type: 'frog' },
  ],
  tips: [
    { x: -12, z: 20, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 12, z: 24, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -38, z: 8, piece: 'bucket', prompt: 'Roll the bucket' },
  ],
  boxes: [{ x: -30, z: 24 }, { x: 20, z: 26 }],
  yarn: [{ x: -2, z: 14 }, { x: 40, z: 16 }],
  playthings: [ // a bell by the start, a ball on the meadow, a windmill, wind chimes, a heap of leaves, a telescope toward the wall
    { id: 'gr-bell', kind: 'bell', x: -40, z: 22 },
    { id: 'gr-ball', kind: 'ball', x: 4, z: 24, roam: 3 },
    { id: 'gr-windmill', kind: 'windmill', x: 34, z: 8 },
    { id: 'gr-chimes', kind: 'chimes', x: -34, z: 4 },
    { id: 'gr-pile', kind: 'pile', x: 40, z: -8, c: 0xc9a85c },
    { id: 'gr-telescope', kind: 'telescope', x: -12, z: 1, yaw: -Math.PI / 2, looks: ['gr-wall', 'gr-falls', 'gr-dome'] },
  ],
  strayCap: 3,
  strayHomes: [{ x: -6, z: 20, roam: 3 }, { x: 24, z: 12, roam: 3 }, { x: -38, z: 6, roam: 3 }],
};
Object.freeze(PLAN);
