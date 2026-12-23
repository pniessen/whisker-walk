// Marrakech Souk beauty pass: the LANDMARK (the gate's arch) and the WALLS. Loaded with the lazy stage (soukstageb.js), never at start-up.
// WHY THESE: an old-town lane in a dry warm country is walled in plastered rammed earth and brick; the plaster skin, the rubble footing and the broken patches are soukrock.js's. What stands proud of that skin is built:
// a stepped stone cornice at the top, pilasters that carry the roof beams, small windows with stone jambs, lintel and sill and blue wooden shutters, shop mouths with stone jambs and a shelf in the dark, and the courtyard doors' stone surrounds.
// The gate is a round arch of cut stone blocks (voussoirs round a keystone) on posts of laid courses, under the lane's roof slats. No sacred building, no
// word, no script, no brand: plain building. ONE merged vertex-coloured mesh (one draw call), no collider, no light, no motion (reduced motion is the same still frame), no random number (hash01 of a piece's place).
// LOW builds about a third (no pilasters or door surrounds, half the windows, plainer shop mouths); LITE builds only the gate, in a plainer shape (the arch is the thing this place is known for: never a hole).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as P from './soukplan.js';
import { groundRung } from './soukground.js';

const WALL = [0xb9783f, 0xb06c3a, 0xc08a50]; // the same three plasters as the stage's walls (soukstageb.js)
const STONE = [0xd9c49a, 0xcdb68c, 0xe0cba2, 0xc9b087]; // cut limestone, honey and cream
export const END_H = 0.3; // the gate's end wall: at 1.1 m it filled the lower half of the arrival and phone views from 2 m behind (world score 2026-12-22); now a kerb the follow camera sees over
export const END_Z = 29.6; // the kerb stands here, 1.2 m behind the arrival camera (z 28.4): in front of it, 2 m off, it still filled the bottom third of the view (world score 2026-12-23); she cannot reach it (the walk ends at z 26 and a row of colliders stands at 26.4)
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

/** The stone footing, the stepped cornice and (if asked) the pilasters along a stretch of wall.
 * @param {Sink} s @param {Frame} F @param {number} u0 @param {number} u1 @param {number[]} pil where the pilasters stand (u) @param {number} top the cornice's height */
function trim(s, F, u0, u1, pil, top, corb = false) {
  const map = mapOf(F), hx = STONE[F.id % STONE.length];
  if (corb) for (let u = u0 + 1.1; u < u1 - 0.6; u += 2.1) { // stone corbels under the moulding, where nothing else hangs: they carry the cornice and throw a row of small shadows
    if (pil.some((p) => Math.abs(p - u) < 0.6) || SHOP_U.some(([f, z]) => f === F && Math.abs(z - u) < 1.5) || WINDOWS.some(([f, z]) => f === F && Math.abs(z - u) < 0.9)) continue;
    solid(s, map, [u - 0.1, u + 0.1], [top - 0.52, top - 0.3], [0, 0.17], hx, { k: 0.95, skip: "bt" });
  }
  solid(s, map, [u0, u1], [top - 0.3, top - 0.18], [0, 0.12], hx, { k: 1 }); // the lower moulding
  solid(s, map, [u0 - 0.02, u1 + 0.02], [top - 0.18, top], [0, 0.24], hx, { k: 1.05 }); // the cornice, jutting out to throw the rain
  for (const u of pil) {
    solid(s, map, [u - 0.27, u + 0.27], [0, 0.3], [0, 0.26], hx, { k: 0.92, g: [0.7, 1], skip: 'bd' }); // the pilaster's base
    solid(s, map, [u - 0.17, u + 0.17], [0.3, top - 0.3], [0, 0.2], F.hex, { k: 1.12, g: [0.82, 1.05], skip: 'bdt' }); // its shaft, plaster a shade paler than the wall
    solid(s, map, [u - 0.23, u + 0.23], [top - 0.46, top - 0.3], [0, 0.24], hx, { k: 1 }); // its cap, under the cornice
  }
}

/** A window: a dark opening, stone jambs, lintel and sill, a blue shutter swung open, and a rain stain running down from the sill.
 * @param {Sink} s @param {Frame} F @param {number} u @param {number} v the opening's bottom @param {number} sign which side the shutter swings */
function windowAt(s, F, u, v, sign) {
  const map = mapOf(F), back = map(0, 2, -2), w = 0.72, h = 0.95, stone = STONE[1];
  quad(s, [map(u - w / 2, v, 0.16), map(u + w / 2, v, 0.16), map(u + w / 2, v + h, 0.16), map(u - w / 2, v + h, 0.16)], [rgb(DARK, 1), rgb(DARK, 1), rgb(DARK, 1.3), rgb(DARK, 1.3)], back); // the dark opening
  for (const e of [-1, 1]) solid(s, map, [u + e * (w / 2) - 0.07 + e * 0.04, u + e * (w / 2) + 0.07 + e * 0.04], [v - 0.02, v + h + 0.02], [0, 0.19], stone, { k: 1, skip: 'bdt' });
  solid(s, map, [u - w / 2 - 0.14, u + w / 2 + 0.14], [v + h, v + h + 0.13], [0, 0.2], stone, { k: 1.05 }); // the lintel
  solid(s, map, [u - w / 2 - 0.16, u + w / 2 + 0.16], [v - 0.09, v - 0.01], [0, 0.28], stone, { k: 1.08 }); // the sill, jutting
  const hinge = u + sign * (w / 2 + 0.02), sw = 0.36, ang = 0.9, du = Math.cos(ang) * sw * sign, dn = Math.sin(ang) * sw; // the shutter: a blue board swung out from the jamb
  solid(s, (a, b, c) => map(hinge + du * a - (dn / sw) * c, b, 0.2 + dn * a + (du / sw) * c), [0, 1], [v, v + h], [0, 0.035], BLUE, { skip: '', k: 1, g: [0.85, 1.05] });
}

/** A shop's mouth in the lane's wall: the dark opening under the blue lintel, stone jambs, and two shelves in the dark.
 * @param {Sink} s @param {Frame} F @param {number} u */
function shopMouth(s, F, u, low = false) {
  const map = mapOf(F), back = map(0, 2, -2), dk = rgb(DARK, 1), lt = rgb(0x5a3e2a, 1);
  quad(s, [map(u - 1.0, 0.1, 0.16), map(u + 1.0, 0.1, 0.16), map(u + 1.0, 2.15, 0.16), map(u - 1.0, 2.15, 0.16)], [dk, dk, lt, lt], back);
  for (const e of low ? [] : [-1, 1]) solid(s, map, [u + e * 1.12 - 0.12, u + e * 1.12 + 0.12], [0, 2.2], [0, 0.2], STONE[2], { k: 1, g: [0.75, 1] });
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
export const LANE_STRETCH = /** @type {[Frame, number, number][]} */ ([[LANE_W, 12.3, 25.8], [LANE_W, -1.2, 9.7], [LANE_W, -7.6, -2.8], [LANE_E, -7.6, 25.8]]);
const SHOP_U = P.SHOPS.map((k) => /** @type {[Frame, number]} */ ([k.side === 'W' ? LANE_W : LANE_E, k.z]));
/** The windows: [wall, along, height of the opening's foot, side of the shutter]; clear of every shop mouth, doorway and pilaster. */
export const WINDOWS = /** @type {[Frame, number, number, number][]} */ ([
  [LANE_W, 22.4, 1.9, 1], [LANE_W, 17.8, 1.9, -1], [LANE_W, 6.2, 1.9, 1],
  [LANE_E, 22, 1.9, -1], [LANE_E, 16.6, 1.9, 1], [LANE_E, 2.2, 1.9, 1],
]);

/** Pilasters along a stretch: one at each end (the wall's corner stones) and one about every 4.3 m between, never within 1.5 m of a shop mouth or a window.
 * @param {Frame} F @param {number} u0 @param {number} u1 @param {boolean} low */
export function pilastersFor(F, u0, u1, low) {
  const n = Math.max(1, Math.round((u1 - u0) / (low ? 10 : 5.2))), out = [];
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

/** The kerb at the gate's end (END_H): a coping that juts out, and courses of cut blocks on the outside, where the follow camera sees it from behind. @param {Sink} s @param {number} detail */
function endWall(s, detail) {
  const z = END_Z + 0.4, map = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ n) => [u, v, z + n];
  solid(s, map, [-3.75, 3.75], [END_H, END_H + 0.08], [-0.9, 0.12], STONE[2], { skip: '', k: 1.06 }); // the coping, jutting over the face
  if (!detail) return;
  const back = [0, 0.5, z - 3], mc = rgb(MORTAR, 1);
  quad(s, [[-3.6, 0.04, z + 0.02], [3.6, 0.04, z + 0.02], [3.6, END_H, z + 0.02], [-3.6, END_H, z + 0.02]], [rgb(MORTAR, 0.7), rgb(MORTAR, 0.7), mc, mc], [0, 0.5, z - 3]);
  const rows = 1, bh = END_H - 0.04; // one course of blocks under the coping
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
  // the plaster's skin, the rubble footing and the broken patches on these faces are soukrock.js's (rock and bark pass): this adds the built things that stand proud of that skin
  for (const [F, u0, u1] of LANE_STRETCH) trim(s, F, u0, u1, low ? [] : pilastersFor(F, u0, u1, low), TOP, !low);
  mark("lane"); for (const [F, u] of SHOP_U) shopMouth(s, F, u, low); mark("shops");
  WINDOWS.forEach(([F, u, v, sg], i) => { if (!low || i % 2 === 0) windowAt(s, F, u, v, sg); });
  mark("windows");
  for (const [F, u0, u1] of /** @type {[Frame, number, number][]} */ ([[YARD_W, -29.1, -8.2], [YARD_E, -29.1, -8.2], [YARD_N, -11.7, 11.7], [YARD_SW, -12.2, -3.6], [YARD_SE, 3.6, 12.2]])) trim(s, F, u0, u1, [], TOP); // the courtyard's walls: the same stepped cornice
  if (!low) for (const F of [YARD_W, YARD_E]) for (const z of [-12, -17, -22, -27]) { // the courtyard's blue doors get stone jambs and a lintel
    const map = mapOf(F);
    for (const e of [-1, 1]) solid(s, map, [z + e * 0.84 - 0.08, z + e * 0.84 + 0.08], [0, 2.3], [0, 0.2], STONE[1], { k: 1, g: [0.75, 1], skip: 'bdt' });
    solid(s, map, [z - 1.0, z + 1.0], [2.2, 2.34], [0, 0.22], STONE[2], { k: 1.05 });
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
