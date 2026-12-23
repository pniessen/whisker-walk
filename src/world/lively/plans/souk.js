// LIVELY PLAN: THE LANTERN SOUK (a dense town, about 2,240 m² she can walk). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The lane stays clear (the story cat strolls it and the shops open on it): the small things fill the courtyard's corners and edges, the roof terrace and
// the side alley. Clear of the story spots (marrakechsouklifeplan.js): Cumin's stripe and stroll, the three roof cats, the trays, the sun spot, the lamp hook.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'souk',
  noCast: true, // the Market Square rule: the souk's goods cast nothing (its one caster is the orange trees)
  clusters: [
    { x: 11.2, z: -24, yaw: -Math.PI / 2, pieces: [['pot', 0, 0], ['jar', 0.5, 0.3], ['pot', -0.5, 0.2, { s: 0.8 }], ['jar', 0.2, -0.5, { s: 0.7 }]] },
    { x: -11.2, z: -23, yaw: Math.PI / 2, pieces: [['sack', 0, 0], ['basket', 0.6, 0.1], ['sack', -0.6, 0, { s: 0.85 }], ['broom', 0.2, -0.4]] },
    { x: 11.2, z: -14, yaw: -Math.PI / 2, pieces: [['bucket', 0, 0], ['basket', 0.6, 0], ['pot', -0.6, 0.1], ['stool', 0, -0.6]] },
    { x: -11.2, z: -16.5, yaw: Math.PI / 2, pieces: [['jar', 0, 0], ['jar', 0.45, 0.1, { s: 0.8 }], ['pot', -0.5, 0]] },
    { x: 5, z: -28.6, pieces: [['broom', 0, 0], ['bucket', 0.6, 0.1], ['basket', -0.6, 0], ['sack', 1.2, 0, { s: 0.8 }]] },
    { x: -4, z: -28.6, pieces: [['jar', 0, 0], ['pot', 0.6, 0], ['jar', -0.6, 0.1, { s: 1.2 }], ['rope', 1.2, 0]] },
    { x: -5, z: -9.3, pieces: [['crate', 0, 0, { s: 0.7 }], ['sack', 0.7, 0], ['basket', -0.7, 0]] },
    { x: 6, z: -9.3, pieces: [['basket', 0, 0], ['basket', 0.55, 0, { s: 0.8 }], ['pot', -0.6, 0], ['lantern', 1.2, 0]] },
    { x: -17.8, z: -14, yaw: Math.PI / 2, pieces: [['pot', 0, 0], ['pot', 0.5, 0, { s: 0.8 }], ['jar', -0.5, 0.1], ['basket', 1.1, 0]] },
    { x: -15.5, z: -27.6, pieces: [['line', 0, 0], ['basket', 1.4, 0.3], ['jar', -0.8, 0.4]] },
    { x: -13, z: 11.6, pieces: [['pot', 0, 0, { s: 0.8 }], ['bucket', 0.6, 0], ['broom', -0.5, 0]] },
    { x: -1.8, z: 25.5, pieces: [['sack', 0, 0], ['basket', 0.6, 0.1], ['sack', 0.3, -0.4, { s: 0.8 }]] },
  ],
  walls: [
    { x0: -3.2, z0: 15.5, x1: -3.2, z1: 23, nx: 1, nz: 0, y0: 2.2, y1: 3.2, kinds: ['bracket', 'hook', 'peg', 'tile', 'plate', 'pipe'] },
    { x0: 3.2, z0: 10, x1: 3.2, z1: 23, nx: -1, nz: 0, y0: 2.2, y1: 3.2, kinds: ['bracket', 'hook', 'vent', 'tile', 'plate', 'gutter'] },
    { x0: 11.7, z0: -28.5, x1: 11.7, z1: -9.5, nx: -1, nz: 0, y0: 1.6, y1: 3 },
    { x0: -11.7, z0: -9.5, x1: -11.7, z1: -28.5, nx: 1, nz: 0, y0: 1.6, y1: 3 },
    { x0: -10.5, z0: -29.5, x1: 10.5, z1: -29.5, nx: 0, nz: 1, y0: 1.6, y1: 3, every: 2 },
  ],
  roofs: [{ x0: -12, z0: -28.5, x1: -12, z1: -9.5, nx: 1, nz: 0, y: 4.2 }],
  stacks: [
    { id: 'ne-low', x: 8, z: -26.5, kind: 'low' },
    { id: 'ne-high', x: 9.6, z: -27.4, kind: 'high', label: 'the crate tower', vantage: true },
    { id: 'nw-low', x: -8, z: -26.5, kind: 'low' },
    { id: 'nw-high', x: -9.6, z: -27.4, kind: 'high', label: 'the spice crates', vantage: true },
    { id: 'e-low', x: 9.6, z: -20.5, kind: 'low' },
    { id: 'se-barrel', x: 9.5, z: -11, kind: 'barrel' },
    { id: 'sw-low', x: -8, z: -10, kind: 'low' },
    { id: 'roof-low', x: -16.5, z: -24, kind: 'low' },
    { id: 'roof-high', x: -17.2, z: -26.2, kind: 'high', label: 'the roof crates', vantage: true },
    { id: 'roof-barrel', x: -16.8, z: -8, kind: 'barrel' },
  ],
  finds: [
    { id: 'souk-bell', x: 0, z: 0, on: 'ne-high', label: 'a little brass bell' },
    { id: 'souk-bead', x: 0, z: 0, on: 'roof-high', label: 'a blue bead' },
    { id: 'souk-slipper', x: -10, z: 11, label: 'a lost slipper' },
    { id: 'souk-coin', x: -6, z: -22, label: 'a copper button' },
    { id: 'souk-ribbon', x: 1.6, z: 18, label: 'a red ribbon' },
    { id: 'souk-kite', x: -14, z: -4, label: 'a paper kite' },
    { id: 'souk-thread', x: 7, z: -12, label: 'a spool of thread' },
  ],
  scenics: [
    { id: 'souk-roofview', x: -15, z: -12, label: 'the roofs from up high' },
    { id: 'souk-arch', x: -1, z: -10.5, label: 'the tiled arch' },
    { id: 'souk-plank', x: -8, z: -2, label: 'the lane from the plank' },
    { id: 'souk-doves', x: 7, z: -25, label: 'the dove corner' },
    { id: 'souk-lane', x: 0, z: 19.5, label: 'the long bright lane' },
  ],
  animals: [
    { type: 'bird', x: -5, z: -26 }, { type: 'bird', x: 5, z: -11 }, { type: 'bird', x: -15, z: -20 }, { type: 'bird', x: -14.5, z: -6 },
    { type: 'bird', x: 1.5, z: 13 }, { type: 'bird', x: -8, z: -20 },
    { type: 'mouse', x: -12, z: 11 }, { type: 'mouse', x: -5, z: 11 }, { type: 'mouse', x: 8, z: -14 },
    { type: 'butterfly', x: -7, z: -15 }, { type: 'butterfly', x: 3, z: -27 }, { type: 'butterfly', x: -15.5, z: -18 },
  ],
  moments: [
    { id: 'souk-alley-mouse', label: 'a mouse down the alley', x: -8, z: 11, from: { x: -14, z: 11 }, type: 'mouse' },
    { id: 'souk-court-mouse', label: 'a mouse by the pots', x: 6, z: -24, from: { x: 10, z: -20 }, type: 'mouse' },
  ],
  tips: [
    { x: -7, z: -24.5, piece: 'pot', prompt: 'Tip the pot' },
    { x: -14, z: -10, piece: 'jar', prompt: 'Knock the jar' },
    { x: 4, z: -11.8, piece: 'basket', prompt: 'Push the basket' },
  ],
  boxes: [{ x: 8, z: -22.6 }, { x: -14, z: -22 }],
  yarn: [{ x: -5, z: -11 }, { x: -16.5, z: -19 }],
  playthings: [ // things that answer (../playkinds.js): the chimes by the gate, the courtyard's bells, drum, pump, ball and lamp, and a lidded jar off the lane
    { id: 'souk-chimes', kind: 'chimes', x: -2.5, z: 20, y: 2.3, yaw: Math.PI / 2, c: 0xc8b070 },
    { id: 'souk-bells', kind: 'bells', x: 9.5, z: -19, yaw: -Math.PI / 2 },
    { id: 'souk-drum', kind: 'drum', x: 7.5, z: -16.5, c: 0x8a4a2a },
    { id: 'souk-pump', kind: 'pump', x: -3.4, z: -18.6, yaw: Math.PI / 2, c: 0x2f6a78 },
    { id: 'souk-lamp', kind: 'lamp', x: -3, z: -26, c: 0x6a4a20 },
    { id: 'souk-lid', kind: 'lid', x: -7, z: 11.6, c: 0xb8643a },
    { id: 'souk-ball', kind: 'ball', x: -5, z: -22.5, roam: 2.5, c: 0xd8a030 },
  ],
  strayCap: 3,
  strayHomes: [{ x: 6, z: -26, roam: 3 }, { x: -16, z: -5, roam: 2 }, { x: -9, z: 11, roam: 3 }],
};
Object.freeze(PLAN);
