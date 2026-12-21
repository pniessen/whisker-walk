// The walkable world map's geography, read from the paper map's own data (src/worldmap.js's coast, her territory board's river,
// lake, island, pond, bridge and camps in src/territories.js) and put in scene units, so there is ONE geography:
// test/worldwalk.geography.test.js holds the two pictures together. Pure: no THREE, no DOM.
import { COAST as MAP_COAST, LAYOUT, AFAR_IDS } from '../worldmap.js';
import { LAND_LAYOUT } from './landset.js';
import { RIVER as MAP_RIVER, LAKE, ISLAND, POND as MAP_POND, BRIDGE as MAP_BRIDGE, CAMP_AT, TERRITORIES } from '../territories.js';

const S = 0.1; // scene units per map unit (graph.js's SCALE)
/** @type {(p: readonly number[]) => number[]} */
const scaled = (p) => [p[0] * S, p[1] * S];

/** The coast's two edges the paper map does not draw (it runs off the paper there): the 3-D land closes them here, map units. */
const WEST = 120, NORTH = 20;

// ---- the paper map's curves, as points (ui/territorymap.js draws the same ones as SVG) ----------------------------------
/** The point t along a curve with one (quadratic) or two (cubic) control points. @param {number[][]} c @param {number} t */
function bezier(c, t) {
  let pts = c;
  while (pts.length > 1) pts = pts.slice(1).map((p, i) => [pts[i][0] + (p[0] - pts[i][0]) * t, pts[i][1] + (p[1] - pts[i][1]) * t]);
  return pts[0];
}
/** Her smooth line through points (territorymap.js smoothPath): a curve through each point to the next midpoint. */
function smoothLine(/** @type {readonly (readonly number[])[]} */ points, /** @type {boolean} */ closed, steps = 2) {
  const p = points.map((/** @type {readonly number[]} */ q) => [q[0], q[1]]), n = p.length;
  const mid = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const out = [closed ? mid(p[n - 1], p[0]) : p[0]];
  for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) {
    const from = out[out.length - 1], to = mid(p[i], p[(i + 1) % n]);
    for (let k = 1; k <= steps; k++) out.push(bezier([from, p[i], to], k / steps));
  }
  if (!closed) out.push(p[n - 1]);
  return out;
}
/** The paper map's coast (a cubic chain) as points. */
function coastChain(steps = 4) {
  const out = [[MAP_COAST[0][0], MAP_COAST[0][1]]];
  for (let i = 0; i + 3 < MAP_COAST.length; i += 3) {
    const c = MAP_COAST.slice(i, i + 4).map((/** @type {readonly number[]} */ q) => [q[0], q[1]]);
    for (let k = 1; k <= steps; k++) out.push(bezier(c, k / steps));
  }
  return out;
}

/** The land's outline, in scene units: the paper map's east coast and south shore, closed along the north and the west. */
export const COAST = (() => {
  const chain = coastChain(), south = chain[chain.length - 1][1];
  return [[WEST, NORTH], [chain[0][0], NORTH], ...chain.filter((p) => p[1] > NORTH), [(WEST + chain[chain.length - 1][0]) / 2, south], [WEST, south]].map(scaled);
})();

// ---- distances ---------------------------------------------------------------------------------------------------------
/** Distance from (x, z) to a polyline of [x, z, ...] points. */
/** @param {number[][]} pts @param {number} x @param {number} z */
export function lineDist(pts, x, z) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / l2));
    const dx = x - ax - vx * t, dz = z - az - vz * t, d = dx * dx + dz * dz; // (squared: Math.hypot is slow, and this is the land's hot loop)
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
/** How far inside a closed outline (x, z) is (negative: outside). @param {number[][]} poly @param {number} x @param {number} z */
export function polyDist(poly, x, z) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  const d = Math.min(lineDist(poly, x, z), lineDist([poly[poly.length - 1], poly[0]], x, z));
  return inside ? d : -d;
}

// ---- her water ---------------------------------------------------------------------------------------------------------
export const LAKE_LINE = smoothLine(LAKE, true).map(scaled);
export const ISLAND_LINE = smoothLine(ISLAND.outline, true, 2).map(scaled);
export const POND = { x: MAP_POND.x * S, z: MAP_POND.y * S, r: MAP_POND.r * S };
export const BRIDGE = MAP_BRIDGE.map(scaled);

/** The places on the mainland, in scene units. */
const PLACES = Object.entries(LAND_LAYOUT).filter(([id]) => !AFAR_IDS.includes(id)).map(([, p]) => scaled(p));
const RIVER_OFF = 6.5; // the river's middle keeps this far from a plaza's (graph.js's PLAZA_R is 5): it goes round, not under

/** Her river: the paper map's line, bent round any plaza it would run under. */
export const RIVER = smoothLine(MAP_RIVER, false).map(scaled).map((p) => PLACES.reduce((q, c) => {
  const d = Math.hypot(q[0] - c[0], q[1] - c[1]);
  return d >= RIVER_OFF || d === 0 ? q : [c[0] + ((q[0] - c[0]) / d) * RIVER_OFF, c[1] + ((q[1] - c[1]) / d) * RIVER_OFF];
}, p));

const boxOf = (/** @type {number[][]} */ pts, /** @type {number} */ m) => [Math.min(...pts.map((p) => p[0])) - m, Math.max(...pts.map((p) => p[0])) + m, Math.min(...pts.map((p) => p[1])) - m, Math.max(...pts.map((p) => p[1])) + m];
const RIVER_BOX = boxOf(RIVER, 9), LAKE_BOX = boxOf(LAKE_LINE, 9);
const within = (/** @type {number[]} */ b, /** @type {number} */ x, /** @type {number} */ z) => x > b[0] && x < b[1] && z > b[2] && z < b[3];
/** Distance to her river (99 when it is far). */
export const riverDist = (/** @type {number} */ x, /** @type {number} */ z) => (within(RIVER_BOX, x, z) ? lineDist(RIVER, x, z) : 99);
/** How far inside her lake (negative: ashore; -99 when it is far). */
export const lakeDist = (/** @type {number} */ x, /** @type {number} */ z) => (within(LAKE_BOX, x, z) ? polyDist(LAKE_LINE, x, z) : -99);
/** Is a thing of footprint r at (x, z) clear of the lake and the pond? */
export const dryLand = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => lakeDist(x, z) < -(r + 0.8) && Math.hypot(x - POND.x, z - POND.z) > POND.r + r + 0.3;

// ---- the clans' camps --------------------------------------------------------------------------------------------------
export const CAMP_R = 2; // a camp marker's footprint
/** @typedef {{ id: string, x: number, z: number, color: string, mine: boolean, ally: boolean }} Camp */

/**
 * Where each camp of the paper map stands in the 3-D land: from its place, the way her board has it, far enough out to clear the
 * plaza, and turned round the place until it is off the roads and out of the water, and not just south of a plaza.
 * @param {{ regions: { id: string, camp?: { color: string, mine: boolean, ally: boolean } | null }[] }} wm
 * @param {{ pts: number[][] }[]} links
 * @returns {Camp[]}
 */
export function campSites(wm, links) {
  /** @type {Camp[]} */
  const out = [];
  const open = (/** @type {number} */ x, /** @type {number} */ z) => dryLand(x, z, CAMP_R) && riverDist(x, z) > 1.6 + CAMP_R
    && polyDist(COAST, x, z) > 4 + CAMP_R
    && links.every((l) => lineDist(l.pts, x, z) > 3.4 + CAMP_R)
    && PLACES.every(([px, pz]) => Math.hypot(x - px, z - pz) > 7.6 + CAMP_R && !(z > pz && z - pz < 11 + CAMP_R && Math.abs(x - px) < 7 + CAMP_R))
    && out.every((c) => Math.hypot(x - c.x, z - c.z) > 2 * CAMP_R + 1);
  for (const r of wm.regions) {
    const t = TERRITORIES.find((/** @type {{ id: string }} */ q) => q.id === r.id), at = /** @type {Record<string, readonly number[]>} */ (CAMP_AT)[r.id];
    if (!r.camp || !t || !at) continue;
    const home = scaled(/** @type {Record<string, number[]>} */ (/** @type {unknown} */ (LAYOUT))[r.id]);
    const way = Math.atan2(at[0] - t.x, at[1] - t.y), far = Math.max(10, Math.hypot(at[0] - t.x, at[1] - t.y) * S);
    search: for (let turn = 0; turn <= 18; turn++) for (const side of [1, -1]) for (const d of [far, far + 2, far + 4]) {
      const a = way + side * turn * (Math.PI / 18), x = home[0] + Math.sin(a) * d, z = home[1] + Math.cos(a) * d;
      if (!open(x, z)) continue;
      out.push({ id: r.id, x, z, color: r.camp.color, mine: r.camp.mine, ally: r.camp.ally });
      break search;
    }
  }
  return out;
}

/** Ear clipping: the triangles ([i, j, k] into poly, a simple polygon of [x, z], either winding). */
export function triangulate(/** @type {number[][]} */ poly) {
  const area = poly.reduce((/** @type {number} */ a, /** @type {number[]} */ p, /** @type {number} */ i) => { const q = poly[(i + 1) % poly.length]; return a + (p[0] * q[1] - q[0] * p[1]); }, 0);
  const idx = poly.map((/** @type {unknown} */ _, /** @type {number} */ i) => i);
  if (area < 0) idx.reverse();
  const cross = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (/** @type {number[]} */ p, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  const out = [];
  let guard = poly.length * poly.length;
  while (idx.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let i = 0; i < idx.length; i++) {
      const [a, b, c] = [idx[(i + idx.length - 1) % idx.length], idx[i], idx[(i + 1) % idx.length]];
      if (cross(poly[a], poly[b], poly[c]) <= 0) continue; // a reflex corner is no ear
      if (idx.some((/** @type {number} */ k) => k !== a && k !== b && k !== c && inside(poly[k], poly[a], poly[b], poly[c]))) continue;
      out.push([a, b, c]);
      idx.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}
