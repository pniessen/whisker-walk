// LIVELY PLAN: THE LONG HILL (a switchback climb from a tea house to a lookout). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Farm and village things only (baskets, bales, logs, buckets, brooms, tools, sacks), set well off the path so no stack stands near a gate post
// (the posts are never perches), and away from the work bell, the bench and the lookout. Squirrels, hares, birds and butterflies are the small life.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'hillpath',
  family: 'grove',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -12.19, z: 55.18, yaw: 0.25, pieces: [['crate', -0.3, -0.05, { s: 1.05, yaw: 0.2 }], ['jar', 0.55, 0.05, { s: 0.9, yaw: 0.16 }], ['mossrock', -0.9, 0.45, { s: 0.86, yaw: 0.64 }], ['mushrooms', 0.2, 0.75, { s: 0.95, yaw: -0.51 }]] },
    { x: 12.58, z: -61.26, yaw: -1.02, pieces: [['crate', -0.3, -0.05, { s: 0.96, yaw: 0.72 }], ['mossrock', 0.55, 0.05, { s: 0.78, yaw: -0.78 }], ['jar', -0.9, 0.45, { s: 0.79, yaw: 0.57 }], ['fern', 0.2, 0.75, { s: 0.92, yaw: 0.44 }]] },
    { x: -3.34, z: 55.28, yaw: -1.37, pieces: [['crate', -0.3, -0.05, { s: 1.02, yaw: 0.09 }], ['jar', 0.55, 0.05, { s: 0.81, yaw: -0.12 }], ['stump', -0.9, 0.45, { s: 0.91, yaw: -0.24 }], ['mushrooms', 0.2, 0.75, { s: 0.83, yaw: 0.26 }]] },
    { x: -26.76, z: 24.16, yaw: 2.68, pieces: [['boulder', -0.3, -0.05, { s: 1.05, yaw: 0.23 }], ['stump', 0.55, 0.05, { s: 0.89, yaw: -0.47 }], ['mossrock', -0.9, 0.45, { s: 0.89, yaw: -0.34 }], ['fern', 0.2, 0.75, { s: 0.95, yaw: -0.69 }], ['stone', 0.9, 0.6, { s: 0.72, yaw: 0.35 }], ['stone', -0.3, 1, { s: 0.84, yaw: -0.13 }]] },
    { x: 18.9, z: 35.34, yaw: -1.27, pieces: [['crate', -0.3, -0.05, { s: 0.98, yaw: 0.44 }], ['mossrock', 0.55, 0.05, { s: 0.79, yaw: 0.71 }], ['jar', -0.9, 0.45, { s: 0.85, yaw: 0.55 }], ['mushrooms', 0.2, 0.75, { s: 0.82, yaw: -0.03 }]] },
    { x: -26.49, z: 53.51, yaw: 2.98, pieces: [['boulder', -0.3, -0.05, { s: 1.09, yaw: -0.33 }], ['stump', 0.55, 0.05, { s: 0.93, yaw: 0.54 }], ['mossrock', -0.9, 0.45, { s: 0.93, yaw: 0.64 }], ['fern', 0.2, 0.75, { s: 0.99, yaw: 0.25 }], ['stone', 0.9, 0.6, { s: 0.76, yaw: -0.33 }], ['stone', -0.3, 1, { s: 0.88, yaw: 0.76 }]] },
    { x: 9.62, z: -54.91, yaw: 0.52, pieces: [['crate', -0.3, -0.05, { s: 0.96, yaw: 0.65 }], ['mossrock', 0.55, 0.05, { s: 0.87, yaw: 0.44 }], ['stump', -0.9, 0.45, { s: 0.85, yaw: -0.72 }], ['fern', 0.2, 0.75, { s: 0.8, yaw: 0.68 }]] },
    { x: -17.01, z: 60.6, yaw: -2.59, pieces: [['boulder', -0.3, -0.05, { s: 1.02, yaw: -0.09 }], ['mossrock', 0.55, 0.05, { s: 0.77, yaw: -0.21 }], ['jar', -0.9, 0.45, { s: 0.89, yaw: -0.52 }], ['fern', 0.2, 0.75, { s: 0.9, yaw: -0.51 }], ['stone', 0.9, 0.6, { s: 0.79, yaw: 0.38 }]] },
  ],
  stacks: [
    { id: 'f-low', x: -23, z: 56, kind: 'low' },
    { id: 'f-high', x: -24.4, z: 56.8, kind: 'high', label: 'the tea crates', vantage: true },
    { id: 'f-bales', x: -2, z: 55, kind: 'bales' },
    { id: 'f-logs', x: 22, z: 58, kind: 'logs' },
    { id: 'b-barrel', x: 20, z: 35, kind: 'barrel' },
    { id: 'b-bales', x: 19, z: 43, kind: 'bales' },
    { id: 'g-logs', x: -19, z: 24, kind: 'logs' },
    { id: 'g-low', x: -26, z: 13, kind: 'low' },
    { id: 'g-high', x: -27.4, z: 13.8, kind: 'high', label: 'the hay boxes', vantage: true },
    { id: 'l-low', x: 9, z: -56, kind: 'low' },
  ],
  finds: [
    { id: 'hillpath-bead', x: 0, z: 0, on: 'f-high', label: 'a glass bead' },
    { id: 'hillpath-spool', x: 0, z: 0, on: 'g-high', label: 'a spool of thread' },
    { id: 'hillpath-leaf', x: -23, z: 19, label: 'a red leaf' },
    { id: 'hillpath-acorn', x: -2, z: 36, label: 'a shiny acorn' },
    { id: 'hillpath-pebble', x: -8, z: 19.4, label: 'a round pebble' },
    { id: 'hillpath-feather', x: 9.8, z: -3.8, label: 'a brown feather' },
    { id: 'hillpath-cone', x: -7, z: -33, label: 'a small cone' },
    { id: 'hillpath-button', x: 3, z: -50, label: 'a wooden button' },
  ],
  scenics: [
    { id: 'hillpath-valley', x: 6, z: -55, label: 'the valley below' },
    { id: 'hillpath-yard', x: -9, z: 56, label: 'the tea house yard' },
    { id: 'hillpath-bamboo', x: 17, z: 38, label: 'the bamboo by the path' },
    { id: 'hillpath-grove', x: -25, z: 14, label: 'the hidden grove' },
    { id: 'hillpath-bench', x: 7, z: -6, label: 'the rest bench' },
  ],
  animals: [
    { type: 'squirrel', x: -26, z: 50 }, { type: 'squirrel', x: 20, z: 38 }, { type: 'squirrel', x: -22, z: 20 }, { type: 'squirrel', x: 26, z: 56 },
    { type: 'rabbit', x: 24, z: 50 }, { type: 'rabbit', x: -22, z: 12 }, { type: 'rabbit', x: 16, z: 42 }, { type: 'rabbit', x: -4, z: 58 },
    { type: 'bird', x: -10, z: 28 }, { type: 'bird', x: 6, z: 8 }, { type: 'bird', x: -13, z: -23 }, { type: 'bird', x: 2, z: -48 },
    { type: 'butterfly', x: 14, z: 38 }, { type: 'butterfly', x: -26, z: 16 },
  ],
  moments: [
    { id: 'hillpath-hare', label: 'a hare in the grass', x: 24, z: 46, from: { x: 20, z: 44 }, type: 'rabbit' },
    { id: 'hillpath-squirrel', label: 'a squirrel on the bank', x: -28, z: 20, from: { x: -23, z: 20 }, type: 'squirrel' },
  ],
  tips: [
    { x: -17, z: 55, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 24, z: 55, piece: 'basket', prompt: 'Push the basket' },
    { x: 17, z: 40, piece: 'broom', prompt: 'Knock the broom' },
    { x: -22, z: 22, piece: 'jar', prompt: 'Knock the jar' },
  ],
  boxes: [{ x: 24, z: 60 }, { x: -22, z: 12 }],
  yarn: [{ x: 8, z: 54 }, { x: -22, z: 16 }],
  playthings: [ // things that answer (../playkinds.js): one in sight of the start, the rest spread over the open ground
    { id: 'hillpath-chimes', kind: 'chimes', x: -8, z: 52 },
    { id: 'hillpath-drum', kind: 'drum', x: 14, z: 48 },
    { id: 'hillpath-bell', kind: 'bell', x: -6, z: 28 },
    { id: 'hillpath-windmill', kind: 'windmill', x: 12, z: 8, s: 1.2 },
    { id: 'hillpath-stones', kind: 'stones', x: -10, z: -20 },
  ],
  strayCap: 3,
  strayHomes: [{ x: -26, z: 58, roam: 3 }, { x: 22, z: 40, roam: 3 }, { x: -22, z: 20, roam: 3 }],
};
Object.freeze(PLAN);
