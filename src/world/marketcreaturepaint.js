// The Market's small creatures, painted smooth (marketcreatures.js): each in a 16 x 16 cell, facing right, feet toward the bottom.
// Sparrows, a tabby asleep and stretching, a sitting dog, a butterfly and a petal.
import { oval, limb } from './marketpaint.js';

/** @typedef {CanvasRenderingContext2D} G */
const EYE = '#161616';

/** @param {G} g @param {string} c @param {number[]} p */
function tri(g, c, p) { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.fill(); }

/** @param {G} g @param {boolean} up */
function sparrow(g, up) {
  tri(g, '#4a3424', [5, 8.5, 1, 7, 2, 10.5]); // tail
  limb(g, '#e0a040', 0.6, [7, 12, 7, 13.4]); limb(g, '#e0a040', 0.6, [9, 12, 9, 13.4]);
  oval(g, '#8a5a38', 7.8, 9.8, 4.4, 3); oval(g, '#e2d2b0', 8.6, 10.8, 3, 1.8);
  oval(g, '#8a5a38', 11, 7.4, 2.7, 2.6); oval(g, '#e2d2b0', 11.6, 8.4, 1.6, 1.1);
  tri(g, '#e0a040', [13.2, 6.8, 15.8, 7.8, 13.2, 8.8]); oval(g, EYE, 11.8, 6.8, 0.55, 0.55);
  if (up) { tri(g, '#4a3424', [5.5, 9.5, 1.5, 1, 11, 8.5]); } else { oval(g, '#4a3424', 6.6, 9.6, 3, 1.7); }
}

/** @param {G} g @param {number} x @param {number} y @param {boolean} awake */
function tabbyHead(g, x, y, awake) {
  tri(g, '#d98a3e', [x - 3, y - 1, x - 2.8, y - 5, x - 0.4, y - 2.6]); tri(g, '#d98a3e', [x + 0.4, y - 2.6, x + 2.8, y - 5, x + 3, y - 1]);
  tri(g, '#f2b6b0', [x - 2.4, y - 2, x - 2.4, y - 3.8, x - 1.2, y - 2.6]); tri(g, '#f2b6b0', [x + 1.2, y - 2.6, x + 2.4, y - 3.8, x + 2.4, y - 2]);
  oval(g, '#d98a3e', x, y, 3.3, 2.9); oval(g, '#f2e6d0', x, y + 1.3, 2.1, 1.4);
  limb(g, '#a8581e', 0.45, [x, y - 2.7, x, y - 1.4]); limb(g, '#a8581e', 0.4, [x - 1.2, y - 2.5, x - 0.9, y - 1.5]); limb(g, '#a8581e', 0.4, [x + 1.2, y - 2.5, x + 0.9, y - 1.5]);
  oval(g, '#e07a78', x, y + 0.7, 0.5, 0.35);
  for (const s of [-1, 1]) { if (awake) oval(g, EYE, x + s * 1.35, y - 0.2, 0.45, 0.65); else limb(g, EYE, 0.35, [x + s * 0.8, y - 0.1, x + s * 1.35, y + 0.25, x + s * 1.9, y - 0.1]); }
}

/** a loaf asleep @param {G} g */
function loaf(g) {
  oval(g, '#d98a3e', 9.4, 10.4, 6, 3.4); oval(g, '#f2e6d0', 7, 12.4, 3.4, 1.3);
  for (const x of [9, 11, 13]) limb(g, '#a8581e', 0.8, [x, 7.5, x - 0.4, 9.4]);
  limb(g, '#a8581e', 1.7, [15, 11, 13.5, 13, 8, 13.2]); // tail curled round
  tabbyHead(g, 4.4, 9.8, false);
  oval(g, '#f2e6d0', 4, 13.2, 1.6, 0.8);
}

/** rump high, front paws out @param {G} g */
function stretch(g) {
  limb(g, '#d98a3e', 1.6, [13.6, 6, 15, 3.5, 14.4, 1]); oval(g, '#a8581e', 14.4, 1, 0.8, 0.8);
  limb(g, '#d98a3e', 2.2, [12, 8, 12.4, 12.8, 13.4, 13]);
  oval(g, '#d98a3e', 11.8, 7.6, 3, 2.8); limb(g, '#d98a3e', 4.4, [11, 8, 6.5, 10.8]);
  for (const x of [8, 10, 12]) limb(g, '#a8581e', 0.7, [x, 12.4 - x * 0.55, x - 0.3, 13.8 - x * 0.55]);
  limb(g, '#f2e6d0', 1.5, [6, 11.6, 1.4, 13]);
  tabbyHead(g, 4.6, 9, true);
}

/** @param {G} g @param {boolean} wag */
function dog(g, wag) {
  limb(g, '#c0894a', 1.6, wag ? [4.5, 12, 1.5, 11, 1.2, 7.5] : [4.5, 13, 2.5, 14.2, 0.8, 14.4]);
  oval(g, '#c0894a', 6.2, 11.6, 3.6, 3.2); oval(g, '#c0894a', 8, 10, 2.8, 3.8); oval(g, '#f2e6d0', 9.2, 10.6, 1.5, 2.6);
  limb(g, '#c0894a', 1.5, [9.2, 11, 9.4, 14.6]); limb(g, '#a87238', 1.3, [7.2, 12.6, 7.4, 14.6]);
  oval(g, '#c0894a', 8.6, 5.4, 3, 2.9); oval(g, '#c0894a', 11, 6.4, 2.2, 1.5); oval(g, EYE, 12.8, 6, 0.8, 0.7);
  oval(g, '#5a3418', 6.6, 5.2, 1.3, 2.6); oval(g, EYE, 9.8, 4.6, 0.55, 0.65);
  limb(g, '#c8503a', 0.9, [7.4, 8, 10, 8.2]); // collar
}

/** @param {G} g @param {number} k 1 open, small shut */
function butterfly(g, k) {
  for (const s of [-1, 1]) { oval(g, '#ffffff', 8 + s * 3.6 * k, 5, 3.8 * k, 3.4); oval(g, '#ffffff', 8 + s * 2.8 * k, 9.2, 2.9 * k, 2.4); oval(g, 'rgba(0,0,0,0.18)', 8 + s * 4 * k, 4.6, 1.3 * k, 1.2); }
  limb(g, '#2a2a2a', 1.1, [8, 4.4, 8, 10.6]); limb(g, '#2a2a2a', 0.35, [8, 4.4, 6.6, 2.4]); limb(g, '#2a2a2a', 0.35, [8, 4.4, 9.4, 2.4]);
}

/** @param {G} g @param {Readonly<Record<string, number>>} cells @param {number} cols @param {number} size */
export function paintCreatures(g, cells, cols, size) {
  const at = (/** @type {number} */ i, /** @type {() => void} */ f) => { g.save(); g.translate((i % cols) * size, Math.floor(i / cols) * size); g.beginPath(); g.rect(0, 0, size, size); g.clip(); f(); g.restore(); };
  at(cells.sparrow, () => sparrow(g, false)); at(cells.sparrowUp, () => sparrow(g, true));
  at(cells.cat, () => loaf(g)); at(cells.catStretch, () => stretch(g));
  at(cells.dog, () => dog(g, false)); at(cells.dogWag, () => dog(g, true));
  at(cells.wing, () => butterfly(g, 1)); at(cells.wingShut, () => butterfly(g, 0.38));
  at(cells.petal, () => oval(g, '#ffffff', 8, 8, 6, 3.4));
}
