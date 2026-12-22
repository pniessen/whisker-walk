// The six postcards for the stops that came after the Terraces and the Great Wall: Silverleaf, Castle Hill, Clockbend, Tulip Polder,
// Canal Lock and the Zinc Quays. Flat 160 by 100 pictures of our own worlds (each is a made-up place; no real monument, sign or flag,
// no people, no writing). Shapes only, node by node; art.js picks one by the stop's id.
const NS = 'http://www.w3.org/2000/svg';

/** @typedef {Record<string, string | number>} Attrs */

/** A tidy way to write a picture: each call adds one shape. @param {Document} doc */
function pen(doc) {
  /** @type {Element[]} */
  const out = [];
  const add = (/** @type {string} */ tag) => (/** @type {Attrs} */ attrs) => {
    const el = doc.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    out.push(el);
  };
  const rect = add('rect');
  return {
    out, rect, path: add('path'), circle: add('circle'), ellipse: add('ellipse'),
    sky: (/** @type {string} */ fill) => rect({ width: 160, height: 100, fill }),
  };
}

/**
 * Silverleaf: a sunlit hillside of white cubes with small blue doors, olive trees, a curl of yarn on the path, the sea below with an oared boat.
 * @param {Document} doc
 */
function silverleafKids(doc) {
  const p = pen(doc);
  p.sky('#bfe0f2');
  p.circle({ cx: 128, cy: 20, r: 11, fill: '#fff0b8' });
  p.path({ d: 'M0 60 H160 V100 H0 Z', fill: '#4f93ac' }); // the sea
  p.path({ d: 'M10 78 q10 -5 20 0 M100 90 q10 -5 20 0 M60 70 q8 -4 16 0', stroke: '#bfe3ea', 'stroke-width': 1.6, fill: 'none' });
  p.path({ d: 'M0 62 Q30 30 66 34 Q108 36 160 58 V64 Q110 56 70 60 Q30 62 0 74 Z', fill: '#c8b86a' }); // the hill
  p.path({ d: 'M0 70 Q40 52 84 56 Q124 58 160 66 V72 Q100 66 60 68 Q30 70 0 80 Z', fill: '#a8a65a' });
  for (const [x, y, w] of [[38, 44, 13], [58, 40, 12], [76, 46, 14], [98, 50, 12], [24, 56, 12], [118, 56, 11]]) {
    p.rect({ x, y, width: w, height: w - 3, fill: '#fbf6ea' });
    p.rect({ x: x + w - 6, y: y + w - 8, width: 3.5, height: 5, fill: '#4a86b8' }); // the small blue door
    p.rect({ x, y, width: w, height: 2, fill: '#e6dcc6' });
  }
  p.path({ d: 'M30 82 Q60 70 84 76 Q100 80 112 74', stroke: '#e9d9a8', 'stroke-width': 5, fill: 'none' }); // the path
  p.path({ d: 'M52 80 q6 -6 10 0 q4 6 9 -1 q4 -5 8 0', stroke: '#d9534f', 'stroke-width': 1.6, fill: 'none' }); // a curl of yarn
  for (const [x, y] of [[14, 64], [140, 66], [92, 64]]) {
    p.rect({ x: x - 1, y, width: 2, height: 9, fill: '#6f5a3c' });
    p.ellipse({ cx: x, cy: y - 2, rx: 8, ry: 5.5, fill: '#8fa27a' });
  }
  p.path({ d: 'M104 88 q10 6 24 0 l-3 4 h-18 Z', fill: '#a9743f' }); // the oared boat
  p.path({ d: 'M110 86 L100 94 M124 86 L134 94', stroke: '#6f5a3c', 'stroke-width': 1.2, fill: 'none' });
  return p.out;
}

/**
 * Castle Hill: a round grassy hill with a mossy old castle (a bumpy wall, two towers, a gatehouse and a path), a wide meadow and daisies.
 * @param {Document} doc
 */
function castlehillKids(doc) {
  const p = pen(doc);
  p.sky('#cbe6f5');
  for (const [x, y, k] of [[26, 22, 1], [112, 14, 0.8]]) {
    p.ellipse({ cx: x, cy: y, rx: 15 * k, ry: 5 * k, fill: '#fff' });
    p.ellipse({ cx: x + 8 * k, cy: y - 4 * k, rx: 9 * k, ry: 5 * k, fill: '#fff' });
  }
  p.path({ d: 'M-10 100 V70 Q80 -6 170 70 V100 Z', fill: '#8fc271' }); // the round hill
  p.path({ d: 'M0 100 V84 Q80 62 160 84 V100 Z', fill: '#79b360' }); // the meadow
  p.rect({ x: 52, y: 34, width: 56, height: 22, fill: '#b9b4a6' }); // the wall, bumpy on top
  for (let i = 0; i < 7; i++) p.rect({ x: 52 + i * 8, y: i % 2 ? 31 : 29, width: 6, height: 6, fill: '#b9b4a6' });
  for (const x of [46, 102]) {
    p.rect({ x, y: 20, width: 12, height: 38, fill: '#c9c4b4' });
    p.path({ d: `M${x - 2} 20 L${x + 6} 11 L${x + 14} 20 Z`, fill: '#9a5a44' });
    p.rect({ x: x + 4, y: 28, width: 4, height: 7, fill: '#6d6657' });
  }
  p.path({ d: 'M72 56 V46 Q80 38 88 46 V56 Z', fill: '#5d5547' }); // the gate
  p.rect({ x: 70, y: 56, width: 20, height: 3, fill: '#8a6a44' }); // the drawbridge
  p.path({ d: 'M80 59 Q70 70 84 76 Q96 82 80 100', stroke: '#e5d4a2', 'stroke-width': 5, fill: 'none' }); // the path
  for (const [x, y] of [[48, 54], [58, 36], [100, 40], [110, 52]]) p.circle({ cx: x, cy: y, r: 2.6, fill: '#5f9e50' }); // ivy
  for (const [x, y] of [[14, 86], [30, 92], [124, 90], [144, 86], [100, 94]]) {
    p.circle({ cx: x, cy: y, r: 2, fill: '#fff' });
    p.circle({ cx: x, cy: y, r: 0.8, fill: '#f2c94c' });
  }
  return p.out;
}

/**
 * Clockbend: a drizzly grey sky, a square cream clock tower (a plain round face with two hands) over grey roofs,
 * a river with a plain iron footbridge and a swan.
 * @param {Document} doc
 */
function clockbendKids(doc) {
  const p = pen(doc);
  p.sky('#c9d1d6');
  for (const [x, y] of [[20, 14], [60, 22], [118, 12], [140, 28], [90, 8]]) p.path({ d: `M${x} ${y} l-2 6 M${x + 8} ${y + 4} l-2 6`, stroke: '#a9b6bf', 'stroke-width': 1, fill: 'none' }); // drizzle
  p.rect({ x: 0, y: 56, width: 160, height: 8, fill: '#98a3aa' }); // the far roofs
  for (let i = 0; i < 8; i++) p.path({ d: `M${i * 22 - 4} 56 L${i * 22 + 7} ${48 - (i % 3) * 3} L${i * 22 + 18} 56 Z`, fill: i % 2 ? '#7c8a94' : '#6f7d88' });
  p.rect({ x: 60, y: 14, width: 22, height: 50, fill: '#eadfc4' }); // the tower
  p.path({ d: 'M57 14 L71 -2 L85 14 Z', fill: '#6f7d88' });
  p.rect({ x: 57, y: 14, width: 28, height: 3, fill: '#d6c9a8' });
  p.circle({ cx: 71, cy: 30, r: 7.5, fill: '#fffaf0', stroke: '#8a7a58', 'stroke-width': 1.4 });
  p.path({ d: 'M71 30 V25 M71 30 L75 32', stroke: '#33261c', 'stroke-width': 1.3, fill: 'none' });
  p.rect({ x: 67, y: 48, width: 8, height: 16, fill: '#9c8d6c' });
  p.rect({ x: 0, y: 64, width: 160, height: 36, fill: '#6f9fb4' }); // the river
  p.rect({ x: 0, y: 62, width: 160, height: 4, fill: '#b7a98a' }); // the embankment
  p.path({ d: 'M96 78 Q124 60 152 78', stroke: '#4d5a63', 'stroke-width': 3, fill: 'none' }); // the plain iron footbridge
  p.path({ d: 'M96 78 H152', stroke: '#4d5a63', 'stroke-width': 1.6, fill: 'none' });
  p.path({ d: 'M10 86 q10 -4 20 0 M40 92 q10 -4 20 0 M110 90 q10 -4 20 0', stroke: '#a9cfe0', 'stroke-width': 1.5, fill: 'none' });
  p.ellipse({ cx: 40, cy: 80, rx: 8, ry: 4, fill: '#fff' }); // a swan
  p.path({ d: 'M47 79 Q50 70 46 70', stroke: '#fff', 'stroke-width': 2.4, fill: 'none' });
  p.path({ d: 'M46 69.5 h4', stroke: '#e39b2f', 'stroke-width': 1.4, fill: 'none' });
  return p.out;
}

/**
 * Tulip Polder: flat green land to the horizon, long stripes of tulips running to a point, a straight ditch and a small plain mill.
 * @param {Document} doc
 */
function polderKids(doc) {
  const p = pen(doc);
  p.sky('#bfe0f2');
  p.ellipse({ cx: 40, cy: 20, rx: 22, ry: 6, fill: '#fff' });
  p.ellipse({ cx: 54, cy: 15, rx: 14, ry: 6, fill: '#fff' });
  p.ellipse({ cx: 122, cy: 28, rx: 18, ry: 5, fill: '#fff' });
  p.rect({ x: 0, y: 44, width: 160, height: 56, fill: '#8fc271' });
  p.rect({ x: 0, y: 44, width: 160, height: 3, fill: '#79b360' });
  const stripes = ['#e0457b', '#f2c94c', '#f08a3c', '#ffffff', '#9b4fb0'];
  for (let i = 0; i < 5; i++) {
    const x0 = 6 + i * 20, x1 = 80 + (x0 - 80) * 0.2;
    p.path({ d: `M${x1} 47 L${x1 + 5} 47 L${x0 + 15} 100 L${x0 - 2} 100 Z`, fill: stripes[i] });
  }
  p.path({ d: 'M112 47 H160 V52 L152 100 H130 Z', fill: '#6aa8c8' }); // the ditch
  p.rect({ x: 128, y: 28, width: 10, height: 20, fill: '#efe4c8' }); // the plain mill
  p.path({ d: 'M126 28 L133 20 L140 28 Z', fill: '#8f5b3d' });
  p.path({ d: 'M133 32 L120 20 M133 32 L146 44 M133 32 L146 20 M133 32 L120 44', stroke: '#6f5a3c', 'stroke-width': 1.6, fill: 'none' });
  return p.out;
}

/**
 * Canal Lock: a narrowboat by a stone lock with timber gate beams, a towpath and reeds.
 * @param {Document} doc
 */
function canallockKids(doc) {
  const p = pen(doc);
  p.sky('#d4e8ef');
  p.path({ d: 'M0 50 Q40 36 80 46 T160 44 V60 H0 Z', fill: '#a8c690' }); // the far meadow
  p.rect({ x: 0, y: 56, width: 160, height: 44, fill: '#8fc271' });
  p.rect({ x: 0, y: 58, width: 160, height: 22, fill: '#6aa8c8' }); // the canal
  p.rect({ x: 0, y: 88, width: 160, height: 12, fill: '#d9c9a0' }); // the towpath
  p.rect({ x: 96, y: 52, width: 40, height: 36, fill: '#a99f8c' }); // the lock's stone walls
  p.rect({ x: 102, y: 58, width: 28, height: 24, fill: '#5d96b8' });
  p.rect({ x: 96, y: 52, width: 40, height: 4, fill: '#c9bfa8' });
  p.path({ d: 'M130 56 H152 M130 82 H152', stroke: '#7b4f28', 'stroke-width': 3, fill: 'none' }); // the gate beams
  p.rect({ x: 134, y: 46, width: 3, height: 10, fill: '#7b4f28' });
  p.path({ d: 'M16 70 H76 l-6 10 H22 Z', fill: '#c9453a' }); // the narrowboat
  p.rect({ x: 26, y: 60, width: 30, height: 10, fill: '#2f6f6a' });
  p.rect({ x: 30, y: 63, width: 5, height: 4, fill: '#fff0b8' });
  p.rect({ x: 40, y: 63, width: 5, height: 4, fill: '#fff0b8' });
  p.rect({ x: 48, y: 56, width: 4, height: 6, fill: '#4d4d4d' }); // the chimney
  for (const x of [8, 14, 150, 156]) p.path({ d: `M${x} 70 q-3 -12 -1 -16 M${x} 70 q3 -10 2 -14`, stroke: '#5f8a4a', 'stroke-width': 1.6, fill: 'none' }); // reeds
  return p.out;
}

/**
 * The Zinc Quays: grey-blue mansard roofs with pale chimney pots and round windows, a bakery awning in stripes, a lamp post and a
 * river with a little stone bridge. No lattice tower, no sign, no flag.
 * @param {Document} doc
 */
function parisKids(doc) {
  const p = pen(doc);
  p.sky('#f6d9b0'); // golden hour
  p.circle({ cx: 32, cy: 22, r: 11, fill: '#ffe9b5' });
  p.rect({ x: 0, y: 34, width: 160, height: 36, fill: '#e8dccb' }); // the pale stone fronts
  for (const [x, y] of [[4, 34], [46, 28], [88, 34], [124, 30]]) {
    p.path({ d: `M${x} ${y + 6} L${x + 6} ${y - 6} H${x + 28} L${x + 34} ${y + 6} Z`, fill: '#7f93a3' }); // the zinc mansard
    p.rect({ x: x + 4, y: y - 14, width: 4, height: 8, fill: '#c9b8a0' }); // chimney pots
    p.rect({ x: x + 22, y: y - 12, width: 4, height: 6, fill: '#c9b8a0' });
    p.circle({ cx: x + 17, cy: y, r: 3, fill: '#fbf6ea' });
    p.rect({ x: x + 6, y: y + 12, width: 6, height: 10, fill: '#7a8a96' });
    p.rect({ x: x + 22, y: y + 12, width: 6, height: 10, fill: '#7a8a96' });
  }
  p.rect({ x: 56, y: 56, width: 30, height: 5, fill: '#d9534f' }); // the bakery's awning
  for (let i = 0; i < 5; i++) p.rect({ x: 56 + i * 6, y: 56, width: 3, height: 5, fill: '#ffffff' });
  p.rect({ x: 0, y: 70, width: 160, height: 5, fill: '#bfae94' }); // the quay
  p.rect({ x: 0, y: 75, width: 160, height: 25, fill: '#7fa9b4' }); // the river
  p.path({ d: 'M96 75 Q116 60 136 75 Z', fill: '#bfae94' }); // the little stone bridge
  p.path({ d: 'M20 82 q10 -4 20 0 M70 90 q10 -4 20 0 M120 86 q10 -4 20 0', stroke: '#bfe3ea', 'stroke-width': 1.5, fill: 'none' });
  p.rect({ x: 144, y: 46, width: 2.4, height: 26, fill: '#3f4a52' }); // the lamp
  p.circle({ cx: 145.2, cy: 45, r: 3.4, fill: '#ffe9b5' });
  return p.out;
}

/** The six stops' postcards, by stop id. */
export const MORE_POSTCARDS = Object.freeze(/** @type {Record<string, (doc: Document) => Element[]>} */ ({
  silverleaf: silverleafKids, castlehill: castlehillKids, clockbend: clockbendKids, polder: polderKids, canallock: canallockKids, paris: parisKids,
}));
