// LIVELY PLAN: TIDEPOOL COVE (a small beach, about 2,460 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// The sea comes and goes over the south half, so every small thing stands where it is dry at every tide: the north strip above the high-tide line
// and the two side beaches. Driftwood, nets, floats and buckets only: no people live here and no creature is caught (tidepoolcovelifeplan.js).

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'tidepoolcove',
  clusters: [
    { x: -16, z: -19, pieces: [['logs', 0, 0], ['rope', 0.9, 0.2], ['bucket', -0.8, 0.1]] },
    { x: 16, z: -19, yaw: 0.4, pieces: [['net', 0, 0], ['float', 0.6, 0.3], ['float', -0.5, 0.4, { c: 0x3a6fb0 }]] },
    { x: -6, z: -9, pieces: [['plank', 0, 0], ['rope', 0.8, 0.1], ['float', -0.7, 0.2]] },
    { x: 6, z: -8, yaw: -0.3, pieces: [['crate', 0, 0, { s: 0.7 }], ['bucket', 0.8, 0], ['net', -0.7, 0.2]] },
    { x: -20, z: -9, pieces: [['logs', 0, 0], ['float', 0.8, 0.2], ['rope', -0.7, 0]] },
    { x: 20, z: -6, pieces: [['basket', 0, 0], ['net', 0.8, 0.2], ['float', -0.6, 0.1, { c: 0xd8a23a }]] },
    { x: -26, z: -3, yaw: 0.5, pieces: [['crate', 0, 0], ['rope', 0.8, 0], ['bucket', -0.7, 0.3]] },
    { x: 26, z: 0, pieces: [['logs', 0, 0], ['tool', 0.9, 0.1], ['float', -0.8, 0.2]] },
    { x: -26, z: 10, yaw: -0.4, pieces: [['net', 0, 0], ['float', 0.6, 0.3], ['basket', -0.8, 0]] },
    { x: 26.5, z: 14, pieces: [['plank', 0, 0], ['bucket', 0.8, 0.2], ['rope', -0.7, 0.1]] },
    { x: -26.5, z: 17, pieces: [['crate', 0, 0, { s: 0.8 }], ['float', 0.7, 0], ['rope', -0.6, 0.3]] },
    { x: 8, z: -20.5, pieces: [['sack', 0, 0], ['crate', 0.8, 0, { s: 0.7 }], ['bucket', -0.7, 0.2]] },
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
