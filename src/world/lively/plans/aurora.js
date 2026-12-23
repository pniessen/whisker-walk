// LIVELY PLAN: AURORA ICE BAY (a frozen bay with a lookout, about 4,200 m² she can walk). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Fishing camp and harbour-store things only (crates, floats, nets, pails, driftwood), set on the shore ice well clear of the slide's groove, the penguin ledges
// (auroracolony.js), the ice cave and the lamps. Hares, snow buntings, gulls and lemmings are the small life; the penguins and the pup stay the bay's own cast.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'aurora',
  family: 'snow',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 29.24, z: 23.95, yaw: -1.67, pieces: [['snowrock', -0.3, -0.05, { s: 1.03, yaw: -0.12 }], ['mossrock', 0.55, 0.05, { s: 0.92, yaw: -0.33 }], ['stump', -0.9, 0.45, { s: 0.92, yaw: 0.7 }], ['cones', 0.2, 0.75, { s: 0.81, yaw: -0.46 }], ['branch', 0.9, 0.6, { s: 0.76, yaw: 0.75 }], ['stone', -0.3, 1, { s: 0.71, yaw: -0.72 }], ['stick', 0.6, -0.35, { yaw: -0.33 }]] },
    { x: -8.49, z: 31.37, yaw: -3.1, pieces: [['logs', -0.3, -0.05, { s: 1.07, yaw: -0.77 }], ['stump', 0.55, 0.05, { s: 0.85, yaw: -0.05 }], ['mossrock', -0.9, 0.45, { s: 0.93, yaw: -0.19 }], ['branch', 0.2, 0.75, { s: 0.74, yaw: 0.24 }]] },
    { x: 8.67, z: 31.2, yaw: 3.03, pieces: [['snowrock', -0.3, -0.05, { s: 1.1, yaw: 0.46 }], ['stump', 0.55, 0.05, { s: 0.82, yaw: 0.52 }], ['mossrock', -0.9, 0.45, { s: 0.75, yaw: -0.07 }], ['branch', 0.2, 0.75, { s: 0.75, yaw: 0.79 }], ['stone', 0.9, 0.6, { s: 0.73, yaw: 0.41 }], ['cones', -0.3, 1, { s: 0.99, yaw: -0.72 }], ['stick', 0.6, -0.35, { yaw: -0.51 }]] },
    { x: -8.25, z: 15.31, yaw: 0.83, pieces: [['logs', -0.3, -0.05, { s: 0.9, yaw: 0.06 }], ['stump', 0.55, 0.05, { s: 0.86, yaw: -0.27 }], ['mossrock', -0.9, 0.45, { s: 0.88, yaw: -0.27 }], ['branch', 0.2, 0.75, { s: 0.78, yaw: 0.11 }]] },
    { x: -28.72, z: 21.43, yaw: 1.56, pieces: [['snowrock', -0.3, -0.05, { s: 1.04, yaw: 0.28 }], ['stump', 0.55, 0.05, { s: 0.88, yaw: -0.1 }], ['mossrock', -0.9, 0.45, { s: 0.78, yaw: 0.17 }], ['cones', 0.2, 0.75, { s: 0.79, yaw: -0.1 }], ['stone', 0.9, 0.6, { s: 0.8, yaw: -0.51 }], ['branch', -0.3, 1, { s: 0.81, yaw: -0.66 }], ['stick', 0.6, -0.35, { yaw: -0.17 }]] },
    { x: -29.58, z: -14.22, yaw: 1.22, pieces: [['logs', -0.3, -0.05, { s: 1.01, yaw: -0.49 }], ['stump', 0.55, 0.05, { s: 0.83, yaw: -0.45 }], ['mossrock', -0.9, 0.45, { s: 0.86, yaw: -0.26 }], ['stone', 0.2, 0.75, { s: 0.89, yaw: -0.43 }], ['branch', 0.9, 0.6, { s: 0.8, yaw: 0.1 }]] },
    { x: 29.68, z: -7.78, yaw: -2.07, pieces: [['snowrock', -0.3, -0.05, { s: 0.97, yaw: 0.42 }], ['stump', 0.55, 0.05, { s: 0.75, yaw: 0.58 }], ['mossrock', -0.9, 0.45, { s: 0.87, yaw: -0.7 }], ['branch', 0.2, 0.75, { s: 0.73, yaw: 0.1 }], ['stone', 0.9, 0.6, { s: 0.9, yaw: 0.07 }], ['cones', -0.3, 1, { s: 0.79, yaw: -0.49 }], ['stick', 0.6, -0.35, { yaw: 0.32 }]] },
    { x: 29.83, z: 6.61, yaw: -1.96, pieces: [['logs', -0.3, -0.05, { s: 1.07, yaw: -0.43 }], ['mossrock', 0.55, 0.05, { s: 0.81, yaw: 0.11 }], ['stump', -0.9, 0.45, { s: 0.83, yaw: 0.8 }], ['stone', 0.2, 0.75, { s: 0.7, yaw: -0.33 }], ['branch', 0.9, 0.6, { s: 0.71, yaw: -0.42 }]] },
  ],
  stacks: [
    { id: 's-low', x: -14, z: 26, kind: 'low' },
    { id: 's-high', x: -15.4, z: 26.8, kind: 'high', label: 'the supply crates', vantage: true },
    { id: 'e-low', x: 27, z: 18, kind: 'low' },
    { id: 'e-barrel', x: 29, z: 12, kind: 'barrel' },
    { id: 'e-logs', x: 28, z: -14, kind: 'logs' },
    { id: 'n-low', x: 6, z: -22, kind: 'low' },
    { id: 'n-high', x: 7.4, z: -22.8, kind: 'high', label: 'the survey crates', vantage: true },
    { id: 'w-logs', x: -28, z: -8, kind: 'logs' },
    { id: 'w-barrel', x: -28, z: 18, kind: 'barrel' },
    { id: 'c-barrel', x: 4, z: -4, kind: 'barrel' },
    { id: 'c-logs', x: -6, z: 20, kind: 'logs' },
  ],
  finds: [
    { id: 'aurora-lens', x: 0, z: 0, on: 's-high', label: 'a glass lens' },
    { id: 'aurora-whistle', x: 0, z: 0, on: 'n-high', label: 'a bone whistle' },
    { id: 'aurora-shell', x: -26, z: 30, label: 'a frosted shell' },
    { id: 'aurora-feather', x: 24, z: 30, label: 'a white feather' },
    { id: 'aurora-glove', x: 14, z: 8, label: 'a lost glove' },
    { id: 'aurora-crystal', x: -6, z: -8, label: 'a clear ice crystal' },
    { id: 'aurora-button', x: -22, z: -10, label: 'a bright button' },
    { id: 'aurora-spool', x: 22, z: -28, label: 'a spool of line' },
  ],
  scenics: [
    { id: 'aurora-lights', x: 0, z: -2, label: 'the green lights' },
    { id: 'aurora-bay', x: -8, z: -4, label: 'the frozen bay' },
    { id: 'aurora-cave', x: -14, z: -22, label: 'the ice cave mouth' },
    { id: 'aurora-ledges', x: -12, z: 10, label: 'the penguin ledges' },
    { id: 'aurora-far', x: 16, z: -16, label: 'the far lookout' },
  ],
  animals: [
    { type: 'seagull', x: -20, z: 30 }, { type: 'seagull', x: 20, z: 28 }, { type: 'seagull', x: 26, z: -20 }, { type: 'seagull', x: -4, z: -28 },
    { type: 'bird', x: -22, z: 14 }, { type: 'bird', x: 10, z: 14 }, { type: 'bird', x: 20, z: -6 },
    { type: 'rabbit', x: -26, z: -2 }, { type: 'rabbit', x: 26, z: 14 }, { type: 'rabbit', x: -10, z: -26 },
    { type: 'mouse', x: -16, z: 20 }, { type: 'mouse', x: 12, z: -10 },
  ],
  moments: [
    { id: 'aurora-west-hare', label: 'a hare in the snow', x: -26, z: -18, from: { x: -22, z: -14 }, type: 'rabbit' },
    { id: 'aurora-east-hare', label: 'a hare by the crates', x: 24, z: 8, from: { x: 20, z: 8 }, type: 'rabbit' },
  ],
  tips: [
    { x: -18, z: 22, piece: 'bucket', prompt: 'Tip the pail' },
    { x: 20, z: 24, piece: 'float', prompt: 'Roll the float' },
    { x: 14, z: 4, piece: 'basket', prompt: 'Push the basket' },
    { x: -2, z: -20, piece: 'jar', prompt: 'Knock the jar' },
  ],
  boxes: [{ x: -24, z: 28 }, { x: 26, z: -26 }],
  yarn: [{ x: -8, z: 22 }, { x: 28, z: -2 }],
  playthings: [ // things that answer (../playkinds.js): one in sight of the start, the rest spread over the open ground
    { id: 'aurora-bell', kind: 'bell', x: 4, z: 23, yaw: Math.PI / 2 },
    { id: 'aurora-singing', kind: 'stones', x: -20, z: 6, s: 1.2 },
    { id: 'aurora-chimes', kind: 'chimes', x: 20, z: -14 },
    { id: 'aurora-drum', kind: 'drum', x: -20, z: -24 },
    { id: 'aurora-seesaw', kind: 'seesaw', x: 18, z: 12, c: 0x6a8aa0 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -28, z: 28, roam: 4 }, { x: 26, z: 28, roam: 4 }, { x: 0, z: -28, roam: 4 }, { x: -28, z: -22, roam: 4 }],
};
Object.freeze(PLAN);
