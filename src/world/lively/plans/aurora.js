// LIVELY PLAN: AURORA ICE BAY (a frozen bay with a lookout, about 4,200 m² she can walk). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Fishing camp and harbour-store things only (crates, floats, nets, pails, driftwood), set on the shore ice well clear of the slide's groove, the penguin ledges
// (auroracolony.js), the ice cave and the lamps. Hares, snow buntings, gulls and lemmings are the small life; the penguins and the pup stay the bay's own cast.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'aurora',
  clusters: [
    { x: -8, z: 28, pieces: [['crate', 0, 0], ['float', 0.8, 0.2], ['rope', -0.7, 0.1]] },
    { x: 8, z: 27, yaw: 0.4, pieces: [['net', 0, 0], ['float', 0.7, 0.2, { c: 0xd8a23a }], ['bucket', -0.7, 0.3]] },
    { x: -26, z: 22, pieces: [['logs', 0, 0], ['tool', 0.9, 0.2], ['bucket', -0.8, 0]] },
    { x: 26, z: 24, pieces: [['crate', 0, 0, { s: 0.8 }], ['crate', 0.7, 0.1], ['sack', -0.7, 0.3]] },
    { x: 28, z: 6, pieces: [['barrel', 0, 0], ['rope', 0.8, 0.2], ['float', -0.6, 0.4]] },
    { x: -8, z: 16, pieces: [['basket', 0, 0], ['net', 0.8, 0.1], ['float', -0.6, 0.2]] },
    { x: -6, z: -24, yaw: -0.3, pieces: [['crate', 0, 0], ['barrel', 0.9, 0], ['bucket', -0.7, 0.3]] },
    { x: 8, z: -28, pieces: [['logs', 0, 0], ['tool', 0.9, 0.2], ['rope', -0.8, 0.1]] },
    { x: 28, z: -8, pieces: [['net', 0, 0], ['float', 0.6, 0.3], ['float', -0.5, 0.3, { c: 0x3a6fb0 }], ['bucket', 0.2, -0.7]] },
    { x: -12, z: -18, pieces: [['crate', 0, 0, { s: 0.8 }], ['sack', 0.7, 0.1], ['jar', -0.6, 0.3]] },
    { x: -28, z: -14, pieces: [['logs', 0, 0], ['logs', 0.2, 0.7, { s: 0.8 }], ['tool', 1, 0]] },
    { x: 14, z: -24, pieces: [['barrel', 0, 0], ['crate', 0.8, 0.2, { s: 0.8 }], ['rope', -0.7, 0.2]] },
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
