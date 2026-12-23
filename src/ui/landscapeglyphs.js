// The landscape map's little drawn things (?landscape=1): a few firs in the mountains, snowy firs up north, round trees at
// home, haystacks on the farms, cactus in the drylands, palms in the jungle and on the coast, and waves out at sea by the
// shore, so a region reads by more than its colour. Sparse and fixed (a jittered grid, the same every time), never under a
// name, a dot, a road, a river, a range or a badge. Pure: a string of SVG, decoration only (aria-hidden, no pointer events).
import { COAST, ISLES, RANGES, RIVERS, LAKE, PLACES, FRAME } from '../mapregions.js';

/** @typedef {{ x0: number, y0: number, x1: number, y1: number }} Rect */
/** @typedef {readonly (readonly number[])[]} Line */

const n = (/** @type {number} */ v) => Math.round(v * 10) / 10;
/** @param {...number} k */
function hash(...k) {
  let h = 2246822519;
  for (const v of k) { h ^= Math.round(v) + 0x9e37; h = Math.imul(h, 16777619); h ^= h >>> 15; }
  return (h >>> 0) / 4294967296;
}
/** Distance from [x, y] to the segment a-b. @param {number} x @param {number} y @param {readonly number[]} a @param {readonly number[]} b */
function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
/** @param {number} x @param {number} y @param {Line} line @param {boolean} closed */
function lineDist(x, y, line, closed) {
  let d = Infinity;
  const m = closed ? line.length : line.length - 1;
  for (let i = 0; i < m; i++) d = Math.min(d, segDist(x, y, line[i], line[(i + 1) % line.length]));
  return d;
}
/** @param {number} x @param {number} y @param {Line} poly */
function inside(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
const nearIsle = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ m) => ISLES.some(([ix, iy, rx, ry]) => ((x - ix) / (rx + m)) ** 2 + ((y - iy) / (ry + m)) ** 2 < 1);
/** The region of the nearest model place. @param {number} x @param {number} y */
function regionNear(x, y) {
  let best = '', d = Infinity;
  for (const row of Object.values(PLACES)) {
    const e = Math.hypot(row[1] - x, row[2] - y);
    if (e < d) { d = e; best = row[0]; }
  }
  return best;
}

// ---- the shapes (u: the size in map units; [x, y] the foot) ----
/** @param {number} x @param {number} y @param {number} u @param {boolean} snow */
function fir(x, y, u, snow) {
  const p = (/** @type {number} */ dx, /** @type {number} */ dy) => `${n(x + dx * u)},${n(y + dy * u)}`;
  const body = `<polygon class="ls-g-fir" points="${p(0, -1.25)} ${p(0.42, -0.45)} ${p(0.24, -0.45)} ${p(0.55, 0.15)} ${p(-0.55, 0.15)} ${p(-0.24, -0.45)} ${p(-0.42, -0.45)}"/>`;
  const tip = snow ? `<polygon class="ls-g-snow" points="${p(0, -1.25)} ${p(0.25, -0.78)} ${p(0.08, -0.84)} ${p(-0.06, -0.74)} ${p(-0.25, -0.78)}"/>` : '';
  return `<rect class="ls-g-trunk" x="${n(x - 0.08 * u)}" y="${n(y + 0.1 * u)}" width="${n(0.16 * u)}" height="${n(0.3 * u)}"/>${body}${tip}`;
}
/** @param {number} x @param {number} y @param {number} u */
const tree = (x, y, u) => `<rect class="ls-g-trunk" x="${n(x - 0.08 * u)}" y="${n(y - 0.3 * u)}" width="${n(0.16 * u)}" height="${n(0.6 * u)}"/>`
  + `<circle class="ls-g-tree" cx="${n(x)}" cy="${n(y - 0.62 * u)}" r="${n(0.48 * u)}"/><circle class="ls-g-tree-lit" cx="${n(x - 0.15 * u)}" cy="${n(y - 0.76 * u)}" r="${n(0.2 * u)}"/>`;
/** @param {number} x @param {number} y @param {number} u */
const hay = (x, y, u) => `<path class="ls-g-hay" d="M${n(x - 0.62 * u)} ${n(y + 0.2 * u)} Q${n(x - 0.55 * u)} ${n(y - 0.95 * u)} ${n(x)} ${n(y - 0.95 * u)} Q${n(x + 0.55 * u)} ${n(y - 0.95 * u)} ${n(x + 0.62 * u)} ${n(y + 0.2 * u)} Z"/>`
  + `<path class="ls-g-hay-line" d="M${n(x - 0.5 * u)} ${n(y - 0.3 * u)} Q${n(x)} ${n(y - 0.1 * u)} ${n(x + 0.5 * u)} ${n(y - 0.3 * u)}"/>`;
/** @param {number} x @param {number} y @param {number} u @param {number} h */
function cactus(x, y, u, h) {
  const a = h < 0.5 ? 1 : -1;
  const d = `M${n(x)} ${n(y + 0.2 * u)} V${n(y - 1.05 * u)} M${n(x)} ${n(y - 0.25 * u)} H${n(x - 0.38 * u * a)} V${n(y - 0.7 * u)} M${n(x)} ${n(y - 0.45 * u)} H${n(x + 0.34 * u * a)} V${n(y - 0.85 * u)}`;
  return `<path class="ls-g-cactus" d="${d}" stroke-width="${n(0.24 * u)}"/>`;
}
/** @param {number} x @param {number} y @param {number} u @param {number} h */
function palm(x, y, u, h) {
  const lean = (h - 0.5) * 0.6 * u, tx = x + lean, ty = y - 1.15 * u;
  const leaf = (/** @type {number} */ dx, /** @type {number} */ dy) => `M${n(tx)} ${n(ty)} Q${n(tx + dx * 0.5 * u)} ${n(ty - 0.35 * u)} ${n(tx + dx * u)} ${n(ty + dy * u)}`;
  return `<path class="ls-g-palm-trunk" d="M${n(x)} ${n(y + 0.15 * u)} Q${n(x + lean * 0.2)} ${n(y - 0.6 * u)} ${n(tx)} ${n(ty)}" stroke-width="${n(0.14 * u)}"/>`
    + `<path class="ls-g-palm" d="${leaf(-0.7, 0.2)} ${leaf(0.7, 0.2)} ${leaf(-0.45, -0.25)} ${leaf(0.45, -0.25)} ${leaf(0, 0.35)}" stroke-width="${n(0.16 * u)}"/>`;
}
/** @param {number} x @param {number} y @param {number} u */
const wave = (x, y, u) => `M${n(x - 0.7 * u)} ${n(y)} Q${n(x - 0.35 * u)} ${n(y - 0.32 * u)} ${n(x)} ${n(y)} T${n(x + 0.7 * u)} ${n(y)}`;

// Badges (drawn in screen px round their spot, so allowed a wide berth below for their caption).
const BADGES = [[2560, 1000], [3240, 800], [2240, 140], [560, 1180], [1640, 2900], [3420, 3120], [4250, 1980], [4240, 240], [4480, 2980]];
const STEP = 140;
// How many grid spots of each region get a glyph (the forests and the jungle more, the drylands' cactus fewer).
/** @type {Record<string, number>} */
const DENSITY = { mountains: 0.8, jungle: 0.75, farm: 0.6, home: 0.5, snow: 0.5, coast: 0.5, drylands: 0.38 };

/**
 * The glyphs, given the names' boxes and the drawn roads (both in map units) to keep clear of.
 * @param {Rect[]} rects @param {Line[]} roads
 */
export function glyphsHtml(rects, roads) {
  const landHtml = [], waves = [];
  const dots = Object.values(PLACES).map((r) => [r[1], r[2]]);
  // A second, offset pass fills the farm only: its badge and seven dots leave the main grid almost no room there.
  for (const pass of [0, 1]) for (let gy = FRAME.y + STEP / (2 + 2 * pass); gy < FRAME.y + FRAME.h; gy += STEP / (1 + pass)) {
    for (let gx = FRAME.x + STEP / (2 + 2 * pass); gx < FRAME.x + FRAME.w; gx += STEP / (1 + pass)) {
      const h = hash(gx, gy), x = gx + (hash(gy, gx, 1) - 0.5) * 110 / (1 + pass), y = gy + (hash(gx, 2, gy) - 0.5) * 110 / (1 + pass);
      const region = regionNear(x, y);
      if (region === 'sky' || (pass && region !== 'farm')) continue;
      if (pass && !inside(x, y, COAST)) continue;
      const onLand = inside(x, y, COAST), shore = lineDist(x, y, COAST, true);
      if (BADGES.some(([bx, by]) => Math.abs(x - bx) < 260 && y > by - 260 && y < by + 420)) continue;
      if (dots.some(([dx, dy]) => Math.hypot(dx - x, dy - y) < 150)) continue;
      if (rects.some((r) => x > r.x0 - 70 && x < r.x1 + 70 && y > r.y0 - 30 && y < r.y1 + 110)) continue;
      if (!onLand) {
        const wet = region === 'coast' || region === 'jungle' ? 0.5 : 0.16;
        if (h < wet && shore > 110 && shore < 330 && !nearIsle(x, y, 90)) waves.push(wave(x, y, 46 + 20 * hash(x, y)));
        continue;
      }
      if (shore < 90 || nearIsle(x, y, 60)) continue;
      if (h > (DENSITY[region] ?? 0.45)) continue;
      if (RANGES.some((r) => lineDist(x, y, r.line, false) < 140)) continue;
      if (RIVERS.some((r) => lineDist(x, y, r, false) < 70) || Math.hypot(x - LAKE.x, y - LAKE.y) < 180) continue;
      if (roads.some((r) => lineDist(x, y, r, false) < 75)) continue;
      const u = 40 + 18 * hash(x, 3, y), k = hash(y, 4, x);
      const glyphSvg = {
        mountains: () => fir(x, y, u * 1.1, false) + (k < 0.6 ? fir(x + 0.7 * u, y + 0.25 * u, u * 0.8, false) : ''),
        snow: () => fir(x, y, u, true),
        home: () => tree(x, y, u),
        farm: () => (k < 0.6 ? hay(x, y, u) : tree(x, y, u)),
        drylands: () => cactus(x, y, u, k),
        jungle: () => palm(x, y, u, k) + (k < 0.5 ? palm(x + 0.6 * u, y + 0.2 * u, u * 0.8, 1 - k) : ''),
        coast: () => palm(x, y, u, k),
      }[region];
      if (glyphSvg) landHtml.push(glyphSvg());
    }
  }
  return `<g class="ls-glyphs" aria-hidden="true">${landHtml.join('')}${waves.length ? `<path class="ls-g-wave" d="${waves.join(' ')}"/>` : ''}</g>`;
}
