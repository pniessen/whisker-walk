// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 25 (2026-12-22), the landmark's walls and roof. Lives in the lazy story stage (called from junglestagestory.js's drawBeauty); nothing here is in the start-up chunk.
// Until now the lodge's four walls were one plain box each (two of them, the ends and the back, with a single window in a big empty face). This gives the whole face what a lapped timber house has:
//   (a) LAP SIDING on all four walls, ten courses a face: each board is a long tilted slab, thicker at its lower edge, shaded from a dark lower lip to a light top, in boards of uneven length and tone,
//       the lowest courses splashed and greened, a damp rain streak below every window; boards stop short of every door and window (nothing floats over an opening);
//   (b) a deep frame round the double door (jambs, a lintel with its cap, four raised panels, two iron pulls), a lintel and a cross of window bars on every lit window, slats on every shutter,
//       and two new shuttered windows in the back wall;
//   (c) a ragged FRINGE of reed ends along the front and back eaves, and a rolled thatch RIDGE CAP with its lashings.
// Soft, static, solid pieces in the merged buckets: no collider, no light, no word, no random number, no clock. Nothing moves, so reduced motion is the same still frame.
// =============================================================================
import * as THREE from 'three';
import * as P from './jungleplan.js';
import { COL } from './jungleparts.js';

const WALL = 0xc29a68; // the plain wall's colour (jungleparts.js): the boards' middle tone, so the face is as bright as before
/** A small deterministic hash 0..1 of two integers (no random number). */
const h01 = (/** @type {number} */ a, /** @type {number} */ b) => { let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const COURSES = 10;

/** Lays down triangles with a colour at each corner, turning each to face `dir` (the way the piece looks out). */
function Soup() {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const c = new THREE.Color();
  return {
    tri(/** @type {number[][]} */ [a, b, d], /** @type {THREE.Color[]} */ [ca, cb, cd], /** @type {number[]} */ dir) {
      const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2]; const vx = d[0] - a[0]; const vy = d[1] - a[1]; const vz = d[2] - a[2];
      const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
      const flip = nx * dir[0] + ny * dir[1] + nz * dir[2] < 0;
      const o = flip ? [a, d, b] : [a, b, d]; const oc = flip ? [ca, cd, cb] : [ca, cb, cd];
      for (let i = 0; i < 3; i++) { pos.push(o[i][0], o[i][1], o[i][2]); col.push(oc[i].r, oc[i].g, oc[i].b); }
    },
    quad(/** @type {number[][]} */ [a, b, d, e], /** @type {THREE.Color[]} */ [ca, cb, cd, ce], /** @type {number[]} */ dir) { this.tri([a, b, d], [ca, cb, cd], dir); this.tri([a, d, e], [ca, cd, ce], dir); },
    color(/** @type {number} */ hex, /** @type {number} */ k = 1) { c.setHex(hex); return new THREE.Color(c.r * k, c.g * k, c.b * k); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.computeVertexNormals();
      return g;
    },
    get count() { return pos.length / 9; },
  };
}

/** One face of the house: where its plane is, which way it looks, how it runs, and what is cut out of it. u is the distance along the face; y the height. */
/** @returns {{ n: number[], t: number[], at: number[], u0: number, u1: number, cut: { u0: number, u1: number, y0: number, y1: number, stain?: number }[] }[]} */
function faces() {
  const W = P.LODGE_WALL; const cx = (W.x0 + W.x1) / 2; const d = P.LODGE.deck;
  const ch = (W.top - W.base) / COURSES; // the openings are cut in whole courses: 3 to 6 (the windows, shutters and lintel) and 0 to 7 (the door and its lintel)
  const win = (/** @type {number} */ u, /** @type {number} */ hw = 1.06) => ({ u0: u - hw, u1: u + hw, y0: W.base + 3 * ch + 0.01, y1: W.base + 7 * ch - 0.01, stain: u });
  return [
    // front (under the veranda): the double door and a window each side
    { n: [0, 1], t: [1, 0], at: [0, W.z1], u0: W.x0 + 0.1, u1: W.x1 - 0.1, cut: [{ u0: cx - 1.14, u1: cx + 1.14, y0: 0, y1: W.base + 8 * ch - 0.01, stain: undefined }, win(cx - 3.5), win(cx + 3.5)] },
    // the back
    { n: [0, -1], t: [1, 0], at: [0, W.z0], u0: W.x0 + 0.1, u1: W.x1 - 0.1, cut: [win(cx - 3, 0.97), win(cx + 3, 0.97)] },
    // the two ends (one lit window each, at z 11.8)
    { n: [1, 0], t: [0, 1], at: [W.x1, 0], u0: W.z0 + 0.1, u1: W.z1 - 0.1, cut: [win(11.8)] },
    { n: [-1, 0], t: [0, 1], at: [W.x0, 0], u0: W.z0 + 0.1, u1: W.z1 - 0.1, cut: [win(11.8)] },
  ];
}

/** @typedef {ReturnType<typeof faces>[number]} Face */

/** The lap siding: tilted boards, ten courses a face. Returns the geometry. Pure (the same every time). */
export function sidingGeometry() {
  const W = P.LODGE_WALL; const S = Soup(); const ch = (W.top - W.base) / COURSES;
  faces().forEach((f, fi) => {
    for (let k = 0; k < COURSES; k++) {
      const y0 = W.base + k * ch; const y1 = y0 + ch;
      // the openings this course runs into, nearest first; a streak below a window darkens its boards
      const cuts = f.cut.filter((c) => c.y0 < y1 && c.y1 > y0).map((c) => [c.u0, c.u1]).sort((a, b) => a[0] - b[0]);
      let u = f.u0;
      const runs = /** @type {number[][]} */ ([]);
      for (const [a, b] of cuts) { if (a > u) runs.push([u, a]); u = Math.max(u, b); }
      if (u < f.u1) runs.push([u, f.u1]);
      // a damp streak runs down from each lit window's sill: boards break at its edges for the courses below the sill
      const streaks = f.cut.filter((c) => c.stain !== undefined && c.y0 >= y1 - 0.01 && c.y0 - y0 < 4 * ch).map((c) => /** @type {number} */ (c.stain));
      const edges = streaks.flatMap((m) => [m - 0.3, m + 0.3]).sort((a, b) => a - b);
      for (const [ra, rb] of runs) {
        // boards of uneven length: 2.2 to 4.2 m, never a sliver
        let s = ra; let j = 0;
        while (rb - s > 0.05) {
          let e = s + 2.2 + h01(fi * 97 + k, j + 3) * 2.0; if (rb - e < 1.0) e = rb;
          e = Math.min(e, rb);
          const brk = edges.find((x) => x > s + 0.05 && x < e - 0.05); if (brk !== undefined) e = brk;
          addBoard(S, f, y0, ch, s, e, k, fi * 31 + j);
          s = e; j++;
        }
      }
    }
  });
  return S.geometry();

  function addBoard(/** @type {ReturnType<typeof Soup>} */ S, /** @type {Face} */ f, /** @type {number} */ y0, /** @type {number} */ h, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k, /** @type {number} */ seed) {
    const [nx, nz] = f.n; const [tx, tz] = f.t; const [ox, oz] = f.at;
    const pt = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ out) => [ox + tx * u + nx * out, y, oz + tz * u + nz * out];
    const mid = (a + b) / 2;
    // a streak below a window: boards under any lit window's sill, within 0.35 m of its middle, are damper
    const wet = f.cut.some((/** @type {{ stain?: number, y0: number }} */ c) => c.stain !== undefined && c.y0 >= y0 + h - 0.01 && Math.abs(mid - c.stain) < 0.31 && c.y0 - y0 < 4 * h);
    let tone = 0.98 + h01(seed, k) * 0.16; // uneven boards
    let hex = WALL;
    if (k === 0) { hex = 0x9a8650; tone *= 0.95; } else if (k === 1 && h01(seed, 9) < 0.6) { hex = 0xb09a5c; } else if (k === COURSES - 1) tone *= 0.94; // splashed and greened at the foot; shaded under the eave
    if (wet) tone *= 0.8;
    const lo = S.color(hex, tone * 0.84); const hi = S.color(hex, tone * 1.18); const under = S.color(hex, tone * 0.45);
    const bulge = 0.052; const flat = 0.008;
    const A = pt(a, y0, bulge); const B = pt(b, y0, bulge); const C = pt(b, y0 + h, flat); const D = pt(a, y0 + h, flat);
    S.quad([A, B, C, D], [lo, lo, hi, hi], [nx, 0.15, nz]); // the face, dark at its lower lip
    S.quad([pt(a, y0, 0), pt(b, y0, 0), B, A], [under, under, under, under], [0, -1, 0]); // the shadowed underside
  }
}

const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) => {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z);
  const c = new THREE.Color(hex); const n = g.attributes.position.count; const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
};
const TRIM = 0xc9b184; // faded paint on the frames
const IRON = 0x3a3a38;

/** Boxes in the wall's plane: (face's tangent position u, height y, how far out `o`), size along the face, tall and deep. */
function onFace(/** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ o, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ dep, /** @type {number} */ hex) {
  const [nx, nz] = f.n; const [tx, tz] = f.t;
  const x = f.at[0] + tx * u + nx * o; const z = f.at[1] + tz * u + nz * o;
  return box(Math.abs(tx) * w + Math.abs(nx) * dep, h, Math.abs(tz) * w + Math.abs(nz) * dep, x, y, z, hex);
}

/** The frames: the door's, a lintel and a cross of bars on every lit window, slats on every shutter, and the new back windows (with their own glow, shutters and sill). Returns [paintGeos, glowGeos]. */
export function frameGeometries() {
  const W = P.LODGE_WALL; const d = P.LODGE.deck; const cx = (W.x0 + W.x1) / 2; const F = faces();
  const slats = Soup(); const slat = (/** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ o, /** @type {number} */ w) => { const [nx, nz] = f.n; const [tx, tz] = f.t; const p = (/** @type {number} */ du, /** @type {number} */ yy) => [f.at[0] + tx * (u + du) + nx * o, yy, f.at[1] + tz * (u + du) + nz * o]; const c = slats.color(0x2a4a34); slats.quad([p(-w / 2, y - 0.0175), p(w / 2, y - 0.0175), p(w / 2, y + 0.0175), p(-w / 2, y + 0.0175)], [c, c, c, c], [nx, 0, nz]); };
  const out = /** @type {THREE.BufferGeometry[]} */ ([]); const glow = /** @type {THREE.BufferGeometry[]} */ ([]);
  const [front, back, east, west] = F;
  // the double door: jambs, a lintel with a cap, four raised panels, two iron pulls
  for (const s of [-1, 1]) out.push(onFace(front, cx + s * 1.04, d + 1.2, 0.08, 0.13, 2.28, 0.16, TRIM));
  out.push(onFace(front, cx, d + 2.36, 0.09, 2.45, 0.15, 0.18, TRIM), onFace(front, cx, d + 2.47, 0.1, 2.6, 0.07, 0.22, COL.woodDark));
  for (const s of [-1, 1]) for (const [py, ph] of [[1.6, 0.8], [0.62, 0.72]]) out.push(onFace(front, cx + s * 0.5, d + py, 0.115, 0.62, ph, 0.04, 0x7f5c3a));
  for (const s of [-1, 1]) out.push(onFace(front, cx + s * 0.14, d + 1.1, 0.14, 0.04, 0.22, 0.05, IRON));
  // lit windows: front pair and the ends (the shutters and sills are junglehouse.js's); a lintel and a cross of bars each
  // [face, middle, bars' depth, slats' depth, window width, shutter centre from the middle, shutter width]
  const lit = /** @type {[Face, number, number, number, number, number, number][]} */ ([[front, cx - 3.5, 0.085, 0.091, 1.3, 0.82, 0.42], [front, cx + 3.5, 0.085, 0.091, 1.3, 0.82, 0.42], [east, 11.8, 0.065, 0.081, 1.2, 0.78, 0.4], [west, 11.8, 0.065, 0.081, 1.2, 0.78, 0.4]]);
  for (const [f, u, o, so, w, sc, sw] of lit) {
    out.push(onFace(f, u, d + 2.04, 0.07, w + 0.2, 0.12, 0.14, TRIM));
    out.push(onFace(f, u, d + 1.5, o, 0.04, 0.9, 0.03, TRIM), onFace(f, u, d + 1.5, o, w, 0.04, 0.03, TRIM));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) slat(f, u + s * sc, d + 1.1 + i * 0.22, so + 0.006, sw - 0.02); // slats across each shutter, a dark line each
  }
  // the back wall's two new windows: a lit pane, a sill, a lintel, two shuttered leaves with slats, and a cross of bars
  for (const u of [cx - 3, cx + 3]) {
    glow.push(onFace(back, u, d + 1.55, 0.03, 1.0, 0.8, 0.06, 0xffd890));
    out.push(onFace(back, u, d + 1.04, 0.1, 1.5, 0.07, 0.22, COL.wood), onFace(back, u, d + 2.04, 0.08, 2.0, 0.12, 0.14, TRIM));
    out.push(onFace(back, u, d + 1.55, 0.065, 0.04, 0.8, 0.03, TRIM), onFace(back, u, d + 1.55, 0.065, 1.0, 0.04, 0.03, TRIM));
    for (const s of [-1, 1]) {
      out.push(onFace(back, u + s * 0.72, d + 1.5, 0.07, 0.42, 0.95, 0.05, 0x4f7a5a));
      for (let i = 0; i < 4; i++) slat(back, u + s * 0.72, d + 1.15 + i * 0.22, 0.097, 0.4);
    }
  }
  out.push(slats.geometry());
  return [out, glow];
}

/** The roof's ragged reed ends along the front and back eaves, and the ridge cap with its lashings. Returns { fringe, ridge } geometries. */
export function roofGeometries() {
  const R = P.LODGE_ROOF; const S = Soup(); const wd = R.x1 - R.x0; const cz = (R.z0 + R.z1) / 2;
  const n = Math.floor(wd / 0.2);
  for (const side of [1, -1]) {
    const z = side > 0 ? R.z1 + 0.07 : R.z0 - 0.07;
    for (let i = 0; i < n; i++) {
      const x = R.x0 + 0.1 + (i + 0.5) * (wd - 0.2) / n; const len = 0.1 + h01(i, side + 5) * 0.24; const w = 0.24 + h01(i, 11) * 0.07;
      const tone = 0.8 + h01(i, side + 20) * 0.35; const hex = h01(i, 3) < 0.5 ? COL.thatch : COL.thatchDark;
      const top = S.color(hex, tone * 0.9); const tip = S.color(hex, tone * 0.65);
      const lean = (h01(i, 7) - 0.5) * 0.12;
      S.tri([[x - w / 2, R.base + 0.1, z], [x + w / 2, R.base + 0.1, z], [x + lean, R.base + 0.1 - len, z + 0.01]], [top, top, tip], [0, 0, side]);
      S.tri([[x - w / 2, R.base + 0.1, z], [x + w / 2, R.base + 0.1, z], [x + lean, R.base + 0.1 - len, z + 0.01]], [top, top, tip], [0, 0, -side]);
    }
  }
  const fringe = S.geometry();
  // the ridge cap: a rolled bundle laid along the ridge, lashed every 1.4 m
  const y = R.base + R.rise + 0.03; const cap = new THREE.CylinderGeometry(0.27, 0.3, wd + 0.2, 6, 1).rotateZ(Math.PI / 2).toNonIndexed();
  cap.translate((R.x0 + R.x1) / 2, y, cz);
  const parts = [colourAll(cap, 0xd2c07a)];
  for (let x = R.x0 + 0.7; x < R.x1 - 0.5; x += 1.4) parts.push(colourAll(new THREE.CylinderGeometry(0.31, 0.31, 0.07, 6, 1, true).rotateZ(Math.PI / 2).translate(x, y, cz).toNonIndexed(), 0x6a4a2e));
  return { fringe, ridge: parts };
}
function colourAll(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) {
  const c = new THREE.Color(hex); const n = g.attributes.position.count; const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}

/** Every piece pass 25 draws, as { key, geo } (pure; the tests read where they stand and what they cost). */
export function lodgeWallParts() {
  const [paintFrames, glow] = frameGeometries(); const { fringe, ridge } = roofGeometries();
  return [
    { key: 'paint', geo: sidingGeometry() },
    ...paintFrames.map((geo) => ({ key: 'paint', geo })),
    ...glow.map((geo) => ({ key: 'glow', geo })),
    { key: 'paint', geo: fringe },
    ...ridge.map((geo) => ({ key: 'paint', geo })),
  ];
}

export function drawLodgeWalls(/** @type {{ put: Function }} */ kit, /** @type {{ paint: THREE.Material, glow: THREE.Material }} */ M) {
  for (const { key, geo } of lodgeWallParts()) kit.put(key, key === 'glow' ? M.glow : M.paint, geo, { noCast: true });
}
