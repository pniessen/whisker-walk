// GULL CRATER ISLE: LANDMARK AND WALLS (a beauty pass on the biggest built and raised things). Look only: ONE merged vertex-coloured mesh (one draw), no collider, no light, no words, no random draw
// (hash01 of the place), nothing moves, so reduced motion shows the same frame. It builds on the rock-and-bark pass (windislerock.js) and never covers it:
//  - the windy hill (the landmark): three outcrops of half-buried basalt with sea-thrift cushions in their cracks, wind-cured paler turf (windisle.js) and a cairn of low stones round the pennant's pole;
//  - the boat hut: a slate roof of real tiles in courses (a few rust-coloured replacements, moss on the shaded faces), hip caps, a fascia, a stove pipe; board joints that follow the weatherboards,
//    a door with planks, hinges, a handle and a lantern, a window with bars and two shutters;
//  - the jetty: single planks of uneven width and tone, edge boards and a rope between the posts;
//  - the boat: a painted strake, a rope coil and two oars.
// Part of the lazy stage (windislestageb.js wraps the life slot); nothing here runs at start-up. LOW keeps the roof, the hill's stones and the jetty planks, LITE (bare, rung 7+) none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './windisleplan.js';
import { hash01 } from './hashmath.js';
import { soup, rgb, roofCorners, rockBarkLevel } from './windislerock.js';
/** @typedef {import('./windislerock.js').Tier} Tier */
/** @typedef {[number, number, number]} V3 */
/** @typedef {ReturnType<typeof soup>} Soup */

const SLATE = 0x4d6f86, WOOD_DARK = 0x6b4a2e, MOSS = 0x587a40, LICHEN = 0xc08a2c, PLANK = 0xb08a5a, ROPE = 0xd9c9a0, IRON = 0x2f2f33;
const up = /** @type {V3} */ ([0, 1, 0]);

/** An upright box (turned `yaw` about its centre) as five faces (no underside), every face lit from outside; `k` darkens the whole thing, the foot a little more. */
function box(/** @type {Soup} */ s, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ bz, /** @type {number} */ hex, k = 1, yaw = 0, foot = 0.8) {
  const c = Math.cos(yaw), sn = Math.sin(yaw), lo = rgb(hex, k * foot), hi = rgb(hex, k), top = rgb(hex, k * 1.12);
  const at = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ y) => /** @type {V3} */ ([cx + (i * bx * c + j * bz * sn) / 2, y, cz + (-i * bx * sn + j * bz * c) / 2]);
  const y0 = cy - by / 2, y1 = cy + by / 2;
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let q = 0; q < 4; q++) {
    const [i0, j0] = ring[q], [i1, j1] = ring[(q + 1) % 4];
    s.quad(at(i0, j0, y0), at(i1, j1, y0), at(i1, j1, y1), at(i0, j0, y1), lo, lo, hi, hi, [(i0 + i1) * c + (j0 + j1) * sn, 0, -(i0 + i1) * sn + (j0 + j1) * c]);
  }
  s.quad(at(-1, -1, y1), at(1, -1, y1), at(1, 1, y1), at(-1, 1, y1), top, top, top, top, up);
}

/** A thin round bar from `a` to `b` (`sides` flat faces round it), colour `hex`. */
function bar(/** @type {Soup} */ s, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ r, /** @type {number} */ sides, /** @type {number} */ hex, k = 1) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]);
  const u = [d[0] / l, d[1] / l, d[2] / l], h = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let n1 = [u[1] * h[2] - u[2] * h[1], u[2] * h[0] - u[0] * h[2], u[0] * h[1] - u[1] * h[0]];
  const nl = Math.hypot(n1[0], n1[1], n1[2]); n1 = n1.map((v) => v / nl);
  const n2 = [u[1] * n1[2] - u[2] * n1[1], u[2] * n1[0] - u[0] * n1[2], u[0] * n1[1] - u[1] * n1[0]];
  const ring = (/** @type {V3} */ p, /** @type {number} */ i) => { const t = (i / sides) * Math.PI * 2; return /** @type {V3} */ ([p[0] + (n1[0] * Math.cos(t) + n2[0] * Math.sin(t)) * r, p[1] + (n1[1] * Math.cos(t) + n2[1] * Math.sin(t)) * r, p[2] + (n1[2] * Math.cos(t) + n2[2] * Math.sin(t)) * r]); };
  const c = rgb(hex, k), cd = rgb(hex, k * 0.8);
  for (let i = 0; i < sides; i++) {
    const t = ((i + 0.5) / sides) * Math.PI * 2;
    s.quad(ring(a, i), ring(a, i + 1), ring(b, i + 1), ring(b, i), cd, cd, c, c, [n1[0] * Math.cos(t) + n2[0] * Math.sin(t), n1[1] * Math.cos(t) + n2[1] * Math.sin(t), n1[2] * Math.cos(t) + n2[2] * Math.sin(t)]);
  }
}

/** A rounded stone: a twenty-faced rock squashed to `h` high, its corners pushed about by the place, its foot dark, its top pale and here and there lichen; the lower third is meant to sit in the ground. */
function stone(/** @type {Soup} */ s, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ seed, /** @type {number} */ hex) {
  const g = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(), p = g.attributes.position, jit = new Map();
  const ya = seed * 6.28, ca = Math.cos(ya), sa = Math.sin(ya);
  const vert = (/** @type {number} */ i) => {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!jit.has(key)) jit.set(key, [0.82 + hash01(seed * 31 + p.getX(i), p.getY(i) * 7, 81 + p.getZ(i)) * 0.36, 0.8 + hash01(seed * 17 + p.getY(i), p.getZ(i) * 5, 82) * 0.4]);
    const [jr, jy] = jit.get(key);
    const lx = p.getX(i) * r * jr, lz = p.getZ(i) * r * jr * 0.88;
    const wx = x + lx * ca - lz * sa, wz = z + lx * sa + lz * ca, g0 = hillY(wx, wz); // the stone leans with the slope, and no corner goes under the turf's face: what is below the ground is buried, never shown
    return /** @type {V3} */ ([wx, Math.max(y + p.getY(i) * h * jy + (g0 - hillY(x, z)) * 0.95, g0 - 0.02), wz]);
  };
  const lichen = hash01(seed, 3, 83) > 0.55;
  for (let f = 0; f < p.count / 3; f++) {
    const v = [vert(f * 3), vert(f * 3 + 1), vert(f * 3 + 2)];
    const cy = (v[0][1] + v[1][1] + v[2][1]) / 3, top = Math.max(0, Math.min(1, (cy - y) / h + 0.5));
    const tone = 0.82 + top * 0.4 + hash01(seed, f, 84) * 0.14, cols = v.map((q) => { const lowt = Math.max(0, 1 - (q[1] - hillY(q[0], q[2])) / (h * 0.5)); return rgb(hex, tone * (0.86 + 0.34 * Math.max(0, Math.min(1, (q[1] - (y - h * 0.5)) / h))), lowt > 0 ? 0x5d8a42 : lichen && top > 0.55 && hash01(seed, f, 85) > 0.5 ? LICHEN : MOSS, lowt > 0 ? lowt * 0.45 : top > 0.55 && lichen ? 0.35 : hash01(seed, f, 86) * 0.1); }); // the foot takes the turf's green, so no dark seam shows
    s.tri(v[0], v[1], v[2], cols[0], cols[1], cols[2], [(v[0][0] + v[1][0] + v[2][0]) / 3 - x, cy - y, (v[0][2] + v[1][2] + v[2][2]) / 3 - z]);
  }
  g.dispose();
}

// ---- the windy hill ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
const hillY = (/** @type {number} */ x, /** @type {number} */ z) => { const d = Math.hypot(x - P.HILL.x, z - P.HILL.z), h = P.hillHeight(d); return h + 0.05 * Math.min(1, h / 0.3) + 0.004; }; // the drawn mound (windisle.js drawHill)
/** True where a path is too near for a stone or a cushion. */
const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => P.pathGap(x, z) > m;

/** A cushion of sea thrift (it grows in the cracks of seabird rock): a low green dome, its crown a mat of pink flower heads. */
function cushion(/** @type {Soup} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed) {
  const g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), p = g.attributes.position, y0 = hillY(x, z) - 0.04;
  const pt = (/** @type {number} */ i) => { const px = x + p.getX(i) * r * (1 + (hash01(seed, Math.round(p.getX(i) * 40), 130) - 0.5) * 0.14), pz = z + p.getZ(i) * r, g0 = hillY(px, pz); return /** @type {V3} */ ([px, Math.max(y0 + (g0 - hillY(x, z)) + Math.max(0, p.getY(i)) * r * 0.85 - 0.03, g0 - 0.03), pz]); }; // the dome follows the slope and its rim goes into the turf
  for (let f = 0; f < p.count / 3; f++) {
    if ((p.getY(f * 3) + p.getY(f * 3 + 1) + p.getY(f * 3 + 2)) / 3 < 0.02) continue;
    const v = [pt(f * 3), pt(f * 3 + 1), pt(f * 3 + 2)];
    const cols = [0, 1, 2].map((q) => { const t = Math.max(0, p.getY(f * 3 + q)); return t > 0.55 && hash01(seed, f, 131) > 0.3 ? rgb(0xe0899f, 0.9 + hash01(seed, f, 132) * 0.2) : rgb(0x4f7a40, 0.8 + t * 0.4); });
    s.tri(v[0], v[1], v[2], cols[0], cols[1], cols[2], [(v[0][0] + v[1][0] + v[2][0]) / 3 - x, 0.4, (v[0][2] + v[1][2] + v[2][2]) / 3 - z]);
  }
  g.dispose();
}

function hill(/** @type {Soup} */ s, /** @type {boolean} */ full) {
  const H = P.HILL;
  // outcrops of dark basalt, half buried, on the sides of the hill that face the cove and the lake, three groups
  const groups = [[2.0, 6.4, 5], [2.75, 8.6, 4], [3.45, 5.2, 4]]; // angle (radians, 0 = east, 1.57 = south), radius, stones
  let n = 0;
  for (const [ga, gr, cnt] of groups) {
    const gx = H.x + Math.cos(ga) * gr, gz = H.z + Math.sin(ga) * gr;
    for (let i = 0; i < cnt; i++) {
      if (!full && i % 2) continue;
      const a = hash01(gx, gz + i, 92) * 6.28, d = i === 0 ? 0 : 0.5 + hash01(gx + i, gz, 93) * 1.1, x = gx + Math.cos(a) * d, z = gz + Math.sin(a) * d;
      if (!clear(x, z, 1.3)) continue;
      const r = (i === 0 ? 0.85 : 0.5) + hash01(x, z, 94) * 0.3, h = (i === 0 ? 0.55 : 0.34) + hash01(z, x, 95) * 0.12;
      stone(s, x, hillY(x, z) + h * 0.02, z, r, h, ++n + hash01(x, z, 96), [0x55504b, 0x6a6258, 0x4a4745][i % 3]);
      if (full && i % 2 === 1) { const cx = x + Math.cos(a + 2) * (r + 0.25), cz = z + Math.sin(a + 2) * (r + 0.25); if (clear(cx, cz, 1.2)) cushion(s, cx, cz, 0.3 + hash01(cx, cz, 133) * 0.12, n); } // thrift in the crack beside a stone
    }
  }
  // a cairn of low stones round the pole's foot
  const pc = full ? 5 : 3;
  for (let i = 0; i < pc; i++) {
    const a = (i / pc) * Math.PI * 2 + 0.4, d = 0.6 + hash01(i, 5, 97) * 0.2, x = P.PENNANT.x + Math.cos(a) * d, z = P.PENNANT.z + Math.sin(a) * d;
    stone(s, x, hillY(x, z) + 0.02, z, 0.26 + hash01(i, 6, 98) * 0.1, 0.2 + hash01(i, 7, 99) * 0.06, 20 + i, 0x8a8279);
  }
}

// ---- the boat hut ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function roof(/** @type {Soup} */ s, /** @type {boolean} */ full) {
  const { x, z } = P.HUT, C = roofCorners(), apex = /** @type {V3} */ ([x, 3.2, z]);
  const lerp3 = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ t) => /** @type {V3} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  /** @type {V3 | null} */ let pipe = null; let pipeScore = -9;
  for (let k = 0; k < 4; k++) {
    const A = C[k], B = C[(k + 1) % 4], J = 8, last = 0.94;
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [apex[0] - A[0], apex[1] - A[1], apex[2] - A[2]];
    let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const nl = Math.hypot(nn[0], nn[1], nn[2]); nn = nn.map((v) => v / nl);
    const ox = (A[0] + B[0]) / 2 - x, oz = (A[2] + B[2]) / 2 - z;
    if (nn[0] * ox + nn[2] * oz < 0) nn = nn.map((v) => -v);
    const n = /** @type {V3} */ (nn), shade = Math.max(0, -oz / Math.hypot(ox, oz)); // the face that looks north is the shaded one: mossy
    const off = (/** @type {V3} */ v, /** @type {number} */ o) => /** @type {V3} */ ([v[0] + n[0] * o, v[1] + n[1] * o, v[2] + n[2] * o]);
    const width = Math.hypot(e1[0], e1[2]);
    for (let j = 0; j < J; j++) {
      const t0 = (j / J) * last, t1 = ((j + 1) / J) * last, per = Math.max(2, Math.round(((1 - t0) * width) / 0.78));
      for (let i = 0; i < per; i++) {
        if (!full && (i + j) % 2) continue;
        const kk = hash01(x + k * 7 + i, z + j, 110), u0 = (i + 0.03) / per, u1 = Math.min(1, (i + 0.97) / per);
        const a0 = lerp3(lerp3(A, apex, t0), lerp3(B, apex, t0), u0), b0 = lerp3(lerp3(A, apex, t0), lerp3(B, apex, t0), u1), a1 = lerp3(lerp3(A, apex, t1), lerp3(B, apex, t1), u0), b1 = lerp3(lerp3(A, apex, t1), lerp3(B, apex, t1), u1);
        const poke = 0.075 - 0.014 * hash01(k, i + j * 9, 111);
        let base = SLATE, tone = 0.92 + kk * 0.14, toward = 0xd8d4c4, mix = 0.03 + kk * 0.05;
        if (kk > 0.965) { base = 0x7a5a48; tone = 0.9; mix = 0.05; } // a replaced tile, rust brown
        else if (kk < 0.06) { base = 0x6f8a9a; tone = 1; mix = 0.1; } // a sun-bleached one
        else if (shade > 0.3 && hash01(k + j, i, 112) < shade * 0.3) { toward = MOSS; mix = 0.12 + kk * 0.06; }
        else if (j < 2 && kk > 0.6) { toward = 0x39463e; mix = 0.25; } // the lowest courses stay damp and dark
        const lo = rgb(base, tone * 0.62, toward, mix), hi = rgb(base, tone * 1.06, toward, mix * 0.8);
        s.quad(off(a0, poke), off(b0, poke), off(b1, 0.012), off(a1, 0.012), lo, lo, hi, hi, n);
        if (j === 0) { // the tile's lower end seen from below is a dark edge: a thin riser under it
          const d = rgb(0x1f2a33, 1);
          s.quad(off(a0, poke), off(b0, poke), off(b0, 0.01), off(a0, 0.01), d, d, lo, lo, [n[0] + 0, n[1] - 0.8, n[2]]);
        }
      }
    }
    if (shade > pipeScore) { pipeScore = shade; pipe = lerp3(lerp3(A, B, 0.35), apex, 0.5); }
    // a fascia under the eaves, the hip cap up to the apex
    const fa = off(A, 0.075), fb = off(B, 0.075), fl = rgb(WOOD_DARK, 0.85), fh = rgb(WOOD_DARK, 1.05);
    s.quad(fa, fb, [fb[0], fb[1] - 0.13, fb[2]], [fa[0], fa[1] - 0.13, fa[2]], fh, fh, fl, fl, [n[0], 0, n[2]]);
    if (full) bar(s, off(A, 0.05), off(apex, 0.03), 0.055, 4, 0x2f4452, 1);
  }
  if (pipe && full) { // a stove pipe through the shaded face, its collar of lead and a rusty cap
    const p = /** @type {V3} */ (pipe);
    bar(s, [p[0], p[1] - 0.12, p[2]], [p[0], p[1] + 0.55, p[2]], 0.11, 7, 0x58595c);
    bar(s, [p[0], p[1] + 0.55, p[2]], [p[0], p[1] + 0.66, p[2]], 0.15, 7, 0x6c4b3a);
  }
}

/** The weatherboards' own profile (windislerock.js hut): a board's lower edge stands 0.05 out of the wall, its upper edge 0.008. */
const BOARD = { y0: 0.4, n: 8, h: (2.1 - 0.4) / 8 };
const boardOff = (/** @type {number} */ y) => { const j = Math.min(BOARD.n - 1, Math.max(0, Math.floor((y - BOARD.y0) / BOARD.h))), f = (y - (BOARD.y0 + j * BOARD.h)) / BOARD.h; return 0.05 - 0.042 * f + 0.004; };
/** The four walls as { origin, along, out } (windislerock.js hut). */
function walls() {
  const { x, z, w, d } = P.HUT, hw = w / 2, hd = d / 2;
  return /** @type {{ o: V3, al: V3, ou: V3, len: number }[]} */ ([
    { o: [x - hw, 0, z + hd], al: [1, 0, 0], ou: [0, 0, 1], len: w }, { o: [x + hw, 0, z + hd], al: [0, 0, -1], ou: [1, 0, 0], len: d },
    { o: [x + hw, 0, z - hd], al: [-1, 0, 0], ou: [0, 0, -1], len: w }, { o: [x - hw, 0, z - hd], al: [0, 0, 1], ou: [-1, 0, 0], len: d },
  ]);
}
/** A strip on a wall that follows the boards (so it never floats or sinks): from y `top` down to `bot`, `wd` wide at `u`, colour from `dark` at the top to the wall's own at the bottom. */
function onWall(/** @type {Soup} */ s, /** @type {number} */ wi, /** @type {number} */ u, /** @type {number} */ wd, /** @type {number} */ top, /** @type {number} */ bot, /** @type {number} */ hex, /** @type {number} */ k0, /** @type {number} */ k1, lift = 0.006) {
  const W = walls()[wi];
  const ys = [top]; // split at every board's lower edge, so the strip steps with the boards
  for (let j = BOARD.n - 1; j >= 1; j--) { const y = BOARD.y0 + j * BOARD.h; if (y < top - 0.02 && y > bot + 0.02) ys.push(y); }
  ys.push(bot);
  for (let q = 0; q + 1 < ys.length; q++) {
    const ya = ys[q], yb = ys[q + 1], ta = (top - ya) / (top - bot), tb = (top - yb) / (top - bot);
    const ca = rgb(0xc9b48a, 0.98, hex, k0 + (k1 - k0) * ta), cb = rgb(0xc9b48a, 0.66, hex, k0 + (k1 - k0) * tb); // the board's own tone, stained toward `hex` by `k0` at the top and `k1` at the bottom
    const hiOff = (/** @type {number} */ y, /** @type {number} */ side) => boardOff(side > 0 ? y - 0.0001 : y + 0.0001);
    const pa = (/** @type {number} */ uu) => { const o = hiOff(ya, -1) + lift; return /** @type {V3} */ ([W.o[0] + W.al[0] * uu + W.ou[0] * o, ya, W.o[2] + W.al[2] * uu + W.ou[2] * o]); };
    const pb = (/** @type {number} */ uu) => { const o = hiOff(yb, 1) + lift; return /** @type {V3} */ ([W.o[0] + W.al[0] * uu + W.ou[0] * o, yb, W.o[2] + W.al[2] * uu + W.ou[2] * o]); };
    s.quad(pb(u - wd / 2), pb(u + wd / 2), pa(u + wd / 2), pa(u - wd / 2), cb, cb, ca, ca, W.ou);
  }
}

function walls2(/** @type {Soup} */ s, /** @type {boolean} */ full) {
  const { x, z, w, d } = P.HUT, hw = w / 2, hd = d / 2, W = walls();
  
  // butt joints: one dark seam in each board, at a different place on each, following the boards
  for (let wi = 0; wi < 4; wi++) for (let j = 0; j < BOARD.n; j++) {
    const u = (0.3 + hash01(x + wi, z + j, 120) * 0.4) * W[wi].len, y1 = BOARD.y0 + j * BOARD.h;
    if (wi === 0 && Math.abs(u - w / 2) < 0.75 && y1 < 1.6) continue; // not through the door
    if (wi === 3 && Math.abs(u - hd) < 0.65 && y1 > 0.9 && y1 < 1.8) continue; // nor the window
    onWall(s, wi, u, 0.018, y1 + BOARD.h * 0.97, y1 + 0.01, 0x2a2014, 0.75, 0.75, 0.003);
  }
  if (!full) return;
  // the door (south wall): planks, hinges, a handle, a lantern on its bracket
  const dz = z + hd + 0.066;
  for (let i = -1; i <= 1; i++) box(s, x + i * 0.225 + 0.1 * 0, 0.78, dz - 0.002, 0.014, 1.46, 0.012, 0x2f1f12, 0.9, 0, 1);
  for (const yy of [0.35, 1.3]) box(s, x - 0.22, yy, dz + 0.004, 0.46, 0.07, 0.018, IRON, 1, 0, 1);
  box(s, x + 0.3, 0.8, dz + 0.02, 0.05, 0.16, 0.04, IRON, 1, 0, 1); // the handle
  bar(s, [x + 0.95, 1.75, z + hd + 0.02], [x + 0.95, 1.75, z + hd + 0.24], 0.02, 4, IRON); // the bracket
  box(s, x + 0.95, 1.65, z + hd + 0.26, 0.16, 0.24, 0.16, 0xe6d08a, 1, 0, 0.9);
  box(s, x + 0.95, 1.8, z + hd + 0.26, 0.2, 0.05, 0.2, IRON, 1, 0, 1);
  // the window (west wall): bars across the glass, two shutters with a brace each
  const wx = x - hw - 0.066;
  box(s, wx - 0.004, 1.35, z, 0.02, 0.6, 0.035, 0x3d2a1a, 1, 0, 1);
  box(s, wx - 0.004, 1.35, z, 0.02, 0.035, 0.8, 0x3d2a1a, 1, 0, 1);
  for (const sd of [-1, 1]) {
    const sz = z + sd * 0.64;
    box(s, wx - 0.03, 1.35, sz, 0.045, 0.74, 0.42, 0x5d7f6f, 0.95 + sd * 0.07, 0, 0.85);
    bar(s, [wx - 0.058, 1.05, sz - sd * 0.17], [wx - 0.058, 1.65, sz + sd * 0.17], 0.018, 4, 0xd9d2b8, 0.9); // the brace, paint flaking off
  }
}

// ---- the jetty and the boat ----------------------------------------------------------------------------------------------------------------------------------------------------
function jetty(/** @type {Soup} */ s) {
  const D = P.JETTY.deck, top = 0.1;
  let z = D.minZ, i = 0;
  while (z < D.maxZ - 0.05) { // planks across the deck, each its own width and shade
    const k = hash01(i, 21, 130), pw = Math.min(D.maxZ - z, 0.19 + hash01(i, 22, 131) * 0.12), gap = 0.022;
    const y = top + hash01(i, 23, 132) * 0.012, c = rgb(PLANK, 0.72 + k * 0.38, 0x9a9a92, 0.12 + hash01(i, 24, 133) * 0.25), cs = rgb(PLANK, 0.5 + k * 0.2, 0x4a3a28, 0.2);
    const inset = hash01(i, 25, 134) * 0.05, x0 = D.minX + 0.05 - inset, x1 = D.maxX - 0.05 + inset, z0 = z + gap, z1 = z + pw;
    s.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c, c, c, c, up);
    s.quad([x0, y - 0.025, z1], [x1, y - 0.025, z1], [x1, y, z1], [x0, y, z1], cs, cs, c, c, [0, 0, 1]);
    z += pw; i++;
  }
  for (const side of [-1, 1]) { // an edge board each side, with the plank ends tucked under it
    box(s, side < 0 ? D.minX + 0.02 : D.maxX - 0.02, top + 0.02, (D.minZ + D.maxZ) / 2, 0.09, 0.075, D.maxZ - D.minZ, 0x7a5a3a, 0.9, 0, 0.8);
  }
  // a rope between each pair of the posts, sagging in the middle
  const zs = [D.minZ + 0.3, (D.minZ + D.maxZ) / 2, D.maxZ - 0.3];
  for (const xx of [D.minX - 0.04, D.maxX + 0.04]) for (let q = 0; q < 2; q++) {
    const pts = [0, 1, 2, 3].map((m) => { const t = m / 3; return /** @type {V3} */ ([xx, 0.64 - 0.1 * 4 * t * (1 - t), zs[q] + (zs[q + 1] - zs[q]) * t]); });
    for (let m = 0; m < 3; m++) bar(s, pts[m], pts[m + 1], 0.024, 4, ROPE, 0.95);
  }
}

function boat(/** @type {Soup} */ s) {
  const { x, z, yaw } = P.BOAT, c = Math.cos(yaw), sn = Math.sin(yaw);
  const at = (/** @type {number} */ dx, /** @type {number} */ y, /** @type {number} */ dz) => /** @type {V3} */ ([x + dx * c + dz * sn, y, z - dx * sn + dz * c]);
  // a painted strake just under the gunwale: a band round the hull at the hull's own width there (the hull is the stage's squashed sphere: 0.65 x 0.34 x 1.5 about y 0.28)
  const N = 22, hh = 0.14, f = Math.sqrt(1 - (hh / 0.34) ** 2), f2 = Math.sqrt(1 - ((hh + 0.06) / 0.34) ** 2);
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, col = rgb(0xd24b32, 0.9 + hash01(i, 3, 140) * 0.15), lo = rgb(0xd24b32, 0.7);
    const p = (/** @type {number} */ a, /** @type {number} */ ff, /** @type {number} */ y) => at(Math.cos(a) * 0.65 * ff * 1.015, y, Math.sin(a) * 1.5 * ff * 1.015);
    s.quad(p(a0, f, 0.28 + hh), p(a1, f, 0.28 + hh), p(a1, f2, 0.28 + hh + 0.06), p(a0, f2, 0.28 + hh + 0.06), lo, lo, col, col, [Math.cos((a0 + a1) / 2) * c + Math.sin((a0 + a1) / 2) * sn, 0, -Math.cos((a0 + a1) / 2) * sn + Math.sin((a0 + a1) / 2) * c]);
  }
  // two oars laid across the seats, blades out over the water, and a coil of rope in the bow
  for (const sd of [-1, 1]) {
    bar(s, at(sd * 0.22, 0.66, 0.7), at(sd * 0.22, 0.66, -0.55), 0.025, 5, 0xb08a5a, 0.95);
    const bl = at(sd * 0.22, 0.66, -0.78);
    box(s, bl[0], bl[1], bl[2], 0.15, 0.025, 0.46, 0xd9c9a0, 0.95, yaw, 1); // the blade, laid flat toward the bow
  }
  const ring = (/** @type {number} */ a) => at(Math.cos(a) * 0.17, 0.55, -1.05 + Math.sin(a) * 0.17);
  for (let i = 0; i < 8; i++) { const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2; bar(s, ring(a0), ring(a1), 0.03, 4, ROPE, 0.9); }
}

/** The merged geometry for a level ('high' or 'low'). */
export function worksGeometry(/** @type {string} */ level) {
  const s = soup();
  if (level !== 'lite') {
    const full = level === 'high';
    hill(s, full);
    roof(s, full);
    walls2(s, full);
    if (full) { jetty(s); boat(s); }
  }
  return s.done();
}

/** Adds the works to a life object by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addWorks(/** @type {{ group?: THREE.Object3D, dispose(): void }} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const level = rockBarkLevel(ctx?.tier);
  const scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life;
  const geo = worksGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.94 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'windisle:works';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return {
    ...life,
    works: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
