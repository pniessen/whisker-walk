// The landscape map's ground as one small picture (slice 2, docs/superpowers/plans/2026-12-22-landscape-2d.md): each region's
// colour blended into its neighbours' over a wide band, never a hard line, with the ranges of src/mapregions.js as shaded
// hills (light from the north-west). Painted once per page on a canvas; the map stretches it under the coast's outline.
// Pure but for paintLand; lazy.
import { FRAME, PLACES, RANGES } from '../mapregions.js';

/** @type {Record<string, [number, number, number]>} */
export const REGION_GROUND = {
  home: [150, 198, 104], farm: [214, 210, 120], snow: [236, 240, 242], mountains: [96, 150, 88],
  drylands: [226, 190, 126], jungle: [62, 142, 76], coast: [180, 210, 134],
};
const ROCK = [150, 146, 132];
const SNOW = [246, 248, 250];
const SITES = Object.entries(PLACES).filter(([, p]) => p[0] in REGION_GROUND).map(([, p]) => ({ g: REGION_GROUND[p[0]], x: p[1], y: p[2] }));
const BAND = 170; // how wide the blend between two regions is, in map units

// Value noise, the same every time.
/** @param {number} i @param {number} j */
const hash2 = (i, j) => {
  let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** @param {number} x @param {number} y */
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
/** @param {number} x @param {number} y */
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;

/** @param {number} px @param {number} py @param {readonly (readonly number[])[]} line */
function lineDist(px, py, line) {
  let best = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
  }
  return best;
}

/** The ground's height, 0 (lowland) to about 1 (the highest ridge). @param {number} x @param {number} y */
export function heightAt(x, y) {
  let h = 0.08 * fbm(x / 260, y / 260); // gentle rolling ground everywhere
  for (const r of RANGES) {
    const d = lineDist(x, y, r.line) / (r.width * 2.4);
    if (d >= 1) continue;
    const ridge = 0.55 + 0.45 * fbm(x / 70 + 11, y / 70 + 5); // broken ridges, not a smooth wall
    h = Math.max(h, r.height * (1 - d) ** 1.6 * ridge);
  }
  return h;
}

/** The ground's own colour, before shading: the regions blended, then rock and snow on the high ground. @param {number} x @param {number} y @param {number} h */
export function groundAt(x, y, h) {
  let near = Infinity;
  const ds = SITES.map((s) => { const d = Math.hypot(x - s.x, y - s.y); near = Math.min(near, d); return d; });
  let r = 0, g = 0, b = 0, sum = 0;
  ds.forEach((d, i) => {
    const w = Math.exp(-(d - near) / BAND * 3);
    if (w < 0.004) return;
    const c = SITES[i].g;
    r += c[0] * w; g += c[1] * w; b += c[2] * w; sum += w;
  });
  /** @type {[number, number, number]} */
  let c = [r / sum, g / sum, b / sum];
  const mix = (/** @type {number[]} */ o, /** @type {number} */ t) => { c = [c[0] + (o[0] - c[0]) * t, c[1] + (o[1] - c[1]) * t, c[2] + (o[2] - c[2]) * t]; };
  if (h > 0.32) mix(ROCK, Math.min(1, (h - 0.32) / 0.25) * 0.7);
  if (h > 0.6) mix(SNOW, Math.min(1, (h - 0.6) / 0.14));
  const v = 0.94 + 0.12 * fbm(x / 120 + 3, y / 120 + 7); // a little life in flat ground
  return /** @type {[number, number, number]} */ ([c[0] * v, c[1] * v, c[2] * v]);
}

/** Every pixel of a w x h picture of the frame, as RGBA bytes. @param {number} w @param {number} h @returns {Uint8ClampedArray} */
export function landPixels(w, h) {
  const sx = FRAME.w / w, sy = FRAME.h / h;
  const H = new Float32Array((w + 1) * (h + 1));
  for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) H[j * (w + 1) + i] = heightAt(FRAME.x + i * sx, FRAME.y + j * sy);
  const px = new Uint8ClampedArray(w * h * 4);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const hh = H[j * (w + 1) + i];
      const dx = H[j * (w + 1) + i + 1] - hh, dy = H[(j + 1) * (w + 1) + i] - hh;
      const shade = Math.max(0.55, Math.min(1.3, 1 - (dx + dy) * 9)); // lit from the north-west
      const c = groundAt(FRAME.x + i * sx, FRAME.y + j * sy, hh);
      const o = (j * w + i) * 4;
      px[o] = c[0] * shade; px[o + 1] = c[1] * shade; px[o + 2] = c[2] * shade; px[o + 3] = 255;
    }
  }
  return px;
}

let painted = /** @type {string | null} */ (null);
/** The ground as a data address, painted the first time (about a fifth of a second on an M1 iPad Air, est.); '' without a canvas. @param {Document} doc */
export function paintLand(doc, w = 600) {
  if (painted !== null) return painted;
  const h = Math.round((w * FRAME.h) / FRAME.w);
  try {
    const canvas = /** @type {HTMLCanvasElement} */ (doc.createElement('canvas'));
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    const img = ctx.createImageData(w, h);
    img.data.set(landPixels(w, h));
    ctx.putImageData(img, 0, 0);
    painted = canvas.toDataURL('image/png');
  } catch { painted = ''; }
  return painted;
}
