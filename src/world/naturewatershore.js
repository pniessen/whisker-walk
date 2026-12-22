// SHARED NATURE KIT, water: makeShoreline. Dresses the edge of any water outline (a world's `waters` records stay the one source of where water is): a wet, darker band on the bank and a soft,
// BROKEN foam edge that breathes in and out with a slow swash. One transparent mesh (vertex colours with alpha, no texture, no Points), a narrow ribbon only: it is never a big see-through layer.
// The outline comes from shorePieces(waters) (src/world/water.js: the real shore, clipped where two waters overlap), joined into runs and sampled evenly. Docs: docs/nature-kit/water.md.
import { shorePieces, waterClearance } from './water.js';
import { tierOf, nothing, bin, paintMaterial, liveMesh, noise1, smooth, streamOf, gridIndex, clamp01, rgbOf } from './naturewatercore.js';
/** @import { KitBase, Built, XZ } from './naturewatercore.js' */

const SWASH_S = 5.5; // seconds for one breath of foam in and out
const STILL_T = 1.9; // the still frame's moment: foam near its fullest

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

/**
 * makeShoreline({ waters, ids?, y, ground, seed, tier, reducedMotion, foam, wet, width, wetWidth, strength })
 * `waters` the area's footprint records; `ids` limit it to some of them; `y` the water surface's height (foam rides just above it); `ground` the bank's height (the wet band lies on it).
 * Triangles: about 12 per half metre of shore at HIGH (capped at 8400), half at LOW; LITE nothing. One draw call.
 * @param {KitBase & { waters: readonly unknown[], ids?: string[], y?: number, ground?: number, foam?: number, wet?: number, width?: number, wetWidth?: number, strength?: number }} o
 * @returns {Built & { info: { samples: number, length: number } }}
 */
export function makeShoreline(o) {
  const tier = tierOf(o);
  const info = { samples: 0, length: 0 };
  if (tier === 'lite') return Object.assign(nothing('naturewater:shoreline'), { info });
  const y = o.y ?? 0.03, ground = o.ground ?? 0.012, W = o.width ?? 0.8, WW = o.wetWidth ?? 0.42, strength = o.strength ?? 0.7;
  const foamRGB = rgbOf(o.foam ?? 0xf1f6f3), wetRGB = rgbOf(o.wet ?? 0x2b2a24);
  const still = !!o.reducedMotion, rnd = streamOf(o.seed, 1);
  const salt = rnd() * 50, wobSalt = rnd() * 50;
  const pieces = shorePieces(o.waters).filter((p) => !o.ids || (p.id !== undefined && o.ids.includes(p.id)));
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

  // one vertex grid per line: wet band (2 across) then foam (4 across), joined into one index
  const vcount = N * 6;
  /** @type {number[]} */ const idx = [];
  let base = 0;
  for (const pts of lines) {
    const n = pts.length;
    for (const [across, off] of [[2, 0], [4, 2 * n]]) for (const k of gridIndex(across, n)) idx.push(base + off + k);
    base += 6 * n;
  }
  const bins = bin();
  const mat = bins.mat(paintMaterial({ transparent: true, unlit: true }));
  const live = liveMesh(vcount, new Uint32Array(idx), mat, true, 'naturewater:shoreline');
  const object = live.mesh;
  bins.geo(live.geometry);
  // per-sample constants
  const sx = new Float32Array(N), sz = new Float32Array(N), nxs = new Float32Array(N), nzs = new Float32Array(N), arc = new Float32Array(N), wob = new Float32Array(N), tight = new Float32Array(N);
  const lineStart = new Int32Array(lines.length + 1);
  let k = 0;
  lines.forEach((pts, li) => {
    lineStart[li] = k;
    for (const p of pts) { sx[k] = p.x; sz[k] = p.z; nxs[k] = p.nx; nzs[k] = p.nz; arc[k] = p.s + li * 31; wob[k] = noise1(p.s * 0.7 + li * 13, wobSalt) * 0.07; tight[k] = p.k; k++; }
  });
  lineStart[lines.length] = k;
  const P = live.positions, C = live.colors;

  function frame(/** @type {number} */ t) {
    let v = 0;
    for (let li = 0; li < lines.length; li++) {
      const a = lineStart[li], b = lineStart[li + 1], n = b - a;
      // the wet band: rows a..b, 2 across
      for (let i = a; i < b; i++) {
        const swash = 0.5 + 0.5 * Math.sin((t / SWASH_S) * 6.2832 + noise1(arc[i] * 0.16, salt) * 2.4 + arc[i] * 0.05);
        const wetW = WW * (0.82 + 0.3 * swash) * (0.8 + 0.25 * noise1(arc[i] * 0.4, salt + 3)) * tight[i];
        const ex = sx[i] + nxs[i] * wob[i], ez = sz[i] + nzs[i] * wob[i];
        const o2 = (v + (i - a) * 2) * 3, c2 = (v + (i - a) * 2) * 4;
        P[o2] = ex; P[o2 + 1] = ground; P[o2 + 2] = ez;
        P[o2 + 3] = ex - nxs[i] * wetW; P[o2 + 4] = ground; P[o2 + 5] = ez - nzs[i] * wetW;
        C[c2] = wetRGB[0]; C[c2 + 1] = wetRGB[1]; C[c2 + 2] = wetRGB[2]; C[c2 + 3] = 0.5 * strength;
        C[c2 + 4] = wetRGB[0]; C[c2 + 5] = wetRGB[1]; C[c2 + 6] = wetRGB[2]; C[c2 + 7] = 0;
      }
      v += n * 2;
      // the foam: rows a..b, 4 across: a clear rim just inside the bank, a bright crest at the waterline, the lace behind it, and its soft outer edge. Broken: a slow noise along the shore says where it is, and it is carried along by the swash
      for (let i = a; i < b; i++) {
        const swash = 0.5 + 0.5 * Math.sin((t / SWASH_S) * 6.2832 + noise1(arc[i] * 0.16, salt) * 2.4 + arc[i] * 0.05);
        const lace = smooth(-0.12, 0.28, noise1(arc[i] * 0.95 + salt + t * 0.04, salt + 7)); // 0 in a gap, 1 in a patch
        const fine = clamp01(0.5 + 0.7 * noise1(arc[i] * 3.1, salt + 11) * noise1(arc[i] * 1.3 + 9, salt + 5) + 0.35);
        const w = W * (0.35 + 0.65 * swash) * (0.55 + 0.6 * lace) * tight[i];
        const a0 = strength * lace * (0.55 + 0.45 * swash) * fine, crest = strength * smooth(-0.3, 0.2, noise1(arc[i] * 0.6 + salt + 4 + t * 0.03, salt + 13)) * (0.7 + 0.3 * swash); // the crest is the thin bright line: longer-lived than the lace
        const ex = sx[i] + nxs[i] * wob[i], ez = sz[i] + nzs[i] * wob[i];
        const o4 = (v + (i - a) * 4) * 3, c4 = (v + (i - a) * 4) * 4, fy = y + 0.006, nx = nxs[i], nz = nzs[i];
        P[o4] = ex - nx * 0.05; P[o4 + 1] = fy; P[o4 + 2] = ez - nz * 0.05;
        P[o4 + 3] = ex + nx * 0.04; P[o4 + 4] = fy; P[o4 + 5] = ez + nz * 0.04;
        P[o4 + 6] = ex + nx * (w * 0.34 + 0.06); P[o4 + 7] = fy; P[o4 + 8] = ez + nz * (w * 0.34 + 0.06);
        P[o4 + 9] = ex + nx * (w + 0.1); P[o4 + 10] = fy; P[o4 + 11] = ez + nz * (w + 0.1);
        for (let c = 0; c < 4; c++) { C[c4 + c * 4] = foamRGB[0]; C[c4 + c * 4 + 1] = foamRGB[1]; C[c4 + c * 4 + 2] = foamRGB[2]; }
        C[c4 + 3] = 0; C[c4 + 7] = Math.max(crest * 0.9, a0); C[c4 + 11] = a0 * 0.75; C[c4 + 15] = 0;
      }
      v += n * 4;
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
