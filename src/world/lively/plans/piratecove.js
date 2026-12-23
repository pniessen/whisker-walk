// LIVELY PLAN: THE PIRATE COVE (a sandy cove, about 3,600 m² she can walk). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The cove's rulings (docs/superpowers/specs/2026-12-10-pirate-cove-design.md): no weapon, no fight, no skull; the crew are gulls and the old sailor is never seen.
// So the small things are a beachcomber's and a boatman's: floats, nets, rope, crates off a wreck, crabs in the pools. Clear of the ship's deck, the bench and
// its finds, the three crosses and the chart table (src/placestory/piratecove/beats.js), the pools and the crew gulls (piratecovelife.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'piratecove',
  family: 'harbour',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -20.75, z: -4.17, yaw: 1.09, pieces: [['crate', -0.3, -0.05, { s: 0.97, yaw: -0.12 }], ['bollard', 0.55, 0.05, { s: 0.84, yaw: 0.14 }], ['net', -0.9, 0.45, { s: 0.92, yaw: -0.41 }], ['rope', 0.2, 0.75, { s: 0.94, yaw: 0.11 }]] },
    { x: -16.76, z: 22.78, yaw: -1.79, pieces: [['crate', -0.3, -0.05, { s: 1.04, yaw: -0.38 }], ['sack', 0.55, 0.05, { s: 0.79, yaw: 0.17 }], ['bollard', -0.9, 0.45, { s: 0.93, yaw: 0.75 }], ['stone', 0.2, 0.75, { s: 0.89, yaw: -0.54 }]] },
    { x: 10.73, z: -14.81, yaw: -0.67, pieces: [['crate', -0.3, -0.05, { s: 0.95, yaw: -0.34 }], ['bollard', 0.55, 0.05, { s: 0.79, yaw: 0.35 }], ['net', -0.9, 0.45, { s: 0.84, yaw: -0.41 }], ['float', 0.2, 0.75, { s: 0.91, yaw: 0.06 }]] },
    { x: 9.56, z: 3.3, yaw: -0.33, pieces: [['barrel', -0.3, -0.05, { s: 1.02, yaw: 0.36 }], ['sack', 0.55, 0.05, { s: 0.91, yaw: -0.63 }], ['bollard', -0.9, 0.45, { s: 0.94, yaw: 0.65 }], ['rope', 0.2, 0.75, { s: 0.88, yaw: 0.45 }]] },
    { x: -15.77, z: -9.13, yaw: 1.54, pieces: [['barrel', -0.3, -0.05, { s: 0.93, yaw: 0.5 }], ['net', 0.55, 0.05, { s: 0.9, yaw: -0.19 }], ['bollard', -0.9, 0.45, { s: 0.84, yaw: 0.54 }], ['rope', 0.2, 0.75, { s: 0.97, yaw: 0.68 }]] },
    { x: 18.03, z: -15.36, yaw: 0.76, pieces: [['barrel', -0.3, -0.05, { s: 0.9, yaw: 0.36 }], ['bollard', 0.55, 0.05, { s: 0.85, yaw: 0.12 }], ['net', -0.9, 0.45, { s: 0.9, yaw: -0.04 }], ['float', 0.2, 0.75, { s: 0.89, yaw: -0.32 }]] },
    { x: 34.28, z: 21.92, yaw: -1.25, pieces: [['barrel', -0.3, -0.05, { s: 1.04, yaw: 0.7 }], ['sack', 0.55, 0.05, { s: 0.94, yaw: -0.25 }], ['bollard', -0.9, 0.45, { s: 0.86, yaw: 0.69 }], ['rope', 0.2, 0.75, { s: 0.75, yaw: -0.23 }]] },
    { x: 21.13, z: -5.25, yaw: -0.86, pieces: [['barrel', -0.3, -0.05, { s: 1.1, yaw: 0.16 }], ['sack', 0.55, 0.05, { s: 0.76, yaw: 0.64 }], ['net', -0.9, 0.45, { s: 0.83, yaw: 0.28 }], ['stone', 0.2, 0.75, { s: 0.83, yaw: -0.35 }]] },
  ],
  walls: [
    { x0: -36.6, z0: -12, x1: -36.6, z1: 28, nx: 1, nz: 0, y0: 0.5, y1: 2.6, every: 4.8, kinds: ['crack', 'patch', 'peg', 'hook'] },
  ],
  stacks: [
    { id: 'cove-dock-low', x: 25, z: 28.6, kind: 'low' },
    { id: 'cove-dock-high', x: 26.6, z: 29.4, kind: 'high', label: 'the dock crates', vantage: true },
    { id: 'cove-barrel-w', x: -21, z: 29, kind: 'barrel' },
    { id: 'cove-logs-w', x: -32, z: 22, kind: 'logs' },
    { id: 'cove-pool-low', x: -29, z: -4, kind: 'low' },
    { id: 'cove-pool-high', x: -30.6, z: -4.8, kind: 'high', label: 'the pool crates', vantage: true },
    { id: 'cove-bales', x: 10, z: 2, kind: 'bales' },
    { id: 'cove-barrel-e', x: 22, z: -6, kind: 'barrel' },
  ],
  finds: [
    { id: 'cove-glass-float', x: 0, z: 0, on: 'cove-dock-high', label: 'a glass float' },
    { id: 'cove-pearl', x: 0, z: 0, on: 'cove-pool-high', label: 'a small pearl' },
    { id: 'cove-bottle', x: -14, z: 14, label: 'a green bottle' },
    { id: 'cove-sand-dollar', x: -27, z: -7, label: 'a sand dollar' },
    { id: 'cove-rope-ring', x: 20, z: 15, label: 'a rope ring' },
    { id: 'cove-fish-bone', x: 7, z: 20, label: 'a fish bone' },
    { id: 'cove-cup', x: 34, z: -2, label: 'a clay cup' },
  ],
  scenics: [
    { id: 'cove-ship', x: 7, z: 3, label: 'the wrecked ship' },
    { id: 'cove-pools', x: -26, z: 5, label: 'the tide pools' },
    { id: 'cove-stacks', x: 14, z: -13, label: 'the two sea stacks' },
    { id: 'cove-sea', x: -20, z: -14, label: 'the open sea' },
    { id: 'cove-cliffs', x: -34, z: 19, label: 'the tall cliffs' },
    { id: 'cove-dock', x: 18, z: 28, label: 'the little dock' },
  ],
  animals: [
    { type: 'seagull', x: 20, z: 29 }, { type: 'seagull', x: -18, z: 10 }, { type: 'seagull', x: 30, z: -8 }, { type: 'seagull', x: 0, z: 7 },
    { type: 'crab', x: -26, z: 6 }, { type: 'crab', x: -20, z: 5 }, { type: 'crab', x: -29, z: 2 }, { type: 'crab', x: 14, z: 25 },
    { type: 'bird', x: -34, z: -10 }, { type: 'bird', x: 34, z: 12 },
    { type: 'butterfly', x: -8, z: -10 }, { type: 'mouse', x: 4, z: 20 },
  ],
  moments: [
    { id: 'cove-gull-boat', label: 'a gull on the boat', x: -11, z: 22, from: { x: -8, z: 26 }, type: 'seagull' },
    { id: 'cove-pool-crab', label: 'a crab in the pool', x: -20, z: 2, from: { x: -17, z: 6 }, type: 'crab' },
  ],
  tips: [
    { x: -13, z: 24, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 12, z: 24.5, piece: 'float', prompt: 'Roll the float' },
    { x: 24, z: 22, piece: 'basket', prompt: 'Push the basket' },
    { x: -16, z: 0.5, piece: 'jar', prompt: 'Tip the jar' },
  ],
  boxes: [{ x: -33, z: 6 }, { x: 19, z: -9 }],
  yarn: [{ x: -8, z: 18 }, { x: 16, z: 12 }],
  playthings: [ // things that answer (../playkinds.js): a beachcomber's telescope by the start, the dock's pulley, a kite on the open sand, a sand pile, a wind chime on the cliff path, a ball at the pools
    { id: 'cove-scope', kind: 'telescope', x: -9, z: 24 },
    { id: 'cove-pulley', kind: 'pulley', x: 22, z: 19 },
    { id: 'cove-kite', kind: 'kite', x: -20, z: 10 },
    { id: 'cove-sand', kind: 'pile', x: 24, z: 0 },
    { id: 'cove-chimes', kind: 'chimes', x: -33, z: 16 },
    { id: 'cove-ball', kind: 'ball', x: -14, z: 7, roam: 2.5 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -8, z: 19, roam: 4 }, { x: 20, z: 24, roam: 4 }, { x: -26, z: 10, roam: 4 }, { x: 28, z: 1, roam: 4 }],
};
Object.freeze(PLAN);
