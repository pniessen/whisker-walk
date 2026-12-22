// SHARED NATURE KIT, drift: makeDrift. Leaves, petals and seeds as small REAL SHAPES (a veined, folded leaf; a cupped, notched petal; a winged maple key whose nut is darker) that come off a
// crown, tumble and flutter down on the wind, settle flat on the ground, lie there a while, and are then blown along the ground, tumbling, until they slip away. Each lives a long seeded cycle
// that is a pure function of the walk's clock, so there is no state to keep and nothing to allocate; reduced motion holds every one settled on the ground. Opaque, lit, one mesh, 10 triangles a piece.
// Big enough to notice from the path: a leaf 0.27 m, a petal 0.17 m, a seed 0.22 m (times `size`). Docs: docs/nature-kit/water.md.
import { tierOf, countFor, nothing, bin, paintMaterial, liveMesh, rgbOf, smooth, streamOf } from './naturewatercore.js';
import { hash01 } from './hashmath.js';
/** @import { KitBase, Built, XZ } from './naturewatercore.js' */

/** The three shapes on one topology: midrib z, edge z, edge half-widths, how far the edges fold up, and a colour multiplier for the base / midrib / edge / tip. */
const SHAPES = {
  leaf: { size: 0.27, mid: [-0.5, -0.2, 0.1, 0.5], edgeZ: [-0.2, 0.1, 0.32], hw: [0.3, 0.34, 0.17], fold: 0.07, fall: 0.62, tint: [0.7, 1.15, 0.86, 1.0] },
  petal: { size: 0.17, mid: [-0.5, -0.2, 0.18, 0.4], edgeZ: [-0.2, 0.12, 0.34], hw: [0.26, 0.42, 0.3], fold: 0.16, fall: 0.5, tint: [1.15, 1.0, 0.95, 0.88] },
  seed: { size: 0.22, mid: [-0.5, -0.32, 0.0, 0.5], edgeZ: [-0.3, 0.05, 0.38], hw: [0.1, 0.22, 0.14], fold: 0.02, fall: 0.38, tint: [0.45, 0.6, 1.0, 1.0] },
};
const LOCAL_TRI = [[0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 6], [2, 6, 3], [0, 1, 7], [1, 8, 7], [1, 2, 8], [2, 9, 8], [2, 3, 9]]; // verts 0-3 the midrib, 4-6 the left edge, 7-9 the right edge
const VERTS = 10;

/** @typedef {{ x: number, z: number, r?: number, height?: number }} Source */
/**
 * makeDrift({ kind, sources, count, colors, size, wind, ground, seed, tier, reducedMotion })
 * `kind` 'leaf' | 'petal' | 'seed'; `sources` the crowns they come off, { x, z, r? (spread, default 1.2), height? (default 3) }; `count` pieces in all (default 36, LOW half, LITE none);
 * `colors` a palette of hex; `wind` { x, z } in m/s (default a soft breeze); `ground` the ground's height (default 0.012).
 * 10 triangles a piece, one draw call. Reduced motion: every piece lies settled on the ground, scattered.
 * @param {KitBase & { kind?: 'leaf' | 'petal' | 'seed', sources: Source[], count?: number, colors?: number[], size?: number, wind?: XZ, ground?: number }} o
 * @returns {Built & { count: number, state: (i: number, t: number) => { phase: string, y: number } }}
 */
export function makeDrift(o) {
  const tier = tierOf(o), still = !!o.reducedMotion, kind = o.kind ?? 'leaf', S = SHAPES[kind] ?? SHAPES.leaf;
  const N = countFor(o.count ?? 36, tier);
  if (!N || !o.sources?.length) return Object.assign(nothing('naturewater:drift'), { count: 0, state: () => ({ phase: 'none', y: 0 }) });
  const rnd = streamOf(o.seed, 51), ground = o.ground ?? 0.012, size = (o.size ?? 1) * S.size, wind = o.wind ?? { x: 0.5, z: 0.18 };
  const palette = (o.colors ?? (kind === 'petal' ? [0xf2b5c8, 0xf8d6dc, 0xe99ab4] : kind === 'seed' ? [0xc9b27a, 0xb89a62, 0xd6c28e] : [0x9bb04a, 0xc7a23c, 0xb8693a, 0x7d9a45])).map(rgbOf);
  // the piece's own constants
  const sx = new Float32Array(N), pal = new Uint8Array(N), off = new Float32Array(N), fall = new Float32Array(N), rest = new Float32Array(N), blow = new Float32Array(N), ph = new Float32Array(N), scl = new Float32Array(N), src = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    src[i] = Math.floor(rnd() * o.sources.length) % o.sources.length;
    const h = o.sources[src[i]].height ?? 3;
    pal[i] = Math.floor(rnd() * palette.length);
    fall[i] = (h / S.fall) * (0.85 + rnd() * 0.3); rest[i] = 5 + rnd() * 7; blow[i] = 3 + rnd() * 2.5; ph[i] = rnd() * 6.2832; scl[i] = 0.8 + rnd() * 0.45;
    off[i] = rnd() * 100; sx[i] = rnd();
  }
  const V = N * VERTS, bins = bin();
  const ind = new Uint32Array(N * LOCAL_TRI.length * 3);
  for (let i = 0, k = 0; i < N; i++) for (const tri of LOCAL_TRI) for (const v of tri) ind[k++] = i * VERTS + v;
  const live = liveMesh(V, ind, bins.mat(paintMaterial({ doubleSide: true })), false, 'naturewater:drift');
  bins.geo(live.geometry);
  // the local shape (x, y, z per vertex, unit length) and its colour multipliers; verts 0-3 midrib, 4-6 left edge, 7-9 right edge
  const local = new Float32Array(VERTS * 3), mult = new Float32Array(VERTS);
  for (let v = 0; v < 4; v++) { local[v * 3] = 0; local[v * 3 + 1] = 0; local[v * 3 + 2] = S.mid[v]; mult[v] = v === 0 ? S.tint[0] : v === 3 ? S.tint[3] : S.tint[1]; }
  for (let e = 0; e < 3; e++) for (let side = 0; side < 2; side++) { const v = 4 + e + side * 3; local[v * 3] = (side ? 1 : -1) * S.hw[e]; local[v * 3 + 1] = S.fold * (0.5 + 0.5 * e) * (S.fold > 0.1 ? 1 : 0.6); local[v * 3 + 2] = S.edgeZ[e]; mult[v] = S.tint[2] * (e === 2 ? 1.04 : 1); }
  for (let i = 0; i < N; i++) {
    const c = palette[pal[i]], j = 0.9 + 0.2 * hash01(i, o.seed ?? 1, 3);
    for (let v = 0; v < VERTS; v++) for (let q = 0; q < 3; q++) live.colors[(i * VERTS + v) * 3 + q] = Math.min(1, c[q] * mult[v] * j);
  }
  const P = live.positions, NR = live.normals;
  /** @type {{ phase: string, y: number }} */ const report = { phase: 'fall', y: 0 };

  /** Writes piece i at time t; returns nothing. `u` is the seconds into its cycle, `k` the cycle number (its spawn place comes from it). */
  function place(/** @type {number} */ i, /** @type {number} */ t) {
    const cyc = fall[i] + rest[i] + blow[i];
    let tau = t + off[i], k = Math.floor(tau / cyc), u = tau - k * cyc;
    if (still) { k = 7 + i; u = fall[i] + rest[i] * (0.15 + 0.7 * sx[i]); tau = k * cyc + u; }
    const sr = o.sources[src[i]], R = sr.r ?? 1.2, H = sr.height ?? 3;
    const a = hash01(i * 7.3, k, 1) * 6.2832, d = Math.sqrt(hash01(k * 3.1, i, 2)) * R;
    const x0 = sr.x + Math.cos(a) * d, z0 = sr.z + Math.sin(a) * d;
    const gust = 0.75 + 0.45 * Math.sin(tau * 0.31 + 1.3);
    const fl = fall[i];
    const spin = kind === 'seed';
    // where it lands (the end of the fall), then where it is
    const amp = spin ? 0.25 : 0.45, fr = spin ? 0.9 : 1.9;
    const lx = x0 + wind.x * fl * 0.55 + Math.sin(fl * fr + ph[i]) * amp, lz = z0 + wind.z * fl * 0.55 + Math.cos(fl * fr * 0.8 + ph[i]) * amp;
    let px, py, pz, yaw, pitch, roll, s = scl[i];
    if (u < fl) {
      const f = u / fl, soft = 1 - smooth(0.8, 1, f);
      px = x0 + wind.x * u * 0.55 + Math.sin(u * fr + ph[i]) * amp; pz = z0 + wind.z * u * 0.55 + Math.cos(u * fr * 0.8 + ph[i]) * amp;
      py = ground + 0.01 + (H - 0.1) * (1 - f) ** 1.05 + 0.05 * Math.sin(u * 3.1 + ph[i]) * soft;
      yaw = ph[i] + (spin ? u * 13 : Math.sin(u * 0.9 + ph[i]) * 1.4 + u * 0.6);
      pitch = (spin ? 0.3 : 0.9 * Math.sin(u * fr * 1.3 + ph[i] * 2)) * soft; roll = (spin ? 0.18 : 1.1 * Math.cos(u * fr * 1.1 + ph[i])) * soft;
      s *= smooth(0, 0.05, u);
      report.phase = 'fall';
    } else if (u < fl + rest[i]) {
      const r = u - fl;
      px = lx; pz = lz; py = ground + 0.008;
      yaw = ph[i] + (spin ? fl * 13 : Math.sin(fl * 0.9 + ph[i]) * 1.4 + fl * 0.6); pitch = 0.025 * Math.sin(r * 0.9 + ph[i]) * (1 - smooth(0, 0.4, r) * 0.5); roll = 0.03 * Math.sin(r * 0.7);
      report.phase = 'rest';
    } else {
      const b = (u - fl - rest[i]) / blow[i], bt = b * blow[i], speed = 0.95 * gust, ease = smooth(0, 0.18, b);
      px = lx + wind.x * speed * bt * ease * 1.6; pz = lz + wind.z * speed * bt * ease * 1.6 + Math.sin(bt * 2.2 + ph[i]) * 0.06;
      py = ground + 0.008 + (0.05 + 0.07 * sx[i]) * Math.max(0, Math.sin(bt * 3.4 + ph[i])) * ease;
      yaw = ph[i] + (spin ? fl * 13 : Math.sin(fl * 0.9 + ph[i]) * 1.4 + fl * 0.6) + bt * 0.8;
      pitch = 0; roll = bt * (spin ? 5 : 7.5) * ease; // tumbling over as the wind rolls it
      s *= 1 - smooth(0.82, 1, b); py -= 0.012 * smooth(0.82, 1, b);
      report.phase = 'blown';
    }
    report.y = py;
    // rotation: yaw about y, then pitch about x, then roll about z (the piece's own length): R = Ry * Rx * Rz
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr2 = Math.sin(roll);
    const r00 = cy * cr + sy * sp * sr2, r01 = -cy * sr2 + sy * sp * cr, r02 = sy * cp;
    const r10 = cp * sr2, r11 = cp * cr, r12 = -sp;
    const r20 = -sy * cr + cy * sp * sr2, r21 = sy * sr2 + cy * sp * cr, r22 = cy * cp;
    const sz = size * s;
    for (let v = 0; v < VERTS; v++) {
      const lx2 = local[v * 3] * sz, ly = local[v * 3 + 1] * sz, lz2 = local[v * 3 + 2] * sz, at = (i * VERTS + v) * 3;
      P[at] = px + r00 * lx2 + r01 * ly + r02 * lz2;
      P[at + 1] = py + r10 * lx2 + r11 * ly + r12 * lz2;
      P[at + 2] = pz + r20 * lx2 + r21 * ly + r22 * lz2;
      NR[at] = r01; NR[at + 1] = r11; NR[at + 2] = r21;
    }
  }
  function frame(/** @type {number} */ t) { for (let i = 0; i < N; i++) place(i, t); live.touch(); live.touchNormals(); }
  frame(0);
  return {
    object: live.mesh, count: N,
    state: (i, t) => { place(i, t); return report; },
    update(/** @type {number} */ t, /** @type {XZ | null | undefined} */ _cat) { if (!still) frame(t); },
    dispose() { live.mesh.removeFromParent(); bins.free(); },
  };
}
