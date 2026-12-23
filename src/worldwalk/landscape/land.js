// The landscape map's land in 3-D (?landscape=1): one height function and the land's triangles, shaped from src/mapregions.js (the
// coast and its islands, the ranges, the rivers, the lake, every place's terrace) and coloured by region, so the walk-around map is
// the same land as the paper one. Scene units are map units / 10 (480 x 328). Pure: no THREE, no DOM; the same picture every time.
// Every place of PLACES has its terrace whether its world is on yet or not, so the land never changes shape when one is switched on.
import { COAST as MAP_COAST, ISLES, RANGES, RIVERS, LAKE as MAP_LAKE, PLACES, ROADS, REGION_IDS } from '../../mapregions.js';
import { noise } from '../terrain.js';
import { lineDist, polyDist } from '../geography.js';

export const S = 0.1;
export const W = 480, H = 328; // the frame, scene units
export const STEP = 4; // the land's grid (coarser than today's 2: the land is about five times the size, under the same ceiling)
export const SEA_Y = -0.6;
export const FLAT_IN = 6.6, FLAT_OUT = 9.2; // a place's terrace (the nearest two places are 18.4 apart, so terraces never meet)
const X0 = 0, Z0 = 0, NX = W / STEP, NZ = H / STEP;

/** @type {(a: number, b: number, v: number) => number} */
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** @type {(a: number[], b: number[], t: number) => number[]} */
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Chaikin's corner cutting: a smoother closed outline. @param {readonly (readonly number[])[]} pts */
function chaikin(pts, rounds = 2) {
  let p = pts.map((q) => [q[0], q[1]]);
  for (let r = 0; r < rounds; r++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; });
  return p;
}
/** A smooth open line through points (each corner rounded once). @param {readonly (readonly number[])[]} pts */
function rounded(pts) {
  const out = [[pts[0][0], pts[0][1]]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    out.push([b[0] * 0.75 + a[0] * 0.25, b[1] * 0.75 + a[1] * 0.25], [b[0] * 0.75 + c[0] * 0.25, b[1] * 0.75 + c[1] * 0.25]);
  }
  out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
  return out;
}
const scaled = (/** @type {number[]} */ p) => [p[0] * S, p[1] * S];

/** The continent's outline, scene units. */
export const COAST = chaikin(MAP_COAST).map(scaled);
/** The islands: [x, z, half width, half height], scene units. */
export const ISLANDS = ISLES.map(([x, y, rx, ry]) => [x * S, y * S, rx * S, ry * S]);
/** The four rivers, from the hills to the sea, scene units. */
export const RIVER_LINES = RIVERS.map((r) => rounded(r).map(scaled));
export const LAKE = { x: MAP_LAKE.x * S, z: MAP_LAKE.y * S + 1.5, rx: MAP_LAKE.rx * S * 1.25, rz: MAP_LAKE.ry * S * 1.25 }; // (a little south: clear of Lantern Lake and Fen's terrace)
/** The area the camera's pan keeps over: the whole frame bar a margin (the islands and the sky are off the continent). */
export const PAN = [[12, 12], [W - 12, 12], [W - 12, H - 12], [12, H - 12]];

const boxOf = (/** @type {number[][]} */ pts, /** @type {number} */ m) => [Math.min(...pts.map((p) => p[0])) - m, Math.max(...pts.map((p) => p[0])) + m, Math.min(...pts.map((p) => p[1])) - m, Math.max(...pts.map((p) => p[1])) + m];
const within = (/** @type {number[]} */ b, /** @type {number} */ x, /** @type {number} */ z) => x > b[0] && x < b[1] && z > b[2] && z < b[3];

// the ways on the land (roads, paths, secret paths): the coves never bite under one and a range opens a pass for it
const placeXZ = (/** @type {string} */ id) => scaled([PLACES[id][1], PLACES[id][2]]);
const WAYS = ROADS.filter((r) => (r.kind === 'road' || r.kind === 'path' || r.kind === 'secret') && PLACES[r.from] && PLACES[r.to])
  .map((r) => [placeXZ(r.from), ...(r.via ?? []).map((p) => scaled([p[0], p[1]])), placeXZ(r.to)]);
const WAY_BOX = WAYS.map((w) => boxOf(w, 8));
/** Distance to the nearest way on the land (99: far from all). */
export function wayDist(/** @type {number} */ x, /** @type {number} */ z) {
  let d = 99;
  for (let i = 0; i < WAYS.length; i++) if (within(WAY_BOX[i], x, z)) d = Math.min(d, lineDist(WAYS[i], x, z));
  return d;
}
const RANGE_LINES = RANGES.map((r) => ({ line: r.line.map((p) => scaled([p[0], p[1]])), w: r.width * S, k: r.height }));
const RANGE_BOX = RANGE_LINES.map((r) => boxOf(r.line, r.w * 3));
const RIVER_BOX = RIVER_LINES.map((r) => boxOf(r, 8));
/** Distance to the nearest river (99: far). */
export function riverDist(/** @type {number} */ x, /** @type {number} */ z) {
  let d = 99;
  for (let i = 0; i < RIVER_LINES.length; i++) if (within(RIVER_BOX[i], x, z)) d = Math.min(d, lineDist(RIVER_LINES[i], x, z));
  return d;
}
/** How far inside the lake (negative: ashore), in its own radii. */
export const lakeIn = (/** @type {number} */ x, /** @type {number} */ z) => 1 - Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);

/** How far inside the land (x, z) is (negative: at sea), the continent's coves and the islands with it. */
export function coastDist(/** @type {number} */ x, /** @type {number} */ z) {
  let c = polyDist(COAST, x, z);
  for (const [ix, iz, rx, rz] of ISLANDS) {
    if (Math.abs(x - ix) > rx + 12 || Math.abs(z - iz) > rz + 12) continue;
    c = Math.max(c, (1 - Math.hypot((x - ix) / rx, (z - iz) / rz)) * Math.min(rx, rz));
  }
  return c + (noise(x / 13, z / 13, 9) - 0.5) * 3 + (noise(x / 5, z / 5, 8) - 0.5) * 1.2;
}

// the places, for the region field and the terraces
const SPOTS = Object.entries(PLACES).filter(([, p]) => p[0] !== 'sky').map(([id, p]) => ({ id, r: REGION_IDS.indexOf(p[0]), x: p[1] * S, z: p[2] * S }));
/** How much each region holds (x, z): weights over REGION_IDS that sum to 1, wide and soft, so regions blend and never meet in a line. */
export function regionWeights(/** @type {number} */ x, /** @type {number} */ z) {
  const w = REGION_IDS.map(() => 0);
  let sum = 0;
  for (const s of SPOTS) { const q = ((x - s.x) ** 2 + (z - s.z) ** 2) / 600; const v = 1 / (1 + q * q); w[s.r] += v; sum += v; }
  return w.map((v) => v / sum);
}
// per region (in REGION_IDS order: home, farm, snow, mountains, drylands, jungle, coast, sky): how high the land lies and how rough
const LIFT = [0.5, 0.2, 2.2, 1.6, 0.7, 0.3, 0.1, 0];
const ROUGH = [1.6, 0.7, 2.8, 3.2, 1.6, 1.5, 0.8, 0];

/** The land before the terraces. */
function shaped(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ c) {
  const w = regionWeights(x, z);
  const f = noise(x / 20, z / 20, 1) * 0.6 + noise(x / 8, z / 8, 2) * 0.3 + noise(x / 3.5, z / 3.5, 3) * 0.1;
  let h = 0.7, rough = 0;
  for (let i = 0; i < w.length; i++) { h += w[i] * LIFT[i]; rough += w[i] * ROUGH[i]; }
  h += rough * f;
  const way = wayDist(x, z);
  for (let i = 0; i < RANGE_LINES.length; i++) {
    if (!within(RANGE_BOX[i], x, z)) continue;
    const r = RANGE_LINES[i], d = lineDist(r.line, x, z) / r.w;
    if (d < 3) h += r.k * 9.5 * Math.exp(-d * d) * (0.7 + 0.6 * noise(x / 6, z / 6, 5)) * (0.22 + 0.78 * smooth(1.5, 7, way)); // (a pass where a road crosses)
  }
  const dry = w[4]; // the drylands' buttes: flat tops, steep sides, never on a way
  if (dry > 0.4) h += dry * 2.4 * smooth(0.6, 0.66, noise(x / 11, z / 11, 13)) * smooth(4, 8, way);
  const rd = riverDist(x, z);
  if (rd < 9) h -= 1.7 * Math.exp(-(rd * rd) / 9);
  if (lakeIn(x, z) > -0.6) h += (LAKE_FLOOR - h) * smooth(-0.6, 0, lakeIn(x, z));
  if (h < 0.3) h = 0.3 + (h - 0.3) * 0.25;
  const land = -2.4 + (h + 2.4) * smooth(-4.5, 4, c);
  return land < 0.4 ? Math.max(land, 0.4 - 3.2 * smooth(3, 7, way)) : land;
}
const LAKE_FLOOR = 0.15; // the lake's floor; its water lies at LAKE_Y
export const LAKE_Y = 0.55;

/** Each place's terrace: its centre and its height (the sky's places float: none). */
export const TERRACES = SPOTS.map((s) => ({ id: s.id, x: s.x, z: s.z, h: Math.max(0.7, shaped(s.x, s.z, coastDist(s.x, s.z))) }));

/** The land with its terraces. */
export function fieldH(/** @type {number} */ x, /** @type {number} */ z) {
  const c = coastDist(x, z);
  if (c < -9) return -2.4;
  const h = shaped(x, z, c);
  let best = /** @type {typeof TERRACES[number] | null} */ (null), bd = FLAT_OUT;
  for (const t of TERRACES) { const d = Math.hypot(x - t.x, z - t.z); if (d < bd) { bd = d; best = t; } }
  return best ? h + (best.h - h) * (1 - smooth(FLAT_IN, FLAT_OUT, bd)) * (1 - smooth(-0.6, 0, lakeIn(x, z))) : h; // (the lake keeps its floor)
}

/** @type {Float64Array | null} */ let grid = null;
/** @type {Float64Array | null} */ let normals = null;
const corner = (/** @type {number} */ i, /** @type {number} */ j) => {
  if (!grid) {
    const g = new Float64Array((NX + 1) * (NZ + 1)), n = new Float64Array(g.length * 3);
    for (let jj = 0; jj <= NZ; jj++) for (let ii = 0; ii <= NX; ii++) g[jj * (NX + 1) + ii] = fieldH(X0 + ii * STEP, Z0 + jj * STEP);
    const at = (/** @type {number} */ ii, /** @type {number} */ jj) => g[Math.min(NZ, Math.max(0, jj)) * (NX + 1) + Math.min(NX, Math.max(0, ii))];
    for (let jj = 0; jj <= NZ; jj++) for (let ii = 0; ii <= NX; ii++) {
      const gx = (at(ii + 1, jj) - at(ii - 1, jj)) / (2 * STEP), gz = (at(ii, jj + 1) - at(ii, jj - 1)) / (2 * STEP), l = Math.hypot(gx, 1, gz);
      n.set([-gx / l, 1 / l, -gz / l], (jj * (NX + 1) + ii) * 3);
    }
    grid = g; normals = n;
  }
  return grid[Math.min(NZ, Math.max(0, j)) * (NX + 1) + Math.min(NX, Math.max(0, i))];
};

/** The ground's height at (x, z) on the land's triangles as drawn (terrain.js groundH hands over to this). */
export function groundH(/** @type {number} */ x, /** @type {number} */ z) {
  const gx = (x - X0) / STEP, gz = (z - Z0) / STEP;
  if (gx < 0 || gz < 0 || gx >= NX || gz >= NZ) return fieldH(x, z);
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  const a = corner(i, j), b = corner(i + 1, j), d = corner(i, j + 1), e = corner(i + 1, j + 1);
  if ((i + j) % 2) return fz >= fx ? a + (e - d) * fx + (d - a) * fz : a + (b - a) * fx + (e - b) * fz;
  return fx + fz <= 1 ? a + (b - a) * fx + (d - a) * fz : e + (d - e) * (1 - fx) + (b - e) * (1 - fz);
}

/** The slope and the smooth normal at (x, z). */
export function slopeAt(/** @type {number} */ x, /** @type {number} */ z) {
  const gx = Math.min(NX - 1e-6, Math.max(0, (x - X0) / STEP)), gz = Math.min(NZ - 1e-6, Math.max(0, (z - Z0) / STEP));
  corner(0, 0);
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, N = /** @type {Float64Array} */ (normals);
  const at = (/** @type {number} */ ii, /** @type {number} */ jj, /** @type {number} */ c) => N[(jj * (NX + 1) + ii) * 3 + c];
  const v = [0, 1, 2].map((c) => (at(i, j, c) * (1 - fx) + at(i + 1, j, c) * fx) * (1 - fz) + (at(i, j + 1, c) * (1 - fx) + at(i + 1, j + 1, c) * fx) * fz);
  const l = Math.hypot(v[0], v[1], v[2]), n = [v[0] / l, v[1] / l, v[2] / l];
  return { slope: Math.hypot(n[0], n[2]) / n[1], n };
}

// ---- colour ------------------------------------------------------------------------------------------------------------
/** Each region's two ground colours (REGION_IDS order), blended by noise. */
const PALETTE = [
  [[0.68, 0.88, 0.4], [0.55, 0.8, 0.34]], // home: mild green
  [[1, 0.8, 0.3], [0.8, 0.86, 0.3]], // farm: gold and green fields
  [[0.94, 0.96, 0.99], [0.8, 0.87, 0.93]], // snow
  [[0.2, 0.43, 0.3], [0.15, 0.36, 0.27]], // mountains and big forests: dark green
  [[0.95, 0.73, 0.43], [0.87, 0.51, 0.31]], // drylands: sand and ochre
  [[0.14, 0.56, 0.27], [0.25, 0.66, 0.29]], // jungle: deep wet green
  [[0.74, 0.93, 0.62], [0.62, 0.88, 0.56]], // coast: light green
  [[0.9, 0.92, 0.98], [0.9, 0.92, 0.98]], // sky
];
// a gentle light from the north-west (baked into the colours: the ranges get a lit and a shaded side from far away)
const SUN = [-0.5, 0.75, -0.45].map((v, _i, a) => v / Math.hypot(a[0], a[1], a[2]));
const ROCK = [0.5, 0.48, 0.45], RED_ROCK = [0.72, 0.42, 0.29], SNOWCAP = [0.96, 0.97, 1], SAND = [0.93, 0.86, 0.65], WET = [0.76, 0.7, 0.54];

/** The land's colour at (x, z): its regions' colours blended, rock on the steep sides, snow high up, sand on the beaches. */
export function landColor(/** @type {number} */ x, /** @type {number} */ z, tints = /** @type {{ x: number, z: number, rgb: number[] }[]} */ ([]), at = /** @type {{ h: number, slope: number, hollow: number, n?: number[] } | null} */ (null)) {
  const h = at ? at.h : groundH(x, z), slope = at ? at.slope : slopeAt(x, z).slope, c = coastDist(x, z), w0 = regionWeights(x, z).map((v) => v * v * Math.sqrt(v));
  const sum = w0.reduce((n, v) => n + v, 0), w = w0.map((v) => v / sum); // (sharper than the land's own weights: a region's middle reads as its own colour)
  const v = noise(x / 9, z / 9, 3), field = (Math.floor(x / 6 + noise(x / 30, z / 30, 4) * 3) + Math.floor(z / 4.5)) % 3;
  let col = [0, 0, 0];
  for (let i = 0; i < w.length; i++) {
    if (w[i] < 0.002) continue;
    let rc = mix(PALETTE[i][0], PALETTE[i][1], i === 1 ? field / 2 : v); // (farm country: a patchwork of fields)
    if (i === 2) rc = mix(rc, [0.66, 0.76, 0.66], smooth(1.1, 0.5, h) * 0.5); // (snow thins to tundra down by the sea)
    col = col.map((q, k) => q + rc[k] * w[i]);
  }
  for (const t of tints) { const d = Math.hypot(x - t.x, z - t.z); if (d < 9) col = mix(col, t.rgb, 0.2 * (1 - smooth(5, 9, d))); }
  if (slope > 0.55) col = mix(col, mix(w[4] > 0.4 ? RED_ROCK : ROCK, [0.4, 0.38, 0.36], noise(x / 4, z / 4, 6) * 0.6), smooth(0.55, 1.1, slope));
  col = mix(col, SNOWCAP, smooth(7.2, 8.8, h) * smooth(0.9, 0.5, slope) * (1 - w[4]) * (1 - w[5])); // (snow on the high, gentler tops)
  if (c < 6) col = mix(col, SAND, smooth(1.3, 0.6, h) * smooth(6, 3, c));
  if (h < SEA_Y + 0.3) col = mix(col, WET, smooth(SEA_Y + 0.3, SEA_Y - 0.3, h));
  let k = 1 - Math.min(0.16, Math.max(0, at ? at.hollow : 0) * 0.12);
  if (at?.n) k *= Math.min(1.18, Math.max(0.64, 1 + 1.5 * (at.n[0] * SUN[0] + at.n[1] * SUN[1] + at.n[2] * SUN[2] - SUN[1])));
  k *= 1 - 0.12 * smooth(0.56, 0.68, noise(x / 34 + 3, z / 22, 17)); // (soft cloud shadows drifting over the land)
  return col.map((q) => Math.min(1, q * k));
}

/** @type {{ key: string, p: number[], c: number[], n: number[] } | null} */
let cache = null;
/** The land's triangles, pushed into `soup` (cells all under the deep sea are left out). @param {{ p: number[], c: number[], n: number[] }} soup */
export function drawLand(soup, tints = /** @type {{ x: number, z: number, rgb: number[] }[]} */ ([])) {
  const key = JSON.stringify(tints);
  if (!cache || cache.key !== key) {
    /** @type {{ x: number, y: number, z: number, col: number[], n: number[] }[]} */ const V = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = X0 + i * STEP, z = Z0 + j * STEP, y = corner(i, j);
      const n = Array.from(/** @type {Float64Array} */ (normals).subarray((j * (NX + 1) + i) * 3, (j * (NX + 1) + i) * 3 + 3));
      const slope = Math.hypot(n[0], n[2]) / n[1], hollow = (corner(i + 1, j) + corner(i - 1, j) + corner(i, j + 1) + corner(i, j - 1)) / 4 - y;
      V.push({ x, y, z, col: y < SEA_Y - 1.2 ? WET : landColor(x, z, tints, { h: y, slope, hollow: hollow * 0.8, n }), n });
    }
    /** @type {number[]} */ const p = [];
    /** @type {number[]} */ const c = [];
    /** @type {number[]} */ const n = [];
    const put = (/** @type {typeof V[number]} */ v) => { p.push(v.x, v.y, v.z); c.push(...v.col); n.push(...v.n); };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = V[j * (NX + 1) + i], b = V[j * (NX + 1) + i + 1], d = V[(j + 1) * (NX + 1) + i], e = V[(j + 1) * (NX + 1) + i + 1];
      if (Math.max(a.y, b.y, d.y, e.y) < SEA_Y - 0.9) continue;
      if ((i + j) % 2) { put(a); put(d); put(e); put(a); put(e); put(b); } else { put(a); put(d); put(b); put(b); put(d); put(e); }
    }
    cache = { key, p, c, n };
  }
  for (let i = 0; i < cache.p.length; i++) { soup.p.push(cache.p[i]); soup.c.push(cache.c[i]); soup.n.push(cache.n[i]); }
}
