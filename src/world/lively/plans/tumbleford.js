// LIVELY PLAN: TUMBLEFORD (a made-up dusty frontier town, about 7,000 m²). Pure data, read by ../plan.js and ../draw.js; see docs/new-world.md.
// Everything here is a thing a small frontier town leaves lying about: hay and water barrels, buckets, crates, rope and tools, a bell on the Depot,
// a pump at the trough. Small things sit out in the open clear of the three false-front buildings, the Depot and its siding, the corral, the cacti and the arroyo.

/** @type {import('../plan.js').Plan} */
export const PLAN = {
  id: 'tumbleford',
  noCast: true, // small things cast no shadow, so the town keeps its five casters (the card's ceiling)
  clusters: [
    { x: -36, z: 12, pieces: [['basket', 0, 0], ['jar', 0.6, 0.1, { s: 0.8 }], ['stool', -0.7, 0.2, { s: 0.8 }]] },
    { x: -18, z: -11, yaw: 0.2, pieces: [['crate', 0, 0], ['tool', 0.8, 0], ['bucket', -0.7, 0.2]] },
    { x: 2, z: -11, pieces: [['barrel', 0, 0], ['sack', 0.9, 0.2], ['broom', -0.8, 0]] },
    { x: 24, z: -11, yaw: -0.3, pieces: [['sack', 0, 0], ['crate', 0.7, 0, { s: 0.7 }], ['rope', -0.7, 0.2]] },
    { x: -14, z: 24, pieces: [['crate', 0, 0, { s: 0.8 }], ['tool', 0.8, 0.1], ['bucket', -0.7, 0.2]] },
    { x: 22, z: 28, pieces: [['basket', 0, 0], ['jar', 0.6, 0.1, { s: 0.8 }], ['pot', -0.7, 0.2, { s: 0.8 }]] },
    { x: -8, z: 4, pieces: [['sign', 0, 0, { s: 0.8 }], ['bucket', 0.8, 0.1], ['rope', -0.6, 0.5]] },
    { x: 40, z: -24, pieces: [['barrel', 0, 0], ['crate', 0.9, 0, { s: 0.7 }], ['sack', -0.7, 0.3]] },
  ],
  walls: [
    { x0: -30.1, z0: -21.2, x1: -30.1, z1: -17, nx: -1, nz: 0, y0: 0.9, y1: 2.8, kinds: ['hook', 'peg', 'bracket', 'plate', 'handle'] },
    { x0: -1.4, z0: -21.2, x1: -1.4, z1: -17, nx: 1, nz: 0, y0: 0.9, y1: 2.8, kinds: ['hook', 'peg', 'bracket', 'plate', 'pipe'] },
    { x0: 19.1, z0: -20.8, x1: 19.1, z1: -17.4, nx: 1, nz: 0, y0: 0.9, y1: 2.8, kinds: ['hook', 'peg', 'bracket', 'plate'] },
  ],
  stacks: [
    { id: 'sw-low', x: -24, z: 22, kind: 'low' },
    { id: 'sw-high', x: -22.4, z: 22.8, kind: 'high', label: 'the hay stack', vantage: true },
    { id: 'mid-bales', x: -18, z: 4, kind: 'bales' },
    { id: 'mid-barrel', x: -10, z: -4, kind: 'barrel' },
    { id: 'c-low', x: 12, z: 0, kind: 'low' },
    { id: 'c-high', x: 13.6, z: 0.8, kind: 'high', label: 'the water barrels', vantage: true },
    { id: 'w-logs', x: -38, z: -6, kind: 'logs' },
    { id: 'e-barrel', x: 38, z: -14, kind: 'barrel' },
  ],
  finds: [
    { id: 'tumbleford-bandana', x: 0, z: 0, on: 'sw-high', label: 'a red bandana' },
    { id: 'tumbleford-spoon', x: 0, z: 0, on: 'c-high', label: 'a wooden spoon' },
    { id: 'tumbleford-star', x: 16, z: -10, label: 'a tin star' },
    { id: 'tumbleford-button', x: -30, z: -8, label: 'a brass button' },
    { id: 'tumbleford-shoe', x: 0, z: -8, label: 'a tiny horseshoe' },
    { id: 'tumbleford-marble', x: -2, z: 26, label: 'a glass marble' },
    { id: 'tumbleford-pod', x: -40, z: 16, label: 'a dry seed pod' },
    { id: 'tumbleford-stone', x: 6, z: 36, label: 'a river stone' },
  ],
  scenics: [
    { id: 'tumbleford-street', x: -16, z: -9, label: 'the main street' },
    { id: 'tumbleford-tank', x: -40, z: 18, label: 'the tall water tank' },
    { id: 'tumbleford-windmill', x: 26, z: -8, label: 'the windmill' },
    { id: 'tumbleford-cacti', x: 22, z: 14, label: 'the cactus garden' },
    { id: 'tumbleford-arroyo', x: -6, z: 34, label: 'the dry arroyo' },
  ],
  animals: [
    { type: 'bird', x: -28, z: 20 }, { type: 'bird', x: 0, z: 8 }, { type: 'bird', x: 28, z: -2 }, { type: 'bird', x: -20, z: -24 },
    { type: 'butterfly', x: 26, z: 8 }, { type: 'butterfly', x: 34, z: 16 }, { type: 'butterfly', x: -12, z: 14 },
    { type: 'rabbit', x: 20, z: 24 }, { type: 'rabbit', x: -34, z: -14 }, { type: 'rabbit', x: 40, z: 0 },
    { type: 'mouse', x: -4, z: -26 }, { type: 'mouse', x: 30, z: 30 },
    { type: 'goat', x: -26, z: 6 }, { type: 'goat', x: 18, z: 10 },
  ],
  moments: [
    { id: 'tumbleford-goat', label: 'a goat on the hay', x: -20, z: 10, from: { x: -17, z: 12 }, type: 'goat' },
    { id: 'tumbleford-rabbit', label: 'a rabbit by the cacti', x: 22, z: 8, from: { x: 20, z: 6 }, type: 'rabbit' },
    { id: 'tumbleford-bird', label: 'a bird on the rail', x: -10, z: 27, from: { x: -10, z: 24 }, type: 'bird' },
  ],
  tips: [
    { x: -14, z: 18, piece: 'bucket', prompt: 'Tip the bucket' },
    { x: -20, z: -6, piece: 'crate', prompt: 'Push the crate' },
    { x: 22, z: -4, piece: 'barrel', prompt: 'Roll the barrel' },
    { x: -36, z: 6, piece: 'basket', prompt: 'Push the basket' },
    { x: 28, z: 26, piece: 'bucket', prompt: 'Tip the pail' },
  ],
  boxes: [{ x: -20, z: 16 }, { x: 18, z: -4 }, { x: 34, z: 22 }],
  yarn: [{ x: -30, z: 16 }, { x: 12, z: 28 }],
  playthings: [ // a bell by the Depot, a pump at the trough, a hay pile, a ball in the street, and a telescope at the lookout
    { id: 'tumbleford-bell', kind: 'bell', x: -28, z: 24, yaw: Math.PI / 2 },
    { id: 'tumbleford-pump', kind: 'pump', x: -2, z: 24 },
    { id: 'tumbleford-pile', kind: 'pile', x: 14, z: 28, c: 0xd8b860 },
    { id: 'tumbleford-ball', kind: 'ball', x: -16, z: 2, roam: 3, c: 0xc8503c },
    { id: 'tumbleford-telescope', kind: 'telescope', x: 26, z: -4, yaw: Math.PI, looks: ['tumbleford-windmill', 'tumbleford-cacti', 'tumbleford-street'] },
  ],
  strayCap: 4,
  strayHomes: [{ x: -24, z: 14, roam: 4 }, { x: 8, z: -8, roam: 4 }, { x: -40, z: -18, roam: 4 }, { x: 36, z: 28, roam: 4 }],
};
Object.freeze(PLAN);
