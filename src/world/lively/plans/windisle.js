// LIVELY PLAN: GULL CRATER ISLE (an invented island, about 5,700 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Small things for the island's own work and weather: net floats, driftwood, a fisher's stores and a few stones. Clear of the lake, the windy hill,
// the lookout, the hut and the jetty, and of Pumice, the tropicbirds, the gulls and the crab (windislelifeplan.js). No people, no statues.
// Kept light on purpose: the island's couch ceiling (test/fixtures/coop-budgets.json) is not raised, so the pieces are the cheap ones (crate, bale, net, plank, tool).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'windisle',
  family: 'harbour',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 23.62, z: -9.27, yaw: -0.19, pieces: [['barrel', -0.3, -0.05, { s: 1.09, yaw: 0.2 }], ['bollard', 0.55, 0.05, { s: 0.88, yaw: 0.06 }], ['net', -0.9, 0.45, { s: 0.8, yaw: 0.64 }], ['stone', 0.2, 0.75, { s: 0.99, yaw: -0.75 }]] },
    { x: 29.13, z: 8.68, yaw: 0.49, pieces: [['barrel', -0.3, -0.05, { s: 0.98, yaw: -0.3 }], ['bollard', 0.55, 0.05, { s: 0.9, yaw: 0.23 }], ['net', -0.9, 0.45, { s: 0.88, yaw: 0.39 }], ['stone', 0.2, 0.75, { s: 0.86, yaw: 0.71 }]] },
    { x: -19.52, z: 15.73, yaw: 2.1, pieces: [['barrel', -0.3, -0.05, { s: 0.97, yaw: 0.72 }], ['net', 0.55, 0.05, { s: 0.93, yaw: -0.04 }], ['sack', -0.9, 0.45, { s: 0.86, yaw: 0.44 }], ['stone', 0.2, 0.75, { s: 0.8, yaw: -0.75 }]] },
    { x: -3.06, z: -27.13, yaw: -0.88, pieces: [['barrel', -0.3, -0.05, { s: 1.06, yaw: 0.35 }], ['sack', 0.55, 0.05, { s: 0.8, yaw: 0.58 }], ['bollard', -0.9, 0.45, { s: 0.87, yaw: -0.44 }], ['rope', 0.2, 0.75, { s: 0.91, yaw: -0.04 }]] },
    { x: 24.94, z: 15, yaw: 2.39, pieces: [['crate', -0.3, -0.05, { s: 1, yaw: 0.59 }], ['net', 0.55, 0.05, { s: 0.8, yaw: -0.74 }], ['sack', -0.9, 0.45, { s: 0.88, yaw: -0.67 }], ['stone', 0.2, 0.75, { s: 0.71, yaw: -0.24 }]] },
    { x: 18.02, z: -14.14, yaw: -0.53, pieces: [['crate', -0.3, -0.05, { s: 1.04, yaw: 0.5 }], ['net', 0.55, 0.05, { s: 0.82, yaw: 0.3 }], ['sack', -0.9, 0.45, { s: 0.88, yaw: 0.77 }], ['stone', 0.2, 0.75, { s: 0.97, yaw: 0.64 }]] },
    { x: 30.87, z: 1.77, yaw: -1.77, pieces: [['crate', -0.3, -0.05, { s: 0.94, yaw: -0.7 }], ['sack', 0.55, 0.05, { s: 0.81, yaw: -0.35 }], ['bollard', -0.9, 0.45, { s: 0.89, yaw: -0.34 }], ['float', 0.2, 0.75, { s: 0.73, yaw: 0.4 }]] },
    { x: -7.53, z: 31.88, yaw: 3.06, pieces: [['crate', -0.3, -0.05, { s: 1.07, yaw: -0.08 }], ['bollard', 0.55, 0.05, { s: 0.84, yaw: 0.69 }], ['net', -0.9, 0.45, { s: 0.8, yaw: -0.12 }], ['stone', 0.2, 0.75, { s: 0.88, yaw: -0.38 }]] },
  ],
  stacks: [
    { id: 'w-low', x: -10, z: 20, kind: 'low' },
    { id: 'w-high', x: -11.6, z: 20.8, kind: 'high', label: 'the net store', vantage: true },
    { id: 'e-bales', x: 24, z: 16, kind: 'bales' },
    { id: 'e-barrel', x: 32, z: 2, kind: 'barrel' },
    { id: 'n-low', x: 18, z: -26, kind: 'low' },
    { id: 'n-high', x: 19.6, z: -26.8, kind: 'high', label: 'the float crates', vantage: true },
    { id: 'n-bales', x: -2, z: -28, kind: 'bales' },
    { id: 'w-bales', x: -34, z: -8, kind: 'bales' },
  ],
  finds: [
    { id: 'wi-float', x: 0, z: 0, on: 'w-high', label: 'a glass float' },
    { id: 'wi-shell', x: 0, z: 0, on: 'n-high', label: 'a pink shell' },
    { id: 'wi-feather', x: 10, z: 14, label: 'a white feather' },
    { id: 'wi-stone', x: 22, z: -2, label: 'a smooth stone' },
    { id: 'wi-pumice', x: -4, z: -14, label: 'a pumice stone' },
    { id: 'wi-cork', x: -33, z: -18, label: 'a cork float' },
    { id: 'wi-whistle', x: -34, z: 6, label: 'a tin whistle' },
    { id: 'wi-cap', x: 24, z: -23, label: 'a bottle cap' },
  ],
  scenics: [
    { id: 'wi-cove', x: 10, z: 28, label: 'the quiet cove' },
    { id: 'wi-crater', x: -26, z: -6, label: 'the crater lake' },
    { id: 'wi-north', x: 2, z: -31, label: 'the north shore' },
    { id: 'wi-sea', x: -36, z: 14, label: 'the open sea' },
    { id: 'wi-ridge', x: 28, z: 12, label: 'the windy ridge' },
  ],
  animals: [
    { type: 'seagull', x: -20, z: 22 }, { type: 'seagull', x: 20, z: 24 }, { type: 'seagull', x: 8, z: -28 }, { type: 'seagull', x: -34, z: -20 },
    { type: 'crab', x: 12, z: 26 }, { type: 'crab', x: -6, z: -29 }, { type: 'crab', x: -33, z: 12 },
    { type: 'bird', x: 26, z: -20 }, { type: 'bird', x: -22, z: 0 },
    { type: 'butterfly', x: 4, z: 6 }, { type: 'butterfly', x: -14, z: -2 },
    { type: 'rabbit', x: 22, z: 14 },
  ],
  moments: [
    { id: 'wi-gull-fish', label: 'a gull with a fish', x: -12, z: 26, from: { x: -8, z: 24 }, type: 'seagull' },
    { id: 'wi-crab-dash', label: 'a crab on the rocks', x: 4, z: -29, from: { x: 2, z: -26 }, type: 'crab' },
  ],
  tips: [
    { x: 12, z: 22, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 26, z: 6, piece: 'float', prompt: 'Roll the float' },
    { x: -26, z: 12, piece: 'basket', prompt: 'Push the basket' },
  ],
  boxes: [{ x: -16, z: 20 }, { x: 22, z: -22 }],
  yarn: [{ x: 8, z: 14 }, { x: -22, z: 4 }],
  playthings: [ // a bell on the cove path by the start, a ball, a windmill, a pile, a kite and a telescope looking out
    { id: 'wi-bell', kind: 'bell', x: 6, z: 20, yaw: Math.PI / 2 },
    { id: 'wi-ball', kind: 'ball', x: -4, z: 18, roam: 3, c: 0xe0d040 },
    { id: 'wi-windmill', kind: 'windmill', x: 30, z: -4, s: 1.1, c: 0xc84030 },
    { id: 'wi-pile', kind: 'pile', x: -20, z: -26, c: 0xd8b860 },
    { id: 'wi-kite', kind: 'kite', x: 20, z: -18, c: 0x3a70c8 },
    { id: 'wi-telescope', kind: 'telescope', x: -34, z: -2, yaw: Math.PI / 2, looks: ['wi-crater', 'wi-sea', 'wi-north'] },
  ],
  strayCap: 3,
  strayHomes: [{ x: -24, z: 20, roam: 4 }, { x: 20, z: -12, roam: 4 }, { x: -4, z: -20, roam: 4 }],
};
Object.freeze(PLAN);
