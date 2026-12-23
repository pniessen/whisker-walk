// LIVELY PLAN: ALPINE VILLAGE (a high meadow village, about 7,900 m² she can walk). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Dairy and farm things only: churns, cheese crates, hay, firewood, pails and tools, on the meadow round the chalets and up the slope to the rock wall.
// The village lanes in the middle stay open; the small things sit on the meadow edges and the upper pasture. No people, no bells added (the story's bells are alpinelife.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'alpine',
  clusters: [
    { x: -30, z: 30, pieces: [['crate', 0, 0], ['barrel', 0.9, 0], ['bucket', -0.7, 0.3]] },
    { x: -30, z: 6, yaw: 0.4, pieces: [['logs', 0, 0], ['tool', 0.9, 0.2], ['bucket', -0.8, 0]] },
    { x: -8, z: 6, pieces: [['bale', 0, 0], ['basket', 0.8, 0.1], ['sack', -0.7, 0.2]] },
    { x: 12, z: 6, yaw: -0.3, pieces: [['barrel', 0, 0], ['barrel', 0.7, 0.3], ['bucket', -0.7, 0]] },
    { x: 30, z: 30, pieces: [['crate', 0, 0], ['crate', 0.7, 0.1, { s: 0.8 }], ['jar', -0.6, 0.3]] },
    { x: 30, z: 6, pieces: [['bale', 0, 0], ['bucket', 0.9, 0.2], ['tool', -0.9, 0]] },
    { x: -36, z: -12, pieces: [['logs', 0, 0], ['logs', 0.2, 0.7, { s: 0.8 }], ['tool', 1, 0]] },
    { x: -14, z: -20, yaw: 0.5, pieces: [['basket', 0, 0], ['sack', 0.7, 0], ['broom', -0.6, 0.2]] },
    { x: 10, z: -16, pieces: [['crate', 0, 0], ['jar', 0.7, 0.2], ['bucket', -0.7, 0]] },
    { x: 32, z: -4, pieces: [['barrel', 0, 0], ['basket', 0.8, 0.2], ['rope', -0.7, 0.3]] },
    { x: -24, z: -32, pieces: [['bale', 0, 0], ['bale', 0.8, 0.3, { s: 0.8 }], ['tool', -0.9, 0]] },
    { x: 8, z: -36, pieces: [['logs', 0, 0], ['bucket', 0.9, 0.1], ['sack', -0.7, 0.4]] },
    { x: -12, z: 38, pieces: [['crate', 0, 0, { s: 0.8 }], ['basket', 0.7, 0], ['bucket', -0.6, 0.2]] },
    { x: 24, z: 41, pieces: [['barrel', 0, 0], ['jar', 0.7, 0], ['rope', -0.6, 0.2]] },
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
