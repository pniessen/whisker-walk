// The Steppe's herd, cranes and flock as pure numbers: where each animal is at a moment of the one life clock. Seeded, no THREE, no DOM, no Math.random: the same clock gives the same place on every run.
// Built from steppelifeplan.js (the route, the crane line, the counts) and the slice 1 plan (water and colliders). No horse or sheep ever stands in water or inside a solid thing, and the herd never runs.
import * as P from './steppeplan.js';
import * as L from './steppelifeplan.js';
import { mulberry32 } from '../rng.js';

const TAU = Math.PI * 2;
const COLS = P.steppeColliders();
/** How fast the herd walks its loop, metres a second: slower than any cat. */
export const HERD_SPEED = 0.25;
/** The head start-and-stop: its length in seconds-of-walking and how often it comes round. It stays under 1, so no horse ever walks backwards. */
const PAUSE = 4.5, PAUSE_W = TAU / 30;

/** Is the ground at (x, z) dry and clear for an animal about `pad` metres wide each way? */
export function dry(/** @type {number} */ x, /** @type {number} */ z, pad = 0.6) {
  const B = P.STEPPE_BOUNDS;
  if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) return false;
  if (P.inWater(x, z) || P.inWater(x + pad, z) || P.inWater(x - pad, z) || P.inWater(x, z + pad) || P.inWater(x, z - pad)) return false;
  return !COLS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
}

/** The plan's loop, rounded (Catmull-Rom), as points with their distance along it. */
function buildLoop() {
  const R = L.HERD_ROUTE, n = R.length, pts = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [R[(i + n - 1) % n], R[i], R[(i + 1) % n], R[(i + 2) % n]];
    for (let j = 0; j < 12; j++) {
      const t = j / 12, t2 = t * t, t3 = t2 * t;
      const f = (/** @type {'x'|'z'} */ k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
      pts.push({ x: f('x'), z: f('z') });
    }
  }
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i % pts.length].x - pts[i - 1].x, pts[i % pts.length].z - pts[i - 1].z));
  return { pts, cum, len: cum[pts.length] };
}
export const LOOP = buildLoop();

/** The point `s` metres round the loop, `lat` metres to its side, and the way the walk faces there. */
export function loopAt(/** @type {number} */ s, lat = 0) {
  const { pts, cum, len } = LOOP;
  const u = ((s % len) + len) % len;
  let i = 0;
  while (i < pts.length - 1 && cum[i + 1] <= u) i++;
  const n = pts.length, a = pts[i], b = pts[(i + 1) % n], f = (u - cum[i]) / (cum[i + 1] - cum[i] || 1);
  // the way faced is eased from corner to corner, so a horse off to the side never jumps where the line bends
  const before = pts[(i + n - 1) % n], after = pts[(i + 2) % n];
  const tx = (b.x - before.x) * (1 - f) + (after.x - a.x) * f, tz = (b.z - before.z) * (1 - f) + (after.z - a.z) * f, d = Math.hypot(tx, tz) || 1;
  const dx = tx / d, dz = tz / d;
  return { x: a.x + (b.x - a.x) * f - dz * lat, z: a.z + (b.z - a.z) * f + dx * lat, yaw: Math.atan2(dx, dz) };
}

/** @typedef {{ walker: boolean, s: number, lat: number, x: number, z: number, yaw: number, size: number, phase: number, coat: number }} Horse */

/** Pick `n` dry spots round (cx, cz), seeded, at least `gap` apart and no nearer the middle than `rMin`. */
export function scatter(/** @type {() => number} */ rnd, /** @type {number} */ n, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ rMin, /** @type {number} */ rMax, gap = 2.2) {
  /** @type {{ x: number, z: number }[]} */
  const out = [];
  for (let tries = 0; out.length < n && tries < n * 80; tries++) {
    const a = rnd() * TAU, r = rMin + Math.sqrt(rnd()) * (rMax - rMin);
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (dry(x, z, 1.2) && !out.some((o) => Math.hypot(o.x - x, o.z - z) < gap)) out.push({ x, z });
  }
  return out;
}

/** The herd: the near count walking the loop one behind another, and the mid count spread over the grass round the bend. @returns {Horse[]} */
export function buildHerd(seed = 7) {
  const rnd = mulberry32(seed);
  const horse = (/** @type {Partial<Horse>} */ o) => /** @type {Horse} */ ({ walker: false, s: 0, lat: 0, x: 0, z: 0, yaw: 0, size: 0.9 + rnd() * 0.2, phase: rnd() * TAU, coat: Math.floor(rnd() * 4), ...o });
  const out = [];
  for (let i = 0; i < L.LIFE_COUNTS.nearHerd; i++) {
    const s = (i + rnd() * 0.3) * (LOOP.len / L.LIFE_COUNTS.nearHerd);
    let lat = (i % 2 ? 1 : -1) * (0.4 + rnd() * 1.4);
    const wet = () => Array.from({ length: 80 }, (_, k) => loopAt((k / 80) * LOOP.len, lat)).some((p) => !dry(p.x, p.z));
    while (Math.abs(lat) > 0.05 && wet()) lat *= 0.7; // one side step for the whole walk, so no horse ever jumps
    out.push(horse({ walker: true, s, lat }));
  }
  out[1].size = 0.62; // the foal
  for (const p of scatter(rnd, L.LIFE_COUNTS.midHerd, L.HERD_ROUTE[5].x - 8, L.HERD_ROUTE[5].z - 2, 14, 46, 2.6)) out.push(horse({ x: p.x, z: p.z, yaw: rnd() * TAU }));
  return out;
}

/** Where a horse is at clock `T`: its place, the way it faces, how much its head is down grazing (0 to 1), and how much it is walking (0 to 1). */
export function horsePose(/** @type {Horse} */ h, /** @type {number} */ T) {
  if (h.walker) {
    const w = T * PAUSE_W + h.phase;
    const pace = 1 + PAUSE * PAUSE_W * Math.cos(w);
    const p = loopAt(h.s + HERD_SPEED * (T + PAUSE * Math.sin(w)), h.lat);
    return { x: p.x, z: p.z, yaw: p.yaw, graze: Math.min(1, Math.max(0, (0.7 - pace) * 2.5)), walk: Math.min(1, pace) };
  }
  return { x: h.x, z: h.z, yaw: h.yaw, graze: Math.min(1, Math.max(0, Math.sin(T * 0.23 + h.phase * 3) * 2 + 0.8)), walk: 0 };
}

/** A calm cat is ignored; one that comes right up is given room: the animal stands `herdKeepFromCatM` away on dry ground, and it steps, never runs. */
export function keepFromCat(/** @type {{ x: number, z: number }} */ p, /** @type {{ x: number, z: number } | undefined | null} */ cat) {
  const keep = L.LIFE_TIMING.herdKeepFromCatM;
  if (!cat) return p;
  const d = Math.hypot(p.x - cat.x, p.z - cat.z);
  if (d >= keep) return p;
  const a = d > 1e-4 ? Math.atan2(p.z - cat.z, p.x - cat.x) : 0;
  for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
    const x = cat.x + Math.cos(a + turn) * keep, z = cat.z + Math.sin(a + turn) * keep;
    if (dry(x, z, 0.4)) return { x, z };
  }
  return p;
}

const CRANE = (() => {
  const pts = L.CRANE_LINE, cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return { pts, cum, len: cum[pts.length - 1] };
})();

/** Crane `i` at clock `T`: it flies the plan's line toward far hollow B and comes round again; `show` shrinks to nothing at the two ends so none blinks in or out. */
export function cranePose(/** @type {number} */ i, /** @type {number} */ T) {
  const { pts, cum, len } = CRANE;
  const u = (((len * 0.45 - i * 5 + T * 2.2) % len) + len) % len;
  let k = 0;
  while (k < pts.length - 2 && cum[k + 1] <= u) k++;
  const a = pts[k], b = pts[k + 1], f = (u - cum[k]) / (cum[k + 1] - cum[k]);
  const dx = b.x - a.x, dz = b.z - a.z, side = [0, 2.6, -2.6][i % 3];
  const d = Math.hypot(dx, dz);
  return { x: a.x + dx * f - (dz / d) * side, z: a.z + dz * f + (dx / d) * side, y: 13 + Math.sin(T * 0.5 + i * 2) * 0.6, yaw: Math.atan2(dx, dz), flap: Math.sin(T * 3.2 + i * 1.7), show: Math.min(1, u / 8, (len - u) / 8) };
}
