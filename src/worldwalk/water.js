// What stands in her lake and by her camps, poured into scene.js's Soup (and the board's): the lake with its sandy shore, the
// Still Island with its firs and its star, the bridge out to it, the pond, and the clans' camp markers (geography.js says where).
// `at` puts a map point in the picture (the board may be turned); `y` is the ground's height there.
import { LAKE_LINE, ISLAND_LINE, POND, BRIDGE, triangulate } from './geography.js';

/** @typedef {import('./soup.js').Soup} Soup */
/** @typedef {import('./geography.js').Camp} Camp */

const WATER = [0.42, 0.76, 0.91], SHORE = [0.9, 0.84, 0.62], ISLE = [0.52, 0.72, 0.42], FIR = [0.2, 0.42, 0.31];
const PLANK = [0.66, 0.44, 0.23], RAIL = [0.54, 0.35, 0.17], STAR = [0.95, 0.76, 0.19], DOOR = [0.16, 0.11, 0.08];
const BADGE = [0.98, 0.95, 0.86], MINE = [0.95, 0.76, 0.31], ALLY = [1, 1, 1];
const UP = [0, 1, 0];
const asItLies = (/** @type {number} */ x, /** @type {number} */ z) => [x, z];

/** A flat shape at height y. */
function flat(/** @type {Soup} */ soup, /** @type {number[][]} */ pts, /** @type {number} */ y, /** @type {number[]} */ col) {
  for (const [a, b, c] of triangulate(pts)) {
    const [p, q, r] = [pts[a], pts[b], pts[c]];
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0; // (wound to face the sky)
    const [m, n] = up ? [q, r] : [r, q];
    soup.tri([p[0], y, p[1]], [m[0], y, m[1]], [n[0], y, n[1]], col, UP, UP, UP);
  }
}

/**
 * The lake, the island, the bridge and the pond. `y` is the lake's floor, `pondY` the ground under the pond.
 * @param {Soup} soup @param {number} y @param {number} pondY
 */
export function drawLake(soup, y, pondY, at = asItLies) {
  const put = (/** @type {number[][]} */ pts) => pts.map((p) => at(p[0], p[1]));
  const lake = put(LAKE_LINE), isle = put(ISLAND_LINE);
  const mean = (/** @type {number[][]} */ pts) => [pts.reduce((n, p) => n + p[0], 0) / pts.length, pts.reduce((n, p) => n + p[1], 0) / pts.length];
  const [lx, lz] = mean(lake), [mx, mz] = mean(isle);
  flat(soup, lake.map(([x, z]) => { const d = Math.hypot(x - lx, z - lz) || 1; return [x + ((x - lx) / d) * 0.7, z + ((z - lz) / d) * 0.7]; }), y + 0.06, SHORE); // the sandy shore
  flat(soup, lake, y + 0.1, WATER);
  const top = y + 0.65;
  for (let i = 0; i < isle.length; i++) { // the island's bank (wound outward, whichever way her outline runs)
    let a = isle[i], b = isle[(i + 1) % isle.length];
    if ((b[0] - a[0]) * ((a[1] + b[1]) / 2 - mz) - (b[1] - a[1]) * ((a[0] + b[0]) / 2 - mx) < 0) [a, b] = [b, a];
    soup.quad([b[0], y, b[1]], [a[0], y, a[1]], [a[0], top, a[1]], [b[0], top, b[1]], SHORE);
  }
  flat(soup, isle, top, ISLE);
  for (const [dx, dz, h] of [[-1.2, -0.8, 2.3], [0.2, -1.1, 2.8], [1.4, -0.2, 2], [-1.4, 0.6, 1.7]]) soup.cone(mx + dx, top, mz + dz, 0.7, h, FIR, 4);
  const P = (/** @type {number} */ k, /** @type {number} */ r) => [mx + 0.2 + Math.sin((k * Math.PI) / 5) * r, top + 0.04, mz + 0.9 - Math.cos((k * Math.PI) / 5) * r];
  for (let i = 0; i < 5; i++) { // her star on the island: five points round a middle
    soup.tri(P(2 * i + 1, 0.5), P(2 * i, 1.2), P(2 * i - 1, 0.5), STAR, UP, UP, UP);
    soup.tri([mx + 0.2, top + 0.04, mz + 0.9], P(2 * i + 1, 0.5), P(2 * i - 1, 0.5), STAR, UP, UP, UP);
  }
  const [a, b] = put(BRIDGE), len = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), px = Math.cos(yaw), pz = -Math.sin(yaw);
  soup.box((a[0] + b[0]) / 2, y + 0.45, (a[1] + b[1]) / 2, 1.3, 0.18, len, PLANK, yaw);
  for (const k of [-0.6, 0.6]) soup.box((a[0] + b[0]) / 2 + px * k, y + 0.63, (a[1] + b[1]) / 2 + pz * k, 0.12, 0.3, len, RAIL, yaw);
  const [ox, oz] = at(POND.x, POND.z);
  soup.disc(ox, pondY + 0.1, oz, POND.r + 0.4, SHORE, 8);
  soup.disc(ox, pondY + 0.14, oz, POND.r, WATER, 8);
}

/**
 * A clan's camp: a small dome with a dark door in the clan's colour on a light round base, as the paper map marks it
 * (mine gets a gold ring, the sibling's a white one).
 * @param {Soup} soup @param {Camp} camp @param {number} x @param {number} y @param {number} z @param {number[]} col
 * @param {boolean} [lite] the board's and the 3D map's: a pointed den on a flat base, no sides (their triangle budget is tight)
 */
export function drawCamp(soup, camp, x, y, z, col, lite = false) {
  if (lite) soup.disc(x, y + 0.2, z, 2, BADGE, 8); else soup.drum(x, y - 0.3, y + 0.2, z, 2, BADGE, BADGE, 12);
  if (camp.mine || camp.ally) soup.ring(x, y + 0.23, z, 2, 2.5, camp.mine ? MINE : ALLY, lite ? 8 : 16);
  if (lite) soup.cone(x, y + 0.2, z, 1.55, 1.9, col, 6); else soup.ball(x, y + 0.2, z, 1.55, col, 4, 8, true, 0.95);
  if (lite) soup.tri([x - 0.45, y + 0.25, z + 1.55], [x + 0.45, y + 0.25, z + 1.55], [x, y + 1.15, z + 1], DOOR);
  else { soup.box(x, y + 0.2, z + 1.4, 0.75, 0.8, 0.3, DOOR); soup.box(x, y + 1.3, z, 0.16, 2, 0.16, DOOR); }
  const f = lite ? 1.7 : 2.4; // its flag, in the clan's colour
  soup.tri([x + 0.08, y + f, z], [x + 1.4, y + f + 0.4, z], [x + 0.08, y + f + 0.85, z], col);
  soup.tri([x + 0.08, y + f + 0.85, z], [x + 1.4, y + f + 0.4, z], [x + 0.08, y + f, z], col);
}
