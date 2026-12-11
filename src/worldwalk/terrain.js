// The walkable world map's land: one height function, groundH(x, z), that the land, the roads, the plazas, the scenery and the cat
// all stand on, and the land's own triangles (smooth-shaded, coloured by height, slope and the place nearby). Pure: no THREE here
// (scene.js's Soup is passed in), so graph.js and the tests can ask the height of any point.
//
// The shape: low in the south (the Docks, the Seaside, the River's marshes), rising to the north (the Moor, the Pines and
// Snowville's peaks), with the Gorge's rock mesas, a river from the Moor down to the south shore, and the coast pulled in and out
// with coves. Every place stands on a flat terrace of its own (FLAT_IN), so its plaza sits on the ground; everything is seeded
// noise and fixed numbers, so it is the same picture every time.
import { LAYOUT, AFAR_IDS, GATEWAYS } from '../worldmap.js';

const S = 0.1; // scene units per map unit (graph.js's SCALE)
// The coast, as the old flat outline drew it (map units); the noise below pulls it in and out.
export const COAST = [[120, 20], [1840, 20], [1850, 380], [1740, 445], [1600, 455], [1590, 860], [1500, 935], [1300, 938], [700, 938], [120, 900]].map(([x, y]) => [x * S, y * S]);
// The river, from the Moor's hills to the south shore (scene units). It passes east of the River place, under the Woods' road.
export const RIVER = [[48, 6], [47, 14], [45, 22], [42.5, 30], [40, 38], [37.5, 45], [36.5, 52], [37.5, 60], [40.5, 67], [43.5, 74], [45, 82], [46, 90], [47, 100]];
export const FLAT_IN = 7.9; // a place's terrace is flat this far from its centre (the plaza is PLAZA_R = 5)
const FLAT_OUT = 11; // and blends into the land by here (the nearest two places are 19 apart, so terraces never meet)
export const SEA_Y = -0.6; // the water's surface (scene.js's sea)
export const STEP = 2; // the land's grid

/** @type {(a: number, b: number, v: number) => number} */
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A number in [0, 1) for a grid corner and a seed. */
/** @param {number} i @param {number} j */
export function hash(i, j, s = 0) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise in [0, 1]. */
/** @param {number} x @param {number} z */
export function noise(x, z, s = 0) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Distance from (x, z) to a polyline of [x, z, ...] points. */
/** @param {number[][]} pts @param {number} x @param {number} z */
export function lineDist(pts, x, z) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / l2));
    const d = Math.hypot(x - ax - vx * t, z - az - vz * t);
    if (d < best) best = d;
  }
  return best;
}

/** How far inside the coast (x, z) is (negative: out at sea), with the coves' wobble. */
const COAST_LOOP = [...COAST, COAST[0]];
/** @param {number} x @param {number} z */
export function coastDist(x, z) {
  let d = lineDist(COAST_LOOP, x, z), inside = false;
  for (let i = 0, j = COAST.length - 1; i < COAST.length; j = i++) {
    const [xi, zi] = COAST[i], [xj, zj] = COAST[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  if (!inside) d = -d;
  return d + (noise(x / 21, z / 21, 9) - 0.5) * 7 + (noise(x / 9, z / 9, 7) - 0.5) * 4 + (noise(x / 4, z / 4, 8) - 0.5) * 1.2; // (coves, headlands)
}

// Hills [x, z, height, radius]: soft domes. Mesas [x, z, height, radius]: flat tops and steep sides (the Gorge's rock walls).
const HILLS = [[22, 11, 3.6, 12], [60, 7, 2.2, 20], [87, 2, 6.8, 11], [77, 5, 3.6, 8], [98, 5, 4.2, 8], [120, 3, 1.6, 10], [176, 9, 2.2, 11], [153, 51, 1.4, 6], [26, 50, -0.35, 11], [150, 23, 1.1, 12]];
const MESAS = [[76, 28, 4.2, 6.5], [98.5, 27, 4.6, 7], [87, 21.5, 5.4, 6.5]];

// Every way a road could run: the gateways' curves, and a straight line between any two places near enough to be joined. The
// coves never bite into the land under one of these (a road along the shore stays on the sand, out of the water).
// (Harvest Hollow, behind ?hollow=1, is left out of the land: its stop stands on the ground as it is, so the map without the switch is the same land)
const PLACES = Object.entries(LAYOUT).filter(([id]) => !AFAR_IDS.includes(id) && id !== 'hollow').map(([, [mx, my]]) => [mx * S, my * S]);
const WAYS = [
  ...GATEWAYS.map((g) => Array.from({ length: 13 }, (_, k) => { const t = k / 12, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((c) => w.reduce((n, wk, q) => n + wk * g.road[q][c], 0) * S); })),
  ...PLACES.flatMap((a, i) => PLACES.slice(i + 1).filter((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 36).map((b) => [a, b])),
];
const WAY_BOX = WAYS.map((w) => [Math.min(...w.map((p) => p[0])) - 7, Math.max(...w.map((p) => p[0])) + 7, Math.min(...w.map((p) => p[1])) - 7, Math.max(...w.map((p) => p[1])) + 7]);
/** @type {(x: number, z: number) => number} */
const nearWay = (x, z) => {
  let d = Infinity;
  WAYS.forEach((w, i) => { const b = WAY_BOX[i]; if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) d = Math.min(d, lineDist(w, x, z)); });
  return d;
};

/** The land before the places' terraces: hills, the river's valley and the coast. */
/** @param {number} x @param {number} z */
function shaped(x, z) {
  let h = 0.6 + 2.6 * smooth(72, 8, z);
  for (const [hx, hz, a, r] of HILLS) { const q = ((x - hx) ** 2 + (z - hz) ** 2) / (r * r); if (q < 9) h += a * Math.exp(-q); }
  for (const [mx, mz, a, r] of MESAS) h += a * smooth(r, r * 0.62, Math.hypot(x - mx, z - mz));
  h += (noise(x / 17, z / 17, 1) - 0.5) * (0.9 + 1.2 * smooth(60, 10, z)) + (noise(x / 6, z / 6, 2) - 0.5) * 0.35;
  const rd = x > 26 && x < 58 ? lineDist(RIVER, x, z) : 99; // (the river runs between x 36 and 48)
  if (rd < 9) h -= 1.25 * Math.exp(-(rd * rd) / 10);
  if (h < 0.3) h = 0.3 + (h - 0.3) * 0.25; // (the land's low places stay just above the water)
  const land = -2.4 + (h + 2.4) * smooth(-2.5, 6, coastDist(x, z));
  return land < 0.4 ? Math.max(land, 0.4 - 3.2 * smooth(3, 7, nearWay(x, z))) : land;
}

/** Each place's terrace: its centre and its height (the reef is at sea and the Moon in the sky: neither has one). */
export const TERRACES = Object.entries(LAYOUT).filter(([id]) => !AFAR_IDS.includes(id) && id !== 'hollow').map(([id, [mx, my]]) => ({ id, x: mx * S, z: my * S, h: shaped(mx * S, my * S) }));

/** The shaped land with its terraces, before it is cut into the grid's triangles. */
/** @param {number} x @param {number} z */
function fieldH(x, z) {
  const h = shaped(x, z);
  for (const t of TERRACES) {
    const d = Math.hypot(x - t.x, z - t.z);
    if (d < FLAT_OUT) return h + (t.h - h) * (1 - smooth(FLAT_IN, FLAT_OUT, d));
  }
  return h;
}

// The land's grid: its corners' heights, worked out once. Every height on the map is read from these triangles, so the roads,
// the plazas, the scenery and the cat stand exactly on the land that is drawn.
const X0 = 2, Z0 = -8, NX = 97, NZ = 57;
/** @type {Float64Array | null} */ let grid = null;
/** @type {Float64Array | null} */ let normals = null; // (each corner's smooth normal, from the shaped land)
/** @type {(x: number, z: number, e: number) => number[]} */
const fieldNormal = (x, z, e) => {
  const gx = (fieldH(x + e, z) - fieldH(x - e, z)) / (2 * e), gz = (fieldH(x, z + e) - fieldH(x, z - e)) / (2 * e), n = Math.hypot(gx, 1, gz);
  return [-gx / n, 1 / n, -gz / n];
};
/** @type {(i: number, j: number) => number} */
const corner = (i, j) => {
  if (!grid) {
    grid = new Float64Array((NX + 1) * (NZ + 1)); normals = new Float64Array(grid.length * 3);
    for (let jj = 0; jj <= NZ; jj++) for (let ii = 0; ii <= NX; ii++) {
      const k = jj * (NX + 1) + ii, x = X0 + ii * STEP, z = Z0 + jj * STEP;
      grid[k] = fieldH(x, z);
      normals.set(fieldNormal(x, z, 1), k * 3);
    }
  }
  return grid[Math.min(NZ, Math.max(0, j)) * (NX + 1) + Math.min(NX, Math.max(0, i))];
};

/** The ground's height at (x, z), on the land's triangles as drawn: the one function the land, the roads, the plazas, the scenery and the cat all use. */
/** @param {number} x @param {number} z */
export function groundH(x, z) {
  const gx = (x - X0) / STEP, gz = (z - Z0) / STEP;
  if (gx < 0 || gz < 0 || gx >= NX || gz >= NZ) return fieldH(x, z); // (off the grid: out at sea)
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  const a = corner(i, j), b = corner(i + 1, j), d = corner(i, j + 1), e = corner(i + 1, j + 1);
  if ((i + j) % 2) return fz >= fx ? a + (e - d) * fx + (d - a) * fz : a + (b - a) * fx + (e - b) * fz; // (cut a to e)
  return fx + fz <= 1 ? a + (b - a) * fx + (d - a) * fz : e + (d - e) * (1 - fx) + (b - e) * (1 - fz); // (cut b to d)
}

/** The ground's slope (rise per unit) at (x, z), and its smooth normal (from the shaped land, not its triangles' facets). */
/** @param {number} x @param {number} z */
export function slopeAt(x, z) {
  const gx = (x - X0) / STEP, gz = (z - Z0) / STEP;
  let n;
  if (gx < 0 || gz < 0 || gx >= NX || gz >= NZ) n = fieldNormal(x, z, 1);
  else {
    corner(0, 0);
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, N = /** @type {Float64Array} */ (normals);
    /** @type {(ii: number, jj: number, c: number) => number} */
    const at = (ii, jj, c) => N[(jj * (NX + 1) + ii) * 3 + c];
    const v = [0, 1, 2].map((c) => (at(i, j, c) * (1 - fx) + at(i + 1, j, c) * fx) * (1 - fz) + (at(i, j + 1, c) * (1 - fx) + at(i + 1, j + 1, c) * fx) * fz);
    const l = Math.hypot(v[0], v[1], v[2]);
    n = [v[0] / l, v[1] / l, v[2] / l];
  }
  return { slope: Math.hypot(n[0], n[2]) / n[1], n };
}

const GRASS = [0.58, 0.82, 0.46], GRASS2 = [0.5, 0.76, 0.42], UPLAND = [0.64, 0.74, 0.45];
const ROCK = [0.74, 0.6, 0.45], SAND = [0.93, 0.86, 0.65], WET = [0.76, 0.7, 0.54], SNOW = [0.95, 0.97, 1];
/** @type {(a: number[], b: number[], t: number) => number[]} */
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** @type {(hex: string) => number[]} */
const hexRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

/**
 * The land's colour at (x, z): grass (drier higher up), sand on the beaches, rock on the steep sides, snow on the peaks, and
 * each place's own colour around its plaza. `tints` is { x, z, rgb }[] (the places' land colours).
 */
/** @param {number} x @param {number} z */
export function landColor(x, z, tints = /** @type {{ x: number, z: number, rgb: number[] }[]} */ ([]), at = /** @type {{ h: number, slope: number, hollow: number } | null} */ (null)) {
  const h = at ? at.h : groundH(x, z), slope = at ? at.slope : slopeAt(x, z).slope, c = coastDist(x, z);
  let col = mix(mix(GRASS, GRASS2, noise(x / 7, z / 7, 3)), UPLAND, smooth(2.5, 6, h));
  for (const t of tints) { const d = Math.hypot(x - t.x, z - t.z); if (d < 13) col = mix(col, t.rgb, 0.4 * (1 - smooth(6, 13, d))); }
  if (slope > 0.75) col = mix(col, ROCK, smooth(0.75, 1.3, slope));
  if (h > 5.2 && z < 24 && x > 66 && x < 110) col = mix(col, SNOW, smooth(5.2, 6.6, h)); // (Snowville's peaks only)
  if (c < 8) col = mix(col, SAND, smooth(1.2, 0.5, h) * smooth(8, 4, c));
  if (h < SEA_Y + 0.3) col = mix(col, WET, smooth(SEA_Y + 0.3, SEA_Y - 0.3, h));
  // baked shade: the hollows are a little darker (the light has no shadow map)
  const k = 1 - Math.min(0.16, Math.max(0, at ? at.hollow : 0) * 0.12);
  return col.map((v) => v * k);
}

/** The places' land colours, for landColor (from LAYOUT and their colour table). @param {Record<string, string>} colors */
export function placeTints(colors) {
  return TERRACES.filter((t) => colors[t.id]).map((t) => ({ x: t.x, z: t.z, rgb: hexRgb(colors[t.id]) }));
}

/** @type {{ key: string, p: number[], c: number[], n: number[] } | null} */
let cache = null;
/**
 * The land's triangles, pushed into `soup` (positions, colours, smooth normals). The grid is the same every time, so it is
 * worked out once per set of tints and kept. Cells all under the deep sea are left out.
 * @param {{ p: number[], c: number[], n: number[] }} soup
 */
export function drawLand(soup, tints = /** @type {{ x: number, z: number, rgb: number[] }[]} */ ([])) {
  const key = JSON.stringify(tints);
  if (!cache || cache.key !== key) {
    /** @typedef {{ x: number, y: number, z: number, col: number[], n: number[] }} LandV */
    /** @type {LandV[]} */ const V = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = X0 + i * STEP, z = Z0 + j * STEP, y = corner(i, j), { slope, n } = slopeAt(x, z);
      const hollow = (corner(i + 1, j) + corner(i - 1, j) + corner(i, j + 1) + corner(i, j - 1)) / 4 - y;
      V.push({ x, y, z, col: landColor(x, z, tints, { h: y, slope, hollow: hollow * 1.6 }), n });
    }
    /** @type {number[]} */ const p = [];
    /** @type {number[]} */ const c = [];
    /** @type {number[]} */ const n = [];
    /** @type {(v: LandV) => void} */
    const put = (v) => { p.push(v.x, v.y, v.z); c.push(...v.col); n.push(...v.n); };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = V[j * (NX + 1) + i], b = V[j * (NX + 1) + i + 1], d = V[(j + 1) * (NX + 1) + i], e = V[(j + 1) * (NX + 1) + i + 1];
      if (Math.max(a.y, b.y, d.y, e.y) < SEA_Y - 0.9) continue;
      if ((i + j) % 2) { put(a); put(d); put(e); put(a); put(e); put(b); } else { put(a); put(d); put(b); put(b); put(d); put(e); }
    }
    cache = { key, p, c, n };
  }
  for (let i = 0; i < cache.p.length; i++) { soup.p.push(cache.p[i]); soup.c.push(cache.c[i]); soup.n.push(cache.n[i]); }
}
