// LIVELY PLAN: TIDEPOOL COVE (a small beach, about 2,460 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The sea comes and goes over the south half, so every small thing stands where it is dry at every tide: the north strip above the high-tide line
// and the two side beaches. Driftwood, nets, floats and buckets only: no people live here and no creature is caught (tidepoolcovelifeplan.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'tidepoolcove',
  family: 'harbour',
  clusters: [ // baked by scripts/livelyplace.mjs: each leans on an anchor (docs/lively.md)
    { x: 9.97, z: -18.79, yaw: -2.22, pieces: [['barrel', -0.3, -0.05, { s: 1.06, yaw: 0.31 }], ['bollard', 0.55, 0.05, { s: 0.77, yaw: 0.28 }], ['sack', -0.9, 0.45, { s: 0.8, yaw: 0.01 }], ['rope', 0.2, 0.75, { s: 0.74, yaw: -0.73 }], ['stone', 0.9, 0.6, { s: 0.81, yaw: -0.58 }]] },
    { x: 7.04, z: -5.98, yaw: -2.36, pieces: [['crate', -0.3, -0.05, { s: 0.96, yaw: -0.16 }], ['bollard', 0.55, 0.05, { s: 0.9, yaw: -0.78 }], ['net', -0.9, 0.45, { s: 0.87, yaw: -0.26 }], ['rope', 0.2, 0.75, { s: 0.7, yaw: -0.17 }], ['stone', 0.9, 0.6, { s: 0.74, yaw: -0.46 }], ['stone', -0.3, 1, { s: 0.73, yaw: 0.53 }], ['tool', 0.6, -0.35, { yaw: -0.35 }]] },
    { x: 2.5, z: 12.21, yaw: 2.41, pieces: [['barrel', -0.3, -0.05, { s: 0.93, yaw: 0.26 }], ['net', 0.55, 0.05, { s: 0.85, yaw: -0.37 }], ['sack', -0.9, 0.45, { s: 0.89, yaw: -0.08 }], ['stone', 0.2, 0.75, { s: 0.71, yaw: -0.12 }], ['stone', 0.9, 0.6, { s: 0.95, yaw: -0.13 }], ['stone', -0.3, 1, { s: 0.82, yaw: 0.25 }], ['tool', 0.6, -0.35, { yaw: -0.19 }]] },
    { x: -25.22, z: 2.5, yaw: 1.94, pieces: [['crate', -0.3, -0.05, { s: 1.01, yaw: -0.79 }], ['net', 0.55, 0.05, { s: 0.78, yaw: 0.15 }], ['bollard', -0.9, 0.45, { s: 0.93, yaw: -0.5 }], ['rope', 0.2, 0.75, { s: 0.92, yaw: 0.16 }], ['float', 0.9, 0.6, { s: 0.88, yaw: 0.21 }], ['stone', -0.3, 1, { s: 0.81, yaw: -0.66 }], ['tool', 0.6, -0.35, { yaw: 0.48 }]] },
    { x: 3.74, z: 14.8, yaw: 1.63, pieces: [['barrel', -0.3, -0.05, { s: 0.92, yaw: -0.68 }], ['net', 0.55, 0.05, { s: 0.88, yaw: -0.44 }], ['sack', -0.9, 0.45, { s: 0.95, yaw: -0.53 }], ['float', 0.2, 0.75, { s: 0.71, yaw: 0.39 }], ['stone', 0.9, 0.6, { s: 0.95, yaw: 0.47 }], ['rope', -0.3, 1, { s: 0.8, yaw: -0.53 }], ['tool', 0.6, -0.35, { yaw: 0.37 }]] },
    { x: 12.26, z: -17.67, yaw: 1.31, pieces: [['barrel', -0.3, -0.05, { s: 1.05, yaw: 0.59 }], ['sack', 0.55, 0.05, { s: 0.77, yaw: -0.42 }], ['bollard', -0.9, 0.45, { s: 0.9, yaw: -0.6 }], ['float', 0.2, 0.75, { s: 0.97, yaw: 0.58 }], ['stone', 0.9, 0.6, { s: 1, yaw: 0.48 }]] },
    { x: -9.87, z: -7.23, yaw: 1.78, pieces: [['barrel', -0.3, -0.05, { s: 1.06, yaw: -0.1 }], ['sack', 0.55, 0.05, { s: 0.77, yaw: -0.32 }], ['bollard', -0.9, 0.45, { s: 0.95, yaw: -0.18 }], ['stone', 0.2, 0.75, { s: 0.79, yaw: 0.37 }], ['float', 0.9, 0.6, { s: 0.98, yaw: -0.25 }]] },
    { x: 7.46, z: -3.74, yaw: -0.4, pieces: [['barrel', -0.3, -0.05, { s: 1.05, yaw: 0.67 }], ['net', 0.55, 0.05, { s: 0.8, yaw: -0.47 }], ['bollard', -0.9, 0.45, { s: 0.83, yaw: 0.28 }], ['stone', 0.2, 0.75, { s: 0.97, yaw: 0.76 }], ['rope', 0.9, 0.6, { s: 0.83, yaw: 0.44 }], ['stone', -0.3, 1, { s: 0.92, yaw: 0.36 }], ['tool', 0.6, -0.35, { yaw: -0.02 }]] },
  ],
  stacks: [
    { id: 'n-low', x: -8, z: -20, kind: 'low' },
    { id: 'n-high', x: -6.4, z: -20.6, kind: 'high', label: 'the drift pile', vantage: true },
    { id: 'e-logs', x: 11, z: -18, kind: 'logs' },
    { id: 'w-logs', x: -12, z: -15, kind: 'logs' },
    { id: 'e-bales', x: 8, z: -5, kind: 'bales' },
    { id: 'w-barrel', x: -11, z: -7, kind: 'barrel' },
    { id: 'ee-low', x: 26, z: -9, kind: 'low' },
    { id: 'ee-high', x: 27, z: -10.4, kind: 'high', label: 'the net shed', vantage: true },
    { id: 'ww-low', x: -26, z: -9, kind: 'low' },
    { id: 'ww-high', x: -27, z: -10.4, kind: 'high', label: 'the boat locker', vantage: true },
    { id: 'se-barrel', x: 26.5, z: 5, kind: 'barrel' },
    { id: 'sw-bales', x: -26.5, z: 3, kind: 'bales' },
  ],
  finds: [
    { id: 'cove-glass', x: 0, z: 0, on: 'n-high', label: 'a blue glass float' },
    { id: 'cove-pearl', x: 0, z: 0, on: 'ee-high', label: 'a tiny pearl shell' },
    { id: 'cove-seaglass', x: 20, z: -17, label: 'a green sea glass' },
    { id: 'cove-cork', x: 4, z: -8, label: 'a bobbing cork' },
    { id: 'cove-feather', x: -4, z: -7, label: 'a gull feather' },
    { id: 'cove-bottle', x: -27, z: -3, label: 'a little bottle' },
    { id: 'cove-whelk', x: 26.5, z: 8.5, label: 'a spiral whelk' },
    { id: 'cove-star', x: -20, z: -19, label: 'a dried sea star' },
  ],
  scenics: [
    { id: 'cove-skerry', x: 0, z: -6, label: 'the far skerry' },
    { id: 'cove-west', x: -27, z: -19, label: 'the west headland' },
    { id: 'cove-east', x: 26, z: -18, label: 'the east headland' },
    { id: 'cove-pools', x: -12, z: -6, label: 'the quiet pools' },
    { id: 'cove-tidemark', x: 26.5, z: 17, label: 'the tide line' },
  ],
  animals: [
    { type: 'crab', x: -18, z: -16 }, { type: 'crab', x: 18, z: -15 }, { type: 'crab', x: 24.5, z: -1 }, { type: 'crab', x: -24.5, z: 0 },
    { type: 'seagull', x: -10, z: -19 }, { type: 'seagull', x: 14, z: -6 }, { type: 'seagull', x: 26, z: 20 },
    { type: 'bird', x: -24.5, z: 14 }, { type: 'bird', x: 4, z: -20 },
    { type: 'butterfly', x: -16, z: -6 }, { type: 'butterfly', x: 22, z: -19 },
    { type: 'crab', x: -26, z: 20 },
  ],
  moments: [
    { id: 'cove-crab-rock', label: 'a crab on a rock', x: -22.5, z: -9, from: { x: -24, z: -6.5 }, type: 'crab' },
    { id: 'cove-gull-post', label: 'a gull on a post', x: 22.5, z: -10, from: { x: 24, z: -7 }, type: 'seagull' },
  ],
  tips: [
    { x: -3, z: -19, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: 19, z: -12, piece: 'float', prompt: 'Roll the float' },
    { x: -19, z: -13, piece: 'basket', prompt: 'Push the basket' },
    { x: 24.5, z: 9, piece: 'bucket', prompt: 'Tip the pail' },
  ],
  boxes: [{ x: -22, z: -17 }, { x: 24, z: -17 }],
  yarn: [{ x: 3, z: -13 }, { x: -25, z: 7 }],
  playthings: [ // a ship's bell by the start, chimes of shells, a ball on the shingle, a kite on the breeze, a telescope to the skerry, a pile of weed
    { id: 'cove-bell', kind: 'bell', x: -11, z: -17 },
    { id: 'cove-chimes', kind: 'chimes', x: 10, z: -9.5, y: 1.4 },
    { id: 'cove-ball', kind: 'ball', x: -2, z: -6.5, roam: 2 },
    { id: 'cove-kite', kind: 'kite', x: 23.5, z: -9.5 },
    { id: 'cove-telescope', kind: 'telescope', x: -17, z: -8, looks: ['cove-skerry', 'cove-east', 'cove-west'] },
    { id: 'cove-weed', kind: 'pile', x: 19, z: -14, c: 0x5a7a3a },
  ],
  strayCap: 3,
  strayHomes: [{ x: -26, z: 14, roam: 4 }, { x: 25, z: 3, roam: 4 }, { x: 4, z: -21, roam: 4 }],
};
Object.freeze(PLAN);
