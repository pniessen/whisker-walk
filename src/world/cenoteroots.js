// =============================================================================
// CENOTE PUEBLO, THE RIM'S FIG ROOTS (beauty pass "landmark and walls", second round, 2026-12-22). Lazy: only cenotelandmark.js imports it.
//   The first round's roots were thick bent tubes that hooked over the rim like walking canes. A strangler fig's roots are not like that: they come up out of the ground BEHIND the rim as a thick buttress, climb its back face, lie along the
//   stepped tops (following each block's own height, so none hovers), drop over the lip, and hang down the inner face, thinning as they go. Each curtain here does that, as one root that is thick at the ground and thin at the tip, with a thin
//   strand that forks off at the lip and hangs shorter, and some curtains end in the air above the ground (a root still on its way down). Thickness and colour differ from curtain to curtain.
//   WHY: strangler figs (Ficus) really grow over limestone sinkhole rims in the warm lowlands and let aerial roots hang to the water. Seeded only (hash01); no collider; part of the one landmark mesh.
// =============================================================================
import { hash01 } from './hashmath.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';

export const ROOTS = 6;
/** The curtains' angles, seeded: spread over the rim with a little jitter. */
export function rootAngles() {
  const a0 = P.RIM.from + 8, a1 = P.RIM.to - 8;
  return Array.from({ length: ROOTS }, (_, i) => Math.round((a0 + ((a1 - a0) * (i + 0.5)) / ROOTS + (hash01(i, 3, 41) - 0.5) * 7) * 10) / 10);
}

const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => {
  const c = (/** @type {number} */ s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};

/** A tapering tube along `pts` (radius `rs` at each), `sides` round, the ring turned along the way so it never twists; `hexes` is the colour of each section.
 * @param {{ quad: Function }} B @param {number[][]} pts @param {number[]} rs @param {number} sides @param {number[]} hexes */
export function tube(B, pts, rs, sides, hexes) {
  /** @type {number[] | null} */ let nPrev = null;
  const rings = pts.map((p, i) => {
    const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], t = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(t[0], t[1], t[2]) || 1;
    t[0] /= l; t[1] /= l; t[2] /= l;
    let n;
    if (!nPrev) { const ref = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; n = [ref[1] * t[2] - ref[2] * t[1], ref[2] * t[0] - ref[0] * t[2], ref[0] * t[1] - ref[1] * t[0]]; }
    else { const d = nPrev[0] * t[0] + nPrev[1] * t[1] + nPrev[2] * t[2]; n = [nPrev[0] - d * t[0], nPrev[1] - d * t[1], nPrev[2] - d * t[2]]; }
    const ln = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((v) => v / ln); nPrev = n;
    const b = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    return Array.from({ length: sides }, (_, s) => { const f = (s / sides) * Math.PI * 2, c = Math.cos(f) * rs[i], d = Math.sin(f) * rs[i]; return [p[0] + n[0] * c + b[0] * d, p[1] + n[1] * c + b[1] * d, p[2] + n[2] * c + b[2] * d]; });
  });
  for (let i = 0; i + 1 < pts.length; i++) for (let s = 0; s < sides; s++) {
    const a = rings[i][s], b = rings[i][(s + 1) % sides], c = rings[i + 1][(s + 1) % sides], d = rings[i + 1][s], m = [(a[0] + c[0]) / 2 - (pts[i][0] + pts[i + 1][0]) / 2, (a[1] + c[1]) / 2 - (pts[i][1] + pts[i + 1][1]) / 2, (a[2] + c[2]) / 2 - (pts[i][2] + pts[i + 1][2]) / 2];
    B.quad(a, b, c, d, m, hexes[Math.min(i, hexes.length - 1)]);
  }
}

/** A raised vein lying ON a surface: a ridge with its two sloping faces, apex pointing along `outs` (the way the surface faces) at each point, half as wide as `rs`... (the half width), four triangles to a section.
 * @param {{ quad: Function }} B @param {number[][]} pts @param {number[]} rs @param {number[][]} outs @param {number[]} hexes */
export function ridge(B, pts, rs, outs, hexes) {
  const rings = pts.map((p, i) => {
    const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], t = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(t[0], t[1], t[2]) || 1;
    t[0] /= l; t[1] /= l; t[2] /= l;
    const d = outs[i][0] * t[0] + outs[i][1] * t[1] + outs[i][2] * t[2];
    let u = [outs[i][0] - d * t[0], outs[i][1] - d * t[1], outs[i][2] - d * t[2]]; const lu = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map((v) => v / lu);
    const sd = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], r = rs[i];
    return [[p[0] + sd[0] * r, p[1] + sd[1] * r, p[2] + sd[2] * r], [p[0] + u[0] * r * 0.85, p[1] + u[1] * r * 0.85, p[2] + u[2] * r * 0.85], [p[0] - sd[0] * r, p[1] - sd[1] * r, p[2] - sd[2] * r], u, sd];
  });
  for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < 2; j++) {
    const a = rings[i], b = rings[i + 1], sg = j ? -1 : 1, nrm = [a[3][0] + sg * a[4][0], a[3][1] + sg * a[4][1], a[3][2] + sg * a[4][2]];
    B.quad(a[j], a[j + 1], b[j + 1], b[j], nrm, hexes[Math.min(i, hexes.length - 1)]);
  }
}

/** A smoother way through the same points: one more point between each pair (a Catmull-Rom curve), the radius between them the mean. @param {number[][]} pts @param {number[]} rs */
function smooth(pts, rs) {
  const outP = [pts[0]], outR = [rs[0]];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    outP.push([0, 1, 2].map((c) => (-p0[c] + 9 * p1[c] + 9 * p2[c] - p3[c]) / 16), p2); outR.push((rs[i] + rs[i + 1]) / 2, rs[i + 1]);
  }
  return { pts: outP, rs: outR };
}

/** The curtains of fig roots. @param {{ quad: Function }} B @param {boolean} all false (LOW): the part over the lip and down the face only, three-sided, no forks */
export function figRoots(B, all) {
  const cx = Q.CENOTE.x, cz = Q.CENOTE.z, blocks = P.rimBlocks();
  const hAt = (/** @type {number[]} */ p) => { let best = 2, bd = Infinity; for (const b of blocks) { const d = Math.hypot(b.x - p[0], b.z - p[2]); if (d < bd) { bd = d; best = b.h; } } return best; };
  rootAngles().forEach((deg, i) => {
    const a = (deg * Math.PI) / 180, k = 0.8 + 0.35 * hash01(i, 1, 71), wob = (/** @type {number} */ s) => (hash01(i, s, 72) - 0.5) * 0.5;
    const pol = (/** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ off) => [cx + Math.cos(a + off / r) * r, y, cz + Math.sin(a + off / r) * r];
    const onTop = (/** @type {number} */ r, /** @type {number} */ off, /** @type {number} */ lift) => { const p = pol(r, 0, off); p[1] = hAt(p) + lift; return p; };
    const h0 = hAt(pol(11.1, 0, 0)), stop = hash01(i, 9, 73) < 0.17 ? 0.9 + hash01(i, 10, 73) * 0.9 : 0.06; // some end in the air, still growing down
    const dark = mix(0x3f3022, 0x4f3d2b, hash01(i, 2, 74)), mid = mix(0x4a3a2a, 0x594532, hash01(i, 3, 74)), pale = mix(0x5c4a35, 0x6e5a40, hash01(i, 4, 74));
    const up = [0, 1, 0], inn = [-Math.cos(a), 0, -Math.sin(a)], outr = [-inn[0], 0, -inn[2]], dg = (/** @type {number[]} */ v) => { const l = Math.hypot(v[0] + up[0], v[1] + up[1], v[2] + up[2]); return [(v[0] + up[0]) / l, (v[1] + up[1]) / l, (v[2] + up[2]) / l]; }, dgi = dg(inn), dgo = dg(outr);
    const tr = (/** @type {number} */ r, /** @type {number} */ s) => onTop(r, wob(s), 0.0), h2 = hAt(pol(13.7, 0, 0)), h1 = hAt(pol(12.4, 0, 0));
    const lip = pol(10.46, h0, wob(5)), w = 0.03 + 0.06 * hash01(i, 13, 73), m1 = h0 * 0.6 + 0.2;
    const hang = [pol(10.4, h0 - 0.05, wob(5)), pol(10.12, h0 - 0.5, w), pol(9.97, m1, -w), pol(9.99, stop, w * 0.5)];
    if (all) {
      const pts = [pol(15.4, -0.08, wob(1) * 1.4), pol(14.4, h2 * 0.5, wob(1)), pol(14.38, h2, wob(2)), tr(13.7, 3), pol(13.06, h2, wob(3)), pol(13.06, h1, wob(4)), tr(12.4, 5), pol(11.76, h1, wob(6)), pol(11.76, h0, wob(7)), tr(11.1, 8), lip];
      const rr = [0.26, 0.2, 0.16, 0.14, 0.13, 0.13, 0.12, 0.12, 0.12, 0.11, 0.11].map((v) => v * k);
      ridge(B, pts, rr, [outr, outr, dgo, up, dgi, dgi, up, dgi, dgi, up, dgi], [dark, dark, mid, mid, mid, mid, mid, mid, mid, mid]);
      const sm = smooth(hang, [0.19 * k, 0.16 * k, 0.11 * k, 0.05]);
      tube(B, sm.pts, sm.rs, 4, [mid, mid, pale, pale, pale, pale]);
      const sx = (hash01(i, 11, 73) < 0.5 ? -1 : 1) * 0.22, fy = 0.4 + 0.8 * hash01(i, 12, 73); // the strand that forks off at the lip and hangs shorter
      tube(B, [onTop(10.44, sx * 0.5, -0.05), pol(10.12, h0 - 0.4, sx), pol(9.96, (h0 - 0.4 + fy) / 2, sx * 0.7), pol(9.98, fy, sx * 1.1)], [0.08 * k, 0.065 * k, 0.045, 0.02], 3, [mid, pale, pale]);
      if (i % 3 !== 2) { const ox = (hash01(i, 16, 73) < 0.5 ? -1 : 1) * (0.55 + 0.35 * hash01(i, 17, 73)), ey = 0.3 + 1.1 * hash01(i, 18, 73); tube(B, [onTop(10.44, ox, -0.05), pol(10.14, h0 - 0.45, ox * 1.05), pol(9.97, (h0 + ey) / 2, ox * 0.95), pol(9.99, ey, ox)], [0.07 * k, 0.055 * k, 0.04, 0.015], 3, [mid, pale, pale]); } // a second, thinner strand beside it
    } else tube(B, hang, [0.1 * k, 0.09 * k, 0.06 * k, 0.02], 3, [mid, pale, pale]);
  });
}
