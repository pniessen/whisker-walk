// LIVELY PLAN: THE HIGHLAND LOCH (a misty glen, about 5,200 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The loch fills the middle, so the small things go on the heather slopes round it: the south glen, the west slope, the east slope by the bothy and the north strip.
// Plain labels only, no new words spoken. The bothy's own lantern is the lamb's errand, so no lantern here. Clear of the stones, the bridge, the sheep and the heron.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'scottishhighlands',
  family: 'wild',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -25.6, z: 21.03, yaw: -0.19, pieces: [['boulder', -0.3, -0.05, { s: 1.04, yaw: 0.57 }], ['stump', 0.55, 0.05, { s: 0.88, yaw: -0.48 }], ['mossrock', -0.9, 0.45, { s: 0.9, yaw: 0.48 }], ['stone', 0.2, 0.75, { s: 0.94, yaw: -0.22 }], ['branch', 0.9, 0.6, { s: 0.88, yaw: 0.15 }], ['stone', -0.3, 1, { s: 0.99, yaw: -0.48 }]] },
    { x: -30.95, z: -10.89, yaw: -2.32, pieces: [['boulder', -0.3, -0.05, { s: 1.09, yaw: -0.28 }], ['stump', 0.55, 0.05, { s: 0.75, yaw: -0.77 }], ['mossrock', -0.9, 0.45, { s: 0.91, yaw: -0.35 }], ['stone', 0.2, 0.75, { s: 0.86, yaw: -0.13 }], ['branch', 0.9, 0.6, { s: 0.82, yaw: 0.34 }], ['stone', -0.3, 1, { s: 0.88, yaw: -0.06 }]] },
    { x: -14.08, z: 4.54, yaw: 3.08, pieces: [['boulder', -0.3, -0.05, { s: 1.02, yaw: 0.44 }], ['mossrock', 0.55, 0.05, { s: 0.93, yaw: -0.33 }], ['stump', -0.9, 0.45, { s: 0.91, yaw: -0.42 }], ['stone', 0.2, 0.75, { s: 0.86, yaw: 0.63 }], ['stone', 0.9, 0.6, { s: 0.79, yaw: 0.12 }], ['stone', -0.3, 1, { s: 0.79, yaw: 0.09 }]] },
    { x: 23.51, z: 15.69, yaw: -2.87, pieces: [['boulder', -0.3, -0.05, { s: 0.92, yaw: -0.31 }], ['stump', 0.55, 0.05, { s: 0.94, yaw: -0.49 }], ['mossrock', -0.9, 0.45, { s: 0.9, yaw: 0.59 }], ['stone', 0.2, 0.75, { s: 0.84, yaw: -0.65 }], ['stone', 0.9, 0.6, { s: 0.97, yaw: 0.21 }], ['stone', -0.3, 1, { s: 0.99, yaw: -0.4 }]] },
    { x: -19.65, z: 25.4, yaw: -2.88, pieces: [['boulder', -0.3, -0.05, { s: 1.07, yaw: 0.78 }], ['mossrock', 0.55, 0.05, { s: 0.89, yaw: -0.23 }], ['stump', -0.9, 0.45, { s: 0.92, yaw: -0.33 }], ['stone', 0.2, 0.75, { s: 0.73, yaw: 0.31 }], ['branch', 0.9, 0.6, { s: 0.77, yaw: -0.1 }], ['stone', -0.3, 1, { s: 0.7, yaw: -0.14 }]] },
    { x: -29.18, z: 34.04, yaw: 1.3, pieces: [['boulder', -0.3, -0.05, { s: 0.94, yaw: 0.5 }], ['mossrock', 0.55, 0.05, { s: 0.83, yaw: -0.57 }], ['stump', -0.9, 0.45, { s: 0.92, yaw: 0.46 }], ['stone', 0.2, 0.75, { s: 0.87, yaw: 0.63 }], ['stone', 0.9, 0.6, { s: 0.87, yaw: 0.18 }], ['branch', -0.3, 1, { s: 0.97, yaw: -0.64 }]] },
    { x: 29.77, z: -31.24, yaw: -2.29, pieces: [['boulder', -0.3, -0.05, { s: 0.92, yaw: -0.62 }], ['mossrock', 0.55, 0.05, { s: 0.79, yaw: 0.05 }], ['stump', -0.9, 0.45, { s: 0.93, yaw: -0.53 }], ['branch', 0.2, 0.75, { s: 0.72, yaw: -0.73 }], ['stone', 0.9, 0.6, { s: 0.88, yaw: -0.5 }], ['stone', -0.3, 1, { s: 0.81, yaw: 0.2 }]] },
    { x: -32.29, z: 18.96, yaw: 3.04, pieces: [['boulder', -0.3, -0.05, { s: 1.03, yaw: 0.35 }], ['mossrock', 0.55, 0.05, { s: 0.85, yaw: 0.46 }], ['stump', -0.9, 0.45, { s: 0.93, yaw: 0.23 }], ['stone', 0.2, 0.75, { s: 0.78, yaw: 0.19 }], ['branch', 0.9, 0.6, { s: 0.96, yaw: -0.7 }], ['stone', -0.3, 1, { s: 0.73, yaw: -0.3 }]] },
  ],
  stacks: [
    { id: 'hl-logs1', x: -20, z: 10, kind: 'logs' },
    { id: 'hl-logs2', x: 10, z: 20, kind: 'logs' },
    { id: 'hl-low1', x: 22, z: 0, kind: 'low' },
    { id: 'hl-high1', x: 23.6, z: 0.8, kind: 'high', label: 'the peat store', vantage: true },
    { id: 'hl-low2', x: -26, z: 14, kind: 'low' },
    { id: 'hl-high2', x: -27.6, z: 14.8, kind: 'high', label: 'the stone store', vantage: true },
    { id: 'hl-barrel', x: 28, z: 6, kind: 'barrel' },
    { id: 'hl-logs3', x: -30, z: -10, kind: 'logs', label: 'the old logs', vantage: true },
    { id: 'hl-logs4', x: 26, z: -26, kind: 'logs' },
    { id: 'hl-logs5', x: -10, z: 28, kind: 'logs' },
  ],
  finds: [
    { id: 'highland-key', x: 0, z: 0, on: 'hl-high1', label: 'a worn brass key' },
    { id: 'highland-sprig', x: 0, z: 0, on: 'hl-high2', label: 'a heather sprig' },
    { id: 'highland-fern', x: -30, z: -20, label: 'a curled fern' },
    { id: 'highland-feather', x: -26, z: 26, label: 'a grey feather' }, // (off the gate-to-bothy trail: no find is offered before the story's lantern)
    { id: 'highland-pebble', x: -14, z: 0, label: 'a round pebble' },
    { id: 'highland-wool', x: 30, z: -6, label: 'a tuft of wool' },
    { id: 'highland-cone', x: -8, z: 30, label: 'a pine cone' },
    { id: 'highland-snail', x: 26, z: 24, label: 'a snail shell' },
  ],
  scenics: [
    { id: 'highland-loch', x: -12, z: -4, label: 'the still loch' },
    { id: 'highland-bothy', x: 22, z: -10, label: 'the stone bothy' },
    { id: 'highland-slope', x: -30, z: -30, label: 'the heather slope' },
    { id: 'highland-ridge', x: 0, z: -35, label: 'the far ridge' },
    { id: 'highland-stones', x: -4, z: -4, label: 'the stepping stones' },
  ],
  animals: [
    { type: 'rabbit', x: -24, z: 6 }, { type: 'rabbit', x: 24, z: 10 }, { type: 'rabbit', x: 30, z: -26 },
    { type: 'bird', x: -14, z: 22 }, { type: 'bird', x: 14, z: 12 }, { type: 'bird', x: -30, z: -4 },
    { type: 'frog', x: -14, z: -4 }, { type: 'goat', x: -32, z: -18 }, { type: 'mouse', x: 8, z: 28 },
    { type: 'butterfly', x: -20, z: 16 }, { type: 'butterfly', x: 18, z: 24 }, { type: 'duck', x: 0, z: -35 },
    { type: 'squirrel', x: 32, z: 24 },
  ],
  moments: [
    { id: 'highland-west-rabbit', label: 'a rabbit in the heather', x: -24, z: -8, from: { x: -26, z: -10 }, type: 'rabbit' },
    { id: 'highland-goat', label: 'a goat on the rocks', x: 32, z: -10, from: { x: 30, z: -8 }, type: 'goat' },
  ],
  tips: [
    { x: 22, z: -12, piece: 'bucket', prompt: 'Tip the pail' },
    { x: 10, z: 8, piece: 'basket', prompt: 'Push the basket' },
    { x: -20, z: 0, piece: 'pot', prompt: 'Tip the pot' },
  ],
  boxes: [{ x: -18, z: 6 }, { x: 16, z: 16 }],
  yarn: [{ x: -6, z: 24 }, { x: 8, z: -2 }],
  playthings: [ // things that answer (../playkinds.js), scattered so something answers within a short walk; one within sight of the start
    { id: 'scot-stones-1', kind: 'stones', x: 4, z: 28 },
    { id: 'scot-pile-2', kind: 'pile', x: -26.5, z: -3.5 },
    { id: 'scot-ball-3', kind: 'ball', x: 19, z: -30.5, roam: 2.5 },
    { id: 'scot-windmill-4', kind: 'windmill', x: 26, z: 9.5 },
    { id: 'scot-branch-5', kind: 'branch', x: -17, z: 31 },
    { id: 'scot-kite-6', kind: 'kite', x: 13.5, z: 19 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -30, z: 22, roam: 4 }, { x: 28, z: 24, roam: 4 }, { x: -16, z: 12, roam: 4 }, { x: 22, z: 6, roam: 4 }],
};
Object.freeze(PLAN);
