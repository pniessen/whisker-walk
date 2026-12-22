// Atlas map art: soft flat continents on a world map, and a real Europe inset where each stop is its own tap.
// Built node by node (no markup strings). Names come from words.js, positions from spots.js.
import { SPOTS, WORLD_VIEW, EUROPE_VIEW, EUROPE_MARK, worldXY } from './spots.js';

const NS = 'http://www.w3.org/2000/svg';
const SEA = '#9fd0ee';
const LAND = '#b9d88a';
const SHORE = '#e9efc6';
const INK = '#33261c';

/** Continents as rough longitude/latitude outlines; they are smoothed into soft shapes when drawn. @type {readonly (readonly [number, number][])[]} */
const WORLD_LAND = [
  [[-168, 66], [-156, 71], [-125, 70], [-95, 72], [-80, 68], [-62, 60], [-56, 52], [-66, 45], [-76, 38], [-81, 31], [-80, 25], [-84, 30], [-90, 29], [-97, 26], [-98, 19], [-92, 18], [-87, 21], [-88, 15], [-83, 10], [-79, 8], [-84, 9], [-92, 14], [-105, 20], [-110, 24], [-113, 31], [-118, 34], [-124, 40], [-124, 48], [-135, 58], [-150, 60], [-165, 60]],
  [[-78, 8], [-72, 12], [-62, 10], [-52, 5], [-50, -1], [-35, -6], [-39, -14], [-42, -23], [-49, -28], [-58, -36], [-65, -42], [-68, -52], [-72, -52], [-74, -42], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 0]],
  [[-17, 15], [-17, 21], [-10, 30], [-6, 35], [10, 36], [20, 31], [32, 31], [35, 28], [43, 12], [51, 12], [40, -3], [40, -15], [35, -25], [27, -34], [18, -34], [12, -18], [9, -1], [9, 4], [-8, 4], [-15, 11]],
  [[-9, 38], [-9, 43], [-1, 46], [-4, 48], [2, 51], [8, 54], [10, 58], [6, 59], [5, 62], [14, 68], [22, 70], [30, 70], [42, 67], [60, 69], [80, 73], [105, 77], [130, 72], [160, 70], [180, 68], [180, 64], [165, 60], [156, 52], [142, 53], [140, 46], [132, 42], [128, 35], [126, 38], [122, 40], [121, 31], [119, 24], [108, 21], [106, 10], [100, 13], [103, 2], [98, 8], [98, 16], [92, 22], [88, 22], [80, 15], [77, 8], [73, 18], [67, 25], [57, 25], [56, 27], [48, 30], [50, 26], [56, 24], [59, 22], [52, 16], [43, 13], [36, 28], [34, 31], [36, 36], [27, 37], [26, 40], [23, 38], [19, 41], [14, 45], [18, 40], [16, 38], [12, 42], [8, 44], [3, 43], [0, 39], [-5, 37]],
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -19], [153, -27], [150, -37], [141, -38], [135, -34], [130, -32], [115, -34]],
  [[-55, 60], [-45, 60], [-20, 70], [-20, 80], [-45, 83], [-65, 80], [-70, 76]],
  [[-5, 50], [1, 51], [0, 54], [-2, 58], [-6, 57], [-3, 54]],
  [[130, 32], [135, 34], [140, 36], [142, 40], [141, 44], [145, 44], [140, 42], [136, 37], [131, 34]],
  [[44, -25], [47, -25], [50, -15], [48, -13], [44, -17]],
];

/** Europe, hand drawn in the inset's own units (Britain is drawn big so that three stops fit on it). @type {readonly (readonly [number, number][])[]} */
const EUROPE_LAND = [
  [[60, 24], [84, 20], [96, 36], [88, 64], [100, 84], [96, 112], [116, 132], [134, 150], [130, 176], [100, 178], [70, 170], [84, 150], [70, 128], [82, 110], [66, 90], [58, 60]],
  [[14, 76], [36, 70], [44, 92], [36, 122], [16, 124], [8, 100]],
  [[128, 160], [150, 140], [180, 128], [210, 110], [250, 96], [300, 70], [320, 60], [320, 250], [300, 262], [285, 240], [262, 250], [250, 230], [232, 238], [225, 262], [236, 290], [246, 318], [238, 320], [218, 296], [206, 260], [190, 252], [176, 262], [160, 266], [146, 296], [96, 306], [62, 292], [66, 262], [100, 244], [106, 226], [104, 206], [120, 180]],
  [[196, 20], [230, 6], [270, 10], [300, 30], [320, 30], [320, 60], [290, 64], [250, 84], [222, 70], [212, 44]],
  [[250, 278], [276, 270], [292, 284], [286, 306], [262, 312], [248, 298]],
];

/** @param {Document} doc @param {string} tag @param {Record<string, string | number>} attrs */
function el(doc, tag, attrs = {}) {
  const n = doc.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

/** A closed, soft outline through the points (Catmull-Rom turned into Bezier curves). @param {readonly (readonly number[])[]} pts */
function softPath(pts) {
  const n = pts.length;
  const f = (/** @type {number} */ v) => Math.round(v * 10) / 10;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}

/** Land drawn twice: a pale shore underneath, then the fill, so touching pieces merge. @param {Document} doc @param {Element} svg @param {readonly (readonly (readonly number[])[])[]} shapes */
function drawLand(doc, svg, shapes) {
  const g = el(doc, 'g');
  const ds = shapes.map(softPath);
  for (const d of ds) g.appendChild(el(doc, 'path', { d, fill: SHORE, stroke: SHORE, 'stroke-width': 9, 'stroke-linejoin': 'round' }));
  for (const d of ds) g.appendChild(el(doc, 'path', { d, fill: LAND }));
  svg.appendChild(g);
}

/** One tappable pin: a big invisible hit circle, a small bright dot, a label. @param {Document} doc @param {string} id @param {number} x @param {number} y @param {string} name @param {string} side @param {(id: string) => void} onPick @param {number} [k] */
function pin(doc, id, x, y, name, side, onPick, k = 1) {
  const g = el(doc, 'g', { 'data-atlas-pin': id, role: 'button', tabindex: 0, 'aria-label': name, style: 'cursor:pointer' });
  g.appendChild(el(doc, 'circle', { cx: x, cy: y, r: 22 * k, fill: 'transparent' }));
  g.appendChild(el(doc, 'circle', { cx: x, cy: y, r: 8 * k, fill: '#e8503a', stroke: '#fff', 'stroke-width': 3 * k }));
  const t = el(doc, 'text', { x: x + (side === 'l' ? -14 : 14) * k, y: y + 5 * k, 'text-anchor': side === 'l' ? 'end' : 'start', 'font-size': 15 * k, 'font-weight': 800, fill: INK, stroke: '#fff8e8', 'stroke-width': 4 * k, 'paint-order': 'stroke' });
  t.textContent = name;
  g.appendChild(t);
  g.addEventListener('click', () => onPick(id));
  g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onPick(id); } });
  return g;
}

/** @param {Document} doc @param {{w:number,h:number}} view */
function sea(doc, view) {
  return el(doc, 'svg', { viewBox: `0 0 ${view.w} ${view.h}`, width: '100%', style: 'display:block;background:' + SEA });
}

/**
 * The atlas picture: a world map, and under it the Europe inset. Pins are taps that call onPick(stopId).
 * @param {Document} doc
 * @param {{ stops: readonly { id: string }[], onPick: (id: string) => void, words: { names: Record<string, string> } }} o
 */
export function atlasArt(doc, { stops, onPick, words }) {
  const here = new Set(stops.map((s) => s.id));
  const wrap = doc.createElement('div');
  const world = sea(doc, WORLD_VIEW);
  drawLand(doc, world, WORLD_LAND.map((s) => s.map(([lon, lat]) => { const p = worldXY(lon, lat); return [p.x, p.y]; })));
  world.appendChild(el(doc, 'circle', { cx: EUROPE_MARK.x, cy: EUROPE_MARK.y, r: 26, fill: 'none', stroke: '#e8503a', 'stroke-width': 3, 'stroke-dasharray': '6 5', 'aria-hidden': 'true' }));
  const inset = sea(doc, EUROPE_VIEW);
  inset.style.marginTop = '4px';
  inset.style.borderTop = '3px solid #8b7355';
  drawLand(doc, inset, EUROPE_LAND);
  for (const [id, sp] of Object.entries(SPOTS)) {
    if (!here.has(id)) continue;
    const name = words.names[id] ?? id;
    (sp.map === 'world' ? world : inset).appendChild(pin(doc, id, sp.x, sp.y, name, sp.side ?? (sp.x > WORLD_VIEW.w / 2 ? "l" : "r"), onPick, sp.map === "world" ? 2.2 : 1));
  }
  wrap.appendChild(world);
  wrap.appendChild(inset);
  return wrap;
}
