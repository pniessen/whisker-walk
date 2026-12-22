// Rock Canyon, rock and bark pass, the built stone: the twelve painted facades and the hall's carved front, weathered the way old plaster and worked sandstone really weather. Damp and dirt at
// the foot (rising damp), dark rain streaks running down from the cornice, patches where the plaster has come away to the stone beneath, a stress crack from each corner of the lintel, a little
// lichen, and a couple of fallen chips at the foot of each facade. Everything lies a centimetre or two proud of the drawn surface it weathers (the same frame as canyonprops.js), so the
// facades, the door, the hall and every collider stay exactly where they were. Shared helpers (chunk, stoneClear) are also used by the wall detail (canyonrock.js). No random number, no clock.
import * as THREE from 'three';
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';
import { add, unit, cross, shade, mixHex } from './canyonsoup.js';

/** @typedef {import('./canyonsoup.js').V3} V3 */
/** @typedef {import('./canyonsoup.js').Soup} Soup */

const STONE = 0xd6b27a, PALE = 0xe2c48f, BARE = 0xc29a66; // BARE: the plaster gone, the stone beneath a shade deeper
const every = (/** @type {number} */ share, /** @type {number} */ k) => share >= 1 || k % 2 === 0;

/** A fallen, angular lump (a boulder or a chip of plaster): a faceted polyhedron with jittered corners, light on top, shadowed and stained below. */
export function chunk(/** @type {Soup} */ s, /** @type {THREE.BufferGeometry} */ g, /** @type {V3} */ c, /** @type {number} */ r, /** @type {number[]} */ sc, /** @type {number} */ yaw, /** @type {number} */ base, /** @type {number} */ seed) {
  const p = g.attributes.position, cs = Math.cos(yaw), sn = Math.sin(yaw), at = /** @type {V3[]} */ ([]), hx = /** @type {number[]} */ ([]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.4 * hash01(Math.round(x * 7) + c[0], Math.round(z * 7) + c[2], seed + Math.round(y * 9));
    at.push([c[0] + (x * cs - z * sn) * k * r * sc[0], c[1] + y * k * r * sc[1], c[2] + (x * sn + z * cs) * k * r * sc[2]]);
    const up = (y + 1) / 2, tone = 0.93 + 0.14 * hash01(i + c[0], c[2], seed + 3);
    hx.push(shade(mixHex(shade(base, 0.68), mixHex(base, 0xe6c895, 0.32), up * up * (3 - 2 * up)), tone));
  }
  for (let i = 0; i < p.count; i += 3) {
    const mid = [(at[i][0] + at[i + 1][0] + at[i + 2][0]) / 3 - c[0], (at[i][1] + at[i + 1][1] + at[i + 2][1]) / 3 - c[1], (at[i][2] + at[i + 1][2] + at[i + 2][2]) / 3 - c[2]];
    s.tri(at[i], at[i + 1], at[i + 2], hx[i], hx[i + 1], hx[i + 2], mid);
  }
}

/** Where fallen stone may lie: off every collider, path and job spot, clear of the water. (x, z) is the stone's nearest point to the floor. */
export function stoneClear(/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders) {
  if (P.pathGap(x, z) < 0.5) return false;
  if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5)) return false;
  if (P.CANYON_POIS.some((q) => Math.hypot(x - q.x, z - q.z) < 2.2) || P.ECHO_STONES.some((q) => Math.hypot(x - q.x, z - q.z) < 1.5)) return false;
  if (Math.hypot(x - P.SPRING.x, z - P.SPRING.z) < P.SPRING.r + 1) return false;
  return !P.CHANNEL.pts.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 1.2);
}

/** The places of the fallen chips at the facades' feet (pure, so a test can read them). */
export function facadeChips(/** @type {readonly { x: number, z: number, r: number }[]} */ colliders) {
  const out = /** @type {{ x: number, y: number, z: number, r: number, f: number }[]} */ ([]);
  P.FACADES.forEach((f, fi) => {
    const facing = P.facadeFacing(f);
    for (let k = 0; k < 2; k++) {
      const r = 0.1 + 0.07 * hash01(f.x, f.z, 90 + k), x = f.x + (hash01(f.x, f.z, 92 + k) - 0.5) * 4.4, z = f.z + facing * (0.45 + 0.15 * hash01(f.x, f.z, 94 + k));
      if (stoneClear(x, z, colliders)) out.push({ x, y: P.relief(x, z) + r * 0.3, z, r, f: fi });
    }
  });
  return out;
}

/** Facade f's frame (the very one canyonprops.js wallFrame stands the facade in): a local point (x along the wall, y up its slope, z out of it) to the world. */
function frameOf(/** @type {{ row: string, x: number, z: number }} */ f) {
  const nz = f.row === 'A' ? -1 : 1, X = [-nz, 0, 0], Y = unit([0, 1, nz * 0.3]), Z = cross(X, Y), o = [f.x, P.relief(f.x, f.z) - 0.2, f.z - nz * 0.15];
  return { at: (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => add(add(add(o, X, x), Y, y), Z, z), out: Z };
}

/** A tapered stain: a dark streak from `top` running down `len`, narrowing, fading into the surface colour at its end. */
function streak(/** @type {Soup} */ s, /** @type {(x: number, y: number, z: number) => V3} */ at, /** @type {V3} */ out, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ len, /** @type {number} */ w, /** @type {number} */ z, /** @type {number} */ base) {
  const dark = shade(base, 0.74);
  s.quad([at(x - w, y, z), at(x + w, y, z), at(x + w * 0.6, y - len, z), at(x - w * 0.6, y - len, z)], [dark, dark, base, base], out);
}

/** A stress crack: a thin dark zigzag from (x, y) going up and outward by `dir`. */
function zigzag(/** @type {Soup} */ s, /** @type {(x: number, y: number, z: number) => V3} */ at, /** @type {V3} */ out, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ dir, /** @type {number} */ z, /** @type {number} */ seed, /** @type {number} */ base) {
  const pts = /** @type {V3[]} */ ([]), L = /** @type {V3[]} */ ([]), R = /** @type {V3[]} */ ([]), cols = /** @type {number[]} */ ([]);
  let px = x, py = y;
  for (let i = 0; i < 4; i++) {
    const w = 0.03 * (1 - i / 4.5);
    pts.push(at(px, py, z)); L.push([-w, 0, 0]); R.push([w, 0, 0]); cols.push(shade(base, 0.38));
    px += dir * (0.06 + 0.16 * hash01(seed, i, 7)); py += 0.12 + 0.1 * hash01(seed, i, 8);
  }
  s.strip(pts, L, R, cols, out);
}

/** The weathering of one facade (about 36 triangles). */
function facade(/** @type {Soup} */ s, /** @type {{ row: string, x: number, z: number }} */ f, /** @type {number} */ fi) {
  const { at, out } = frameOf(f), zf = 0.068, h = (/** @type {number} */ k) => hash01(f.x, f.z, k);
  const xs = [-2.5, -0.9, 0.9, 2.5], top = xs.map((_, i) => 0.45 + 0.55 * h(1 + i)), damp = shade(STONE, 0.58); // rising damp: dark at the ground, ragged on top
  for (let i = 0; i < 3; i++) s.quad([at(xs[i], 0.2, zf), at(xs[i + 1], 0.2, zf), at(xs[i + 1], top[i + 1], zf), at(xs[i], top[i], zf)], [damp, damp, STONE, STONE], out);
  for (const [x, y, len] of [[-1.52, 4.4, 1.3 + 0.9 * h(6)], [0.1 + 0.2 * h(7), 4.4, 1.0 + 0.5 * h(8)], [1.52, 4.4, 1.2 + 0.9 * h(9)]]) streak(s, at, out, x, y, len, 0.12 + 0.07 * h(10), zf, STONE); // rain off the cornice
  const side = h(11) < 0.5 ? -1 : 1; // where the plaster has come away to the stone beneath: ragged patches in the gaps between the columns
  const patch = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ r, /** @type {number} */ k) => {
    const c = [at(cx - r, cy - 0.5 * r, zf), at(cx + r * 0.5, cy - r, zf), at(cx + r, cy + 0.2 * r, zf), at(cx - 0.1 * r, cy + r, zf), at(cx - r * 0.9 + 0.1 * h(k), cy + 0.6 * r, zf)];
    for (let i = 0; i < 3; i++) s.tri(c[0], c[i + 1], c[i + 2], BARE, shade(BARE, 0.9), shade(BARE, 1.05), out);
  };
  patch(1.52 * side, 2.0 + 1.2 * h(12), 0.3 + 0.12 * h(13), 14);
    const lc = mixHex(STONE, 0xb89050, 0.55); // a little crustose lichen high on the panel
  const lx = 1.5 * -side, ly = 3.4 + 0.4 * h(17);
  s.quad([at(lx, ly, zf), at(lx + 0.22, ly + 0.05, zf), at(lx + 0.15, ly + 0.25, zf), at(lx - 0.05, ly + 0.18, zf)], [lc, lc, mixHex(STONE, 0xb89050, 0.3), lc], out);
  void fi;
}

/** The hall's carved front: dirt and a damp, mossy foot, rain from under its cap, patches, a crack from each corner of the lintel, a little lichen (about 45 triangles). */
function hall(/** @type {Soup} */ s) {
  const Hl = P.HALL, y0 = P.TERRACE_Y, zf = Hl.z + Hl.d / 2 + 0.02, out = [0, 0, 1], at = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => [Hl.x + x, y0 + y, z + 0 * x];
  const damp = shade(STONE, 0.58), moss = mixHex(damp, 0x4d5c34, 0.55), cols = [moss, moss, damp, damp], xs = [-2.5, -0.8, 0.8, 2.5], tops = [0.9, 0.5, 0.45, 0.8];
  for (let i = 0; i < 3; i++) s.quad([at(xs[i], 0.0, zf), at(xs[i + 1], 0.0, zf), at(xs[i + 1], tops[i + 1], zf), at(xs[i], tops[i], zf)], [cols[i], cols[i + 1], STONE, STONE], out);
  s.quad([at(-2.5, 3.4, zf), at(2.5, 3.4, zf), at(2.5, 3.0, zf), at(-2.5, 3.0, zf)], [shade(STONE, 0.55), shade(STONE, 0.55), STONE, STONE], out); // the shadow under the cap
  for (const [x, len] of [[-2.15, 1.7], [-1.6, 1.1], [0.0, 0.5], [1.65, 1.4], [2.2, 2.1]]) streak(s, (a, b, c) => at(a, b, c + zf), out, x, 3.0, len, 0.1, 0, STONE);
  for (const [x, y, r] of [[-1.8, 1.4, 0.3], [1.9, 2.3, 0.22]]) {
    const c = [at(x - r, y - 0.5 * r, zf), at(x + r * 0.5, y - r, zf), at(x + r, y + 0.2 * r, zf), at(x - 0.1 * r, y + r, zf), at(x - r * 0.9, y + 0.6 * r, zf)];
    for (let i = 0; i < 3; i++) s.tri(c[0], c[i + 1], c[i + 2], BARE, shade(BARE, 0.9), shade(BARE, 1.05), out);
  }
  zigzag(s, at, out, -1.32, 2.7, -1, zf, 3, STONE); zigzag(s, at, out, 1.32, 2.7, 1, zf, 4, STONE);
  const lc = mixHex(STONE, 0xa9a47a, 0.5);
  for (const [x, y] of [[-1.5, 3.05], [1.1, 1.4]]) s.quad([at(x, y, zf), at(x + 0.2, y + 0.04, zf), at(x + 0.14, y + 0.22, zf), at(x - 0.04, y + 0.15, zf)], [lc, lc, lc, lc], out);
}

/** All the built stone's weathering into the soup: every facade, the hall, and the chips at the facades' feet. `share` is 1 or 0.5. */
export function houseDetail(/** @type {Soup} */ s, /** @type {number} */ share, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders = P.canyonColliders()) {
  P.FACADES.forEach((f, i) => { if (every(share, i)) facade(s, f, i); });
  hall(s);
  const oct = new THREE.OctahedronGeometry(1, 0);
  facadeChips(colliders).forEach((c, i) => { if (every(share, i)) chunk(s, oct, [c.x, c.y, c.z], c.r, [1.2, 0.7, 1], hash01(c.x, c.z, 95) * 6.28, i % 2 ? STONE : PALE, 130 + i); });
  oct.dispose();
}
