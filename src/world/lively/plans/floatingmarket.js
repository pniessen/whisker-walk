// LIVELY PLAN: THE FLOATING MARKET (the near plank walk and its palm grass, the far back walk and its stilt houses). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Rulings kept (the design doc): the canal is never entered and the boats are pads, so nothing here stands on water, a boat or a rail: every stack, find and box sits on the two banks.
// No flags or country names, no religion (no garlands, lotus, shrines or offerings), no readable words, everyday things only. Clear of the sellers' spots, the three cats' spots,
// the boarding steps, the bridge and the spawn. The old "no strays" ruling (they would stroll on the canal) holds by giving each stray a small home on dry land.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'floatingmarket',
  clusters: [
    { x: -28, z: 12.6, pieces: [['basket', 0, 0], ['jar', 0.5, 0.1, { s: 0.8 }], ['rope', -0.5, 0]] },
    { x: -16, z: 13, pieces: [['crate', 0, 0, { s: 0.7 }], ['sack', 0.6, 0], ['bucket', -0.6, 0.1]] },
    { x: -2, z: 12.8, pieces: [['pot', 0, 0], ['basket', 0.5, 0.1], ['broom', -0.5, 0]] },
    { x: 10, z: 13, pieces: [['bucket', 0, 0], ['rope', 0.6, 0.2], ['float', -0.6, 0, { s: 0.8 }]] },
    { x: 22, z: 12.8, pieces: [['crate', 0, 0, { s: 0.7 }], ['jar', 0.5, 0], ['basket', -0.5, 0.1]] },
    { x: 33, z: 13, pieces: [['sack', 0, 0], ['stool', 0.6, 0], ['pot', -0.6, 0.1, { s: 0.8 }]] },
    { x: -30, z: -12.8, pieces: [['net', 0, 0], ['float', 0.6, 0.1], ['bucket', -0.6, 0]] },
    { x: -18, z: -13, pieces: [['basket', 0, 0], ['jar', 0.5, 0], ['plank', -0.5, 0.1]] },
    { x: -6, z: -12.8, pieces: [['crate', 0, 0, { s: 0.7 }], ['sack', 0.6, 0], ['rope', -0.6, 0.1]] },
    { x: 14, z: -13, pieces: [['pot', 0, 0], ['basket', 0.5, 0.1], ['jar', -0.5, 0, { s: 0.8 }]] },
    { x: 26, z: -13, pieces: [['bucket', 0, 0], ['broom', 0.6, 0], ['line', -0.6, 0.2]] },
    { x: 34, z: -13.5, pieces: [['crate', 0, 0, { s: 0.7 }], ['net', 0.6, 0], ['float', -0.5, 0.1]] },
    { x: -24, z: 17, pieces: [['basket', 0, 0], ['pot', 0.5, 0.1, { s: 0.8 }], ['stool', -0.5, 0]] },
    { x: 14, z: -19.5, pieces: [['sack', 0, 0], ['bucket', 0.5, 0], ['jar', -0.5, 0.1]] },
  ],
  walls: [
    { x0: -34, z0: -22.4, x1: -22, z1: -22.4, nx: 0, nz: 1, y0: 1.4, y1: 2.6, every: 2 },
    { x0: 4, z0: -22.4, x1: 34, z1: -22.4, nx: 0, nz: 1, y0: 1.4, y1: 2.6, every: 2 },
  ],
  roofs: [{ x0: 8, z0: -22.4, x1: 32, z1: -22.4, nx: 0, nz: 1, y: 3.4 }],
  stacks: [
    { id: 'near-low', x: -29.3, z: 18.3, kind: 'low' },
    { id: 'near-high', x: -30.5, z: 19.6, kind: 'high', label: 'the palm-grass crates', vantage: true },
    { id: 'near-barrel', x: -10, z: 15, kind: 'barrel' },
    { id: 'east-low', x: 27, z: 15.8, kind: 'low' },
    { id: 'east-high', x: 28.4, z: 17, kind: 'high', label: 'the east crates', vantage: true },
    { id: 'east-barrel', x: 17, z: 15.4, kind: 'barrel' },
    { id: 'far-low', x: -31.2, z: -16.2, kind: 'low' },
    { id: 'far-high', x: -32.4, z: -17.4, kind: 'high', label: 'the far-bank crates', vantage: true },
    { id: 'far-barrel', x: -10, z: -15.4, kind: 'barrel' },
    { id: 'far-low2', x: 30, z: -15.4, kind: 'low' },
    { id: 'far-barrel2', x: 22, z: -15.6, kind: 'barrel' },
  ],
  finds: [
    { id: 'fm-bead', x: 0, z: 0, on: 'near-high', label: 'a blue bead' },
    { id: 'fm-marble', x: 0, z: 0, on: 'east-high', label: 'a glass marble' },
    { id: 'fm-reel', x: 0, z: 0, on: 'far-high', label: 'a reel of thread' },
    { id: 'fm-cork', x: -20, z: 14.4, label: 'a cork float' },
    { id: 'fm-spoon', x: -6, z: 14, label: 'a wooden spoon' },
    { id: 'fm-ribbon', x: 6, z: 16, label: 'a red ribbon' },
    { id: 'fm-button', x: 20, z: 18, label: 'a shiny button' },
    { id: 'fm-shell', x: -24, z: -14, label: 'a little shell' },
    { id: 'fm-clip', x: 0, z: -15, label: 'a bright hair clip' },
    { id: 'fm-kite', x: 12, z: -17, label: 'a paper kite' },
  ],
  scenics: [
    { id: 'fm-canal', x: -10, z: 11.6, label: 'the whole canal' },
    { id: 'fm-palms', x: 6, z: 19, label: 'the palm grass' },
    { id: 'fm-houses', x: 14, z: -16.6, label: 'the stilt houses' },
    { id: 'fm-farwalk', x: -26, z: -13, label: 'the quiet back walk' },
    { id: 'fm-east', x: 30, z: 20, label: 'the far end of the walk' },
  ],
  animals: [
    { type: 'bird', x: -26, z: 13.4 }, { type: 'bird', x: 2, z: 14.4 }, { type: 'bird', x: 30, z: 14 }, { type: 'bird', x: -20, z: -14 },
    { type: 'bird', x: 8, z: -14.4 }, { type: 'bird', x: 32, z: -16 },
    { type: 'mouse', x: -14, z: 16 }, { type: 'mouse', x: 12, z: 17 }, { type: 'mouse', x: -12, z: -17 }, { type: 'mouse', x: 28, z: -18 },
    { type: 'butterfly', x: -22, z: 19 }, { type: 'butterfly', x: 18, z: 21 }, { type: 'butterfly', x: -4, z: -19 },
  ],
  moments: [
    { id: 'fm-palm-mouse', label: 'a mouse under the palms', x: 4, z: 18, from: { x: 4, z: 14 }, type: 'mouse' },
    { id: 'fm-far-mouse', label: 'a mouse by the stilts', x: 18, z: -18, from: { x: 18, z: -14.4 }, type: 'mouse' },
    { id: 'fm-west-mouse', label: 'a mouse by the crates', x: -22, z: -17, from: { x: -22, z: -14 }, type: 'mouse' },
  ],
  tips: [
    { x: -12, z: 13.4, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 16, z: 13.4, piece: 'basket', prompt: 'Push the basket' },
    { x: -14, z: -13.6, piece: 'jar', prompt: 'Knock the jar' },
    { x: 24, z: -14, piece: 'pot', prompt: 'Tip the pot' },
  ],
  boxes: [{ x: -8, z: 18 }, { x: 24, z: 19 }, { x: -2, z: -18 }],
  yarn: [{ x: -14, z: 18 }, { x: 8, z: -20 }],
  strayCap: 3,
  strayHomes: [{ x: -4, z: 19, roam: 3 }, { x: 22, z: 20, roam: 3 }, { x: -12, z: -18, roam: 3 }],
};
Object.freeze(PLAN);
