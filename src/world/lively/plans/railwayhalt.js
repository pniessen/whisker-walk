// LIVELY PLAN: HAZEL HALT (a little country railway halt on a bright afternoon). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The place's rulings (docs/superpowers/specs/2026-12-10-railway-halt-design.md): gentle, nothing is a puzzle, no one is ever hurt or scolded, the cat is never a hazard to a train,
// the line and its corridor (z 0.7 to 4.1) stay empty. So the small things are a station's and a farm's: luggage, a lamp, a milk churn's worth of crates and sacks, a lost button, a brass key.
// Clear of the platforms, the office, the signal box and its stair, the board, the crossing lane, the pond and the fences (railwayhaltplan.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'railwayhalt',
  family: 'village',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -15.66, z: 14, yaw: 2.19, pieces: [['crate', -0.3, -0.05, { s: 0.97, yaw: -0.26 }], ['sack', 0.55, 0.05, { s: 0.8, yaw: 0.15 }], ['basket', -0.9, 0.45, { s: 0.79, yaw: -0.06 }], ['pot', 0.2, 0.75, { s: 0.71, yaw: 0.28 }]] },
    { x: -5.77, z: -15.48, yaw: 1.36, pieces: [['barrel', -0.3, -0.05, { s: 0.98, yaw: -0.68 }], ['jar', 0.55, 0.05, { s: 0.77, yaw: 0.41 }], ['sack', -0.9, 0.45, { s: 0.81, yaw: -0.51 }], ['rope', 0.2, 0.75, { s: 0.82, yaw: 0.33 }]] },
    { x: 13, z: -16.94, yaw: -1.35, pieces: [['barrel', -0.3, -0.05, { s: 0.91, yaw: 0.19 }], ['jar', 0.55, 0.05, { s: 0.78, yaw: -0.61 }], ['basket', -0.9, 0.45, { s: 0.88, yaw: -0.48 }], ['bucket', 0.2, 0.75, { s: 0.82, yaw: 0.17 }]] },
    { x: -29.36, z: -14.25, yaw: 1.03, pieces: [['crate', -0.3, -0.05, { s: 0.94, yaw: 0.23 }], ['basket', 0.55, 0.05, { s: 0.9, yaw: -0.37 }], ['jar', -0.9, 0.45, { s: 0.83, yaw: -0.39 }], ['bucket', 0.2, 0.75, { s: 0.95, yaw: -0.36 }]] },
    { x: -4.49, z: 20.93, yaw: 0.81, pieces: [['barrel', -0.3, -0.05, { s: 0.96, yaw: -0.52 }], ['basket', 0.55, 0.05, { s: 0.83, yaw: 0.19 }], ['jar', -0.9, 0.45, { s: 0.81, yaw: -0.65 }], ['pot', 0.2, 0.75, { s: 0.82, yaw: 0.7 }]] },
    { x: -16.88, z: -7.97, yaw: -1.07, pieces: [['barrel', -0.3, -0.05, { s: 0.97, yaw: -0.5 }], ['jar', 0.55, 0.05, { s: 0.9, yaw: -0.1 }], ['sack', -0.9, 0.45, { s: 0.91, yaw: 0.24 }], ['bucket', 0.2, 0.75, { s: 0.74, yaw: -0.02 }]] },
    { x: -10.75, z: 1.43, yaw: -2.08, pieces: [['barrel', -0.3, -0.05, { s: 0.91, yaw: -0.43 }], ['basket', 0.55, 0.05, { s: 0.75, yaw: 0.29 }], ['sack', -0.9, 0.45, { s: 0.8, yaw: -0.14 }], ['pot', 0.2, 0.75, { s: 0.9, yaw: -0.08 }]] },
    { x: 4.83, z: 1.59, yaw: 1.99, pieces: [['crate', -0.3, -0.05, { s: 0.9, yaw: -0.19 }], ['sack', 0.55, 0.05, { s: 0.88, yaw: 0.57 }], ['basket', -0.9, 0.45, { s: 0.85, yaw: -0.37 }], ['pot', 0.2, 0.75, { s: 0.74, yaw: -0.34 }]] },
  ],
  walls: [],
  stacks: [
    { id: 'halt-low-w', x: -30, z: -6, kind: 'low' },
    { id: 'halt-high-w', x: -31.6, z: -6.8, kind: 'high', label: 'the luggage heap', vantage: true },
    { id: 'halt-barrel-n', x: -22, z: -19, kind: 'barrel' },
    { id: 'halt-bales-n', x: 2, z: -20, kind: 'bales' },
    { id: 'halt-low-e', x: 16, z: -14, kind: 'low' },
    { id: 'halt-high-e', x: 17.6, z: -14.8, kind: 'high', label: 'the parcel crates' },
    { id: 'halt-logs-e', x: 24, z: -20, kind: 'logs' },
    { id: 'halt-bales-s', x: -24, z: 20, kind: 'bales' },
    { id: 'halt-barrel-s', x: -10, z: 12, kind: 'barrel' },
  ],
  finds: [
    { id: 'halt-ring', x: -31.6, z: -6.8, on: 'halt-high-w', label: 'a little brass ring' },
    { id: 'halt-key', x: 17.6, z: -14.8, on: 'halt-high-e', label: 'a brass key' },
    { id: 'halt-button', x: -4, z: -1.6, label: 'a lost button' },
    { id: 'halt-feather', x: -34, z: -2, label: 'a pigeon feather' },
    { id: 'halt-marble', x: 18, z: 16, label: 'a glass marble' },
    { id: 'halt-bead', x: -4, z: 18, label: 'a blue bead' },
    { id: 'halt-acorn', x: 30, z: 20, label: 'an acorn' },
  ],
  scenics: [
    { id: 'halt-train', x: 2, z: -1.6, label: 'the little train' },
    { id: 'halt-board', x: 16, z: -2.8, label: 'the timetable board' },
    { id: 'halt-box', x: 6, z: -4.4, label: 'the signal box' },
    { id: 'halt-pond', x: 30, z: -6, label: 'the quiet pond' },
    { id: 'halt-oak', x: 0, z: 11.5, label: 'the old oak' },
  ],
  animals: [
    { type: 'rabbit', x: -20, z: 14 }, { type: 'rabbit', x: 26, z: 18 }, { type: 'rabbit', x: -8, z: 20 },
    { type: 'bird', x: -26, z: -10 }, { type: 'bird', x: 20, z: -16 }, { type: 'bird', x: 8, z: -18 }, { type: 'bird', x: -34, z: 6 },
    { type: 'butterfly', x: 10, z: 16 }, { type: 'butterfly', x: -16, z: -16 },
    { type: 'mouse', x: -20, z: -3 },
    { type: 'frog', x: 30.5, z: -10 }, { type: 'frog', x: 30.5, z: -13 },
  ],
  moments: [
    { id: 'halt-rabbit-fence', label: 'a rabbit by the fence', x: -24, z: 8, from: { x: -28, z: 12 }, type: 'rabbit' },
    { id: 'halt-wren-lamp', label: 'a wren on the lamp', x: 20, z: -8, from: { x: 22, z: -4 }, type: 'bird' },
  ],
  tips: [
    { x: -18, z: -3, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 12, z: -9, piece: 'basket', prompt: 'Push the basket' },
    { x: -2, z: 15, piece: 'jar', prompt: 'Tip the jar' },
    { x: 22, z: 14, piece: 'pot', prompt: 'Tip the pot' },
  ],
  boxes: [{ x: -26, z: -2 }, { x: 28, z: 8 }],
  yarn: [{ x: 14, z: -3 }, { x: -12, z: 17 }],
  playthings: [ // things that answer (../playkinds.js): a bell and a lamp on the platform, a pulley for the luggage, a drum, a windmill and a ball on the meadow
    { id: 'halt-bell', kind: 'bell', x: -5, z: -3 },
    { id: 'halt-lamp', kind: 'lamp', x: 7, z: -4.6 },
    { id: 'halt-pulley', kind: 'pulley', x: -14, z: 6 },
    { id: 'halt-drum', kind: 'drum', x: 14, z: 13 },
    { id: 'halt-windmill', kind: 'windmill', x: 26, z: 4 },
    { id: 'halt-ball', kind: 'ball', x: -26, z: -10, roam: 2.5 },
  ],
  strayCap: 3,
  strayHomes: [{ x: -12, z: -5, roam: 4 }, { x: 10, z: 14, roam: 4 }, { x: -28, z: 8, roam: 4 }],
};
Object.freeze(PLAN);
