// LIVELY PLAN: ALPINE VILLAGE (a high meadow village, about 7,900 m² she can walk). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Dairy and farm things only: churns, cheese crates, hay, firewood, pails and tools, on the meadow round the chalets and up the slope to the rock wall.
// The village lanes in the middle stay open; the small things sit on the meadow edges and the upper pasture. No people, no bells added (the story's bells are alpinelife.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'alpine',
  family: 'farm',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -13.99, z: -20.38, yaw: 0.09, pieces: [['applecrate', -0.3, -0.05, { s: 1.08, yaw: -0.35 }], ['pumpkin', 0.55, 0.05, { s: 0.75, yaw: -0.11 }], ['milkcan', -0.9, 0.45, { s: 0.78, yaw: 0.53 }], ['stone', 0.2, 0.75, { s: 0.92, yaw: 0.51 }], ['stone', 0.9, 0.6, { s: 0.99, yaw: 0.37 }], ['stone', -0.3, 1, { s: 0.77, yaw: 0.66 }], ['tool', 0.6, -0.35, { yaw: 0.35 }]] },
    { x: 30.86, z: 7.1, yaw: -2.52, pieces: [['bale', -0.3, -0.05, { s: 1.08, yaw: -0.29 }], ['pumpkin', 0.55, 0.05, { s: 0.89, yaw: 0.43 }], ['milkcan', -0.9, 0.45, { s: 0.93, yaw: -0.49 }], ['stone', 0.2, 0.75, { s: 0.94, yaw: 0.51 }], ['stone', 0.9, 0.6, { s: 0.93, yaw: 0.62 }], ['stone', -0.3, 1, { s: 0.72, yaw: 0.21 }], ['broom', 0.6, -0.35, { yaw: -0.32 }]] },
    { x: -4.75, z: 7.84, yaw: -2.02, pieces: [['bale', -0.3, -0.05, { s: 1.01, yaw: -0.13 }], ['pumpkin', 0.55, 0.05, { s: 0.91, yaw: 0.75 }], ['sack', -0.9, 0.45, { s: 0.89, yaw: 0.77 }], ['stone', 0.2, 0.75, { s: 0.97, yaw: -0.6 }], ['stone', 0.9, 0.6, { s: 0.71, yaw: -0.69 }], ['stone', -0.3, 1, { s: 0.94, yaw: -0.06 }], ['tool', 0.6, -0.35, { yaw: 0.77 }]] },
    { x: 10.74, z: 9.58, yaw: 2.56, pieces: [['applecrate', -0.3, -0.05, { s: 0.93, yaw: 0.22 }], ['sack', 0.55, 0.05, { s: 0.77, yaw: 0.49 }], ['pumpkin', -0.9, 0.45, { s: 0.91, yaw: 0.49 }], ['stone', 0.2, 0.75, { s: 0.83, yaw: 0.55 }], ['stone', 0.9, 0.6, { s: 0.99, yaw: -0.61 }], ['stone', -0.3, 1, { s: 0.85, yaw: 0.52 }], ['tool', 0.6, -0.35, { yaw: -0.56 }]] },
    { x: 32.83, z: -0.11, yaw: -2.72, pieces: [['bale', -0.3, -0.05, { s: 1.09, yaw: -0.26 }], ['pumpkin', 0.55, 0.05, { s: 0.76, yaw: -0.2 }], ['milkcan', -0.9, 0.45, { s: 0.81, yaw: -0.36 }], ['stone', 0.2, 0.75, { s: 0.91, yaw: -0.48 }], ['stone', 0.9, 0.6, { s: 0.79, yaw: -0.28 }], ['stone', -0.3, 1, { s: 0.76, yaw: 0.5 }], ['broom', 0.6, -0.35, { yaw: 0.49 }]] },
    { x: 22.73, z: 37.16, yaw: 0.56, pieces: [['applecrate', -0.3, -0.05, { s: 1.03, yaw: 0.06 }], ['pumpkin', 0.55, 0.05, { s: 0.93, yaw: -0.42 }], ['sack', -0.9, 0.45, { s: 0.79, yaw: 0.21 }], ['stone', 0.2, 0.75, { s: 0.75, yaw: 0.06 }], ['stone', 0.9, 0.6, { s: 0.87, yaw: 0.4 }], ['stone', -0.3, 1, { s: 0.74, yaw: -0.66 }], ['broom', 0.6, -0.35, { yaw: -0.25 }]] },
    { x: 7.71, z: -31.08, yaw: 2.95, pieces: [['bale', -0.3, -0.05, { s: 0.94, yaw: -0.03 }], ['milkcan', 0.55, 0.05, { s: 0.88, yaw: 0.15 }], ['sack', -0.9, 0.45, { s: 0.83, yaw: 0.73 }], ['stone', 0.2, 0.75, { s: 0.77, yaw: -0.27 }], ['stone', 0.9, 0.6, { s: 0.72, yaw: -0.06 }], ['pumpkin', -0.3, 1, { s: 0.92, yaw: -0.62 }], ['broom', 0.6, -0.35, { yaw: -0.73 }]] },
    { x: -26.33, z: -26.38, yaw: 2.53, pieces: [['bale', -0.3, -0.05, { s: 1.03, yaw: 0.04 }], ['sack', 0.55, 0.05, { s: 0.8, yaw: -0.54 }], ['milkcan', -0.9, 0.45, { s: 0.86, yaw: 0.11 }], ['stone', 0.2, 0.75, { s: 0.94, yaw: 0.45 }], ['pumpkin', 0.9, 0.6, { s: 0.75, yaw: 0.56 }], ['stone', -0.3, 1, { s: 0.93, yaw: 0.5 }], ['broom', 0.6, -0.35, { yaw: 0.38 }]] },
    { x: 29.69, z: 38.4, yaw: -1.31, pieces: [['bale', -0.3, -0.05, { s: 0.99, yaw: -0.54 }], ['milkcan', 0.55, 0.05, { s: 0.8, yaw: 0.48 }], ['sack', -0.9, 0.45, { s: 0.79, yaw: -0.08 }], ['stone', 0.2, 0.75, { s: 0.81, yaw: -0.35 }], ['stone', 0.9, 0.6, { s: 0.93, yaw: -0.06 }], ['stone', -0.3, 1, { s: 0.84, yaw: -0.57 }], ['broom', 0.6, -0.35, { yaw: -0.04 }]] },
  ],
  stacks: [
    { id: 'w-bales', x: -34, z: 20, kind: 'bales', label: 'the hay stack', vantage: true },
    { id: 'w-logs', x: -30, z: -6, kind: 'logs' },
    { id: 'w-low', x: -26, z: -20, kind: 'low' },
    { id: 'w-high', x: -27.5, z: -20.8, kind: 'high', label: 'the hay hut roof', vantage: true },
    { id: 'e-low', x: 32, z: -24, kind: 'low' },
    { id: 'e-high', x: 33.5, z: -24.8, kind: 'high', label: 'the cheese crates', vantage: true },
    { id: 'c-barrel', x: 6, z: -8, kind: 'barrel' },
    { id: 'c-logs', x: -12, z: -10, kind: 'logs' },
    { id: 's-barrel', x: -22, z: 38, kind: 'barrel' },
    { id: 's-bales', x: 22, z: 36, kind: 'bales' },
    { id: 'n-logs', x: -6, z: -36, kind: 'logs' },
  ],
  finds: [
    { id: 'alpine-edelweiss', x: 0, z: 0, on: 'w-high', label: 'a dried flower' },
    { id: 'alpine-cowbell', x: 0, z: 0, on: 'e-high', label: 'a tiny brass bell' },
    { id: 'alpine-feather', x: -38, z: 40, label: 'a hawk feather' },
    { id: 'alpine-stone', x: 38, z: 20, label: 'a speckled stone' },
    { id: 'alpine-cone', x: -22, z: 4, label: 'a pine cone' },
    { id: 'alpine-button', x: 20, z: -8, label: 'a horn button' },
    { id: 'alpine-ribbon', x: -4, z: -24, label: 'a red ribbon' },
    { id: 'alpine-crystal', x: 14, z: -38, label: 'a clear crystal' },
  ],
  scenics: [
    { id: 'alpine-peaks', x: 0, z: -34, label: 'the high peaks' },
    { id: 'alpine-valley', x: 34, z: 36, label: 'the valley below' },
    { id: 'alpine-pasture', x: -34, z: -2, label: 'the home pasture' },
    { id: 'alpine-wall', x: 20, z: -20, label: 'the rock wall' },
    { id: 'alpine-roofs', x: -30, z: 20, label: 'the chalet roofs' },
  ],
  animals: [
    { type: 'bird', x: -36, z: 36 }, { type: 'bird', x: 36, z: 12 }, { type: 'bird', x: -8, z: -28 },
    { type: 'rabbit', x: -34, z: 2 }, { type: 'rabbit', x: 28, z: -14 }, { type: 'rabbit', x: 10, z: -28 },
    { type: 'goat', x: -38, z: -20 }, { type: 'goat', x: 36, z: -12 },
    { type: 'squirrel', x: -26, z: 14 }, { type: 'squirrel', x: 24, z: 0 },
    { type: 'butterfly', x: -16, z: 2 }, { type: 'butterfly', x: 14, z: 38 }, { type: 'butterfly', x: 0, z: -14 },
  ],
  moments: [
    { id: 'alpine-meadow-rabbit', label: 'a rabbit in the clover', x: -20, z: -6, from: { x: -24, z: -2 }, type: 'rabbit' },
    { id: 'alpine-rock-rabbit', label: 'a rabbit by the rocks', x: 22, z: -24, from: { x: 18, z: -18 }, type: 'rabbit' },
  ],
  tips: [
    { x: -26, z: 24, piece: 'bucket', prompt: 'Tip the pail' },
    { x: 26, z: 10, piece: 'jar', prompt: 'Knock the jar' },
    { x: -4, z: -14, piece: 'basket', prompt: 'Push the basket' },
    { x: 14, z: 30, piece: 'bucket', prompt: 'Tip the bucket' },
  ],
  boxes: [{ x: -24, z: 36 }, { x: 30, z: -16 }],
  yarn: [{ x: -16, z: -4 }, { x: 36, z: 24 }],
  playthings: [ // things that answer (../playkinds.js): one in sight of the start, the rest spread over the open ground
    { id: 'alpine-bell', kind: 'bell', x: -6, z: 30 },
    { id: 'alpine-cowbells', kind: 'bells', x: 24, z: 18 },
    { id: 'alpine-swing', kind: 'swing', x: -22, z: -10 },
    { id: 'alpine-chimes', kind: 'chimes', x: 18, z: -30 },
    { id: 'alpine-pump', kind: 'pump', x: -30, z: 12 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -34, z: -28, roam: 4 }, { x: 36, z: -30, roam: 4 }, { x: 38, z: 34, roam: 4 }, { x: -38, z: 28, roam: 4 }],
};
Object.freeze(PLAN);
