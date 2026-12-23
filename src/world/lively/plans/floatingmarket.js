// LIVELY PLAN: THE FLOATING MARKET (the near plank walk and its palm grass, the far back walk and its stilt houses). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Rulings kept (the design doc): the canal is never entered and the boats are pads, so nothing here stands on water, a boat or a rail: every stack, find and box sits on the two banks.
// No flags or country names, no religion (no garlands, lotus, shrines or offerings), no readable words, everyday things only. Clear of the sellers' spots, the three cats' spots,
// the boarding steps, the bridge and the spawn. The old "no strays" ruling (they would stroll on the canal) holds by giving each stray a small home on dry land.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'floatingmarket',
  family: 'harbour',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 14.45, z: -19.14, yaw: -1.27, pieces: [['barrel', -0.3, -0.05, { s: 1.02, yaw: -0.69 }], ['sack', 0.55, 0.05, { s: 0.78, yaw: 0.41 }], ['bollard', -0.9, 0.45, { s: 0.88, yaw: -0.09 }], ['rope', 0.2, 0.75, { s: 0.7, yaw: -0.5 }]] },
    { x: 21.92, z: 13.49, yaw: -3.12, pieces: [['barrel', -0.3, -0.05, { s: 0.97, yaw: -0.35 }], ['bollard', 0.55, 0.05, { s: 0.92, yaw: 0.19 }], ['sack', -0.9, 0.45, { s: 0.8, yaw: -0.65 }], ['float', 0.2, 0.75, { s: 0.95, yaw: -0.78 }], ['rope', 0.9, 0.6, { s: 0.71, yaw: 0.34 }]] },
    { x: -30.29, z: 14.03, yaw: 2.38, pieces: [['crate', -0.3, -0.05, { s: 0.95, yaw: -0.63 }], ['net', 0.55, 0.05, { s: 0.83, yaw: -0.08 }], ['sack', -0.9, 0.45, { s: 0.93, yaw: 0.2 }], ['stone', 0.2, 0.75, { s: 0.95, yaw: 0.14 }], ['rope', 0.9, 0.6, { s: 0.78, yaw: -0.31 }], ['stone', -0.3, 1, { s: 0.81, yaw: 0.4 }], ['tool', 0.6, -0.35, { yaw: 0.65 }]] },
    { x: -24.46, z: 20.03, yaw: -3, pieces: [['crate', -0.3, -0.05, { s: 1.07, yaw: 0.49 }], ['sack', 0.55, 0.05, { s: 0.87, yaw: 0.4 }], ['bollard', -0.9, 0.45, { s: 0.89, yaw: 0.45 }], ['rope', 0.2, 0.75, { s: 0.94, yaw: 0.1 }], ['stone', 0.9, 0.6, { s: 0.87, yaw: 0.4 }], ['stone', -0.3, 1, { s: 0.9, yaw: 0.79 }], ['tool', 0.6, -0.35, { yaw: 0.72 }]] },
    { x: 28.85, z: -14.91, yaw: -1.17, pieces: [['barrel', -0.3, -0.05, { s: 0.96, yaw: -0.41 }], ['sack', 0.55, 0.05, { s: 0.94, yaw: 0.22 }], ['net', -0.9, 0.45, { s: 0.86, yaw: -0.01 }], ['stone', 0.2, 0.75, { s: 0.7, yaw: 0.2 }], ['float', 0.9, 0.6, { s: 0.8, yaw: 0.57 }]] },
    { x: -9.07, z: -14.72, yaw: 0.94, pieces: [['barrel', -0.3, -0.05, { s: 0.96, yaw: -0.3 }], ['net', 0.55, 0.05, { s: 0.75, yaw: -0.33 }], ['bollard', -0.9, 0.45, { s: 0.86, yaw: 0.37 }], ['stone', 0.2, 0.75, { s: 0.94, yaw: -0.16 }], ['rope', 0.9, 0.6, { s: 0.89, yaw: -0.71 }], ['stone', -0.3, 1, { s: 0.98, yaw: -0.02 }], ['tool', 0.6, -0.35, { yaw: -0.06 }]] },
    { x: 32.76, z: 17.23, yaw: -3, pieces: [['crate', -0.3, -0.05, { s: 1.04, yaw: 0.55 }], ['net', 0.55, 0.05, { s: 0.86, yaw: -0.7 }], ['bollard', -0.9, 0.45, { s: 0.93, yaw: -0.46 }], ['stone', 0.2, 0.75, { s: 0.72, yaw: 0.16 }], ['rope', 0.9, 0.6, { s: 0.83, yaw: 0.04 }], ['stone', -0.3, 1, { s: 0.79, yaw: -0.3 }], ['tool', 0.6, -0.35, { yaw: -0.36 }]] },
    { x: -16.25, z: -17.55, yaw: -2.24, pieces: [['barrel', -0.3, -0.05, { s: 0.9, yaw: 0.26 }], ['net', 0.55, 0.05, { s: 0.83, yaw: 0.27 }], ['sack', -0.9, 0.45, { s: 0.88, yaw: 0.01 }], ['stone', 0.2, 0.75, { s: 0.83, yaw: 0.54 }], ['rope', 0.9, 0.6, { s: 0.87, yaw: -0.24 }], ['stone', -0.3, 1, { s: 0.93, yaw: 0.33 }], ['tool', 0.6, -0.35, { yaw: 0.15 }]] },
    { x: -25.93, z: -17.57, yaw: -0.55, pieces: [['crate', -0.3, -0.05, { s: 1.01, yaw: 0.37 }], ['bollard', 0.55, 0.05, { s: 0.79, yaw: 0.07 }], ['net', -0.9, 0.45, { s: 0.92, yaw: -0.49 }], ['rope', 0.2, 0.75, { s: 0.78, yaw: 0.17 }], ['stone', 0.9, 0.6, { s: 0.77, yaw: 0.31 }], ['float', -0.3, 1, { s: 0.87, yaw: -0.24 }], ['tool', 0.6, -0.35, { yaw: -0.03 }]] },
  ],
  walls: [
    { x0: -34, z0: -22.4, x1: -22, z1: -22.4, nx: 0, nz: 1, y0: 1.4, y1: 2.6, every: 2 },
    { x0: 4, z0: -22.4, x1: 34, z1: -22.4, nx: 0, nz: 1, y0: 1.4, y1: 2.6, every: 2 },
  ],
  roofs: [{ x0: 8, z0: -22.4, x1: 32, z1: -22.4, nx: 0, nz: 1, y: 3.4 }],
  playthings: [ // things that answer (../playkinds.js): a lid on the walk by the start, then along both banks
    { id: 'fm-lid', kind: 'lid', x: -26, z: 15.5, c: 0xb8643a },
    { id: 'fm-bells', kind: 'bells', x: -4, z: 17 },
    { id: 'fm-drum', kind: 'drum', x: 8, z: 15, c: 0x8a4a2a },
    { id: 'fm-stones', kind: 'stones', x: 21, z: 17.5 },
    { id: 'fm-lamp', kind: 'lamp', x: -20, z: -16, c: 0x6a4a20 },
    { id: 'fm-pump', kind: 'pump', x: 6, z: -16, c: 0x2f6a78 },
  ],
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
