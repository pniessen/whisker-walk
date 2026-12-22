// =============================================================================
// THE NIGHT MARKET'S ROCK AND BARK (beauty pass, texture of what stands there). The big plain walls of the tenement blocks, the temple step and the stalls' wood get worn: a course of chipped, mossy plinth stones along the
// foot of every lane wall, rising damp above it, soot under the eaves, rain streaks from the window sills, patches where the plaster has fallen and the brick shows, timber window frames with sills; on the temple step flagstone
// joints, cracks, moss in the cracks, worn treads with chipped nosings and a back wall that matches; on the stalls plank seams, knots and worn counter edges. All thin, flat or slab-like pieces laid on faces that already
// stand (nothing solid is added: no collider, no light), in ONE merged mesh of vertex-coloured triangles (one draw call, about 2,400 triangles). Only where a lane (or the temple step) looks at the wall, never on a path.
// The seeded stream is the only chance; no clock, so reduced motion is the same still frame. `rockBarkTier` hides it for LITE and draws the first half of it for LOW (the pieces are ordered by a seeded rank).
// =============================================================================
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './nightmarketplan.js';

/** The triangle ceiling for the whole mesh (a test holds it). */
export const ROCKBARK_MAX_TRIS = 2500;
const WALL = [0x54464e, 0x4a4256, 0x56463e, 0x424c56]; // the blocks' wall colours (nightmarketstageb.js), so the wear blends into the wall it sits on
const STONE = [0x6e666a, 0x5e5860, 0x7a706c, 0x625e5a, 0x74706c];
const BRICK = [0x66463e, 0x5c423c, 0x70503f];
const MOSS = [0x44603a, 0x56743e, 0x3a5232];
const TIMBER = 0x2c2018;
const WOOD = 0x5a3e2c;

export const col = (/** @type {number} */ hex, /** @type {number} */ k = 1, /** @type {number} */ jit = 0) => {
  const c = new THREE.Color(hex);
  if (jit) c.offsetHSL(jit * 0.012, 0, jit * 0.05);
  return c.multiplyScalar(k);
};
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, t);
const R2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** @typedef {{ kind: string, rank: number, x: number, y: number, z: number, pos: number[], rgb: number[], nor: number[] }} Piece */
/** @typedef {{ sx: number, sz: number, nx: number, nz: number, tx: number, tz: number, y0: number }} Frame */

export const frame = (/** @type {number} */ sx, /** @type {number} */ sz, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {number} */ y0) => /** @type {Frame} */ ({ sx, sz, nx, nz, tx: nz, tz: -nx, y0 });
export const pt = (/** @type {Frame} */ f, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ off) => [f.sx + f.tx * u + f.nx * off, f.y0 + v, f.sz + f.tz * u + f.nz * off];

/** Collects pieces: each piece is a few triangles with its own centre, kind and rank. */
function createOut(/** @type {() => number} */ rnd) {
  /** @type {Piece[]} */
  const pieces = [];
  /** @type {Piece | null} */
  let cur = null;
  /** @type {(a: number[], b: number[], c: number[], n: number[], ca: THREE.Color, cb?: THREE.Color, cc?: THREE.Color) => void} */
  const tri = (a, b, c, n, ca, cb = ca, cc = ca) => {
    if (!cur) return;
    cur.pos.push(...a, ...b, ...c); cur.nor.push(...n, ...n, ...n);
    cur.rgb.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  };
  /** Starts a piece whose centre is `c`. */
  const begin = (/** @type {string} */ kind, /** @type {number[]} */ c) => { cur = { kind, rank: rnd(), x: R2(c[0]), y: R2(c[1]), z: R2(c[2]), pos: [], rgb: [], nor: [] }; pieces.push(cur); };
  const wn = (/** @type {Frame} */ f) => [f.nx, 0, f.nz];
  return {
    pieces,
    /** A flat quad on a wall, (u0, v0) to (u1, v1), optionally graded from `cb` (bottom) to `ct` (top). */
    quad(/** @type {string} */ kind, /** @type {Frame} */ f, /** @type {number} */ u0, /** @type {number} */ v0, /** @type {number} */ u1, /** @type {number} */ v1, /** @type {number} */ off, /** @type {THREE.Color} */ cb, ct = cb, cbr = cb, ctr = ct) {
      begin(kind, pt(f, (u0 + u1) / 2, (v0 + v1) / 2, off));
      const a = pt(f, u0, v0, off), b = pt(f, u1, v0, off), c = pt(f, u1, v1, off), d = pt(f, u0, v1, off), n = wn(f);
      tri(a, b, c, n, cb, cbr, ctr); tri(a, c, d, n, cb, ctr, ct);
    },
    /** A slab: a front face standing `depth` off the wall and the ledge on top of it. */
    slab(/** @type {string} */ kind, /** @type {Frame} */ f, /** @type {number} */ u0, /** @type {number} */ v0, /** @type {number} */ u1, /** @type {number} */ v1, /** @type {number} */ depth, /** @type {THREE.Color} */ c, /** @type {THREE.Color} */ top) {
      begin(kind, pt(f, (u0 + u1) / 2, (v0 + v1) / 2, depth / 2));
      const a = pt(f, u0, v0, depth), b = pt(f, u1, v0, depth), cc = pt(f, u1, v1, depth), d = pt(f, u0, v1, depth), n = wn(f);
      tri(a, b, cc, n, c); tri(a, cc, d, n, c);
      const A = pt(f, u0, v1, 0), B = pt(f, u1, v1, 0), C = pt(f, u1, v1, depth), D = pt(f, u0, v1, depth), up = [0, 1, 0];
      tri(A, C, B, up, top); tri(A, D, C, up, top);
    },
    /** A ragged patch (a fan of `nv` points) on a wall. */
    poly(/** @type {string} */ kind, /** @type {Frame} */ f, /** @type {number} */ cu, /** @type {number} */ cv, /** @type {number} */ ru, /** @type {number} */ rv, /** @type {number} */ off, /** @type {THREE.Color} */ c, nv = 6, /** @type {THREE.Color | null} */ edge = null) {
      begin(kind, pt(f, cu, cv, off));
      const ring = [], n = wn(f), k = rnd() * Math.PI;
      for (let i = 0; i < nv; i++) { const a = k + (i / nv) * Math.PI * 2, j = 0.6 + rnd() * 0.5; ring.push(pt(f, cu + Math.cos(a) * ru * j, cv + Math.sin(a) * rv * j, off)); }
      const mid = pt(f, cu, cv, off);
      for (let i = 0; i < nv; i++) tri(mid, ring[i], ring[(i + 1) % nv], n, c, edge ?? c, edge ?? c);
    },
    /** One triangle on a wall: points (u, v) in counter-clockwise order. */
    tri(/** @type {string} */ kind, /** @type {Frame} */ f, /** @type {number[][]} */ p, /** @type {number} */ off, /** @type {THREE.Color} */ c, /** @type {THREE.Color} */ c2 = c) {
      begin(kind, pt(f, (p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3, off));
      tri(pt(f, p[0][0], p[0][1], off), pt(f, p[1][0], p[1][1], off), pt(f, p[2][0], p[2][1], off), wn(f), c, c, c2);
    },
    /** A flat quad lying on a floor (x0, z0)-(x1, z1) at height y. */
    floor(/** @type {string} */ kind, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y, /** @type {THREE.Color} */ c, /** @type {THREE.Color} */ c2 = c) {
      begin(kind, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
      const up = [0, 1, 0];
      tri([x0, y, z0], [x0, y, z1], [x1, y, z1], up, c, c, c2); tri([x0, y, z0], [x1, y, z1], [x1, y, z0], up, c, c2, c2);
    },
    /** A thin line lying on a floor, from (x0, z0) to (x1, z1), `w` wide. */
    floorLine(/** @type {string} */ kind, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y, /** @type {number} */ w, /** @type {THREE.Color} */ c) {
      begin(kind, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
      const len = Math.hypot(x1 - x0, z1 - z0) || 1, px = (-(z1 - z0) / len) * (w / 2), pz = ((x1 - x0) / len) * (w / 2), up = [0, 1, 0];
      const p0 = [x0 + px, y, z0 + pz], p1 = [x0 - px, y, z0 - pz], p2 = [x1 - px, y, z1 - pz], p3 = [x1 + px, y, z1 + pz];
      tri(p0, p2, p1, up, c); tri(p0, p3, p2, up, c);
    },
    /** A ragged patch lying on a floor. */
    floorPoly(/** @type {string} */ kind, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ y, /** @type {THREE.Color} */ c, nv = 6) {
      begin(kind, [cx, y, cz]);
      const ring = [], k = rnd() * Math.PI, up = [0, 1, 0];
      for (let i = 0; i < nv; i++) { const a = k + (i / nv) * Math.PI * 2, j = 0.6 + rnd() * 0.5; ring.push([cx + Math.cos(a) * rx * j, y, cz + Math.sin(a) * rz * j]); }
      for (let i = 0; i < nv; i++) tri([cx, y, cz], ring[(i + 1) % nv], ring[i], up, c);
    },
  };
}

const inBlock = (/** @type {number} */ x, /** @type {number} */ z) => P.BLOCKS.some((b) => x > b.x0 + 0.01 && x < b.x1 - 0.01 && z > b.z0 + 0.01 && z < b.z1 - 0.01);
const B = P.NIGHTMARKET_BOUNDS;
/** True where a lane (within 2.2 m of a path's edge, inside the place, not inside a block) looks at this spot. */
export const lookedAt = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ && !inBlock(x, z) && (P.pathGap(x, z) <= 2.2 || (x > P.TEMPLE_RAMP.x0 - 1 && x < P.TEMPLE.xMax && z > -28.6 && z < P.TEMPLE.zMax)); // (the temple step and its approach are looked at too)

/** The lit windows of one block's face, as the stage draws them (the same rule): world x, z and height of each. */
export function windowsOf(/** @type {typeof P.BLOCKS[number]} */ bl, /** @type {string} */ side) {
  const h = bl.h ?? 4.2, w = bl.x1 - bl.x0, d = bl.z1 - bl.z0;
  const seg = { n: [bl.x0 + 0.5, bl.z0, bl.x1 - 0.5, bl.z0, bl.z0 > B.minZ + 0.1 && w > 3], s: [bl.x0 + 0.5, bl.z1, bl.x1 - 0.5, bl.z1, bl.z1 < B.maxZ - 0.1 && w > 3], w: [bl.x0, bl.z0 + 0.5, bl.x0, bl.z1 - 0.5, bl.x0 > B.minX + 0.1 && d > 3], e: [bl.x1, bl.z0 + 0.5, bl.x1, bl.z1 - 0.5, bl.x1 < B.maxX - 0.1 && d > 3] }[/** @type {'n' | 's' | 'w' | 'e'} */ (side)];
  /** @type {{ x: number, z: number, y: number }[]} */
  const out = [];
  if (h < 2 || !seg[4]) return out;
  const [x0, z0, x1, z1] = /** @type {number[]} */ (seg), n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 2.4);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    for (let row = 0; row < Math.max(1, Math.floor((h - 1.2) / 2.6)); row++) if (hash01(x, z + row, 7) > 0.18) out.push({ x, z, y: 2.3 + row * 2.6 });
  }
  return out;
}

/** The wear along one wall face (see the head of the file). `F.ok(u)` says whether a lane looks at this stretch; `F.windows` are the lit windows' positions along the face (u) and heights. */
function wearWall(/** @type {ReturnType<typeof createOut>} */ out, /** @type {() => number} */ rnd, /** @type {Frame} */ f, /** @type {{ L: number, h: number, wall: THREE.Color, shaded: boolean, ok: (u: number) => boolean, windows: { u: number, y: number }[] }} */ F) {
  const { L, h, wall, shaded, ok } = F, tall = h > 2;
  // the plinth: one course of rough stones, each its own size, depth, tone and chip; moss on the shaded side
  for (let u = 0.15; u < L - 0.5;) {
    const u1 = Math.min(u + 1.3 + rnd() * 1.3, L - 0.15), v1 = Math.min(0.45 + rnd() * 0.28, h * 0.5), depth = 0.04 + rnd() * 0.05;
    const c = col(STONE[Math.floor(rnd() * STONE.length)], 0.42 + rnd() * 0.3), mossy = rnd() < (shaded ? 0.3 : 0.08), chipped = rnd() < 0.14, k = rnd();
    if (ok(u) && ok(u1) && ok((u + u1) / 2)) {
      out.slab('stone', f, u, 0, u1 - 0.03, v1, depth, c, c.clone().multiplyScalar(1.12));
      if (mossy) out.poly('moss', f, (u + u1) / 2 + (k - 0.5) * 0.3, 0.1, (u1 - u) * 0.4, 0.14, depth + 0.012, col(MOSS[Math.floor(k * 3) % 3], 0.9 + k * 0.3), 4);
      if (chipped) out.tri('chip', f, [[u1 - 0.21 - k * 0.1, v1], [u1 - 0.03, v1 - 0.12 - k * 0.12], [u1 - 0.03, v1]], depth + 0.01, wall.clone().multiplyScalar(0.7));
    }
    u = u1 + 0.03;
  }
  if (!tall) return;
  // the plaster's tone: big soft blotches (damp near the foot, soot under the eaves, sun-bleached and green-grimed patches), two rows of quads whose corners share colours with their neighbours, so they melt into each other
  const vs = [0.6, 2.0, h], grime = col(0x3a4a38), gc = (/** @type {number} */ i, /** @type {number} */ j) => {
    const a = hash01(f.sx + i * 3.1, f.sz + j * 1.7, 11), b = hash01(f.sx + i * 1.3, f.sz + j * 2.9, 12), low = j === 0 ? 0.85 : j === 2 ? 0.8 : 1;
    return mix(wall.clone().multiplyScalar((0.66 + a * 0.7) * low), grime, b * 0.2 * (j === 0 ? 1.2 : 0.6));
  };
  for (let i = 0, u = 0.1; u < L - 0.4; i++, u += 3.6) {
    const u1 = Math.min(u + 3.6, L - 0.1);
    if (!(ok(u) && ok(u1) && ok((u + u1) / 2))) continue;
    for (let j = 0; j < 2; j++) out.quad('tone', f, u, vs[j], u1, vs[j + 1], 0.004, gc(i, j), gc(i, j + 1), gc(i + 1, j), gc(i + 1, j + 1));
  }
  // timber frames, sills and rain streaks at every lit window that a lane looks at
  for (const w of F.windows) {
    if (!ok(w.u)) continue;
    out.quad('frame', f, w.u - 0.46, w.y - 0.58, w.u + 0.46, w.y + 0.58, 0.04, col(0x4a3828, 0.9 + rnd() * 0.3));
    out.quad('sill', f, w.u - 0.55, w.y - 0.69, w.u + 0.55, w.y - 0.58, 0.07, col(WOOD, 0.85 + rnd() * 0.3));
    rnd(); rnd(); rnd(); // (the old rain streak below each sill is gone: on the pale lime-wash panels it showed as a hard dark mark; the stream of numbers stays as it was)
  }
  // marks on the dark wall only (the pale panels of the landmark pass cover the rest, 1.25 m up to 0.45 m under the eave, and carry none): short streaks from the eaves into the timber plate's shadow, and low patches where the plaster fell and the brick shows
  for (let u = 0.8; u < L - 0.8; u += 3.2 + rnd() * 1.6) {
    if (!ok(u)) continue;
    const len = 0.2 + rnd() * 0.2;
    out.tri('streak', f, [[u - 0.2, h], [u, h - len], [u + 0.2, h]], 0.016, wall.clone().multiplyScalar(0.74), wall.clone().multiplyScalar(0.95));
  }
  for (let u = 1.2; u < L - 1.2; u += 5.5 + rnd() * 3) {
    if (!ok(u)) continue;
    const cv = 0.62 + rnd() * 0.12, ru = 0.45 + rnd() * 0.3, rv = 0.2 + rnd() * 0.08, b = mix(wall, col(BRICK[Math.floor(rnd() * 3)], 0.85 + rnd() * 0.2), 0.3);
    out.poly('patch', f, u, cv, ru, rv, 0.012, b, 8, wall); // where the plaster thinned: a faint brick warmth that fades into the wall's own colour at the rim (no hard patch)
  }
}

/** The four faces of every block as frames: start corner, outward normal, length. */
export function blockFaces() {
  /** @type {{ bi: number, side: string, f: Frame, L: number, h: number }[]} */
  const out = [];
  P.BLOCKS.forEach((b, bi) => {
    const h = b.h ?? 4.2;
    out.push({ bi, side: 'n', f: frame(b.x1, b.z0 + 0.02, 0, -1, 0), L: b.x1 - b.x0, h });
    out.push({ bi, side: 's', f: frame(b.x0, b.z1 - 0.02, 0, 1, 0), L: b.x1 - b.x0, h });
    out.push({ bi, side: 'w', f: frame(b.x0 + 0.02, b.z0, -1, 0, 0), L: b.z1 - b.z0, h });
    out.push({ bi, side: 'e', f: frame(b.x1 - 0.02, b.z1, 1, 0, 0), L: b.z1 - b.z0, h });
  });
  return out;
}

const FACING = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] };
/** The stalls' wood: plank seams, knots and a worn edge on the counter's front, grain on the front posts. */
function wearStalls(/** @type {ReturnType<typeof createOut>} */ out, /** @type {() => number} */ rnd) {
  P.STALLS.forEach((s) => {
    const [fx, fz] = FACING[/** @type {'N' | 'S' | 'W' | 'E'} */ (s.side)];
    const cf = frame(s.x + fx * 0.56, s.z + fz * 0.56, fx, fz, 0); // the counter's front face (the stage puts it 0.55 m toward the lane)
    out.quad('grime', cf, -0.75, 0, 0.75, 0.3, 0.004, col(WOOD, 0.5), col(WOOD, 1));
    for (const lx of [-0.3, 0.3]) { const x = lx + (rnd() - 0.5) * 0.1; out.quad('seam', cf, x - 0.012, 0.03, x + 0.012, 0.82, 0.008, col(TIMBER, 0.9)); }
    out.quad('wear', cf, -0.75, 0.76, 0.75, 0.85, 0.01, col(WOOD, 1.45));
    for (let k = 0; k < 1; k++) out.poly("knot", cf, -0.7 + rnd() * 1.4, 0.25 + rnd() * 0.4, 0.05, 0.035, 0.012, col(TIMBER, 1.1), 4);
    const pf = frame(s.x + fx * 0.535, s.z + fz * 0.535, fx, fz, 0); // the front posts (0.07 wide, 0.5 toward the lane): a flat face each
    for (const lx of [-0.7, 0.7]) out.quad('grain', pf, lx - 0.012, 0.95, lx + 0.012, 2.2, 0.006, col(TIMBER, 1)); // (above the counter's top: below it the post is inside the counter)
  });
}

/** The temple step: complete flagstones in a running bond with soft joints, moss, worn and chipped treads, and its back wall. */
function wearTemple(/** @type {ReturnType<typeof createOut>} */ out, /** @type {() => number} */ rnd) {
  const T = P.TEMPLE, E = P.TEMPLE_RAMP, y = T.up + 0.012;
  // the floor: one soft dark bed under the whole step, then complete flagstones laid edge to edge in a running bond (each its own size and tone, a hair apart so the joints read as soft dark seams); no loose line, no crack
  out.floor('bed', T.xMin, T.zMin + 0.1, T.xMax, T.zMax, y, col(0x4e464a));
  const tones = [0xa49a92, 0x9a908c, 0xaa9c90, 0x9a908e, 0xa09690, 0x9e9488], gap = 0.03;
  let row = 0;
  for (let z0 = T.zMin + 0.1; z0 < T.zMax - 0.05; row++) {
    const z1 = Math.min(z0 + 1.1 + rnd() * 0.5, T.zMax), last = T.zMax - z1 < 0.5 ? T.zMax : z1;
    for (let x = T.xMin - (row % 2) * (0.5 + rnd() * 0.9); x < T.xMax - 0.05;) {
      const xe = Math.min(x + 1.5 + rnd() * 1.1, T.xMax), xr = T.xMax - xe < 0.7 ? T.xMax : xe;
      const xa = Math.max(x, T.xMin) + (x > T.xMin ? gap : 0.0), xb = xr - (xr < T.xMax ? gap : 0.0), za = z0 + gap, zb = last - (last < T.zMax ? gap : 0.0);
      const k = 0.88 + rnd() * 0.2, c = col(tones[Math.floor(rnd() * tones.length)], k), c2 = c.clone().multiplyScalar(0.94 + rnd() * 0.1);
      if (xb > xa + 0.2) out.floor('slab', xa, za, xb, zb, y + 0.004, c, c2);
      x = xr;
    }
    z0 = last;
  }
  for (let k = 0; k < 4; k++) out.floorPoly('moss', T.xMin + 1 + rnd() * (T.xMax - T.xMin - 2), T.zMin + 1 + rnd() * 3, 0.22 + rnd() * 0.12, 0.16, y + 0.006, col(MOSS[k % 3], 0.9), 5); // moss in the joints near the back wall
  for (let i = 0; i < 12; i++) { // the treads: a dark worn nosing, a pale worn middle, a chipped corner, lichen on a few
    const x0 = E.x0 + (i * (E.x1 - E.x0)) / 12, x1 = E.x0 + ((i + 1) * (E.x1 - E.x0)) / 12, top = (T.up * (i + 0.5)) / 12 + 0.012, z0 = E.z - E.w / 2, z1 = E.z + E.w / 2;
    out.floor('nosing', x0 + 0.01, z0, x0 + 0.07, z1, top, col(0x5a5058));
    out.floor('worn', x0 + 0.1, E.z - 1.6, x1 - 0.04, E.z + 1.6, top + 0.002, col(0xa49a92), col(0x9a9088));
    const cz = z0 + 0.3 + rnd() * (E.w - 0.6);
    out.floor('chip', x0 + 0.01, cz, x0 + 0.2, cz + 0.12, top + 0.003, col(0x4a4248));
    if (i % 4 === 1) { const lz = z0 + 0.5 + rnd() * (E.w - 1); if (!P.onPath(x0 + 0.3, lz)) out.floorPoly('lichen', x0 + 0.3, lz, 0.15, 0.12, top + 0.004, col(0x6c7a5c, 0.9), 5); } // (only beside the way, as the test holds)
  }
  const door = (/** @type {number} */ u) => u > 28.6 - T.xMin && u < 31.4 - T.xMin; // the closed doors and their frame stay clean
  wearWall(out, rnd, frame(T.xMin, T.zMin + 0.1, 0, 1, T.up), { L: T.xMax - T.xMin, h: 4.2 - T.up, wall: col(WALL[2]), shaded: true, ok: (u) => !door(u), windows: [] }); // the back wall's face (normal +z, u grows with x)
}

/** Every piece of the pass, in draw order (by seeded rank). Pure: the same every time. */
export function rockBarkPieces() {
  const rnd = mulberry32(0x70c4a1), out = createOut(rnd);
  const faces = blockFaces();
  for (const fc of faces) {
    const b = P.BLOCKS[fc.bi], f = fc.f;
    const hidden = b.id === 'temple-back' && fc.side === 's'; // the temple's own back wall stands in front of this face from x 22 on
    const ok = (/** @type {number} */ u) => u > 0.1 && u < fc.L - 0.1 && !(hidden && f.sx + f.tx * u > P.TEMPLE.xMin - 0.3) && !P.onPath(f.sx + f.tx * u, f.sz + f.tz * u) && lookedAt(f.sx + f.tx * u + f.nx * 1.2, f.sz + f.tz * u + f.nz * 1.2);
    const windows = windowsOf(b, fc.side).map((w) => ({ u: (w.x - f.sx) * f.tx + (w.z - f.sz) * f.tz, y: w.y }));
    wearWall(out, rnd, f, { L: fc.L, h: fc.h, wall: col(WALL[fc.bi % WALL.length], 1, (fc.bi % 3) - 1), shaded: fc.side === 'n' || fc.side === 'w', ok, windows });
  }
  wearStalls(out, rnd);
  wearTemple(out, rnd);
  return out.pieces.sort((a, c) => a.rank - c.rank);
}

/** The triangles in a list of pieces. */
export const triCount = (/** @type {Piece[]} */ pieces) => pieces.reduce((n, p) => n + p.pos.length / 9, 0);

/** The one mesh: a merged, vertex-coloured, non-casting draw. `userData.rockBark` holds the vertex counts of all of it and of its first half. */
export function addRockBark(/** @type {THREE.Scene} */ scene) {
  const pieces = rockBarkPieces(), pos = [], rgb = [], nor = [];
  let half = 0, all = 0;
  for (const p of pieces) { pos.push(...p.pos); rgb.push(...p.rgb); nor.push(...p.nor); all += p.pos.length / 3; }
  let run = 0;
  for (const p of pieces) { if (run * 2 >= all) break; run += p.pos.length / 3; half = run; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, emissive: 0x3a2a30, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'nightmarket:rockbark';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true, rockBark: { all, half } });
  scene.add(mesh);
  return mesh;
}

/** How much of it the device draws: LITE (bare or rung 7 and up) none, LOW (name 'low' or rung 3 and up) the first half, else all. Applied to the scene's mesh; returns the fraction. */
export function rockBarkTier(/** @type {THREE.Scene} */ scene, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  const mesh = scene.getObjectByName('nightmarket:rockbark');
  const k = !tier ? 1 : tier.bare === true || (tier.rung ?? 0) >= 7 ? 0 : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
  if (!(mesh instanceof THREE.Mesh)) return k;
  const info = mesh.userData.rockBark;
  mesh.visible = k > 0;
  mesh.geometry.setDrawRange(0, k === 0.5 ? info.half : info.all);
  return k;
}
