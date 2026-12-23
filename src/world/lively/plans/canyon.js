// LIVELY PLAN: ROCK CANYON (about 7,700 m²: a winding floor of six rooms, a stair and a terrace). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Animals only and nothing made by a people: the small things are what a plain traveller leaves (crates, sacks, buckets, rope), kept on the dry side of the floor, away from the water channel.
// Clear of the spring, the channel, the rocks and oleanders, the stair, the cistern, the hall door, the echo pads and the lamp wall. No spire and no coyote.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'canyon',
  family: 'desert',
  noCast: true,
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: -10.26, z: -5.1, yaw: 2.4, pieces: [['boulder', -0.3, -0.05, { s: 0.97, yaw: -0.35 }], ['pot', 0.55, 0.05, { s: 0.76, yaw: -0.78 }], ['agave', -0.9, 0.45, { s: 0.78, yaw: -0.32 }], ['stone', 0.2, 0.75, { s: 0.97, yaw: -0.05 }]] },
    { x: 14.53, z: -22.41, yaw: 2.53, pieces: [['jar', -0.3, -0.05, { s: 1.09, yaw: -0.04 }], ['agave', 0.55, 0.05, { s: 0.75, yaw: 0.2 }], ['pot', -0.9, 0.45, { s: 0.93, yaw: 0.18 }], ['pebbles', 0.2, 0.75, { s: 0.87, yaw: -0.37 }]] },
    { x: 5.53, z: 3.83, yaw: 2.39, pieces: [['jar', -0.3, -0.05, { s: 0.93, yaw: -0.02 }], ['cactus', 0.55, 0.05, { s: 0.84, yaw: 0.41 }], ['agave', -0.9, 0.45, { s: 0.83, yaw: -0.69 }], ['stone', 0.2, 0.75, { s: 0.79, yaw: 0 }]] },
    { x: -43.23, z: 4.86, yaw: 1.29, pieces: [['jar', -0.3, -0.05, { s: 1.04, yaw: -0.75 }], ['pot', 0.55, 0.05, { s: 0.83, yaw: -0.54 }], ['agave', -0.9, 0.45, { s: 0.76, yaw: 0.59 }], ['pebbles', 0.2, 0.75, { s: 0.97, yaw: -0.4 }]] },
    { x: -1.77, z: 6.75, yaw: -1.52, pieces: [['jar', -0.3, -0.05, { s: 0.94, yaw: 0.45 }], ['pot', 0.55, 0.05, { s: 0.77, yaw: 0.07 }], ['cactus', -0.9, 0.45, { s: 0.77, yaw: -0.16 }], ['pebbles', 0.2, 0.75, { s: 0.83, yaw: 0.28 }]] },
    { x: -41.92, z: 2.11, yaw: 2.73, pieces: [['jar', -0.3, -0.05, { s: 1.01, yaw: -0.8 }], ['agave', 0.55, 0.05, { s: 0.8, yaw: 0.2 }], ['cactus', -0.9, 0.45, { s: 0.76, yaw: -0.09 }], ['pot', 0.2, 0.75, { s: 0.92, yaw: -0.14 }]] },
    { x: -46.6, z: 3.16, yaw: -1.01, pieces: [['boulder', -0.3, -0.05, { s: 0.98, yaw: -0.3 }], ['pot', 0.55, 0.05, { s: 0.95, yaw: 0.35 }], ['agave', -0.9, 0.45, { s: 0.83, yaw: -0.58 }], ['stone', 0.2, 0.75, { s: 0.87, yaw: -0.17 }]] },
    { x: -46.97, z: 6.57, yaw: -0.03, pieces: [['boulder', -0.3, -0.05, { s: 0.99, yaw: 0.35 }], ['cactus', 0.55, 0.05, { s: 0.8, yaw: 0.56 }], ['agave', -0.9, 0.45, { s: 0.75, yaw: -0.33 }], ['pebbles', 0.2, 0.75, { s: 0.84, yaw: 0.54 }]] },
  ],
  stacks: [
    { id: 'gate-low', x: -51, z: -4.4, kind: 'low' },
    { id: 'gate-high', x: -52.6, z: -5.1, kind: 'high', label: 'the entrance crates', vantage: true },
    { id: 'bend1-low', x: -38.5, z: -3.2, kind: 'low' },
    { id: 'bend1-high', x: -40.1, z: -4.1, kind: 'high' },
    { id: 'bend2-low', x: -26, z: -2, kind: 'low' },
    { id: 'bend2-high', x: -27.6, z: -2.9, kind: 'high', label: 'the bend crates', vantage: true },
    { id: 'bend3-low', x: -17, z: -6, kind: 'low' },
    { id: 'bend3-high', x: -15.4, z: -6.9, kind: 'high' },
    { id: 'wide-low', x: 1, z: -0.5, kind: 'low' },
    { id: 'wide-high', x: 2.6, z: -1.4, kind: 'high' },
    { id: 'stair-low', x: 13, z: -4.5, kind: 'low' },
    { id: 'stair-high', x: 14.6, z: -5.4, kind: 'high', label: 'the stair crates', vantage: true },
    { id: 'gate-barrel', x: -48, z: -1.5, kind: 'barrel' },
  ],
  finds: [
    { id: 'canyon-chip', x: 0, z: 0, on: 'bend1-high', label: 'a striped sandstone chip' },
    { id: 'canyon-feather', x: 0, z: 0, on: 'bend3-high', label: 'a long bright feather' },
    { id: 'canyon-bead', x: 0, z: 0, on: 'wide-high', label: 'a small blue bead' },
    { id: 'canyon-quartz', x: 0, z: 0, on: 'stair-high', label: 'a sparkling quartz bit' },
    { id: 'canyon-pebble', x: -43, z: -1.5, label: 'a smooth red pebble' },
    { id: 'canyon-shell', x: -30, z: -6.4, label: 'a tiny snail shell' },
    { id: 'canyon-pod', x: -5, z: -3, label: 'a dry oleander pod' },
    { id: 'canyon-cup', x: 22, z: 1.5, label: 'a dented tin cup' },
    { id: 'canyon-button', x: 15, z: -12.6, label: 'a brass button' },
  ],
  scenics: [
    { id: 'canyon-spring', x: -49, z: -1.6, label: 'the spring at the gate' },
    { id: 'canyon-channel', x: -10, z: -1, label: 'the cool little channel' },
    { id: 'canyon-wall', x: -23, z: 6.8, label: 'the warm leaning wall' },
    { id: 'canyon-cistern', x: 16, z: -17, label: 'the round cistern in shade' },
    { id: 'canyon-sky', x: 8, z: -4, label: 'the pale strip of sky' },
  ],
  animals: [
    { type: 'bird', x: -47, z: -2 }, { type: 'bird', x: -24, z: -5 }, { type: 'bird', x: -4, z: -6 }, { type: 'bird', x: 10, z: -1 },
    { type: 'mouse', x: -40, z: -1 }, { type: 'mouse', x: -16, z: 0 }, { type: 'mouse', x: 8, z: -2 },
    { type: 'butterfly', x: -51, z: 2 }, { type: 'butterfly', x: -30, z: 5 }, { type: 'butterfly', x: -1, z: 4 }, { type: 'butterfly', x: 14, z: -3 },
    { type: 'rabbit', x: -37, z: -6 }, { type: 'rabbit', x: -26, z: 6 }, { type: 'rabbit', x: 22, z: -1 },
  ],
  moments: [
    { id: 'canyon-mouse-run', label: 'a mouse by the wall', x: -36, z: -2, from: { x: -41, z: -2 }, type: 'mouse' },
    { id: 'canyon-hare-hop', label: 'a hare from the shade', x: -18, z: 1, from: { x: -23, z: 5 }, type: 'rabbit' },
    { id: 'canyon-bird-lift', label: 'a bird off the rocks', x: 8, z: -4.5, from: { x: 4, z: -1 }, type: 'bird' },
  ],
  tips: [
    { x: -34, z: -1.5, piece: 'bucket', prompt: 'Knock the bucket' },
    { x: -14, z: -2, piece: 'basket', prompt: 'Push the basket' },
    { x: 2, z: 5.5, piece: 'pot', prompt: 'Tip the pot' },
    { x: 17, z: -2, piece: 'jar', prompt: 'Knock the jar' },
  ],
  boxes: [{ x: -44.5, z: -1.2 }, { x: -17, z: -6.2 }, { x: 9, z: -5.3 }],
  playthings: [
    { id: 'canyon-stones', kind: 'stones', x: -46, z: -3 },
    { id: 'canyon-drum', kind: 'drum', x: -28, z: 4 },
    { id: 'canyon-bells', kind: 'bells', x: -6, z: 5.5 },
    { id: 'canyon-ball', kind: 'ball', x: 4, z: -1, roam: 3 },
    { id: 'canyon-lid', kind: 'lid', x: 13, z: -3 },
  ],
  yarn: [{ x: -33, z: -6 }, { x: 20, z: 0.5 }],
  strayCap: 3,
  strayHomes: [{ x: -44, z: -5, roam: 3 }, { x: -12, z: -1, roam: 3 }, { x: 11, z: 0.5, roam: 3 }],
};
Object.freeze(PLAN);
