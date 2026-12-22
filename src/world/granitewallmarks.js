// Granite Valley beauty pass, round two: the cracks and the water streaks of the great wall, painted INTO the face's own vertex colours (nothing stands off the rock).
// A mark is a line that runs down the face (from the rim or from a ledge, or up from the foot for a few cracks), soft at both ends. Where a mark needs a fine line, the face gets its own
// columns of vertices along it (a centre and one on each side, wandering a little with height), so the colour is exact at the line and fades into the rock beside it. Plain numbers and
// hash01 only. The face (granitewallface.js) hands in the skyline and the ledges, so this file imports no wall code (no import cycle).
import { hash01 } from './hashmath.js';
import * as P from './graniteplan.js';

const F = P.FALLS;
const MARK = { crack: 0x3b342e, dark: 0x34302b, rust: 0x9a6c4a, pale: 0xe9e4d6 };
const MIN_GAP = 2.7; // between two marks' centres: their side columns never meet, nor touch the plain columns
const MAX_MARKS = 58;

/** @typedef {{ x: number, d: number, kind: 'crack' | 'dark' | 'rust' | 'pale', yTop: number, yBot: number, fadeTop: number, fadeBot: number, phase: number, s: number }} Mark */

const sstep = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far a mark's line wanders sideways at height y (a slow, small waver, so no crack is a ruler line). */
export function markOff(/** @type {Mark} */ m, /** @type {number} */ y) { return 0.28 * Math.sin(y * 0.29 + m.phase) * (m.kind === 'crack' ? 1 : 0.6); }

/** The marks, seeded: cracks and streaks running down from the rim and from the ledges, plus a few cracks climbing from the foot. */
export function wallMarks(/** @type {(x: number) => number} */ topOf, /** @type {{ x: number, y: number }[]} */ ledgeList) {
  /** @type {Mark[]} */ const cand = [];
  const kindOf = (/** @type {number} */ k) => (k < 0.56 ? 'dark' : k < 0.78 ? 'rust' : 'pale');
  const add = (/** @type {number} */ x, /** @type {number} */ yTop, /** @type {number} */ len, /** @type {boolean} */ crack, /** @type {number} */ fadeTop, /** @type {number} */ i, /** @type {number} */ salt) => {
    const k = hash01(i, 7, salt), kind = crack ? 'crack' : kindOf(k);
    cand.push({ x, d: crack ? 0.24 : 0.5 + hash01(i, 8, salt) * 0.45, kind, yTop, yBot: yTop - len, fadeTop, fadeBot: len * (crack ? 0.45 : 0.55), phase: hash01(i, 9, salt) * 6.28, s: crack ? 0.92 : kind === 'dark' ? 0.86 : kind === 'rust' ? 0.7 : 0.6 });
  };
  ledgeList.forEach((l, i) => { // from a ledge, down: a crack under one, a dark tear-stain under the next
    if (hash01(i, 1, 481) < 0.5) add(l.x + (hash01(i, 2, 481) - 0.5) * 1.4, l.y - 0.8, 10 + hash01(i, 3, 481) * 14, true, 1.6, i, 481);
    else add(l.x, l.y - 0.9, 8 + hash01(i, 3, 482) * 10, false, 1.8, i, 482);
  });
  for (let i = 0; i < 11; i++) { const x = -78 + hash01(i, 1, 483) * 154; add(x, topOf(x) - 5, 15 + hash01(i, 2, 483) * 15, true, 3.5, i, 483); } // cracks that start at the rim
  for (let i = 0; i < 60; i++) { const x = -79 + hash01(i, 1, 484) * 156; add(x, topOf(x) - 4.5, 12 + hash01(i, 2, 484) * 24, false, 4, i, 484); } // water streaks that start at the rim
  for (const c of P.wallColumns()) { // the plan's cracks, which climb from low on the face: soft at both ends
    for (const [k, cr] of c.cracks.entries()) { if (k < 1) add(cr.x, Math.min(cr.y + cr.h * 1.15, topOf(cr.x) - 8), cr.h * 1.15, true, cr.h * 0.4, Math.round(cr.x * 10), 485); }
  }
  /** @type {Mark[]} */ const out = [];
  for (const m of cand) {
    if (out.length >= MAX_MARKS) break;
    if (Math.abs(m.x - F.x) < 5.5 || m.x < -79 || m.x > 77) continue;
    if (out.some((o) => Math.abs(o.x - m.x) < MIN_GAP)) continue;
    out.push(m);
  }
  return out.sort((a, b) => a.x - b.x);
}

/** The columns of the face along x: the plain grid (every `step`), minus what a mark's own columns replace, plus a centre and two sides for each mark. `m` is the mark's index or -1. */
export function wallColumnsX(/** @type {Mark[]} */ marks, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ step) {
  /** @type {{ x: number, m: number }[]} */ const cols = [];
  for (let x = x0; x <= x1 + 1e-6; x += step) if (!marks.some((m) => Math.abs(x - m.x) < m.d + 1.3)) cols.push({ x, m: -1 });
  marks.forEach((m, i) => { for (const o of [-m.d, 0, m.d]) cols.push({ x: m.x + o, m: i }); });
  return cols.sort((a, b) => a.x - b.x);
}

/** The colour a mark lays at (x, y): [ink colour, how much of it, 0..1]. The line is exact on its own columns and fades to nothing a column away. */
export function markStrength(/** @type {Mark[]} */ marks, /** @type {number} */ x, /** @type {number} */ y, /** @type {(hex: number, a: number) => void} */ lay) {
  for (const m of marks) {
    if (Math.abs(x - m.x) > m.d + 0.7) continue;
    const rel = x - (m.x + markOff(m, y)), lat = Math.exp(-((rel / (0.6 * m.d)) ** 2));
    const lon = sstep(m.yBot, m.yBot + m.fadeBot, y) * (1 - sstep(m.yTop, m.yTop + m.fadeTop, y));
    if (lat * lon < 0.02) continue;
    const mottle = m.kind === 'crack' ? 1 : 0.72 + 0.28 * hash01(Math.floor(y / 2.2), Math.round(m.x * 4), 486);
    lay(MARK[m.kind], m.s * lat * lon * mottle);
  }
}
