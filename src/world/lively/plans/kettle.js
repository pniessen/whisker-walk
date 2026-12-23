// LIVELY PLAN: GEYSER BASIN (a boardwalk basin, about 8,000 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The cat walks the boards only, so every small thing stands just outside the rails (about 2.3 m from a board's middle), never near a pool, a vent, the mud pots or the geyser's ring.
// Nothing is hot to the touch and nothing warns: the piles are the rangers' own gear (crates, buckets, rope, sacks), the animals are small birds, mice and butterflies.
// Plain words only, and none of the basin's quiet-rule words (see docs/superpowers/specs/2026-12-10-geyser-basin-design.md).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'kettle',
  family: 'wild',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -2.08, z: 0.55, yaw: -3.01, pieces: [['logs', -0.3, -0.05, { s: 1.07, yaw: 0.01 }], ['stump', 0.55, 0.05, { s: 0.75, yaw: 0.06 }], ['snag', -0.9, 0.45, { s: 0.81, yaw: -0.28 }], ['branch', 0.2, 0.75, { s: 0.91, yaw: 0.7 }]] },
    { x: -35.54, z: -13.67, yaw: -1.68, pieces: [['logs', -0.3, -0.05, { s: 1.09, yaw: -0.08 }], ['mossrock', 0.55, 0.05, { s: 0.93, yaw: -0.76 }], ['stump', -0.9, 0.45, { s: 0.81, yaw: -0.31 }], ['fern', 0.2, 0.75, { s: 0.89, yaw: 0.23 }]] },
    { x: -6.48, z: -16.29, yaw: 0.6, pieces: [['boulder', -0.3, -0.05, { s: 0.92, yaw: -0.54 }], ['mossrock', 0.55, 0.05, { s: 0.79, yaw: 0.51 }], ['stump', -0.9, 0.45, { s: 0.84, yaw: -0.28 }], ['mushrooms', 0.2, 0.75, { s: 0.86, yaw: -0.21 }]] },
    { x: -33.88, z: -3.03, yaw: -2.88, pieces: [['logs', -0.3, -0.05, { s: 1.04, yaw: 0.56 }], ['mossrock', 0.55, 0.05, { s: 0.8, yaw: 0.3 }], ['stump', -0.9, 0.45, { s: 0.94, yaw: 0.14 }], ['branch', 0.2, 0.75, { s: 0.72, yaw: 0.53 }]] },
    { x: -34.91, z: 35.4, yaw: 2.42, pieces: [['logs', -0.3, -0.05, { s: 0.96, yaw: -0.78 }], ['mossrock', 0.55, 0.05, { s: 0.81, yaw: -0.75 }], ['stump', -0.9, 0.45, { s: 0.9, yaw: -0.29 }], ['branch', 0.2, 0.75, { s: 0.86, yaw: 0.57 }]] },
    { x: -16.33, z: 33.73, yaw: -0.25, pieces: [['logs', -0.3, -0.05, { s: 1.04, yaw: -0.22 }], ['mossrock', 0.55, 0.05, { s: 0.83, yaw: -0.38 }], ['snag', -0.9, 0.45, { s: 0.94, yaw: -0.43 }], ['branch', 0.2, 0.75, { s: 0.9, yaw: 0.02 }]] },
    { x: -16.66, z: -7.3, yaw: 1.35, pieces: [['logs', -0.3, -0.05, { s: 0.99, yaw: 0.05 }], ['snag', 0.55, 0.05, { s: 0.76, yaw: 0.33 }], ['stump', -0.9, 0.45, { s: 0.9, yaw: -0.32 }], ['branch', 0.2, 0.75, { s: 0.82, yaw: -0.57 }]] },
    { x: -39.13, z: 2.11, yaw: -2.45, pieces: [['boulder', -0.3, -0.05, { s: 1.08, yaw: -0.73 }], ['snag', 0.55, 0.05, { s: 0.92, yaw: 0.02 }], ['stump', -0.9, 0.45, { s: 0.93, yaw: 0.64 }], ['fern', 0.2, 0.75, { s: 0.82, yaw: 0.08 }]] },
    { x: 22.74, z: -27.82, yaw: -0.36, pieces: [['boulder', -0.3, -0.05, { s: 0.98, yaw: 0.7 }], ['stump', 0.55, 0.05, { s: 0.86, yaw: -0.28 }], ['mossrock', -0.9, 0.45, { s: 0.94, yaw: 0.26 }], ['fern', 0.2, 0.75, { s: 0.82, yaw: 0.6 }]] },
  ],
  walls: [
    { x0: -43.7, z0: 35.1, x1: -38.9, z1: 35.1, nx: 0, nz: -1, y0: 0.3, y1: 0.9, kinds: ['peg', 'plate', 'bracket', 'pipe', 'hook'] },
    { x0: -44.1, z0: 36.2, x1: -44.1, z1: 40.2, nx: -1, nz: 0, y0: 0.4, y1: 2.2, kinds: ['peg', 'plate', 'bracket', 'tile'] },
  ],
  stacks: [
    { id: 'spur-low', x: -12, z: 15.5, kind: 'low' },
    { id: 'spur-high', x: -13.6, z: 14.7, kind: 'high', label: 'the ranger crates', vantage: true },
    { id: 'south-bales', x: -16, z: 32.4, kind: 'bales' },
    { id: 'south-barrel', x: -28, z: 27.6, kind: 'barrel' },
    { id: 'west-low', x: -41.7, z: 6, kind: 'low' },
    { id: 'west-high', x: -41.7, z: 7.6, kind: 'high', label: 'the boardwalk crates', vantage: true },
    { id: 'north-low', x: -30, z: -7.6, kind: 'low' },
    { id: 'north-bales', x: -18, z: -7.6, kind: 'bales' },
    { id: 'b-low', x: 6, z: -7.6, kind: 'low' },
    { id: 'b-high', x: 7.6, z: -7.6, kind: 'high', label: 'the spur crates', vantage: true },
    { id: 'deck-low', x: 34, z: -24, kind: 'low' },
    { id: 'deck-high', x: 34, z: -25.6, kind: 'high', label: 'the deck crates', vantage: true },
  ],
  finds: [
    { id: 'kettle-whistle', x: 0, z: 0, on: 'spur-high', label: 'a brass whistle' },
    { id: 'kettle-notebook', x: 0, z: 0, on: 'west-high', label: 'a green notebook' },
    { id: 'kettle-button', x: 0, z: 0, on: 'b-high', label: 'a bright button' },
    { id: 'kettle-flask', x: 0, z: 0, on: 'deck-high', label: 'a blue water flask' },
    { id: 'kettle-feather', x: -20, z: 30, label: 'a dark feather' },
    { id: 'kettle-cone', x: -44, z: 12, label: 'a pine cone' },
    { id: 'kettle-pebble', x: -26, z: -10, label: 'a smooth pebble' },
    { id: 'kettle-hat', x: 10, z: -10, label: 'a sun hat' },
    { id: 'kettle-scrap', x: 17.5, z: -18, label: 'a scrap of trail map' },
  ],
  scenics: [
    { id: 'kettle-rainbow', x: -14, z: 18, label: 'the rainbow pool from the spur' },
    { id: 'kettle-vents', x: -24, z: -10.2, label: 'the row of steam vents' },
    { id: 'kettle-pools', x: 17.5, z: -18, label: 'the green and gold pools' },
    { id: 'kettle-geyser', x: 30, z: -26, label: 'the big geyser from the deck' },
    { id: 'kettle-basin', x: -44, z: 0, label: 'the whole basin from the west boards' },
  ],
  animals: [
    { type: 'butterfly', x: -30, z: 27 }, { type: 'butterfly', x: -10, z: 10 }, { type: 'butterfly', x: 8, z: -8 }, { type: 'butterfly', x: -38, z: -7 },
    { type: 'bird', x: -42, z: 20 }, { type: 'bird', x: -20, z: -8 }, { type: 'bird', x: 16, z: -12 }, { type: 'bird', x: 32, z: -24 }, { type: 'bird', x: -10, z: 32 },
    { type: 'mouse', x: -42, z: 2 }, { type: 'mouse', x: -14, z: 28 }, { type: 'mouse', x: 4, z: -8 },
  ],
  moments: [
    { id: 'kettle-crate-mouse', label: 'a mouse by the crates', x: -42.4, z: 2, from: { x: -43.5, z: 3 }, type: 'mouse' },
    { id: 'kettle-rail-bird', label: 'a bird at the rail', x: -20, z: -8.5, from: { x: -20, z: -10 }, type: 'bird' },
    { id: 'kettle-deck-butterfly', label: 'a butterfly on the deck', x: 33, z: -24, from: { x: 30, z: -24 }, type: 'butterfly' },
  ],
  tips: [
    { x: -20, z: 31.8, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -43, z: 18, piece: 'jar', prompt: 'Knock the jar' },
    { x: -6, z: 0, piece: 'basket', prompt: 'Push the basket' },
    { x: 12, z: -11.6, piece: 'crate', prompt: 'Nudge the crate' },
  ],
  boxes: [{ x: -27, z: 31.8 }, { x: -6.4, z: 4 }, { x: 26, z: -24 }],
  yarn: [{ x: -20, z: 29.6 }, { x: 4, z: -9.2 }],
  playthings: [ // things that answer (../playkinds.js)
    { id: 'kettle-bell', kind: 'bell', x: -34, z: 27 },
    { id: 'kettle-pump', kind: 'pump', x: -14, z: 14 },
    { id: 'kettle-telescope', kind: 'telescope', x: -30, z: -4, looks: ['kettle-geyser', 'kettle-pools'] },
    { id: 'kettle-stones', kind: 'stones', x: 10, z: -14 },
    { id: 'kettle-ball', kind: 'ball', x: -8, z: 30, roam: 3 },
    { id: 'kettle-lamp', kind: 'lamp', x: 24, z: -20 },
  ],
  strayCap: 3,
  strayHomes: [{ x: -30, z: 28, roam: 3 }, { x: -10, z: 6, roam: 3 }, { x: 8, z: -8, roam: 3 }],
};
Object.freeze(PLAN);
