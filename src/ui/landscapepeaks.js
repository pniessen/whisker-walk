// The landscape map's ranges, drawn like a printed map (ui/landscapemap.js puts them under the water and the names):
// peaks of many sizes that overlap, a lit west face and a shaded east face, snow only on the tall ones, and ranges that
// thin out at their ends. The drylands' ranges are mesas and buttes instead, flat-topped and banded, with no snow.
import { RANGES } from '../mapregions.js';

const n = (/** @type {number} */ v) => Math.round(v * 10) / 10;
/** @param {readonly number[]} p */
const pt = (p) => `${n(p[0])} ${n(p[1])}`;
/** @param {...number} k */
function hash(...k) {
  let h = 2166136261;
  for (const v of k) { h ^= Math.round(v) + 0x8000; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return (h >>> 0) / 4294967296;
}
/** @param {readonly number[]} a @param {readonly number[]} b @param {number} t */
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** @param {string} cls @param {readonly (readonly number[])[]} p */
const poly = (cls, p) => `<path class="${cls}" d="M${p.map(pt).join(' L')} Z"/>`;

export const DRY_RANGES = Object.freeze([4, 5]); // the two ranges in the drylands (their nearest places)
const STEP = 56;

// Points along a range by arc length: [x, y, T (0..1 along it), nx, ny (the side normal)].
/** @param {readonly (readonly number[])[]} line */
function walk(line) {
  const segs = [];
  let total = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const len = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
    segs.push({ a: line[i], b: line[i + 1], len, from: total });
    total += len;
  }
  const out = [];
  const steps = Math.max(2, Math.round(total / STEP));
  for (let k = 0; k <= steps; k++) {
    const d = (k / steps) * total;
    const s = segs.find((g) => d <= g.from + g.len + 1e-6) ?? segs[segs.length - 1];
    const p = lerp(s.a, s.b, (d - s.from) / s.len);
    out.push([p[0], p[1], d / total, -(s.b[1] - s.a[1]) / s.len, (s.b[0] - s.a[0]) / s.len]);
  }
  return out;
}

/** A peak standing on [x, y], s tall. @param {number} x @param {number} y @param {number} s @param {number} seed */
export function peakHtml(x, y, s, seed) {
  const r1 = hash(seed, 1), r2 = hash(seed, 2), r3 = hash(seed, 3);
  const hw = s * (0.72 + 0.3 * r1), dx = (r2 - 0.5) * s * 0.34;
  const top = [x + dx, y - s], L = [x - hw, y], R = [x + hw * (0.85 + 0.2 * r3), y];
  const S1 = [x - hw * 0.52, y - s * (0.38 + 0.16 * r3)], S2 = [x + hw * 0.5, y - s * (0.46 + 0.14 * r1)];
  const K = [x + dx + hw * 0.1, y - s * 0.52], M = [x + dx * 0.3 + hw * 0.14, y];
  let out = poly('ls-peak-lit', [L, S1, top, K, M]) + poly('ls-peak-dark', [top, S2, R, M, K]);
  if (s > 94) { // snow on the high peaks only, down the lit and the shaded side
    const a = lerp(top, S1, 0.42 + 0.1 * r2), b = lerp(top, K, 0.62), c = lerp(top, S2, 0.36 + 0.1 * r1);
    const j = [top[0] - hw * 0.12, top[1] + s * 0.3];
    out += poly('ls-snowcap', [top, a, j, b]) + poly('ls-snowcap-dark', [top, b, [b[0] + hw * 0.1, b[1] - s * 0.05], c]);
  }
  return `${out}<path class="ls-peak-edge" d="M${pt(L)} L${pt(S1)} L${pt(top)} L${pt(S2)} L${pt(R)}"/>`;
}

/** A mesa (wide) or a butte (narrow) on [x, y]: the drylands' hills. @param {number} x @param {number} y @param {number} s @param {number} seed */
export function mesaHtml(x, y, s, seed) {
  const butte = hash(seed, 4) < 0.4;
  const w = butte ? s * (0.6 + 0.2 * hash(seed, 5)) : s * (1.3 + 0.6 * hash(seed, 5)), h = butte ? s * 0.72 : s * 0.46;
  const L = [x - w / 2, y], R = [x + w / 2, y], tl = [x - w / 2 + h * (butte ? 0.16 : 0.4), y - h], tr = [x + w / 2 - h * (butte ? 0.12 : 0.32), y - h];
  const mid = lerp(tl, tr, 0.42), foot = [x - w * 0.06, y], band = h * 0.16;
  const stripe = [lerp(L, tl, 0.5), lerp(R, tr, 0.5)];
  return poly('ls-mesa-dark', [L, tl, tr, R]) + poly('ls-mesa-lit', [L, tl, mid, foot])
    + poly('ls-mesa-top', [tl, tr, [tr[0] + band * 0.2, tr[1] + band], [tl[0] - band * 0.25, tl[1] + band]])
    + `<path class="ls-mesa-band" d="M${pt(stripe[0])} L${pt(stripe[1])}"/>`;
}

// Every range's peaks, back to front. Each range tapers: fewer, smaller peaks at its ends, a second row in its middle.
export function peaksHtml() {
  /** @type {{ x: number, y: number, s: number, seed: number, dry: boolean }[]} */
  const all = [];
  RANGES.forEach((r, ri) => {
    const dry = DRY_RANGES.includes(ri);
    walk(r.line).forEach(([x, y, T, nx, ny], k) => {
      const taper = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, 0.04 + T * 0.92))), 0.7);
      if (hash(ri, k, 7) > 0.35 + 0.65 * taper) return;
      const side = (hash(ri, k, 8) - 0.5) * r.width * 0.9;
      const size = (28 + 62 * r.height) * (0.35 + 0.65 * taper) * (0.5 + 0.95 * Math.pow(hash(ri, k, 9), 1.6));
      all.push({ x: x + nx * side, y: y + ny * side, s: dry ? size * 1.1 : size, seed: ri * 1000 + k, dry });
      if (taper > 0.6 && hash(ri, k, 10) < (dry ? 0.35 : 0.7)) { // the second, lower row either side
        const off = (hash(ri, k, 11) < 0.5 ? -1 : 1) * r.width * (0.7 + 0.4 * hash(ri, k, 12)) * taper;
        all.push({ x: x + nx * off + (hash(ri, k, 13) - 0.5) * STEP, y: y + ny * off, s: size * (0.5 + 0.3 * hash(ri, k, 14)), seed: ri * 1000 + k + 500, dry });
      }
    });
  });
  all.sort((a, b) => a.y - b.y);
  return all.map((p) => (p.dry ? mesaHtml(p.x, p.y, p.s, p.seed) : peakHtml(p.x, p.y, p.s, p.seed))).join('');
}
