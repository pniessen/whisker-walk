// LIVELY PLAN: THE STAR OBSERVATORY (a bright-night hilltop, 72 x 72 m, flat meadow inside its hedge ring).
// Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md. Stargazer's things only: lanterns, brass tools, charts' crates, stone benches and wall tops.
// Everything stands on open meadow, off the lamp path's stones, the dome, the telescope, the hut, the chart table, the pond, the hedge and the gate.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'starobservatory',
  clusters: [
    { x: -10, z: 26, pieces: [['lantern', 0, 0], ['pot', 0.7, 0.2], ['peg', -0.6, 0.1]] },
    { x: 10, z: 25.5, yaw: 0.3, pieces: [['crate', 0, 0], ['sack', 0.8, 0.1], ['jar', -0.6, 0.2]] },
    { x: -30, z: 28, pieces: [['basket', 0, 0], ['plate', 0.7, 0.1], ['stool', -0.7, 0.2]] },
    { x: 30, z: 26, yaw: -0.2, pieces: [['barrel', 0, 0], ['rope', 0.8, 0.1], ['tool', -0.6, 0.2]] },
    { x: -31, z: 5, pieces: [['box', 0, 0], ['bucket', 0.7, 0.2], ['sign', -0.8, 0.1]] },
    { x: 31, z: -26, pieces: [['crate', 0, 0], ['lantern', 0.7, 0.1], ['jar', -0.6, 0.2]] },
    { x: -14, z: -28, pieces: [['sack', 0, 0], ['pot', 0.7, 0.2], ['rope', -0.7, 0.1]] },
    { x: 20, z: -18, yaw: 0.4, pieces: [['sign', 0, 0], ['plate', 0.8, 0.1], ['tool', -0.6, 0.2]] },
    { x: 31, z: 5, pieces: [['crate', 0, 0], ['jar', 0.7, 0.1], ['peg', -0.6, 0.2]] },
    { x: -22, z: -20, pieces: [['bucket', 0, 0], ['tool', 0.7, 0.2], ['lantern', -0.7, 0.1]] },
    { x: 9, z: -22, pieces: [['pot', 0, 0], ['basket', 0.8, 0.1], ['peg', -0.6, 0.2]] },
    { x: -6, z: 17, pieces: [['stool', 0, 0], ['plate', 0.7, 0.1], ['jar', -0.7, 0.2]] },
  ],
  stacks: [
    { id: 'so-gate-low', x: -9, z: 30, kind: 'low' },
    { id: 'so-gate-barrel', x: 9, z: 30, kind: 'barrel' },
    { id: 'so-pond-logs', x: -14, z: 22, kind: 'logs' },
    { id: 'so-pond-high', x: -27, z: 25, kind: 'high', label: 'the garden wall', vantage: true },
    { id: 'so-pond-low', x: -25.5, z: 25.9, kind: 'low' },
    { id: 'so-east-bales', x: 30, z: 18, kind: 'bales' },
    { id: 'so-east-high', x: 22, z: 24, kind: 'high', label: 'the stone bench top', vantage: true },
    { id: 'so-east-low', x: 23.6, z: 24.9, kind: 'low' },
    { id: 'so-chart-barrel', x: 21, z: 3, kind: 'barrel' },
    { id: 'so-hut-logs', x: -31, z: -17, kind: 'logs' },
    { id: 'so-north-high', x: 10, z: -31, kind: 'high', label: 'the north wall stone', vantage: true },
    { id: 'so-north-low', x: 11.6, z: -31.8, kind: 'low' },
  ],
  finds: [
    { id: 'so-lens', x: 0, z: 0, on: 'so-pond-high', label: 'a spare brass lens' },
    { id: 'so-pencil', x: 0, z: 0, on: 'so-east-high', label: 'a silver pencil' },
    { id: 'so-feather', x: 0, z: 0, on: 'so-north-high', label: 'a soft owl feather' },
    { id: 'so-marble', x: 0, z: 0, on: 'so-chart-barrel', label: 'a night-blue marble' },
    { id: 'so-compass', x: 10, z: 18, label: 'a little compass' },
    { id: 'so-leaf', x: -5, z: 20, label: 'a silver-edged leaf' },
    { id: 'so-chart', x: 30, z: -12, label: 'a folded star chart' },
    { id: 'so-key', x: -14, z: -23, label: 'a small lamp key' },
    { id: 'so-pebble', x: 30, z: 3, label: 'a star-speckled pebble' },
  ],
  scenics: [
    { id: 'so-dome', x: -10, z: -15, label: 'the great white dome' },
    { id: 'so-pond', x: -14, z: 14, label: 'the mirror pond with its stars' },
    { id: 'so-window', x: -20, z: -12, label: 'the keeper\'s lit window' },
    { id: 'so-table', x: 14, z: -4, label: 'the star chart table' },
    { id: 'so-arch', x: 4, z: 23, label: 'the low stone arch' },
  ],
  animals: [
    { type: 'rabbit', x: -33, z: 12 }, { type: 'rabbit', x: 32, z: -4 },
    { type: 'mouse', x: -18, z: -28 }, { type: 'mouse', x: 28, z: -20 },
    { type: 'frog', x: -14, z: 17 }, { type: 'frog', x: -31, z: 15 },
    { type: 'firefly', x: -6, z: 24 }, { type: 'firefly', x: 17, z: 16 }, { type: 'firefly', x: -28, z: -2 },
    { type: 'bird', x: 28, z: 28 }, { type: 'bird', x: -18, z: -24 },
    { type: 'butterfly', x: 14, z: 8 },
  ],
  moments: [
    { id: 'so-rabbit-hedge', label: 'a rabbit under the hedge', x: -33, z: 20, from: { x: -31.5, z: 20 }, type: 'rabbit' },
    { id: 'so-mouse-table', label: 'a mouse under the chart table', x: 21, z: -9, from: { x: 21, z: -10.4 }, type: 'mouse' },
  ],
  tips: [
    { x: -8, z: -20, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 28, z: 10, piece: 'basket', prompt: 'Push the basket' },
    { x: -31, z: 0, piece: 'pot', prompt: 'Nudge the pot' },
    { x: 5, z: 19, piece: 'jar', prompt: 'Roll the jar' },
  ],
  boxes: [{ x: -16, z: 28 }, { x: 26, z: 22 }, { x: -4, z: -24 }],
  yarn: [{ x: 16, z: 12 }, { x: -20, z: 5 }],
  playthings: [ // a bell by the gate, a tuned row of bells north of the dome path, a lantern to light, a kite on the hill and a telescope looking at the dome and the pond
    { id: 'so-bell', kind: 'bell', x: -13, z: 32 },
    { id: 'so-bells', kind: 'bells', x: 0.5, z: -19 },
    { id: 'so-lamp', kind: 'lamp', x: 23, z: 21.5 },
    { id: 'so-kite', kind: 'kite', x: 12.5, z: 2 },
    { id: 'so-telescope', kind: 'telescope', x: -28, z: 3.5, looks: ['so-dome', 'so-pond', 'so-window'] },
  ],
  strayCap: 3,
  strayHomes: [{ x: -18, z: 25, roam: 2 }, { x: 27, z: 13, roam: 2 }, { x: -9, z: -18, roam: 2 }],
};
Object.freeze(PLAN);
