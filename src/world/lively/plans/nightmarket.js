// LIVELY PLAN: THE LANTERN NIGHT MARKET (lanes, a steam lane, a roof and a temple step). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Rulings kept (the design doc): plant food and craft only, no games of chance, no ritual, no readable script. The temple step is "a step, not a ritual":
// nothing there is a religious object, and no find, perch or tip is one. The lanes are narrow, so the stacks and boxes sit in the widenings (the steam lane,
// the lantern square, the roof, the temple step); the small things line the lane edges. Clear of Kumquat's stroll, the lantern tree, the stalls and the spawn.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'nightmarket',
  lean: true,
  noCast: true,
  clusters: [
    { x: -1.4, z: 24.5, pieces: [['basket', 0, 0], ['jar', 0.5, 0.1, { s: 0.8 }], ['lantern', -0.5, 0]] },
    { x: 1.5, z: 17, pieces: [['crate', 0, 0, { s: 0.7 }], ['sack', 0.6, 0], ['pot', -0.6, 0.1, { s: 0.8 }]] },
    { x: -1.5, z: 11.6, pieces: [['bucket', 0, 0], ['broom', 0.5, 0.1], ['basket', -0.5, 0]] },
    { x: -12.8, z: -3, pieces: [['pot', 0, 0], ['jar', 0.5, 0], ['pot', -0.5, 0.1, { s: 0.8 }], ['lantern', 0.1, -0.5, { s: 0.8 }]] },
    { x: -15.5, z: -17, pieces: [['crate', 0, 0, { s: 0.7 }], ['basket', 0.6, 0.1], ['sack', -0.6, 0]] },
    { x: -13, z: -24, pieces: [['bucket', 0, 0], ['rope', 0.6, 0.2], ['jar', -0.6, 0]] },
    { x: -12.6, z: 10.4, pieces: [['sack', 0, 0], ['basket', 0.6, 0], ['stool', -0.6, 0.1]] },
    { x: -26, z: 6, pieces: [['pot', 0, 0], ['basket', 0.5, 0.1], ['jar', -0.5, 0, { s: 0.8 }]] },
    { x: -30, z: -14, pieces: [['bucket', 0, 0], ['rope', 0.6, 0], ['plank', -0.6, 0.1]] },
    { x: -26, z: -23, pieces: [['crate', 0, 0, { s: 0.7 }], ['basket', 0.6, 0], ['line', -0.6, 0.2]] },
    { x: 26, z: -24, pieces: [['pot', 0, 0], ['jar', 0.5, 0.1], ['broom', -0.5, 0]] },
    { x: 30, z: -19.6, pieces: [['sack', 0, 0], ['basket', 0.55, 0], ['pot', -0.55, 0.1, { s: 0.8 }]] },
    { x: 17, z: -8, pieces: [['crate', 0, 0, { s: 0.7 }], ['jar', 0.5, 0], ['basket', -0.5, 0.1]] },
  ],
  stacks: [
    { id: 'steam-low', x: -13, z: -1, kind: 'low' },
    { id: 'roof-low', x: -30, z: -17, kind: 'low' },
    { id: 'steam-low2', x: -14.4, z: -20.8, kind: 'low' },
    { id: 'steam-barrel', x: -12.8, z: -14, kind: 'barrel' },
    { id: 'roof-low2', x: -33.4, z: -20.6, kind: 'low' },
    { id: 'roof-barrel', x: -26, z: -16, kind: 'barrel' },
    { id: 'steam-high', x: -12.8, z: -20, kind: 'high', label: 'the lantern crates', vantage: true },
    { id: 'roof-high', x: -33, z: -23, kind: 'high', label: 'the roof crates', vantage: true },
  ],
  finds: [
    { id: 'nm-bead', x: 0, z: 0, on: 'steam-high', label: 'a glass bead' },
    { id: 'nm-button', x: 0, z: 0, on: 'roof-high', label: 'a shiny button' },
    { id: 'nm-thread', x: 29, z: -23, label: 'a reel of thread' },
    { id: 'nm-ribbon', x: 0.8, z: 20, label: 'a red ribbon' },
    { id: 'nm-chopstick', x: -1, z: 14.8, label: 'a lost wooden spoon' },
    { id: 'nm-fan', x: -15, z: -5, label: 'a paper fan' },
    { id: 'nm-clip', x: -24, z: 6.2, label: 'a bright hair clip' },
    { id: 'nm-kite', x: -27, z: -19, label: 'a little paper kite' },
    { id: 'nm-coin', x: 24, z: -23, label: 'a copper button' },
  ],
  scenics: [
    { id: 'nm-lanterns', x: 0, z: 22, label: 'the lantern lane' },
    { id: 'nm-steam', x: -14.5, z: -9.5, label: 'the steam lane' },
    { id: 'nm-roofview', x: -28, z: -19, label: 'the market from the roof' },
    { id: 'nm-step', x: 29, z: -22, label: 'the quiet step' },
    { id: 'nm-square', x: -15, z: 8, label: 'the lantern square' },
  ],
  animals: [
    { type: 'bird', x: -14, z: -2 }, { type: 'bird', x: -30, z: -20 }, { type: 'bird', x: -12.5, z: 9 }, { type: 'bird', x: 27, z: -23 },
    { type: 'bird', x: -26, z: -14 }, { type: 'bird', x: 17, z: -12 },
    { type: 'mouse', x: -1.5, z: 16 }, { type: 'mouse', x: -13, z: -16 }, { type: 'mouse', x: 1.5, z: 24 }, { type: 'mouse', x: 24, z: -20 },
    { type: 'butterfly', x: -15, z: -22 }, { type: 'butterfly', x: -29, z: -15 }, { type: 'butterfly', x: 30, z: -21 },
  ],
  moments: [
    { id: 'nm-lane-mouse', label: 'a mouse under the stall', x: -1.8, z: 17.2, from: { x: 0, z: 17 }, type: 'mouse' },
    { id: 'nm-roof-mouse', label: 'a mouse by the tanks', x: -27, z: -15, from: { x: -29, z: -17 }, type: 'mouse' },
    { id: 'nm-step-mouse', label: 'a mouse on the step', x: 27, z: -23, from: { x: 24, z: -21 }, type: 'mouse' },
  ],
  tips: [
    { x: -14.5, z: -12, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -24, z: 7, piece: 'basket', prompt: 'Push the basket' },
    { x: -28, z: -21, piece: 'jar', prompt: 'Knock the jar' },
    { x: 26, z: -22.5, piece: 'pot', prompt: 'Tip the pot' },
  ],
  boxes: [{ x: -15.5, z: -5 }, { x: -29, z: -15 }, { x: 24, z: -24 }],
  yarn: [{ x: -14, z: 0 }, { x: 0, z: 13 }],
  playthings: [ // things that answer (../playkinds.js): chimes by the gate lane, a drum in the square, a lamp in the steam lane, bells on the step, and a lidded jar and a pump on the way to the roof
    { id: 'nm-chimes', kind: 'chimes', x: -2.2, z: 21, y: 2.3, yaw: Math.PI / 2, c: 0xc8b070 },
    { id: 'nm-drum', kind: 'drum', x: -12, z: 6, c: 0x8a4a2a },
    { id: 'nm-lamp', kind: 'lamp', x: -16, z: -9, c: 0x6a4a20 },
    { id: 'nm-bells', kind: 'bells', x: 27, z: -19, yaw: -Math.PI / 2 },
    { id: 'nm-lid', kind: 'lid', x: -26, z: 9.5, c: 0xb8643a },
    { id: 'nm-pump', kind: 'pump', x: -22, z: -13, yaw: Math.PI / 2, c: 0x2f6a78 },
  ],
  strayCap: 3,
  strayHomes: [{ x: -14.5, z: -5, roam: 3 }, { x: -28, z: -19, roam: 3 }, { x: 27, z: -21, roam: 3 }],
};
Object.freeze(PLAN);
