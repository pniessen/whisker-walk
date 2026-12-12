// The beach dressing's shapes (src/world/beachdress.js): the small vector
// helpers, the Props triangle collector and its face choosers, the ring, band,
// fan, prism and box builders, and the tide-line things made from them
// (shells, starfish, pebbles, seaweed, driftwood). Pure: it places nothing and
// never imports beachdress.js or seaside.js.
import { hash01 } from './hashmath.js';
import { Tris, lin, unit } from './dressing.js';

export const UP = [0, 1, 0];

const sub = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const signed = (/** @type {number} */ h) => h * 2 - 1;
export const vary = (/** @type {number[]} */ c, /** @type {number} */ k) => [c[0] * k, c[1] * k, c[2] * k];
export const pick = /** @type {<T>(list: T[], h: number) => T} */ ((list, h) => list[Math.min(list.length - 1, Math.floor(h * list.length))]);
// The wet band's top (seaside.js, y 0.008) or the dry sand (0).
const sandY = (/** @type {number} */ x) => (x > 21.8 ? 0.008 : 0);

// Places a prop's own-space points in the world: scale, tilt about x, then
// about z, then yaw about y (three.js's sense), then move.
export function place(/** @type {{ x?: number, y?: number, z?: number, yaw?: number, tx?: number, tz?: number, s?: number }} */ { x = 0, y = 0, z = 0, yaw = 0, tx = 0, tz = 0, s = 1 } = {}) {
  const [kx, ky, kz] = Array.isArray(s) ? s : [s, s, s];
  const cX = Math.cos(tx); const sX = Math.sin(tx);
  const cZ = Math.cos(tz); const sZ = Math.sin(tz);
  const cY = Math.cos(yaw); const sY = Math.sin(yaw);
  return (/** @type {number[]} */ p) => {
    let px = p[0] * kx; let py = p[1] * ky; let pz = p[2] * kz;
    [py, pz] = [py * cX - pz * sX, py * sX + pz * cX];
    [px, py] = [px * cZ - py * sZ, px * sZ + py * cZ];
    [px, pz] = [px * cY + pz * sY, -px * sY + pz * cY];
    return [px + x, py + y, pz + z];
  };
}
export const AT_WORLD = (/** @type {number[]} */ p) => p;

// Collects props as raw triangles. Each triangle comes in the prop's own space
// and is turned so its face points along face(centroid) before it is placed
// (positive scales keep the turn), then lit flat by its placed normal.
export class Props {
  constructor() { this.T = new Tris(); }
  put(/** @type {number[][][]} */ tris, /** @type {(c: number[]) => number[]} */ face, /** @type {(p: number[]) => number[]} */ at, /** @type {number[] | ((p: number[]) => number[])} */ col) {
    for (const t of tris) {
      let [a, b, c] = t;
      const cen = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      if (dot(cross(sub(b, a), sub(c, a)), face(cen)) < 0) [b, c] = [c, b];
      const A = at(a); const B = at(b); const C = at(c);
      const n = unit(...cross(sub(B, A), sub(C, A)));
      for (const W of [A, B, C]) this.T.v(W[0], W[1], W[2], n, typeof col === 'function' ? col(W) : col);
    }
  }
}
// Face choosers: away from a point inside a convex shape, towards a point, up.
export const outFrom = (/** @type {number[]} */ o) => (/** @type {number[]} */ c) => sub(c, o);
export const towards = (/** @type {number[]} */ o) => (/** @type {number[]} */ c) => sub(o, c);
export const faceUp = () => UP;

// --- shapes, in a prop's own space (y up, sitting on y 0) ----------------
export function ringPts(/** @type {number} */ n, /** @type {number} */ r, /** @type {number} */ y, /** @type {{ phase?: number, wob?: number, salt?: number, sz?: number }} */ { phase = 0, wob = 0, salt = 0, sz = 1 } = {}) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = phase + (i / n) * Math.PI * 2;
    const rr = r * (1 + wob * signed(hash01(i, salt, 991)));
    pts.push([Math.cos(a) * rr, y, Math.sin(a) * rr * sz]);
  }
  return pts;
}
// The side wall between two rings of the same length.
export function bandTris(/** @type {number[][]} */ lo, /** @type {number[][]} */ hi) {
  const out = [];
  for (let i = 0; i < lo.length; i++) {
    const j = (i + 1) % lo.length;
    out.push([lo[i], lo[j], hi[i]], [lo[j], hi[j], hi[i]]);
  }
  return out;
}
export const fanTris = (/** @type {number[][]} */ ring, /** @type {number[]} */ apex) => ring.map((p, /** @type {number} */ i) => [apex, p, ring[(i + 1) % ring.length]]);
// An n-sided post or tower from y0 to y1 (radius r0 to r1), top cap optional.
export function prismTris(/** @type {number} */ n, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {{ top?: boolean, phase?: number, wob?: number, salt?: number }} */ { top = true, phase = 0, wob = 0, salt = 0 } = {}) {
  const lo = ringPts(n, r0, y0, { phase, wob, salt });
  const hi = ringPts(n, r1, y1, { phase, wob, salt });
  const out = bandTris(lo, hi);
  if (top) out.push(...fanTris(hi, [0, y1, 0]));
  return out;
}
// A box over y0..y0+h centred on x and z, no bottom; ends: false drops its
// two z faces (a board butted against the next).
export function boxTris(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {{ y0?: number, ends?: boolean, ox?: number, oz?: number }} */ { y0 = 0, ends = true, ox = 0, oz = 0 } = {}) {
  const x0 = ox - w / 2; const x1 = ox + w / 2; const z0 = oz - d / 2; const z1 = oz + d / 2; const y1 = y0 + h;
  const quad = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ e) => [[a, b, c], [a, c, e]];
  const out = [
    ...quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]),
    ...quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]),
    ...quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]),
  ];
  if (ends) {
    out.push(...quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]));
    out.push(...quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]));
  }
  return out;
}
export const boxFace = (/** @type {number} */ h, y0 = 0, ox = 0, oz = 0) => outFrom([ox, y0 + h / 2, oz]);

// --- the tide-line things -------------------------------------------------
const SHELL_COLS = [0xf3e6d6, 0xeec2b4, 0xf0c89a, 0xf6ede2, 0xe8b9a6];
const STAR_COLS = [0xe9774f, 0xf09a4a];
const PEBBLE_COLS = [0x8d8a84, 0x6f7377, 0x9a8a72, 0xa59d90, 0x7c6f60];
const KELP_COLS = [0x4a4a24, 0x5a5529, 0x655530];

export function addShell(/** @type {Props} */ P, /** @type {import('../types/worldprops.js').BeachItem} */ it) {
  const h = 0.024 + 0.14 * (it.r - 0.05);
  const y0 = sandY(it.x);
  const base = vary(lin(pick(SHELL_COLS, hash01(it.salt, 1, 1601))), 0.94 + 0.1 * hash01(it.salt, 2, 1601));
  const rim = ringPts(5, it.r, 0, { phase: hash01(it.salt, 3, 1601), wob: 0.12, salt: it.salt, sz: 0.85 });
  const apex = [-0.3 * it.r, h, 0];
  const at = place({ x: it.x, y: y0, z: it.z, yaw: hash01(it.salt, 4, 1601) * 6.28,
    tx: 0.1 * signed(hash01(it.salt, 5, 1601)), tz: 0.1 * signed(hash01(it.salt, 6, 1601)) });
  P.put(fanTris(rim, apex), outFrom([-0.1 * it.r, -0.05, 0]), at, (/** @type {number[]} */ W) => vary(base, 0.88 + 0.16 * Math.min(1, Math.max(0, (W[1] - y0) / h))));
}

export function addStarfish(/** @type {Props} */ P, /** @type {import('../types/worldprops.js').BeachItem} */ it) {
  const y0 = sandY(it.x);
  const R = 0.12 + 0.03 * hash01(it.salt, 1, 1701);
  const col = lin(pick(STAR_COLS, hash01(it.salt, 2, 1701)));
  const rot = hash01(it.salt, 3, 1701) * 6.28;
  const C = [it.x, y0 + 0.025, it.z];
  const tips = []; const notches = [];
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * Math.PI * 2 + 0.15 * signed(hash01(it.salt, 10 + i, 1701));
    const L = R * (0.88 + 0.24 * hash01(it.salt, 20 + i, 1701));
    tips.push([it.x + Math.cos(a) * L, y0 + 0.004, it.z + Math.sin(a) * L]);
    const b = rot + ((i + 0.5) / 5) * Math.PI * 2;
    notches.push([it.x + Math.cos(b) * R * 0.38, y0 + 0.012, it.z + Math.sin(b) * R * 0.38]);
  }
  const tris = [];
  for (let i = 0; i < 5; i++) tris.push([C, notches[(i + 4) % 5], tips[i]], [C, tips[i], notches[i]]);
  P.put(tris, faceUp, AT_WORLD, (/** @type {number[]} */ W) => vary(col, W[1] > y0 + 0.02 ? 1.08 : W[1] > y0 + 0.008 ? 1 : 0.86));
}

export function addPebble(/** @type {Props} */ P, /** @type {import('../types/worldprops.js').BeachItem} */ it) {
  const y0 = sandY(it.x);
  const base = vary(lin(pick(PEBBLE_COLS, hash01(it.salt, 1, 1801))), 0.9 + 0.2 * hash01(it.salt, 2, 1801));
  const rim = ringPts(6, it.r, -0.004, { phase: hash01(it.salt, 3, 1801), wob: 0.18, salt: it.salt, sz: 0.7 + 0.3 * hash01(it.salt, 4, 1801) });
  const apex = [0.25 * it.r * signed(hash01(it.salt, 5, 1801)), it.r * (0.45 + 0.15 * hash01(it.salt, 6, 1801)), 0.2 * it.r * signed(hash01(it.salt, 7, 1801))];
  const at = place({ x: it.x, y: y0, z: it.z, yaw: hash01(it.salt, 8, 1801) * 6.28 });
  P.put(fanTris(rim, apex), outFrom([0, -it.r, 0]), at, (/** @type {number[]} */ W) => vary(base, 0.85 + 0.25 * Math.min(1, (W[1] - y0) / (it.r * 0.5))));
}

export function addKelp(/** @type {Props} */ P, /** @type {import('../types/worldprops.js').BeachItem} */ it) {
  const y0 = sandY(it.x);
  const rot = hash01(it.salt, 1, 1901) * Math.PI;
  for (let k = 0; k < 3; k++) {
    const a = rot + (k / 3) * Math.PI + 0.25 * signed(hash01(it.salt, 2 + k, 1901));
    const len = 0.22 + 0.08 * hash01(it.salt, 5 + k, 1901);
    const w = 0.022 + 0.012 * hash01(it.salt, 8 + k, 1901);
    const ph = hash01(it.salt, 11 + k, 1901) * 6.28;
    const col = vary(lin(pick(KELP_COLS, hash01(it.salt, 14 + k, 1901))), 0.9 + 0.2 * hash01(it.salt, 17 + k, 1901));
    const ca = Math.cos(a); const sa = Math.sin(a);
    const pt = (/** @type {number} */ t, /** @type {number} */ side) => {
      const along = (t - 0.5) * len;
      const across = 0.03 * Math.sin(t * 4.5 + ph) + side * w * (1 - 0.6 * Math.abs(t - 0.4));
      return [it.x + ca * along - sa * across, y0 + 0.01 + 0.004 * k + 0.02 * Math.sin(Math.PI * t), it.z + sa * along + ca * across];
    };
    const tris = [];
    const ts = [0, 0.35, 0.7];
    for (let s = 0; s < ts.length - 1; s++) {
      tris.push([pt(ts[s], -1), pt(ts[s], 1), pt(ts[s + 1], -1)], [pt(ts[s], 1), pt(ts[s + 1], 1), pt(ts[s + 1], -1)]);
    }
    tris.push([pt(0.7, -1), pt(0.7, 1), pt(1, 0)]);
    P.put(tris, faceUp, AT_WORLD, (/** @type {number[]} */ W) => vary(col, 0.85 + 4 * (W[1] - y0 - 0.01)));
  }
}

export function addDriftwood(/** @type {Props} */ P, /** @type {import('../types/worldprops.js').BeachItem} */ it) {
  const { L, rad } = it;
  const s = hash01(it.x, it.z, 2001);
  const base = vary(lin(s > 0.5 ? 0xc4b8a4 : 0xb3a690), 0.95 + 0.08 * hash01(it.x, it.z, 2002));
  const grain = lin(0x9a8b74);
  const xs = [-L / 2, -L / 6, L / 6, L / 2];
  const rs = [0.72, 1, 0.92, 0.8].map((k) => k * rad);
  const zOff = [0, 0.04, -0.03, 0.02].map((k, i) => k * signed(hash01(i, it.x, 2003)) * L);
  const axis = (/** @type {number} */ i) => [xs[i], rs[i] * 0.86, zOff[i]];
  const rings = xs.map((x, i) => {
    const pts = [];
    for (let j = 0; j < 6; j++) {
      const a = Math.PI / 6 + (j / 6) * Math.PI * 2;
      const rr = rs[i] * (1 + 0.1 * signed(hash01(i, j, 2004 + it.z)));
      const c = axis(i);
      pts.push([x, c[1] + Math.cos(a) * rr, c[2] + Math.sin(a) * rr]);
    }
    return pts;
  });
  const at = place({ x: it.x, y: sandY(it.x), z: it.z, yaw: it.yaw });
  const col = (/** @type {number[]} */ W) => vary(base, 0.88 + 0.18 * hash01(Math.round(W[0] * 9), Math.round(W[2] * 9), 2005) + 0.6 * (W[1] - rad));
  for (let i = 0; i < 3; i++) {
    const mid = [(xs[i] + xs[i + 1]) / 2, (axis(i)[1] + axis(i + 1)[1]) / 2, (zOff[i] + zOff[i + 1]) / 2];
    // Faces 4 and 5 are the flat underside (ring vertices 2 and 3 straddle
    // the bottom): it lies on the sand, so it is left out.
    P.put(bandTris(rings[i], rings[i + 1]).filter((_, k) => k !== 4 && k !== 5), outFrom(mid), at, col);
  }
  const capTris = (/** @type {number[][]} */ ring) => [[ring[0], ring[1], ring[2]], [ring[0], ring[2], ring[3]], [ring[0], ring[3], ring[4]], [ring[0], ring[4], ring[5]]];
  P.put(capTris(rings[0]), () => [-1, 0, 0], at, grain);
  P.put(capTris(rings[3]), () => [1, 0, 0], at, grain);
  if (it.branch) {
    // A short broken branch off the side of the long log, leaning up a little.
    const b0 = [L * 0.18, rad * 0.95, rad * 0.5];
    const d = unit(0.55, 0.4, 0.75);
    const u = unit(...cross(d, [0, 1, 0]));
    const v = cross(u, d);
    const ring = [];
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * Math.PI * 2;
      ring.push([0, 1, 2].map((c) => b0[c] + 0.04 * (Math.cos(a) * u[c] + Math.sin(a) * v[c])));
    }
    const tip = [0, 1, 2].map((c) => b0[c] + 0.42 * d[c]);
    const inner = [0, 1, 2].map((c) => b0[c] + 0.1 * d[c]);
    P.put(fanTris(ring, tip), outFrom(inner), at, col);
  }
}
