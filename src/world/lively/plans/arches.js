// LIVELY PLAN: ARCHES (the red-rock desert, about 8,000 m² of slickrock and sand). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The design's rulings hold (docs/superpowers/specs/2026-12-10-red-rock-desert-design.md): animals only, no people, nothing of other peoples' made by us,
// no spire, no coyote, no rock art. The small things are the plain gear of a long dry trail (dead wood, rope, a bucket, a plank, a crate left by the path):
// no pottery, no baskets, nothing woven or painted. The animals are the ones the world already draws (a bird, a mouse, a jackrabbit, a ground squirrel, a butterfly).
// Everything sits on open ground, west and south of the stone fins, around the spawn and out along the edges; the fins' block and the story spots stay clear.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'arches',
  clusters: [
    { x: -35, z: 21, yaw: 0.4, pieces: [['logs', 0, 0], ['rope', 0.8, 0.3], ['bucket', -0.7, 0.2, { s: 0.8 }]] },
    { x: -44, z: 30, pieces: [['crate', 0, 0, { s: 0.8 }], ['plank', 0.8, 0.2], ['rope', -0.7, 0.1], ['bucket', 0.2, -0.6, { s: 0.7 }]] },
    { x: -28, z: 34, yaw: -0.6, pieces: [['logs', 0, 0], ['logs', 0.6, 0.5, { s: 0.7 }], ['sack', -0.7, 0]] },
    { x: -20, z: 19, pieces: [['plank', 0, 0], ['bucket', 0.7, 0.1], ['rope', -0.6, 0.3]] },
    { x: -26, z: -16, yaw: 1, pieces: [['logs', 0, 0], ['crate', 0.8, 0.1, { s: 0.7 }], ['rope', -0.7, 0.4], ['sack', 0.1, -0.7, { s: 0.8 }]] },
    { x: -43, z: -12, pieces: [['bucket', 0, 0], ['plank', 0.8, 0], ['logs', -0.8, 0.2, { s: 0.8 }]] },
    { x: -8, z: -27, yaw: 0.3, pieces: [['crate', 0, 0], ['sack', 0.7, 0.2], ['rope', -0.6, 0.1], ['bucket', 0.3, -0.7, { s: 0.8 }]] },
    { x: 44, z: 12, pieces: [['logs', 0, 0], ['logs', 0.7, 0.3, { s: 0.7 }], ['plank', -0.7, 0.2]] },
    { x: 44, z: 24, yaw: 0.8, pieces: [['crate', 0, 0, { s: 0.8 }], ['bucket', 0.7, 0.1], ['rope', -0.7, 0.3], ['sack', 0.2, 0.7, { s: 0.8 }]] },
    { x: 28, z: 22, pieces: [['plank', 0, 0], ['rope', 0.8, 0.2], ['bucket', -0.6, 0.1, { s: 0.8 }]] },
    { x: 14, z: 35, yaw: -0.4, pieces: [['logs', 0, 0], ['sack', 0.7, 0.2], ['crate', -0.8, 0, { s: 0.7 }]] },
    { x: 46, z: -14, pieces: [['bucket', 0, 0], ['logs', 0.8, 0.2, { s: 0.8 }], ['rope', -0.6, 0.4]] },
  ],
  stacks: [
    { id: 'sw-low', x: -34, z: 18, kind: 'low' },
    { id: 'sw-high', x: -32.4, z: 17, kind: 'high', label: 'the trail crates', vantage: true },
    { id: 'wash-logs', x: -20, z: 27, kind: 'logs' },
    { id: 'nw-low', x: -24, z: -22, kind: 'low' },
    { id: 'nw-high', x: -22.4, z: -23, kind: 'high', label: 'the north rim crates', vantage: true },
    { id: 'mid-logs', x: -8, z: 18, kind: 'logs' },
    { id: 'se-low', x: 17, z: 20, kind: 'low' },
    { id: 'se-high', x: 18.6, z: 20.8, kind: 'high', label: 'the sunset crates', vantage: true },
    { id: 'e-logs', x: 40, z: 18, kind: 'logs' },
    { id: 'n-low', x: -4, z: -31, kind: 'low' },
  ],
  finds: [
    { id: 'arches-glove', x: 0, z: 0, on: 'sw-high', label: 'a lost hiking glove' },
    { id: 'arches-feather', x: 0, z: 0, on: 'nw-high', label: 'a long dark feather' },
    { id: 'arches-cap', x: -36, z: 14, label: 'a bottle cap' },
    { id: 'arches-ribbon', x: -14, z: 28, label: 'a bright trail ribbon' },
    { id: 'arches-pebble', x: -32, z: -20, label: 'a smooth round pebble' },
    { id: 'arches-whistle', x: 22, z: 28, label: 'a tin whistle' },
    { id: 'arches-lens', x: 45, z: 2, label: 'a camera lens cap' },
  ],
  scenics: [
    { id: 'arches-fins', x: -20, z: 2, label: 'the red fins from afar' },
    { id: 'arches-mesas', x: 46, z: -20, label: 'the far flat mesas' },
    { id: 'arches-glow', x: 14, z: 28, label: 'the glowing fin wall' },
    { id: 'arches-pothole', x: -40, z: -4, label: 'a dry round pothole' },
    { id: 'arches-sky', x: 24, z: 36, label: 'the big open sky' },
  ],
  animals: [
    { type: 'bird', x: -38, z: 14 }, { type: 'bird', x: -16, z: -14 }, { type: 'bird', x: 30, z: 28 }, { type: 'bird', x: 44, z: -6 },
    { type: 'mouse', x: -30, z: 24 }, { type: 'mouse', x: -34, z: -14 }, { type: 'mouse', x: 20, z: 34 },
    { type: 'rabbit', x: -24, z: 8 }, { type: 'rabbit', x: 44, z: 18 }, { type: 'rabbit', x: -12, z: -22 },
    { type: 'squirrel', x: 12, z: 30 }, { type: 'squirrel', x: -42, z: 6 },
    { type: 'butterfly', x: -26, z: 28 }, { type: 'butterfly', x: 40, z: 28 },
  ],
  moments: [
    { id: 'arches-wash-mouse', label: 'a mouse by the logs', x: -22, z: 25, from: { x: -28, z: 30 }, type: 'mouse' },
    { id: 'arches-rim-rabbit', label: 'a jackrabbit on the rim', x: -28, z: -20, from: { x: -34, z: -24 }, type: 'rabbit' },
  ],
  tips: [
    { x: -30, z: 20, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -14, z: -24, piece: 'crate', prompt: 'Push the crate' },
    { x: 34, z: 20, piece: 'sack', prompt: 'Nudge the pack' },
  ],
  boxes: [{ x: -38, z: 18 }, { x: 36, z: 26 }],
  yarn: [{ x: -26, z: 14 }, { x: 30, z: 16 }],
  playthings: [ // things that answer (../playkinds.js)
    { id: 'arches-stones', kind: 'stones', x: -34, z: 22 },
    { id: 'arches-kite', kind: 'kite', x: 14, z: 20 },
    { id: 'arches-telescope', kind: 'telescope', x: -16, z: 6, looks: ['arches-fins', 'arches-mesas'] },
    { id: 'arches-ball', kind: 'ball', x: 30, z: -10, roam: 3 },
    { id: 'arches-lid', kind: 'lid', x: -24, z: -6 },
  ],
  strayCap: 3,
  strayHomes: [{ x: -36, z: 28, roam: 4 }, { x: -14, z: -10, roam: 4 }, { x: 44, z: 20, roam: 4 }],
};
Object.freeze(PLAN);
