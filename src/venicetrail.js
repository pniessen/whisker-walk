// THE WAY A PAW TRAIL GOES IN VENICE (lazy, with trailroute.js): along the paths and the square, over the two humped bridges, never into the water.
// A grid walk (1 m cells) over what she can stand on, then straightened to the corners that matter. Pure: no three, no clock.
import { SQUARE, onPath, pathGap, bridgeStrips } from './world/veniceplan.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ i: number, j: number }} Cell */
const CELL = 1, REACH = 1.2;
const dry = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0.3 || (x >= SQUARE.minX && x <= SQUARE.maxX && z >= SQUARE.minZ && z <= SQUARE.maxZ);
const seen = (/** @type {Pt} */ a, /** @type {Pt} */ b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.4); for (let i = 1; i < n; i++) if (!dry(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false; return true; };

/** The corners a trail turns between `from` and `to` (none: it runs straight, or there is no dry way to find). */
export function veniceVia(/** @type {Pt} */ from, /** @type {Pt} */ to) {
  if (seen(from, to)) return [];
  const key = (/** @type {number} */ i, /** @type {number} */ j) => `${i},${j}`;
  const at = (/** @type {number} */ i, /** @type {number} */ j) => ({ x: i * CELL, z: j * CELL });
  const near = (/** @type {Pt} */ p) => { // the dry cell nearest a point (she may stand a little off a path)
    /** @type {Cell | null} */ let best = null; let bd = Infinity;
    for (let r = 0; r <= 6 && !best; r++) for (let i = Math.round(p.x / CELL) - r; i <= Math.round(p.x / CELL) + r; i++) for (let j = Math.round(p.z / CELL) - r; j <= Math.round(p.z / CELL) + r; j++) {
      const c = at(i, j), d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bd && (dry(c.x, c.z) || onPath(c.x, c.z))) { bd = d; best = { i, j }; }
    }
    return best;
  };
  const a = near(from), b = near(to);
  if (!a || !b) return [];
  const prev = /** @type {Map<string, Cell | null>} */ (new Map([[key(a.i, a.j), null]]));
  const queue = /** @type {Cell[]} */ ([a]);
  for (let q = 0; q < queue.length && !prev.has(key(b.i, b.j)); q++) {
    const { i, j } = queue[q];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj, c = at(ni, nj);
      if (!prev.has(key(ni, nj)) && dry(c.x, c.z)) { prev.set(key(ni, nj), { i, j }); queue.push({ i: ni, j: nj }); }
    }
  }
  if (!prev.has(key(b.i, b.j))) return [];
  /** @type {Pt[]} */ const cells = [];
  for (let c = /** @type {Cell | null} */ (b); c; c = prev.get(key(c.i, c.j)) ?? null) cells.push(at(c.i, c.j));
  cells.reverse();
  const way = [from, ...cells, to], out = [];
  for (let k = 0, at0 = from; k < way.length - 1;) { // straighten: from each corner, the farthest cell she can see over dry ground
    let far = k + 1;
    for (let m = way.length - 1; m > k + 1; m--) if (seen(at0, way[m])) { far = m; break; }
    if (far < way.length - 1) out.push(way[far]);
    at0 = way[far]; k = far;
  }
  return out.filter((p) => Math.hypot(p.x - from.x, p.z - from.z) > REACH && Math.hypot(p.x - to.x, p.z - to.z) > REACH);
}

const STRIPS = bridgeStrips();
/** How high the bridge deck stands at (x, z), for the prints (0 off the bridges). */
export function veniceLift(/** @type {number} */ x, /** @type {number} */ z) {
  for (const s of STRIPS) {
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, len = Math.hypot(dx, dz) || 1;
    const u = ((x - s.x0) * dx + (z - s.z0) * dz) / (len * len), across = Math.abs((x - s.x0) * dz - (z - s.z0) * dx) / len;
    if (u >= 0 && u <= 1 && across <= s.width / 2) return s.y0 + (s.y1 - s.y0) * u;
  }
  return 0;
}
