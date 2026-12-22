// Marrakech Souk beauty pass: the LANDMARK (the gate's arch) and the WALLS. Loaded with the lazy stage (soukstageb.js), never at start-up.
// WHY THESE: an old-town lane in a dry warm country is walled in plastered rammed earth and brick: a stone footing against the damp, a dark dusty foot, plaster sun-faded and patched in broad tones, a spot where
// the plaster fell and the bricks show, buttress-like pilasters that carry the roof beams, a stepped stone cornice at the top, small windows with a stone sill, a lintel and blue wooden shutters (with a rain stain
// running down from each sill), and shop mouths with stone jambs and shelves in the dark. The gate is a round arch of cut stone blocks (voussoirs round a keystone) on posts of laid courses. No sacred building, no
// word, no script, no brand: plain building. ONE merged vertex-coloured mesh (one draw call), no collider, no light, no motion (reduced motion is the same still frame), no random number (hash01 of a piece's place).
// LOW builds about half (broader plaster, fewer pilasters and windows, no brick patches); LITE builds only the gate, in a plainer shape (the arch is the thing this place is known for: never a hole).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as P from './soukplan.js';
import { groundRung } from './soukground.js';

const WALL = [0xb9783f, 0xb06c3a, 0xc08a50]; // the same three plasters as the stage's walls (soukstageb.js)
const STONE = [0xd9c49a, 0xcdb68c, 0xe0cba2, 0xc9b087]; // cut limestone, honey and cream
const BRICK = [0xa65a38, 0x93482e, 0xb4683f, 0x8a4a34];
const MORTAR = 0x94775a, DARK = 0x3b2a1e, BLUE = 0x2f6f9f, WOOD = 0x7a5430, TERRA = 0xc4683a, CREAM = 0xefd9b0;

const _c = new THREE.Color();
/** @param {number} hex @param {number} k */
const rgb = (hex, k) => { _c.setHex(hex); return [Math.min(1, _c.r * k), Math.min(1, _c.g * k), Math.min(1, _c.b * k)]; };

/** The geometry being gathered: flat triangles, a colour at each corner.
 * @typedef {{ pos: number[], col: number[] }} Sink */
/** One triangle, wound so it faces away from `from`.
 * @param {Sink} s @param {number[]} a @param {number[]} b @param {number[]} c @param {number[][]} k @param {number[]} from */
function tri(s, a, b, c, k, from) {
  const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  const out = n[0] * (a[0] - from[0]) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2]) >= 0;
  const [q, r, kq, kr] = out ? [b, c, k[1], k[2]] : [c, b, k[2], k[1]];
  s.pos.push(...a, ...q, ...r); s.col.push(...k[0], ...kq, ...kr);
}
/** @param {Sink} s @param {number[][]} p four corners in ring order @param {number[][]} k their colours @param {number[]} from */
function quad(s, p, k, from) { tri(s, p[0], p[1], p[2], [k[0], k[1], k[2]], from); tri(s, p[0], p[2], p[3], [k[0], k[2], k[3]], from); }

/** A wall's frame: `u` runs along the wall, `v` is up, `n` leaves the face into the open (the lane or the courtyard).
 * @typedef {{ ox: number, oz: number, ux: number, uz: number, nx: number, nz: number, hex: number, id: number }} Frame */
/** @param {Frame} F @returns {(u: number, v: number, n: number) => number[]} */
const mapOf = (F) => (u, v, n) => [F.ox + F.ux * u + F.nx * n, v, F.oz + F.uz * u + F.nz * n];

/** A box in a frame's (u, v, n), only the faces asked for: no back (toward the wall) and none you cannot see. `o.g` is a [bottom, top] brightness ramp up the box.
 * @param {Sink} s @param {(u: number, v: number, n: number) => number[]} map @param {number[]} u @param {number[]} v @param {number[]} n @param {number} hex @param {{ k?: number, skip?: string, g?: number[] }} [o] */
function solid(s, map, [u0, u1], [v0, v1], [n0, n1], hex, o = {}) {
  const U = [u0, u1], V = [v0, v1], N = [n0, n1], k = o.k ?? 1, skip = o.skip ?? 'b', g = o.g ?? [1, 1];
  const cen = map((u0 + u1) / 2, (v0 + v1) / 2, (n0 + n1) / 2);
  /** @type {[string, number, string, number][]} */
  const faces = [['n', 1, 'f', 1], ['n', 0, 'b', 0.8], ['v', 1, 't', 1.1], ['v', 0, 'd', 0.62], ['u', 0, 'l', 0.9], ['u', 1, 'r', 0.84]];
  for (const [ax, i, role, br] of faces) {
    if (skip.includes(role)) continue;
    const ring = [[0, 0], [1, 0], [1, 1], [0, 1]], pts = [], cols = [];
    for (const [a, b] of ring) {
      const c = ax === 'n' ? [U[a], V[b], N[i]] : ax === 'v' ? [U[a], V[i], N[b]] : [U[i], V[a], N[b]];
      pts.push(map(c[0], c[1], c[2]));
      const t = v1 > v0 ? (c[1] - v0) / (v1 - v0) : 0;
      cols.push(rgb(hex, k * br * (g[0] + (g[1] - g[0]) * t)));
    }
    quad(s, pts, cols, cen);
  }
}

/** A slow tone across a wall, a bilinear blend of a hash on a 3 m grid: -1..1. @param {number} u @param {number} v @param {number} salt */
function macro(u, v, salt) {
  const gu = Math.floor(u / 3), gv = Math.floor(v / 2), fu = u / 3 - gu, fv = v / 2 - gv, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
  const h = (/** @type {number} */ i, /** @type {number} */ j) => hash01(gu + i, gv + j, salt) * 2 - 1;
  return (h(0, 0) * (1 - su) + h(1, 0) * su) * (1 - sv) + (h(0, 1) * (1 - su) + h(1, 1) * su) * sv;
}
/** How bright the plaster is at (u, v): dark and damp at the foot, sun-faded in the middle, shaded under the cornice, in broad patches. */
function tone(/** @type {Frame} */ F, /** @type {number} */ u, /** @type {number} */ v) {
  const foot = v < 0.7 ? 0.7 + (v / 0.7) * 0.3 : 1, mid = v > 1.2 && v < 2.6 ? 0.05 : 0, top = v > 2.9 ? 1 - (v - 2.9) * 0.28 : 1;
  return foot * top * (1 + mid + macro(u, v, 60 + F.id) * 0.2 + (hash01(u * 1.7, v * 2.3, 61 + F.id) - 0.5) * 0.08);
}

const OFF = 0.02; // the plaster sheet stands this far off the wall's face
/** The plaster of a stretch of wall as a grid of vertex-coloured quads: continuous tone, so patches and fading, never a seam.
 * @param {Sink} s @param {Frame} F @param {number} u0 @param {number} u1 @param {number} cell @param {number[]} rows */
function plaster(s, F, u0, u1, cell, rows) {
  const map = mapOf(F), nc = Math.max(1, Math.round((u1 - u0) / cell)), back = map(0, 2, -2);
  const node = (/** @type {number} */ i, /** @type {number} */ j) => { const u = u0 + ((u1 - u0) * i) / nc; return [map(u, rows[j], OFF), rgb(F.hex, tone(F, u, rows[j]))]; };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nc; i++) {
    const q = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)];
    quad(s, q.map((x) => x[0]), q.map((x) => x[1]), back);
  }
  const seam = rgb(F.hex, 0.88), lit = rgb(F.hex, 1.05); // the lifts of rammed earth: a dark seam with a pale lip above it, every half metre or so
  for (const v of F.id < 2 ? LIFTS : []) { // the lane's walls only
    quad(s, [map(u0, v, OFF + 0.006), map(u1, v, OFF + 0.006), map(u1, v + 0.03, OFF + 0.006), map(u0, v + 0.03, OFF + 0.006)], [seam, seam, seam, seam], back);
    quad(s, [map(u0, v + 0.03, OFF + 0.006), map(u1, v + 0.03, OFF + 0.006), map(u1, v + 0.075, OFF + 0.006), map(u0, v + 0.075, OFF + 0.006)], [lit, lit, lit, lit], back);
  }
}
const LIFTS = [0.95, 1.5, 2.05, 2.6, 3.1];

/** The stone footing, the stepped cornice and (if asked) the pilasters along a stretch of wall.
 * @param {Sink} s @param {Frame} F @param {number} u0 @param {number} u1 @param {number[]} pil where the pilasters stand (u) @param {number} top the cornice's height */
function trim(s, F, u0, u1, pil, top) {
  const map = mapOf(F), hx = STONE[F.id % STONE.length];
  solid(s, map, [u0, u1], [0, 0.34], [0, 0.1], hx, { k: 0.9, g: [0.7, 1], skip: 'bd' }); // the footing, a course of stone, dusty at its foot
  solid(s, map, [u0, u1], [top - 0.3, top - 0.18], [0, 0.12], hx, { k: 1 }); // the lower moulding
  solid(s, map, [u0 - 0.02, u1 + 0.02], [top - 0.18, top], [0, 0.24], hx, { k: 1.05 }); // the cornice, jutting out to throw the rain
  for (const u of pil) {
    solid(s, map, [u - 0.27, u + 0.27], [0, 0.3], [0, 0.26], hx, { k: 0.92, g: [0.7, 1], skip: 'bd' }); // the pilaster's base
    solid(s, map, [u - 0.17, u + 0.17], [0.3, top - 0.3], [0, 0.2], F.hex, { k: 1.12, g: [0.82, 1.05], skip: 'bdt' }); // its shaft, plaster a shade paler than the wall
    solid(s, map, [u - 0.23, u + 0.23], [top - 0.46, top - 0.3], [0, 0.24], hx, { k: 1 }); // its cap, under the cornice
  }
}

/** Where the plaster fell and the bricks show: a ragged dark bed and laid courses of bricks with a few missing at the ends.
 * @param {Sink} s @param {Frame} F @param {number} u @param {number} v @param {number} salt */
function brickPatch(s, F, u, v, salt) {
  const map = mapOf(F), back = map(0, 2, -2), rows = 4, bh = 0.2, bw = 0.4, ru = 1.05, rv = 0.52, cv = v + rows * bh * 0.5, mc = rgb(MORTAR, 1);
  const bed = []; // the bed: a ragged ellipse of dark mortar, a hand-span bigger than the bricks it holds
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, j = 0.9 + hash01(u, i, salt) * 0.2; bed.push(map(u + Math.cos(a) * ru * j, cv + Math.sin(a) * rv * j, 0.03)); }
  const mid = map(u, cv, 0.03);
  for (let i = 0; i < 9; i++) tri(s, mid, bed[i], bed[(i + 1) % 9], [mc, mc, mc], back);
  for (let r = 0; r < rows; r++) {
    const n = r % 2 ? 4 : 5;
    for (let i = 0; i < n; i++) {
      const bu = u - (n * bw) / 2 + i * bw + 0.015, bv = v + r * bh + 0.015, cu = bu + bw / 2 - u, cw = bv + bh / 2 - cv;
      if (hash01(u + i, r, salt + 2) < 0.1 || (Math.abs(cu) + bw / 2) ** 2 / (0.95 * 0.95) + (Math.abs(cw) + bh / 2) ** 2 / (0.5 * 0.5) > 1) continue; // a brick wholly inside the bed; a few missing
      const k = 0.82 + hash01(u, r * 7 + i, salt + 3) * 0.3, hex = BRICK[Math.floor(hash01(i, r, salt + 4) * BRICK.length)], t = rgb(hex, k * 1.08), d = rgb(hex, k * 0.85);
      quad(s, [map(bu, bv, 0.045), map(bu + bw - 0.03, bv, 0.045), map(bu + bw - 0.03, bv + bh - 0.03, 0.045), map(bu, bv + bh - 0.03, 0.045)], [d, d, t, t], back);
    }
  }
}

/** A window: a dark opening, stone jambs, lintel and sill, a blue shutter swung open, and a rain stain running down from the sill.
 * @param {Sink} s @param {Frame} F @param {number} u @param {number} v the opening's bottom @param {number} sign which side the shutter swings */
function windowAt(s, F, u, v, sign) {
  const map = mapOf(F), back = map(0, 2, -2), w = 0.72, h = 0.95, stone = STONE[1];
  quad(s, [map(u - w / 2, v, 0.035), map(u + w / 2, v, 0.035), map(u + w / 2, v + h, 0.035), map(u - w / 2, v + h, 0.035)], [rgb(DARK, 1), rgb(DARK, 1), rgb(DARK, 1.3), rgb(DARK, 1.3)], back); // the dark opening
  for (const e of [-1, 1]) solid(s, map, [u + e * (w / 2) - 0.07 + e * 0.04, u + e * (w / 2) + 0.07 + e * 0.04], [v - 0.02, v + h + 0.02], [0, 0.09], stone, { k: 1, skip: 'bdt' });
  solid(s, map, [u - w / 2 - 0.14, u + w / 2 + 0.14], [v + h, v + h + 0.13], [0, 0.13], stone, { k: 1.05 }); // the lintel
  solid(s, map, [u - w / 2 - 0.16, u + w / 2 + 0.16], [v - 0.09, v - 0.01], [0, 0.22], stone, { k: 1.08 }); // the sill, jutting
  const hinge = u + sign * (w / 2 + 0.02), sw = 0.36, ang = 0.9, du = Math.cos(ang) * sw * sign, dn = Math.sin(ang) * sw; // the shutter: a blue board swung out from the jamb
  solid(s, (a, b, c) => map(hinge + du * a - (dn / sw) * c, b, 0.1 + dn * a + (du / sw) * c), [0, 1], [v, v + h], [0, 0.035], BLUE, { skip: '', k: 1, g: [0.85, 1.05] });
  const x0 = u - 0.2, dark = rgb(F.hex, tone(F, x0, v - 0.1) * 0.7), end = v - 1.05; // the rain stain: dark under the sill, fading to the plaster's own tone
  const fade = (/** @type {number} */ uu) => rgb(F.hex, tone(F, uu, end));
  quad(s, [map(x0, v - 0.1, 0.03), map(x0 + 0.4, v - 0.1, 0.03), map(x0 + 0.32, end, 0.03), map(x0 + 0.08, end, 0.03)], [dark, dark, fade(x0 + 0.32), fade(x0 + 0.08)], back);
}

/** A shop's mouth in the lane's wall: the dark opening under the blue lintel, stone jambs, and two shelves in the dark.
 * @param {Sink} s @param {Frame} F @param {number} u */
function shopMouth(s, F, u, low = false) {
  const map = mapOf(F), back = map(0, 2, -2), dk = rgb(DARK, 1), lt = rgb(0x5a3e2a, 1);
  quad(s, [map(u - 1.0, 0.1, 0.035), map(u + 1.0, 0.1, 0.035), map(u + 1.0, 2.15, 0.035), map(u - 1.0, 2.15, 0.035)], [dk, dk, lt, lt], back);
  for (const e of low ? [] : [-1, 1]) solid(s, map, [u + e * 1.12 - 0.12, u + e * 1.12 + 0.12], [0, 2.2], [0, 0.14], STONE[2], { k: 1, g: [0.75, 1] });
  if (!low) for (const y of [1.6]) solid(s, map, [u - 1.0, u + 1.0], [y, y + 0.05], [0, 0.26], WOOD, { k: 1.1 });
}

/** The lane's two walls and the courtyard's four, as `[frame, u0, u1]` stretches. */
const LANE_W = /** @type {Frame} */ ({ ox: -3.2, oz: 0, ux: 0, uz: 1, nx: 1, nz: 0, hex: WALL[0], id: 0 });
const LANE_E = /** @type {Frame} */ ({ ox: 3.2, oz: 0, ux: 0, uz: 1, nx: -1, nz: 0, hex: WALL[1], id: 1 });
const YARD_W = /** @type {Frame} */ ({ ox: -11.7, oz: 0, ux: 0, uz: 1, nx: 1, nz: 0, hex: WALL[0], id: 2 });
const YARD_E = /** @type {Frame} */ ({ ox: 11.7, oz: 0, ux: 0, uz: 1, nx: -1, nz: 0, hex: WALL[1], id: 3 });
const YARD_N = /** @type {Frame} */ ({ ox: 0, oz: -29.1, ux: 1, uz: 0, nx: 0, nz: 1, hex: WALL[2], id: 4 });
const YARD_SW = /** @type {Frame} */ ({ ox: 0, oz: -8, ux: 1, uz: 0, nx: 0, nz: -1, hex: WALL[0], id: 5 });
const YARD_SE = /** @type {Frame} */ ({ ox: 0, oz: -8, ux: 1, uz: 0, nx: 0, nz: -1, hex: WALL[1], id: 6 });
const TOP = 3.5; // the cornice's top: under the beams and the slats (3.6 m)

/** The lane: its stretches of wall (the west wall is open at the alley and at the plank's doorway). */
const LANE_STRETCH = /** @type {[Frame, number, number][]} */ ([[LANE_W, 12.3, 25.8], [LANE_W, -1.2, 9.7], [LANE_W, -7.6, -2.8], [LANE_E, -7.6, 25.8]]);
const SHOP_U = P.SHOPS.map((k) => /** @type {[Frame, number]} */ ([k.side === 'W' ? LANE_W : LANE_E, k.z]));
/** The windows: [wall, along, height of the opening's foot, side of the shutter]; clear of every shop mouth, doorway and pilaster. */
const WINDOWS = /** @type {[Frame, number, number, number][]} */ ([
  [LANE_W, 22.4, 1.9, 1], [LANE_W, 17.8, 1.9, -1], [LANE_W, 6.2, 1.9, 1],
  [LANE_E, 22, 1.9, -1], [LANE_E, 16.6, 1.9, 1], [LANE_E, 2.2, 1.9, 1],
]);
const BRICKS = /** @type {[Frame, number, number][]} */ ([[LANE_W, 19.8, 0.8], [LANE_E, 19.4, 0.9], [LANE_W, 0.2, 1.0], [LANE_E, 4.8, 0.8], [LANE_W, 8.3, 0.7]]);

/** Pilasters along a stretch: one at each end (the wall's corner stones) and one about every 4.3 m between, never within 1.5 m of a shop mouth or a window.
 * @param {Frame} F @param {number} u0 @param {number} u1 @param {boolean} low */
function pilastersFor(F, u0, u1, low) {
  const n = Math.max(1, Math.round((u1 - u0) / (low ? 10 : 6.2))), out = [];
  const near = (/** @type {number} */ u) => SHOP_U.some(([f, z]) => f === F && Math.abs(z - u) < 1.55) || WINDOWS.some(([f, z]) => f === F && Math.abs(z - u) < 0.9);
  for (let i = 0; i <= n; i++) { const u = i === 0 ? u0 + 0.3 : i === n ? u1 - 0.3 : u0 + ((u1 - u0) * i) / n; if (!near(u)) out.push(u); }
  return out;
}

/** The gate: posts of laid courses, a round arch of voussoirs round a keystone, a cap on each post. `detail` 2 high, 1 low, 0 lite (a plain post and a few big stones).
 * @param {Sink} s @param {number} detail */
function gate(s, detail) {
  const G = P.GATE, r = G.wide / 2 + 0.05, cy = 2.45, rIn = 1.554, ac = 1.646, span = 1.03; // posts to 2.45 m; a low (segmental) arch, its inside 3.2 m at the crown: it sits under the lane's roof slats (3.6 m) and shows
  const map = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ n) => [G.x + u, v, G.z + n];
  const courses = detail === 2 ? 3 : detail === 1 ? 2 : 1, ch = cy / courses;
  for (const sg of [-1, 1]) for (let c = 0; c < courses; c++) {
    const w = 0.42 + (c % 2) * 0.03 + (detail ? hash01(c, sg, 71) * 0.02 : 0), x0 = sg * r - w / 2 + (c % 2 ? sg * 0.02 : 0);
    solid(s, map, [x0, x0 + w], [c * ch, (c + 1) * ch - (detail ? 0.012 : 0)], [-0.36, 0.36], STONE[(c + (sg > 0 ? 1 : 0)) % STONE.length], { skip: '', k: 0.96 + (c % 3) * 0.04, g: c === 0 ? [0.72, 1] : [1, 1] });
  }
  solid(s, map, [-r - 0.3, -r + 0.3], [cy - 0.12, cy + 0.04], [-0.42, 0.42], STONE[2], { skip: '', k: 1.05 }); // the springers: a block each side where the arch starts
  solid(s, map, [r - 0.3, r + 0.3], [cy - 0.12, cy + 0.04], [-0.42, 0.42], STONE[2], { skip: '', k: 1.05 });
  const n = detail === 2 ? 11 : detail === 1 ? 5 : 5, depth = 0.34;
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI / 2 - span + (2 * span * i) / n, a1 = Math.PI / 2 - span + (2 * span * (i + 1)) / n, am = (a0 + a1) / 2, key = i === (n - 1) / 2;
    const ro = rIn + 0.5 + (key ? 0.16 : 0), ri = rIn, ch2 = (ro + ri) / 2, c = Math.cos(am), sn = Math.sin(am), half = ((a1 - a0) / 2) * 0.97;
    const mp = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ nn) => { const R = ch2 + v, t2 = u * half * R; return [G.x + c * R + sn * t2, ac + sn * R - c * t2, G.z + nn]; }; // a wedge: wider at the outside, so the joints close
    solid(s, mp, [-1, 1], [-(ro - ri) / 2, (ro - ri) / 2], [-depth - (key ? 0.04 : 0), depth + (key ? 0.04 : 0)], key ? TERRA : [STONE[0], CREAM, STONE[2], STONE[1]][i % 4], { skip: '', k: key ? 1 : 0.96 + hash01(i, 3, 72) * 0.08 });
  }
}

/** The low wall at the gate's end (1.1 m): a coping that juts out, and courses of cut blocks on the outside, where the follow camera sees it from behind. @param {Sink} s @param {number} detail */
function endWall(s, detail) {
  const z = 26.6, map = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ n) => [u, v, z + n];
  solid(s, map, [-3.75, 3.75], [1.1, 1.22], [-0.9, 0.12], STONE[2], { skip: '', k: 1.06 }); // the coping, jutting over the face
  if (!detail) return;
  const back = [0, 0.5, z - 3], mc = rgb(MORTAR, 1);
  quad(s, [[-3.6, 0.04, z + 0.02], [3.6, 0.04, z + 0.02], [3.6, 1.1, z + 0.02], [-3.6, 1.1, z + 0.02]], [rgb(MORTAR, 0.7), rgb(MORTAR, 0.7), mc, mc], [0, 0.5, z - 3]);
  const rows = detail === 2 ? 3 : 2, bh = 1.06 / rows;
  for (let r = 0; r < rows; r++) {
    const nb = detail === 2 ? 8 : 5, bw = 7.2 / nb, off = (r % 2) * bw * 0.5;
    for (let i = -1; i < nb; i++) {
      const u0 = Math.max(-3.6, -3.6 + i * bw + off + 0.02), u1 = Math.min(3.6, -3.6 + (i + 1) * bw + off - 0.02);
      if (u1 - u0 < 0.1) continue;
      const k = 0.92 + hash01(i, r, 73) * 0.16, hex = STONE[(i + r + 4) % STONE.length], v0 = 0.06 + r * bh, e = rgb(hex, k * 0.85), t = rgb(hex, k * 1.08);
      quad(s, [[u0, v0, z + 0.04], [u1, v0, z + 0.04], [u1, v0 + bh - 0.04, z + 0.04], [u0, v0 + bh - 0.04, z + 0.04]], [e, e, t, t], back);
    }
  }
  solid(s, map, [-3.7, 3.7], [0, 0.1], [0, 0.1], STONE[3], { skip: 'b', k: 0.85 }); // the foot
}

/** Every piece for a rung, as `{ pos, col }` flat arrays; `lite` gives only the gate. Pure and deterministic.
 * @param {'high' | 'low' | 'lite'} rung */
export function buildWalls(rung) {
  /** @type {Sink} */ const s = { pos: [], col: [] };
  const detail = rung === 'high' ? 2 : rung === 'low' ? 1 : 0, low = rung !== 'high';
  /** @type {[string, number][]} */ const marks = [], mark = (/** @type {string} */ n) => marks.push([n, s.pos.length / 9]);
  gate(s, detail); mark("gate");
  endWall(s, detail); mark("end");
  if (rung === 'lite') return { pos: s.pos, col: s.col, tris: s.pos.length / 9, marks };
  const rows = [0.04, 0.6, 2.0, TOP - 0.3], cell = low ? 6 : 3.4;
  for (const [F, u0, u1] of LANE_STRETCH) { plaster(s, F, u0, u1, cell, rows); trim(s, F, u0, u1, low ? [] : pilastersFor(F, u0, u1, low), TOP); }
  mark("lane"); for (const [F, u] of SHOP_U) shopMouth(s, F, u, low); mark("shops");
  WINDOWS.forEach(([F, u, v, sg], i) => { if (!low || i % 2 === 0) windowAt(s, F, u, v, sg); });
  mark("windows"); if (!low) BRICKS.forEach(([F, u, v], i) => brickPatch(s, F, u, v, 80 + i));
  for (const [F, u0, u1] of /** @type {[Frame, number, number][]} */ ([[YARD_W, -29.1, -8.2], [YARD_E, -29.1, -8.2], [YARD_N, -11.7, 11.7], [YARD_SW, -12.2, -3.6], [YARD_SE, 3.6, 12.2]])) {
    plaster(s, F, u0, u1, low ? 9 : 4.8, rows);
    solid(s, mapOf(F), [u0, u1], [TOP - 0.18, TOP], [0, 0.1], STONE[F.id % STONE.length], { k: 1.05 }); // a plain stone coping line under the roof's edge
    solid(s, mapOf(F), [u0, u1], [0, 0.26], [0, 0.07], STONE[F.id % STONE.length], { k: 0.9, g: [0.7, 1] });
  }
  return { pos: s.pos, col: s.col, tris: s.pos.length / 9, marks };
}

/** Adds the one mesh to the scene (the gate on every tier, the walls on all but LITE) and returns it. `tier` is the walk's tier or a rung name.
 * @param {THREE.Scene} scene @param {unknown} tier */
export function addSoukWalls(scene, tier) {
  const g = buildWalls(groundRung(tier));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(g.pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(g.col), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((g.pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, emissive: 0x4a382a }));
  mesh.name = 'souk:landmark';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(mesh);
  return mesh;
}
