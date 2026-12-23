// LIVELY PLAN: SILVERLEAF (a sunlit stone hillside: quay, olive grove, harbour hamlet). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Quay, grove and farm things only (nets, floats, ropes, crates, jars, baskets, sacks, tools): no altar, offering or sacred thing, nothing climbable near the temple court,
// the Thread Garden or the amphitheatre, and no spoken line. The goats, gulls and owl are never hunted: the small life here is mice, rabbits, squirrels, crabs and butterflies.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'silverleaf',
  family: 'harbour',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 6.18, z: 2.9, yaw: -2.78, pieces: [['barrel', -0.3, -0.05, { s: 1.04, yaw: 0.16 }], ['sack', 0.55, 0.05, { s: 0.77, yaw: 0.39 }], ['bollard', -0.9, 0.45, { s: 0.86, yaw: 0.68 }], ['stone', 0.2, 0.75, { s: 0.9, yaw: 0.51 }]] },
    { x: -4.6, z: -2.39, yaw: -2.61, pieces: [['crate', -0.3, -0.05, { s: 0.96, yaw: 0.32 }], ['bollard', 0.55, 0.05, { s: 0.91, yaw: 0.22 }], ['net', -0.9, 0.45, { s: 0.94, yaw: -0.24 }], ['float', 0.2, 0.75, { s: 0.84, yaw: 0.08 }], ['stone', 0.9, 0.6, { s: 0.7, yaw: 0.76 }], ['rope', -0.3, 1, { s: 0.76, yaw: -0.26 }]] },
    { x: -3.66, z: 20.47, yaw: 0.21, pieces: [['barrel', -0.3, -0.05, { s: 1.08, yaw: -0.26 }], ['bollard', 0.55, 0.05, { s: 0.77, yaw: 0.7 }], ['sack', -0.9, 0.45, { s: 0.93, yaw: -0.3 }], ['float', 0.2, 0.75, { s: 0.9, yaw: 0.49 }]] },
    { x: -23.26, z: -21.74, yaw: 2.36, pieces: [['barrel', -0.3, -0.05, { s: 1.06, yaw: -0.34 }], ['sack', 0.55, 0.05, { s: 0.94, yaw: -0.19 }], ['bollard', -0.9, 0.45, { s: 0.87, yaw: -0.69 }], ['float', 0.2, 0.75, { s: 0.73, yaw: 0.19 }]] },
    { x: 21.82, z: 21.36, yaw: -1.13, pieces: [['barrel', -0.3, -0.05, { s: 0.93, yaw: -0.24 }], ['net', 0.55, 0.05, { s: 0.88, yaw: -0.53 }], ['bollard', -0.9, 0.45, { s: 0.83, yaw: 0.52 }], ['float', 0.2, 0.75, { s: 0.87, yaw: -0.33 }]] },
    { x: 27.06, z: 14.08, yaw: 0.81, pieces: [['crate', -0.3, -0.05, { s: 0.94, yaw: -0.22 }], ['net', 0.55, 0.05, { s: 0.82, yaw: 0.48 }], ['sack', -0.9, 0.45, { s: 0.83, yaw: 0.26 }], ['rope', 0.2, 0.75, { s: 0.92, yaw: -0.41 }], ['float', 0.9, 0.6, { s: 0.9, yaw: 0.57 }]] },
    { x: 30.55, z: 20.76, yaw: 3.06, pieces: [['barrel', -0.3, -0.05, { s: 0.93, yaw: -0.71 }], ['net', 0.55, 0.05, { s: 0.89, yaw: -0.27 }], ['bollard', -0.9, 0.45, { s: 0.93, yaw: 0.54 }], ['rope', 0.2, 0.75, { s: 0.84, yaw: -0.07 }], ['stone', 0.9, 0.6, { s: 0.76, yaw: -0.73 }]] },
    { x: 10.76, z: 37.28, yaw: -1.67, pieces: [['crate', -0.3, -0.05, { s: 1.09, yaw: -0.75 }], ['sack', 0.55, 0.05, { s: 0.94, yaw: 0.29 }], ['bollard', -0.9, 0.45, { s: 0.94, yaw: -0.4 }], ['rope', 0.2, 0.75, { s: 0.72, yaw: -0.75 }]] },
    { x: -11.05, z: 35.34, yaw: 2.18, pieces: [['crate', -0.3, -0.05, { s: 1, yaw: -0.39 }], ['sack', 0.55, 0.05, { s: 0.87, yaw: -0.24 }], ['bollard', -0.9, 0.45, { s: 0.93, yaw: 0.64 }], ['stone', 0.2, 0.75, { s: 0.91, yaw: -0.66 }], ['rope', 0.9, 0.6, { s: 0.8, yaw: -0.64 }]] },
  ],
  stacks: [
    { id: 'q-barrel', x: -12, z: 36, kind: 'barrel' },
    { id: 'q-low', x: 14, z: 36, kind: 'low' },
    { id: 'q-high', x: 15.4, z: 36.8, kind: 'high', label: 'the quay crates', vantage: true },
    { id: 'g-bales', x: -10, z: 16, kind: 'bales' },
    { id: 'g-logs', x: 3, z: 20, kind: 'logs' },
    { id: 'w-low', x: -20, z: 14, kind: 'low' },
    { id: 'w-high', x: -21.4, z: 14.8, kind: 'high', label: 'the olive boxes', vantage: true },
    { id: 'e-bales', x: 18, z: 12, kind: 'bales' },
    { id: 'e-logs', x: 22, z: 2, kind: 'logs' },
    { id: 'n-low', x: -6, z: -14, kind: 'low' },
    { id: 'n-barrel', x: 14, z: -16, kind: 'barrel' },
  ],
  finds: [
    { id: 'silverleaf-bead', x: 0, z: 0, on: 'q-high', label: 'a blue glass bead' },
    { id: 'silverleaf-button', x: 0, z: 0, on: 'w-high', label: 'a brass button' },
    { id: 'silverleaf-leaf', x: -4, z: 28, label: 'a silver olive leaf' },
    { id: 'silverleaf-olive', x: 8, z: 24, label: 'a shiny olive' },
    { id: 'silverleaf-pebble', x: -24, z: 26, label: 'a white pebble' },
    { id: 'silverleaf-feather', x: 4, z: -8, label: 'a grey feather' },
    { id: 'silverleaf-shell', x: -18, z: 36, label: 'a small shell' },
    { id: 'silverleaf-fig', x: 24, z: 26, label: 'a dried fig' },
  ],
  scenics: [
    { id: 'silverleaf-harbour', x: -2, z: 31, label: 'the harbour' },
    { id: 'silverleaf-hamlet', x: 30, z: 32, label: 'the white hamlet' },
    { id: 'silverleaf-grove', x: -2, z: 12, label: 'the olive grove' },
    { id: 'silverleaf-press', x: 3, z: 10, label: 'the old press house' },
    { id: 'silverleaf-hill', x: 0, z: -14, label: 'the hill above' },
  ],
  animals: [
    { type: 'squirrel', x: -12, z: 12 }, { type: 'squirrel', x: -2, z: 16 }, { type: 'squirrel', x: 16, z: 14 },
    { type: 'rabbit', x: -18, z: 4 }, { type: 'rabbit', x: 20, z: 8 }, { type: 'rabbit', x: -22, z: 20 },
    { type: 'mouse', x: -16, z: 22 }, { type: 'mouse', x: 8, z: 26 }, { type: 'mouse', x: 24, z: 30 },
    { type: 'butterfly', x: -6, z: 8 }, { type: 'butterfly', x: 14, z: 18 },
    { type: 'crab', x: -32, z: 31 }, { type: 'crab', x: -30, z: 34 },
  ],
  moments: [
    { id: 'silverleaf-crab', label: 'a crab at the cove', x: -32, z: 32, from: { x: -29, z: 32 }, type: 'crab' },
    { id: 'silverleaf-rabbit', label: 'a rabbit under the olives', x: -20, z: 6, from: { x: -17, z: 6 }, type: 'rabbit' },
  ],
  tips: [
    { x: -14, z: 22, piece: 'jar', prompt: 'Knock the jar' },
    { x: 6, z: 27, piece: 'basket', prompt: 'Push the basket' },
    { x: -8, z: 31, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 18, z: 20, piece: 'float', prompt: 'Roll the float' },
  ],
  boxes: [{ x: -6, z: 26 }, { x: 14, z: 28 }],
  yarn: [{ x: 6, z: 32 }, { x: -12, z: 4 }],
  playthings: [ // things that answer (../playkinds.js): one in sight of the start, the rest spread over the open ground
    { id: 'silverleaf-seesaw', kind: 'seesaw', x: 4, z: 30, c: 0x6a8aa0 },
    { id: 'silverleaf-pump', kind: 'pump', x: 14, z: 26 },
    { id: 'silverleaf-bell', kind: 'bell', x: -26, z: 22 },
    { id: 'silverleaf-chimes', kind: 'chimes', x: 22, z: -6 },
    { id: 'silverleaf-stones', kind: 'stones', x: -10, z: -16 },
  ],
  strayCap: 4,
  strayHomes: [{ x: -8, z: 30, roam: 3 }, { x: 18, z: 30, roam: 3 }, { x: -14, z: 18, roam: 3 }, { x: 14, z: 6, roam: 3 }],
};
Object.freeze(PLAN);
