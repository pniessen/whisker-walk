// SHARED NATURE KIT, water: makeShoreline. Dresses the edge of any water outline (a world's `waters` records stay the one source of where water is): a soft damp darkening of the bank that
// fades out over about half a metre with an uneven edge (no line of its own), and foam only in short broken wisps, most of the shore with none on calm water. One transparent mesh (vertex
// colours with alpha, no texture, no Points), a narrow ribbon only. The outline comes from shorePieces(waters) (src/world/water.js: the real shore, clipped where two waters overlap), joined
// into runs and sampled evenly. `strength` 0 (the default) is still water: a damp bank, no foam; 0.3 calm water, 1 a sea beach. Pools narrower than `minAcross` (8 m) get nothing. Docs: docs/nature-kit/water.md.
import { shorePieces, waterClearance } from './water.js';
import { tierOf, nothing, bin, paintMaterial, liveMesh, noise1, smooth, streamOf, gridIndex, clamp01, rgbOf } from './naturewatercore.js';
/** @import { KitBase, Built, XZ } from './naturewatercore.js' */

const SWASH_S = 6.5; // seconds for one breath of the water's edge in and out
const STILL_T = 1.9; // the still frame's moment
export const FOAM_MAX = 0.45; // metres: the farthest the foam reaches out over the water, however wide `width` asks (wider blurs into a white fog)

/** Joins the clipped shore pieces into runs of points ([x, z, ...]) of one water; a run that comes back to its start is closed. */
export function chainRuns(/** @type {readonly { ax: number, az: number, bx: number, bz: number, id?: string }[]} */ pieces) {
  const key = (/** @type {string | undefined} */ id, /** @type {number} */ x, /** @type {number} */ z) => `${id}|${Math.round(x * 500)}|${Math.round(z * 500)}`;
  /** @type {Map<string, number>} */ const startAt = new Map();
  pieces.forEach((p, i) => startAt.set(key(p.id, p.ax, p.az), i));
  const used = new Uint8Array(pieces.length);
  /** @type {{ pts: number[], id: string | undefined, closed: boolean }[]} */ const runs = [];
  for (let i = 0; i < pieces.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const first = pieces[i], pts = [first.ax, first.az, first.bx, first.bz];
    let end = first, closed = false;
    for (;;) {
      const j = startAt.get(key(end.id, end.bx, end.bz));
      if (j === undefined || used[j]) { closed = j !== undefined && j === i; break; }
      used[j] = 1; end = pieces[j]; pts.push(end.bx, end.bz);
    }
    const n = pts.length;
    if (Math.hypot(pts[0] - pts[n - 2], pts[1] - pts[n - 1]) < 2e-3) closed = true;
    runs.push({ pts, id: first.id, closed });
  }
  // a run that starts mid-way round a circle (its first piece was not the first): glue each run's tail to another's head where they meet
  for (let a = 0; a < runs.length; a++) {
    for (let b = 0; b < runs.length; b++) {
      const A = runs[a], B = runs[b];
      if (a === b || !A || !B || A.id !== B.id || A.closed || B.closed) continue;
      const n = A.pts.length;
      if (Math.hypot(A.pts[n - 2] - B.pts[0], A.pts[n - 1] - B.pts[1]) < 2e-3) { A.pts.push(...B.pts.slice(2)); runs.splice(b, 1); if (b < a) a--; b = -1; }
    }
  }
  return runs;
}

/** Cuts shore pieces into 1 m bits (the bits share their end points exactly, so they chain again) and keeps those whose middle lies within a disc of `near`. */
export function nearPieces(/** @type {readonly { ax: number, az: number, bx: number, bz: number, id?: string }[]} */ pieces, /** @type {readonly { x: number, z: number, r: number }[]} */ near) {
  /** @type {{ ax: number, az: number, bx: number, bz: number, id?: string }[]} */ const out = [];
  for (const p of pieces) {
    const n = Math.max(1, Math.ceil(Math.hypot(p.bx - p.ax, p.bz - p.az)));
    for (let k = 0; k < n; k++) {
      const f0 = k / n, f1 = (k + 1) / n, ax = p.ax + (p.bx - p.ax) * f0, az = p.az + (p.bz - p.az) * f0, bx = k === n - 1 ? p.bx : p.ax + (p.bx - p.ax) * f1, bz = k === n - 1 ? p.bz : p.az + (p.bz - p.az) * f1;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (near.some((d) => Math.hypot(mx - d.x, mz - d.z) <= d.r)) out.push({ ...p, ax, az, bx, bz });
    }
  }
  return out;
}

/** How far across a water record is at its narrowest (a circle's diameter, a rect's short side); Infinity for anything else. */
export function acrossOf(/** @type {unknown} */ w0) {
  const w = /** @type {{ kind?: string, r?: number, minX?: number, maxX?: number, minZ?: number, maxZ?: number }} */ (w0);
  if (w && w.kind === 'circle' && Number.isFinite(w.r)) return 2 * /** @type {number} */ (w.r);
  if (w && w.kind === 'rect') return Math.min(/** @type {number} */ (w.maxX) - /** @type {number} */ (w.minX), /** @type {number} */ (w.maxZ) - /** @type {number} */ (w.minZ));
  return Infinity;
}

/** The foam's colour when a world gives none: the water's own colour lifted toward the light, never pure white (a calm dusk lake's foam is a pale tint of the water and the sky). */
export function foamTint(/** @type {number} */ water, /** @type {number} */ light, /** @type {number} */ strength) {
  const a = rgbOf(water), b = rgbOf(light), k = 0.45 + 0.3 * clamp01(strength), lift = 0.78 + 0.12 * clamp01(strength);
  return [0, 1, 2].map((i) => Math.min(0.92, (a[i] * (1 - k) + b[i] * k) * lift + 0.08));
}

/**
 * makeShoreline({ waters, ids?, y, ground, seed, tier, reducedMotion, foam?, water, light, wet, width, wetWidth, strength, minAcross })
 * `waters` the area's footprint records (`pieces`, optional: the shore's outline given outright, as {ax, az, bx, bz} pieces); `ids` limit it to some of them; `y` the water surface's height (foam rides just above it); `ground` the bank's height (the damp lies on it).
 * `strength` 0 (default: still water, a damp bank and no foam), 0.3 calm water (a few faint wisps) .. 1 (a sea beach: wide damp sand, foam along most of it). `foam` an exact foam colour; without it the foam is `water` tinted by `light`.
 * `minAcross` (8 m): a water narrower than this gets nothing at all (a small still pool has no foam and no damp rim); pass 0 for a narrow river.
 * `near` (optional, [{ x, z, r }]): draw only the shore within those discs, fading out toward their edges (a big world dresses just the banks a walker sees; the budget goes there).
 * `dampAlpha` (1): how strongly the damp bank shows (a multiplier on its opacity, at most 0.92 in all): a muddy peat bank wants about 2.
 * Triangles: 8 per sample (a sample every half metre, at most 700) at HIGH, half at LOW; LITE nothing. One draw call.
 * @param {KitBase & { waters: readonly unknown[], pieces?: readonly { ax: number, az: number, bx: number, bz: number, id?: string }[], ids?: string[], near?: readonly { x: number, z: number, r: number }[], dampAlpha?: number, y?: number, ground?: number, foam?: number, water?: number, light?: number, wet?: number, width?: number, wetWidth?: number, strength?: number, minAcross?: number }} o
 * @returns {Built & { info: { samples: number, length: number } }}
 */
export function makeShoreline(o) {
  const tier = tierOf(o);
  const info = { samples: 0, length: 0 };
  if (tier === 'lite') return Object.assign(nothing('naturewater:shoreline'), { info });
  const strength = clamp01(o.strength ?? 0), y = o.y ?? 0.03, ground = o.ground ?? 0.012, W = Math.min(FOAM_MAX - 0.06, (o.width ?? 0.8) * (0.4 + 0.6 * strength)), WW = (o.wetWidth ?? 0.5) * (0.75 + 0.6 * strength);
  const foamRGB = o.foam !== undefined ? rgbOf(o.foam) : foamTint(o.water ?? 0x6a8fb8, o.light ?? 0xc8ccd8, strength), wetRGB = rgbOf(o.wet ?? 0x1e2418);
  const still = !!o.reducedMotion, rnd = streamOf(o.seed, 1);
  const salt = rnd() * 50, wobSalt = rnd() * 50, reachNoise = WW > 1 ? Math.max(0.25, 1 / (WW * WW)) : 1; // a wide damp band gets a calmer edge (full noise breaks it into finger-like rays)
  const under = Math.min(ground, y - 0.01); // the damp's inner row lies under the water, never at a bank height over it (a pool would look like a thick glass disc)
  const minAcross = o.minAcross ?? 8;
  const tooSmall = new Set(o.waters.filter((w) => acrossOf(w) < minAcross).map((w) => /** @type {{ id?: string }} */ (w).id).filter((id) => id !== undefined)); // (a water without an id cannot be told apart: it keeps its shore)
  let pieces = (o.pieces ?? shorePieces(o.waters)).filter((p) => (!o.ids || (p.id !== undefined && o.ids.includes(p.id))) && !(p.id !== undefined && tooSmall.has(p.id)));
  if (o.near && o.near.length) pieces = /** @type {typeof pieces} */ (nearPieces(pieces, o.near)); // only the shore close to the given discs (a big world's few visible banks)
  const runs = chainRuns(pieces);
  let total = 0;
  for (const r of runs) for (let i = 2; i < r.pts.length; i += 2) total += Math.hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]);
  const cap = tier === 'low' ? 350 : 700;
  const step = Math.max(tier === 'low' ? 1.0 : 0.5, total / cap);

  // resample each run evenly; remember the edge point, the normal into the water and the arc length of every sample
  /** @type {{ x: number, z: number, nx: number, nz: number, s: number, k: number }[][]} */ const lines = [];
  for (const r of runs) {
    /** @type {{ x: number, z: number, nx: number, nz: number, s: number, k: number }[]} */ const pts = [];
    let s = 0, next = 0;
    const P = r.pts, n = P.length / 2;
    for (let i = 0; i < n - 1; i++) {
      const ax = P[i * 2], az = P[i * 2 + 1], bx = P[i * 2 + 2], bz = P[i * 2 + 3], len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-9) continue;
      for (; next < s + len; next += step) { const d = next - s; pts.push({ x: ax + ((bx - ax) * d) / len, z: az + ((bz - az) * d) / len, nx: 0, nz: 0, s: next, k: 1 }); }
      s += len;
    }
    if (pts.length < 2) continue;
    // tangent -> normal; point it into the water (the side most of its samples probe as wet)
    let wetVotes = 0, votes = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, tl = Math.hypot(tx, tz) || 1;
      pts[i].nx = -tz / tl; pts[i].nz = tx / tl;
      if (i > 0 && i < pts.length - 1) { const ux = pts[i].x - a.x, uz = pts[i].z - a.z, vx = b.x - pts[i].x, vz = b.z - pts[i].z, d = (ux * vx + uz * vz) / ((Math.hypot(ux, uz) * Math.hypot(vx, vz)) || 1); pts[i].k = Math.max(0.2, Math.min(1, (d + 0.2) / 0.9)); } // a sharp corner: the ribbon narrows so it never folds over itself
      if (i % 3 === 0) { votes++; if (waterClearance(o.waters, pts[i].x + pts[i].nx * 0.4, pts[i].z + pts[i].nz * 0.4) < 0) wetVotes++; }
    }
    if (wetVotes * 2 < votes) for (const p of pts) { p.nx = -p.nx; p.nz = -p.nz; }
    lines.push(pts);
    info.samples += pts.length;
  }
  info.length = total;
  const N = info.samples;
  if (!N) return Object.assign(nothing('naturewater:shoreline'), { info });

  // one vertex grid per line: the damp bank (3 across) then the foam wisps (3 across), joined into one index
  const vcount = N * 6;
  /** @type {number[]} */ const idx = [];
  let base = 0;
  for (const pts of lines) {
    const n = pts.length;
    for (const [across, off] of [[3, 0], [3, 3 * n]]) for (const k of gridIndex(across, n)) idx.push(base + off + k);
    base += 6 * n;
  }
  const bins = bin();
  const mat = bins.mat(paintMaterial({ transparent: true, unlit: true }));
  const live = liveMesh(vcount, new Uint32Array(idx), mat, true, 'naturewater:shoreline');
  const object = live.mesh;
  bins.geo(live.geometry);
  // per-sample constants
  const sx = new Float32Array(N), sz = new Float32Array(N), nxs = new Float32Array(N), nzs = new Float32Array(N), arc = new Float32Array(N), wob = new Float32Array(N), tight = new Float32Array(N);
  const fades = new Float32Array(N), dampW = new Float32Array(N), dampA = new Float32Array(N); // the damp's reach onto the bank (uneven: two scales of noise) and its depth at the waterline
  const lineStart = new Int32Array(lines.length + 1);
  let k = 0;
  lines.forEach((pts, li) => {
    lineStart[li] = k;
    for (const p of pts) {
      const s = p.s + li * 31, u = clamp01(0.5 + reachNoise * (0.55 * noise1(s * 0.8, salt + 3) + 0.3 * noise1(s * 2.6, salt + 5)));
      sx[k] = p.x; sz[k] = p.z; nxs[k] = p.nx; nzs[k] = p.nz; arc[k] = s; wob[k] = noise1(p.s * 0.7 + li * 13, wobSalt) * 0.05; tight[k] = p.k;
      const fade = o.near && o.near.length ? Math.max(...o.near.map((d) => smooth(d.r, d.r * 0.55, Math.hypot(p.x - d.x, p.z - d.z)))) : 1; // a `near` shore dies away toward the edge of its discs
      fades[k] = fade;
      dampW[k] = WW * (0.45 + 1.0 * u) * p.k; dampA[k] = fade * Math.min(0.92, (0.36 + 0.06 * strength) * (o.dampAlpha ?? 1)) * (0.7 + 0.3 * clamp01(0.5 + noise1(s * 0.35, salt + 9)));
      k++;
    }
  });
  lineStart[lines.length] = k;
  const P = live.positions, C = live.colors;
  const foamOn = smooth(0, 0.3, strength); // still water (strength 0) has no foam at all; from 0.3 up the full amount
  const th = 0.62 - 0.85 * strength, brk0 = -0.3 - 0.7 * strength * strength, brk1 = 0.3 - 0.5 * strength * strength; // where the wisp noise must reach for foam (high on calm water: a few short wisps; low on a beach: foam along most of it), and how often a wisp breaks

  function frame(/** @type {number} */ t) {
    let v = 0;
    for (let li = 0; li < lines.length; li++) {
      const a = lineStart[li], b = lineStart[li + 1], n = b - a;
      // the damp bank: rows a..b, 3 across: from just under the water's edge (hidden by the water) out onto the bank, fading to nothing; no edge of its own
      for (let i = a; i < b; i++) {
        const swash = 0.5 + 0.5 * Math.sin((t / SWASH_S) * 6.2832 + noise1(arc[i] * 0.16, salt) * 2.4 + arc[i] * 0.05);
        const wetW = dampW[i] * (1 + 0.12 * strength * swash), nx = nxs[i], nz = nzs[i];
        const ex = sx[i] + nx * wob[i], ez = sz[i] + nz * wob[i];
        const o3 = (v + (i - a) * 3) * 3, c3 = (v + (i - a) * 3) * 4;
        P[o3] = ex + nx * 0.12; P[o3 + 1] = under; P[o3 + 2] = ez + nz * 0.12;
        P[o3 + 3] = ex - nx * wetW * 0.32; P[o3 + 4] = ground; P[o3 + 5] = ez - nz * wetW * 0.32;
        P[o3 + 6] = ex - nx * wetW; P[o3 + 7] = ground; P[o3 + 8] = ez - nz * wetW;
        for (let c = 0; c < 3; c++) { C[c3 + c * 4] = wetRGB[0]; C[c3 + c * 4 + 1] = wetRGB[1]; C[c3 + c * 4 + 2] = wetRGB[2]; }
        C[c3 + 3] = dampA[i]; C[c3 + 7] = dampA[i] * 0.55; C[c3 + 11] = 0;
      }
      v += n * 3;
      // the foam: rows a..b, 3 across, soft on both sides, only where a slow noise along the shore rises past the threshold (short wisps), broken again by a finer one; drifts slowly along
      for (let i = a; i < b; i++) {
        const swash = 0.5 + 0.5 * Math.sin((t / SWASH_S) * 6.2832 + noise1(arc[i] * 0.16, salt) * 2.4 + arc[i] * 0.05);
        const wisp = smooth(th, th + 0.2, noise1(arc[i] * 0.7 + t * 0.03, salt + 7)) * smooth(brk0, brk1, noise1(arc[i] * 2.4 + t * 0.05, salt + 11));
        const pk = fades[i] * (0.2 + 0.6 * strength) * foamOn * wisp * (0.75 + 0.25 * swash), w = W * (0.55 + 0.45 * wisp) * (0.8 + 0.2 * swash) * tight[i];
        const ex = sx[i] + nxs[i] * wob[i], ez = sz[i] + nzs[i] * wob[i];
        const o3 = (v + (i - a) * 3) * 3, c3 = (v + (i - a) * 3) * 4, fy = y + 0.006, nx = nxs[i], nz = nzs[i];
        P[o3] = ex + nx * 0.02; P[o3 + 1] = fy; P[o3 + 2] = ez + nz * 0.02;
        P[o3 + 3] = ex + nx * (w * 0.35 + 0.04); P[o3 + 4] = fy; P[o3 + 5] = ez + nz * (w * 0.35 + 0.04);
        P[o3 + 6] = ex + nx * (w + 0.06); P[o3 + 7] = fy; P[o3 + 8] = ez + nz * (w + 0.06);
        for (let c = 0; c < 3; c++) { C[c3 + c * 4] = foamRGB[0]; C[c3 + c * 4 + 1] = foamRGB[1]; C[c3 + c * 4 + 2] = foamRGB[2]; }
        C[c3 + 3] = pk * 0.55; C[c3 + 7] = pk; C[c3 + 11] = 0;
      }
      v += n * 3;
    }
    live.touch();
  }
  frame(STILL_T);
  return {
    object, info,
    update(/** @type {number} */ t, /** @type {XZ | null | undefined} */ _cat) { if (!still) frame(t); },
    dispose() { object.removeFromParent(); bins.free(); },
  };
}
