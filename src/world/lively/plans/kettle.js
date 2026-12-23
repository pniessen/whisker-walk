// LIVELY PLAN: GEYSER BASIN (a boardwalk basin, about 8,000 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The cat walks the boards only, so every small thing stands just outside the rails (about 2.3 m from a board's middle), never near a pool, a vent, the mud pots or the geyser's ring.
// Nothing is hot to the touch and nothing warns: the piles are the rangers' own gear (crates, buckets, rope, sacks), the animals are small birds, mice and butterflies.
// Plain words only, and none of the basin's quiet-rule words (see docs/superpowers/specs/2026-12-10-geyser-basin-design.md).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'kettle',
  clusters: [
    { x: -22, z: 32.3, pieces: [['crate', 0, 0, { s: 0.8 }], ['bucket', 0.7, 0.1, { s: 0.8 }], ['rope', -0.6, 0.3]] },
    { x: -34, z: 32.3, yaw: 0.4, pieces: [['sack', 0, 0], ['tool', 0.7, 0.1], ['basket', -0.6, 0.2, { s: 0.8 }]] },
    { x: -10.4, z: 22, yaw: 1.2, pieces: [['crate', 0, 0, { s: 0.7 }], ['jar', 0.6, 0.2], ['sack', -0.6, 0.3, { s: 0.8 }]] },
    { x: -5.7, z: 10, pieces: [['bucket', 0, 0], ['tool', 0.6, 0.1], ['rope', -0.5, 0.4]] },
    { x: -5.7, z: -4, yaw: 0.6, pieces: [['sack', 0, 0, { s: 0.8 }], ['crate', 0.7, 0.2, { s: 0.7 }], ['basket', -0.6, 0.1, { s: 0.8 }]] },
    { x: -41.7, z: 16, pieces: [['barrel', 0, 0, { s: 0.6 }], ['bucket', 0.7, 0.1, { s: 0.8 }], ['broom', -0.5, 0.4]] },
    { x: -41.7, z: -4, yaw: -0.5, pieces: [['crate', 0, 0, { s: 0.8 }], ['jar', 0.6, 0.1], ['rope', -0.6, 0.3]] },
    { x: -36, z: -7.7, pieces: [['sack', 0, 0], ['basket', 0.7, 0.2, { s: 0.8 }], ['tool', -0.5, 0.4]] },
    { x: -12, z: -7.7, yaw: 0.3, pieces: [['bucket', 0, 0, { s: 0.8 }], ['crate', 0.7, 0.1, { s: 0.7 }], ['jar', -0.5, 0.3, { s: 0.8 }]] },
    { x: 14, z: -7.7, pieces: [['basket', 0, 0], ['sack', 0.7, 0.1, { s: 0.8 }], ['rope', -0.6, 0.3]] },
    { x: -4, z: -12.3, yaw: -0.3, pieces: [['crate', 0, 0, { s: 0.7 }], ['bucket', 0.6, 0.2, { s: 0.8 }], ['tool', -0.5, 0.2]] },
    { x: 22, z: -24, pieces: [['basket', 0, 0, { s: 0.8 }], ['jar', 0.6, 0.1], ['sack', -0.6, 0.3, { s: 0.7 }]] },
    { x: -12, z: 20.3, yaw: 0.8, pieces: [['bucket', 0, 0, { s: 0.8 }], ['rope', 0.6, 0.2], ['tool', -0.5, 0.3]] },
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
