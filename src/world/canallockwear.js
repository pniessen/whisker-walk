// Canal Lock, beauty pass "rock and bark": what the old stone, brick, slate and willow bark LOOK like up close. One merged, vertex-coloured mesh (one draw call, no texture, nothing solid, no light)
// laid just proud of the surfaces canallockbuild.js and canallockscenery.js already draw: dressed stone blocks with lit tops and shaded undersides for the lock and the terrace's walls, rain stains, moss on the
// shaded (north) faces, hairline cracks and lichen; the cottage's brick courses, its slate rows with moss on the north slope and its damp footing; the willows' fissured bark with moss on the north side of each trunk.
// Seeded only (hash01 of the piece's own place, no random number, no clock): the same stones every walk. Nothing moves, so reduced motion is the same still picture.
// Rungs: HIGH all of it; LOW about half (the lock's and the cottage's front faces, every other willow); LITE (no shadows, or rung 5 and below) nothing. Part of the lazy stage (canallockstageb.js).
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./canallockkit.js').Mats} Mats */
/** @typedef {[number, number, number]} V3 */
const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);

/** The rung's amount of weathering: 1 whole, 0.5 about half, 0 none (the lite rungs: no shadows, or rung 5 and below). */
export function wearAmount(/** @type {unknown} */ tierIn) {
  const t = /** @type {{ shadows?: boolean, name?: string, rung?: number } | string | null | undefined} */ (tierIn);
  if (!t) return 1;
  if (typeof t === 'string') return t === 'low' ? 0.5 : 1;
  if (t.shadows === false || (t.rung ?? 0) >= 5) return 0;
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 0.5 : 1;
}

const _a = new THREE.Color(), _b = new THREE.Color();
const mix = (/** @type {number} */ h1, /** @type {number} */ h2, /** @type {number} */ t) => { _a.setHex(h1); _b.setHex(h2); return _a.lerp(_b, t).getHex(); };

/** A heap of coloured, flat-lit triangles that ends as one geometry with the attributes the kit's other pieces carry. */
class Heap {
  /** @type {number[]} */ pos = [];
  /** @type {number[]} */ nor = [];
  /** @type {number[]} */ col = [];
  get tris() { return this.pos.length / 9; }
  /** One triangle; `hint` (a direction it must face) flips the winding when needed. Colours are hex, one per corner. */
  tri(/** @type {V3} */ p, /** @type {V3} */ q, /** @type {V3} */ r, /** @type {V3} */ hint, /** @type {number} */ c0, c1 = c0, c2 = c0) {
    let n = cross(sub(q, p), sub(r, p));
    if (dot(n, hint) < 0) { [q, r, c1, c2] = [r, q, c2, c1]; n = [-n[0], -n[1], -n[2]]; }
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    for (const [v, c] of /** @type {[V3, number][]} */ ([[p, c0], [q, c1], [r, c2]])) {
      this.pos.push(v[0], v[1], v[2]); this.nor.push(n[0] / l, n[1] / l, n[2] / l);
      _c.setHex(c); this.col.push(_c.r, _c.g, _c.b);
    }
  }
  /** A quad a-b-c-d (round the edge), facing `hint`; per-corner colours optional. */
  quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {V3} */ hint, /** @type {number} */ c0, c1 = c0, c2 = c0, c3 = c0) {
    this.tri(a, b, c, hint, c0, c1, c2); this.tri(a, c, d, hint, c0, c2, c3);
  }
  /** A ragged patch (a fan round a centre; radii jittered by hash01 of the place), lying on a surface with normal `n`, tangents `u` and `v`. */
  patch(/** @type {V3} */ o, /** @type {V3} */ n, /** @type {V3} */ u, /** @type {V3} */ v, /** @type {number} */ r, /** @type {number} */ salt, /** @type {number} */ hex, edgeHex = hex, sides = 6) {
    const lift = /** @type {V3} */ ([o[0] + n[0] * 0.004, o[1] + n[1] * 0.004, o[2] + n[2] * 0.004]);
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * 6.2832, a1 = ((i + 1) / sides) * 6.2832;
      const k0 = r * (0.65 + 0.7 * hash01(o[0] + i, o[2] + o[1], salt)), k1 = r * (0.65 + 0.7 * hash01(o[0] + ((i + 1) % sides), o[2] + o[1], salt));
      const e0 = /** @type {V3} */ ([o[0] + (u[0] * Math.cos(a0) + v[0] * Math.sin(a0)) * k0 + n[0] * 0.004, o[1] + (u[1] * Math.cos(a0) + v[1] * Math.sin(a0)) * k0 + n[1] * 0.004, o[2] + (u[2] * Math.cos(a0) + v[2] * Math.sin(a0)) * k0 + n[2] * 0.004]);
      const e1 = /** @type {V3} */ ([o[0] + (u[0] * Math.cos(a1) + v[0] * Math.sin(a1)) * k1 + n[0] * 0.004, o[1] + (u[1] * Math.cos(a1) + v[1] * Math.sin(a1)) * k1 + n[1] * 0.004, o[2] + (u[2] * Math.cos(a1) + v[2] * Math.sin(a1)) * k1 + n[2] * 0.004]);
      this.tri(lift, e0, e1, n, hex, edgeHex, edgeHex);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}
const _c = new THREE.Color();
const sub = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
const dot = (/** @type {V3} */ a, /** @type {V3} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (/** @type {V3} */ a, /** @type {V3} */ b) => /** @type {V3} */ ([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);

// ---- the stone ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const FOOT = 0.28, HIGH_START = 0.48; // the footing course's top, and the next course's foot (see stoneFace)
const STONE = Object.freeze([0x8f8b80, 0x7d7a72, 0x9b9588, 0x74736c, 0x887f6e, 0x7f857c]); // warm and cool greys, a buff one, a greenish one
const MOSS = 0x4d6838, MOSS_LIGHT = 0x6d8744, STAIN = 0x4f4d47, LICHEN = Object.freeze([0xc9c48e, 0xd2a55a, 0xb8c0a0]);

/**
 * A wall face of dressed stone: from (x0, z0) along the wall for `len` metres, facing out by (nx, nz), the rows between the heights in `rows`, each block a little proud with a lit top bevel and a shaded underside.
 * `topAt(x, z)` is how high the wall stands there. `moss` is 0..1 (the shaded faces carry more), `salt` keeps one wall's stones from copying the next. Draws about 4 triangles a block.
 */
export function stoneFace(/** @type {Heap} */ h, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ len, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {readonly number[]} */ rows, /** @type {(x: number, z: number) => number} */ topAt, /** @type {number} */ moss, /** @type {number} */ salt, off = 0.06) {
  const ux = nz, uz = -nx, N = /** @type {V3} */ ([nx, 0, nz]), UP = /** @type {V3} */ ([0, 1, 0]);
  const at = (/** @type {number} */ s, /** @type {number} */ y, /** @type {number} */ o) => /** @type {V3} */ ([x0 + ux * s + nx * o, y, z0 + uz * s + nz * o]);
  const g = 0.035;
  // The cat can stand right up against these walls, so no piece may be tall as well as wide in her height band (test/solidprops.test.js): the footing course stays under 0.3 m, and the next starts over 0.45 m, leaving the wall's own dark stone between.
  /** @type {[number, number][]} */ const courses = [];
  for (let r = 0; r + 1 < rows.length; r++) { if (rows[r] === 0) { courses.push([0, FOOT], [HIGH_START, rows[r + 1]]); } else courses.push([rows[r], rows[r + 1]]); }
  for (let r = 0; r < courses.length; r++) {
    const [y0, y1] = courses[r];
    let s = -hash01(r, salt, 11) * 0.8; // each course starts at a different place: the joints never line up
    for (let i = 0; s < len && i < 40; i++) {
      const w = 0.9 + 0.9 * hash01(i + r * 7, salt, 12), a = Math.max(s, 0), b = Math.min(s + w, len);
      s += w;
      if (b - a < 0.2) continue;
      const mx = x0 + ux * (a + b) / 2, mz = z0 + uz * (a + b) / 2, top = topAt(mx, mz);
      if (top <= y0 + 0.1) continue;
      const yt = Math.min(y1, top);
      const t = hash01(mx, y0 + mz, salt + 13);
      let c = STONE[Math.floor(t * STONE.length) % STONE.length];
      const low = 1 - Math.min(1, y0 / 1.6); // the damp foot of the wall is darker and greener
      c = mix(c, 0x55604a, 0.28 * low * (0.4 + moss));
      const ac = mix(c, 0xe8e2d0, 0.2), bc = mix(c, 0x3a3935, 0.45);
      const L = a + g, R = b - g, B = y0 + g, T = yt - g;
      const cb = mix(c, 0x3a3935, 0.14);
      h.quad(at(L, B, off), at(R, B, off), at(R, T, off), at(L, T, off), N, cb, cb, c, c); // a shade darker at the foot of each block
      if (y1 > FOOT) h.quad(at(L, T, off), at(R, T, off), at(R + 0.0, yt, 0.012), at(L, yt, 0.012), /** @type {V3} */ ([nx, 0.9, nz]), ac); // the top edge catches the light
    }
  }
  const top = (/** @type {number} */ s) => topAt(x0 + ux * s, z0 + uz * s), maxY = rows[rows.length - 1];
  const mid = 0x8a857b, foot = mix(0x4a5e3c, mid, 0.25 * (1 - moss)), band = Math.min(FOOT, topAt(x0 + ux * len / 2, z0 + uz * len / 2) * 0.3);
  h.quad(at(0, 0, off + 0.008), at(len, 0, off + 0.008), at(len, band, off + 0.008), at(0, band, off + 0.008), N, foot, foot, mid, mid); // the damp, green foot of the wall
  if (maxY >= 2.9) h.quad(at(0, maxY - 0.45, off + 0.008), at(len, maxY - 0.45, off + 0.008), at(len, maxY - 0.02, off + 0.008), at(0, maxY - 0.02, off + 0.008), N, mid, mid, mix(mid, STAIN, 0.35), mix(mid, STAIN, 0.35)); // rain runs off the coping and darkens the course under it
  const nStain = Math.round(len / 2.4), SU = /** @type {V3} */ ([ux, 0, uz]);
  for (let i = 0; i < nStain; i++) { // rain streaks run down from the top, dark above and fading out
    const s = ((i + 0.2 + 0.6 * hash01(i, salt, 21)) / nStain) * len, hh = Math.min(top(s), maxY), l = 0.7 + 1.5 * hash01(i, salt, 22), w = 0.03 + 0.045 * hash01(i, salt, 23);
    if (hh < 0.9) continue;
    const dark = mix(0x8a857b, STAIN, 0.3), low = Math.max(HIGH_START + 0.02, hh - l);
    h.quad(at(s - w, low, off + 0.01), at(s + w, low, off + 0.01), at(s + w * 1.3, hh - 0.03, off + 0.01), at(s - w * 1.3, hh - 0.03, off + 0.01), N, 0x8a857b, 0x8a857b, dark, dark);
  }
  const nMoss = Math.round((len / 2) * (0.3 + moss * 1.5));
  for (let i = 0; i < nMoss; i++) { // moss in the damp: low on the wall, thicker on the shaded side
    const s = hash01(i, salt, 31) * len, foot = i % 3 === 0, mr = foot ? 0.05 + 0.05 * hash01(i, salt, 33) : 0.08 + 0.2 * hash01(i, salt, 33) * (0.5 + moss), y = foot ? 0.05 + hash01(i, salt, 32) * 0.06 : HIGH_START + 0.06 + mr * 1.4 + hash01(i, salt, 32) * 0.4 * (0.6 + moss) + (i % 5 === 0 ? 0.5 : 0), p = /** @type {V3} */ ([x0 + ux * s + nx * (off + 0.02), y, z0 + uz * s + nz * (off + 0.02)]);
    if (y > top(s) - 0.15) continue;
    h.patch(p, N, SU, UP, mr, salt + i, hash01(i, salt, 34) > 0.45 ? MOSS : MOSS_LIGHT, 0x6f7f4a, 5);
  }
  for (let i = 0; i < Math.round(len / 2.5); i++) { // lichen, pale rosettes
    const s = hash01(i, salt, 51) * len, y = 0.6 + hash01(i, salt, 52) * 2.2;
    if (y > top(s) - 0.15) continue;
    h.patch(/** @type {V3} */ ([x0 + ux * s + nx * (off + 0.025), y, z0 + uz * s + nz * (off + 0.025)]), N, SU, UP, 0.03 + 0.05 * hash01(i, salt, 53), salt + 60 + i, LICHEN[i % 3], mix(LICHEN[i % 3], 0x8a857b, 0.5), 5);
  }
}

// ---- the lock and the terrace's walls -----------------------------------------------------------------------------------------------------------------------------------------------------
const CH_Z = (P.POUNDS.upper.minZ + P.POUNDS.upper.maxZ) / 2; // the chamber's middle line
const LOCK_ROWS = Object.freeze([0, 0.6, 1.4, 2.2, 3.0]);
function lockWear(/** @type {Heap} */ h, /** @type {number} */ amount) {
  const L = G.BLOCK, w = L.maxX - L.minX, flatTop = () => L.y;
  stoneFace(h, L.minX, L.maxZ + 0.02, w, 0, 1, LOCK_ROWS, flatTop, 0.25, 201); // the south face (towards the towpath): sunnier, drier
  const hz = CH_Z - P.LOCK.chamberW / 2; // the chamber's mouth is 2.6 m wide, down the middle: the lock's two ends are a stone wall each side of it, seen from both pounds
  const hb = CH_Z + P.LOCK.chamberW / 2;
  stoneFace(h, L.minX - 0.02, L.minZ, hz - L.minZ, -1, 0, LOCK_ROWS, flatTop, 0.5, 203);
  stoneFace(h, L.minX - 0.02, hb, L.maxZ - hb, -1, 0, LOCK_ROWS, flatTop, 0.5, 204);
  if (amount < 1) return;
  stoneFace(h, L.maxX + 0.02, L.maxZ, L.maxZ - hb, 1, 0, LOCK_ROWS, flatTop, 0.5, 205);
  stoneFace(h, L.maxX + 0.02, hz, hz - L.minZ, 1, 0, LOCK_ROWS, flatTop, 0.5, 206);
  stoneFace(h, L.maxX, L.minZ - 0.02, w, 0, -1, LOCK_ROWS, flatTop, 1, 202); // the north face: always in shade, the greenest
  for (let i = 0; i < 9; i++) { // lichen and a few mossy tufts along the coping's top
    const x = L.minX + 0.5 + hash01(i, 1, 211) * (w - 1), z = i % 2 ? L.maxZ - 0.1 : L.minZ + 0.1, y = L.y + 0.106;
    h.patch([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1], 0.07 + 0.1 * hash01(i, 2, 212), 220 + i, i % 4 === 0 ? MOSS : LICHEN[i % 3], mix(0xa09b8f, LICHEN[i % 3], 0.4), 6);
  }
}
function terraceWear(/** @type {Heap} */ h) {
  const T = G.TERRACE, s = G.STAIR_RUN;
  const rows = [0, 0.6, 1.2, 1.8, 2.4];
  const topAt = (/** @type {number} */ dx, /** @type {number} */ dz) => (/** @type {number} */ x, /** @type {number} */ z) => gy(x + dx, z + dz);
  stoneFace(h, s.x0, G.LAWN.z1 + 0.15, T.minX - s.x0, 0, 1, rows, topAt(0, -0.2), 0.3, 231, 0.045); // the lawn's south face beside the stairs
}

// ---- the cottage: brick, slate, damp -------------------------------------------------------------------------------------------------------------------------------------------------------
const BRICK = Object.freeze([0x9a4f3c, 0xb06450, 0x8c4636, 0xa5583f, 0x7d4034, 0xb8715a, 0x6f3a30]); // red, orange, burnt, a few dark
const MORTAR = 0xd2c6a8;
function cottageBrick(/** @type {Heap} */ h, /** @type {boolean} */ front) {
  const C = P.COTTAGE, y0 = gy(C.x, C.z), wallH = 2.7, bh = 0.3, bw = 0.62;
  /** @type {[number, number, number, number, number, [number, number, number, number][]][]} */ // [x0, z0, nx, nz, len, holes[s0, s1, y0, y1]]
  const faces = [[C.x + C.w / 2, C.z - C.d / 2, 0, -1, C.w, [[C.w / 2 - 0.75, C.w / 2 + 0.75, -1, 2.25], [C.w / 2 - 3.5, C.w / 2 - 2.1, 0.85, 2.15], [C.w / 2 + 2.1, C.w / 2 + 3.5, 0.85, 2.15]]]];
  if (!front) faces.push([C.x - C.w / 2, C.z - C.d / 2, -1, 0, C.d, []]);
  if (false) faces.push([C.x - C.w / 2, C.z + C.d / 2, 0, 1, C.w, [[C.w / 2 - 3.4, C.w / 2 - 2.2, 0.85, 2.15], [C.w / 2 - 0.6, C.w / 2 + 0.6, 0.85, 2.15], [C.w / 2 + 2.2, C.w / 2 + 3.4, 0.85, 2.15]]], [C.x - C.w / 2, C.z - C.d / 2, -1, 0, C.d, []], [C.x + C.w / 2, C.z + C.d / 2, 1, 0, C.d, []]);
  faces.forEach(([x0, z0, nx, nz, len, holes], f) => {
    const ux = nz, uz = -nx, N = /** @type {V3} */ ([nx, 0, nz]), P0 = (/** @type {number} */ s, /** @type {number} */ y, /** @type {number} */ o) => /** @type {V3} */ ([x0 + ux * s + nx * o, y0 + y, z0 + uz * s + nz * o]);
    // the mortar: one pale sheet behind the bricks, so the joints read as pale lines; it stops at the damp foot, which is darker
    h.quad(P0(0, 0, 0.02), P0(len, 0, 0.02), P0(len, wallH, 0.02), P0(0, wallH, 0.02), N, 0xa0836f, 0xa0836f, MORTAR, MORTAR);
    for (let r = 0; r < Math.floor(wallH / bh); r++) {
      let s = -(r % 2) * bw / 2;
      for (let i = 0; s < len && i < 30; i++, s += bw) {
        let a = Math.max(s, 0), b = Math.min(s + bw, len);
        const ya = r * bh, yb = ya + bh;
        for (const [hs0, hs1, hy0, hy1] of holes) { // a brick beside a door or window is cut short against its frame
          if (yb <= hy0 - 0.06 || ya >= hy1 + 0.06 || b <= hs0 - 0.06 || a >= hs1 + 0.06) continue;
          if (a < hs0 - 0.06) b = Math.min(b, hs0 - 0.06); else a = Math.max(a, hs1 + 0.06);
        }
        if (b - a < 0.12) continue;
        let c = BRICK[Math.floor(hash01(i + r * 13, f, 301) * BRICK.length) % BRICK.length];
        if (ya < 0.55) c = mix(c, 0x3a3a30, 0.35 * (1 - ya / 0.55)); // damp at the foot
        if (hash01(i, r + f * 9, 302) < 0.07) c = mix(c, 0x2e2a2a, 0.5); // a glazed, blackened header
        const g = 0.022;
        h.quad(P0(a + g, ya + g, 0.034), P0(b - g, ya + g, 0.034), P0(b - g, yb - g, 0.034), P0(a + g, yb - g, 0.034), N, c, c, mix(c, 0xffffff, 0.06), mix(c, 0xffffff, 0.06));
      }
    }
    for (let i = 0; i < 2; i++) { // a damp patch under the eaves, and white salt bloom
      const s = hash01(i, f, 311) * len, y = 0.2 + hash01(i, f, 312) * 2.2;
      if (holes.some(([hs0, hs1, hy0, hy1]) => s > hs0 - 0.4 && s < hs1 + 0.4 && y > hy0 - 0.4 && y < hy1 + 0.4)) continue;
      h.patch(P0(s, y, 0.06), N, [ux, 0, uz], [0, 1, 0], 0.12 + 0.14 * hash01(i, f, 313), 320 + i, i % 2 ? 0x7d4034 : 0x94503f, 0x9a5a48, 5);
    }
  });
}
function cottageRoof(/** @type {Heap} */ h, /** @type {number} */ amount) {
  const C = P.COTTAGE, y0 = gy(C.x, C.z) + 2.7, W = C.d + 1.4, H = 2.3, hw = W / 2, len = C.w + 0.8, x0 = C.x - len / 2;
  const slen = Math.hypot(hw, H), ny = hw / slen, nz = H / slen;
  for (const side of amount < 1 ? [-1] : [-1, 1]) { // -1: the north slope (the garden side, in shade, mossier); 1: the south slope
    const N = /** @type {V3} */ ([0, ny, side * nz]);
    const pt = (/** @type {number} */ x, /** @type {number} */ t, /** @type {number} */ o) => /** @type {V3} */ ([x, y0 + H * t + ny * o, C.z + side * hw * (1 - t) + side * nz * o]);
    const rows = side < 0 ? 12 : 6, per = side < 0 ? 5 : 2; // the south slope is seen from behind: long courses only
    for (let r = 0; r < rows; r++) {
      const t0 = r / rows + 0.002, t1 = (r + 1) / rows - 0.006;
      for (let i = 0; i < per; i++) {
        const xa = x0 + (i / per) * len + (r % 2) * 0.4 - 0.4, xb = xa + len / per - 0.03, a = Math.max(xa, x0), b = Math.min(xb, x0 + len);
        if (b - a < 0.2) continue;
        const k = hash01(i + r * 5, side, 401);
        let c = mix(0x4f5a66, 0x7a8590, k);
        if (side < 0) c = mix(c, 0x56704a, 0.22 * hash01(i, r, 402)); // green in the damp
        else c = mix(c, 0x80786a, 0.12 * hash01(i, r, 403)); // sun-bleached
        h.quad(pt(a, t0, 0.03), pt(b, t0, 0.03), pt(b, t1, 0.03), pt(a, t1, 0.03), N, mix(c, 0x20262c, 0.18), mix(c, 0x20262c, 0.18), c, c); // each row dark at its lower edge, lighter at its top
        h.quad(pt(a, t0, 0.012), pt(b, t0, 0.012), pt(b, t0, 0.055), pt(a, t0, 0.055), /** @type {V3} */ ([0, -0.4, side * 0.9]), 0x1c2126); // the lip of each row, in its own shadow
      }
    }
    for (let i = 0, n = side < 0 ? 7 : 3; i < n; i++) { // moss on the slope (thick on the north one, dull green over the slate), lichen on the sunny one
      const t = 0.08 + hash01(i, side, 411) * 0.8, x = x0 + 0.3 + hash01(i, side, 412) * (len - 0.6), k = 0.18 * (0.7 + hash01(i, side, 413));
      h.patch(pt(x, t, 0.05), N, [1, 0, 0], [0, nz, -side * ny], k * (side < 0 ? 1.6 : 0.8), 420 + i, side < 0 ? 0x5d6e46 : LICHEN[i % 3], side < 0 ? 0x4a5a40 : 0x9a9a82, 5);
    }
    for (const [dx, hex] of /** @type {[number, number][]} */ ([[0, 0x3e444a]])) h.quad(pt(x0 - 0.05 + dx, 0.985, 0.075), pt(x0 + len + 0.05, 0.985, 0.075), pt(x0 + len + 0.05, 1, 0.075), pt(x0 - 0.05, 1, 0.075), N, hex); // the ridge tiles
  }
}

// ---- the willows' bark ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
function willowBark(/** @type {Heap} */ h, /** @type {number} */ every) {
  P.willows().forEach((t, wi) => {
    if (wi % every) return;
    const y = gy(t.x, t.z), s = t.s, r = (/** @type {number} */ k) => (0.34 - 0.14 * k) * s * 0.97; // the trunk is a cone 0.34 s at the foot to 0.2 s at 2 s
    const ring = (/** @type {number} */ ang, /** @type {number} */ k) => /** @type {V3} */ ([t.x + Math.cos(ang) * r(k), y + 2.0 * s * k, t.z + Math.sin(ang) * r(k)]);
    const out = (/** @type {number} */ ang) => /** @type {V3} */ ([Math.cos(ang), 0, Math.sin(ang)]);
    for (let i = 0; i < 3; i++) { // long fissures, twisting a little, dark in the cracks and lit on the ridge beside each
      const a = (i / 3) * 6.2832 + hash01(wi, i, 501) * 0.8, tw = (hash01(wi, i, 502) - 0.5) * 0.7, k0 = hash01(wi, i, 503) * 0.2, k1 = 0.7 + hash01(wi, i, 504) * 0.3, d = 0.11 / (0.6 + 0.4 * s);
      const o = out(a + tw / 2);
      h.quad(ring(a - d * 0.4, k0), ring(a + d * 0.4, k0), ring(a + tw + d * 0.25, k1), ring(a + tw - d * 0.25, k1), o, 0x2e251b, 0x2e251b, 0x4a3b2c, 0x4a3b2c);
      h.quad(ring(a + d * 0.5, k0 + 0.02), ring(a + d * 1.9, k0 + 0.02), ring(a + tw + d * 1.7, k1 - 0.03), ring(a + tw + d * 0.4, k1 - 0.03), o, 0x8d7a60, 0x7d6c55, 0x94836a, 0x94836a);
    }
    for (let i = 0; i < 2; i++) { // moss on the north side (towards -z), climbing the foot of the trunk
      const a = -1.5708 + (i - 0.5) * 0.7, k1 = 0.18 + hash01(wi, i, 511) * 0.2;
      h.quad(ring(a - 0.3, 0.0), ring(a + 0.3, 0.0), ring(a + 0.22, k1), ring(a - 0.22, k1), out(a), 0x5c7a42, 0x5c7a42, 0x7a8f4c, 0x7a8f4c);
    }
  });
}

/** Everything the weathering is, into one bucket of `kit` (one draw call). `tier` is the walk's quality (a name, or a tier object). Returns the triangle count. */
export function drawWear(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {unknown} */ tier = null) {
  const amount = wearAmount(tier);
  if (amount <= 0) return 0;
  const h = new Heap();
  lockWear(h, amount);
  if (amount >= 1) terraceWear(h);
  cottageBrick(h, amount < 1);
  cottageRoof(h, amount);
  willowBark(h, amount < 1 ? 2 : 1);
  if (h.tris === 0) return 0;
  kit.put('wear', M.paint, h.geometry(), { noCast: true });
  return h.tris;
}

/** The triangle count of `drawWear` at an amount (for the contract and the budget notes). */
export function wearTriangles(/** @type {unknown} */ tier = null) {
  /** @type {{ n: number }} */ const out = { n: 0 };
  const fake = /** @type {K.Kit} */ (/** @type {unknown} */ ({ put: (/** @type {string} */ _k, /** @type {unknown} */ _m, /** @type {THREE.BufferGeometry} */ g) => { out.n += g.attributes.position.count / 3; } }));
  drawWear(fake, /** @type {Mats} */ ({ paint: /** @type {THREE.Material} */ (/** @type {unknown} */ (null)) }), tier);
  return out.n;
}
