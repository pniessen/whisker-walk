// Red Rock Desert, rock and bark (a beauty pass): the texture of the big stone. Replaces the stacked drums, plain boxes and cylinder mesas of the stage with real sandstone shapes: tall rock whose layers
// stand out where the hard ones jut and the soft ones recess, with dusty ledges, gullies running down the face, dark varnish streaks, pale lichen near the foot and a worn flat cap; fins as slabs with the same
// layers and a chipped crest; far mesas as terraced, gullied blocks. All drawn into the stage's own buckets (no new draw call, no new collider): every shape stays inside the plan's collider circle.
// Pure geometry from hash01 of the piece's own numbers (the same rock every walk); no random number, no clock. Lazy: it is imported by redrockdesertstageb.js only.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const SAND = 0xd8b088; // the dust that gathers on every ledge and at every foot (P.LOOK.sand)
const LICHEN = 0xa39a6a; // pale grey-green crust lichen
const _c = new THREE.Color(), _d = new THREE.Color();

/** @typedef {{ p: number[], c: number[] }} Soup */
/** @typedef {[number, number, number, number, number, number]} Vert x, y, z, then the colour's three channels */

/** A vertex colour: the palette colour `hex` times `tone`, mixed `dust` of the way to `to`, then `shade` times that (all in the working colour space, as K.paint does). */
function col(/** @type {number} */ hex, tone = 1, dust = 0, to = SAND, shade = 1) {
  _c.setHex(hex);
  if (dust) { _d.setHex(to); _c.lerp(_d, dust); }
  const k = tone * shade;
  return /** @type {[number, number, number]} */ ([_c.r * k, _c.g * k, _c.b * k]);
}

function tri(/** @type {Soup} */ s, /** @type {Vert} */ a, /** @type {Vert} */ b, /** @type {Vert} */ c) {
  for (const v of [a, b, c]) { s.p.push(v[0], v[1], v[2]); s.c.push(v[3], v[4], v[5]); }
}
/** A triangle wound so its face looks along (dx, dy, dz). */
function triFacing(/** @type {Soup} */ s, /** @type {Vert} */ a, /** @type {Vert} */ b, /** @type {Vert} */ c, /** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ dz) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const n = (uy * vz - uz * vy) * dx + (uz * vx - ux * vz) * dy + (ux * vy - uy * vx) * dz;
  if (n >= 0) tri(s, a, b, c); else tri(s, a, c, b);
}

/** The flat-shaded, painted, non-indexed geometry a Kit bucket can merge (position, normal, uv, colour). */
function finish(/** @type {Soup} */ s) {
  const n = s.p.length / 3, nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) {
    const a = i * 3, ux = s.p[a + 3] - s.p[a], uy = s.p[a + 4] - s.p[a + 1], uz = s.p[a + 5] - s.p[a + 2], vx = s.p[a + 6] - s.p[a], vy = s.p[a + 7] - s.p[a + 1], vz = s.p[a + 8] - s.p[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    for (let k = 0; k < 3; k++) { nor[a + k * 3] = nx; nor[a + k * 3 + 1] = ny; nor[a + k * 3 + 2] = nz; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.p), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(s.c), 3));
  return g;
}

/**
 * One tall block of layered sandstone (a butte, a mesa): `layers` strata, each a wall that juts or recesses a little (hard and soft rock), a dusty ledge between them, gullies and
 * dark varnish streaks running down the columns, lichen near the foot, a sandy flare buried at the foot and a worn pale cap. The foot never passes `r * (1 + flare)`.
 */
export function towerGeometry(/** @type {{ x: number, z: number, r: number, h: number, segs: number, layers: number, palette: number[], salt: number, flare?: number, taper?: number, grit?: number, hard?: number, lichen?: number, streak?: number, vary?: number, band?: number, phase?: number, lift?: number }} */ o) {
  const { x, z, r, h, segs, layers, palette, salt, flare = 0, taper = 0.12, grit = 0.07, hard = 0.05, lichen = 0, streak = 0.2, vary = 1, band = 0.06, phase = o.salt, lift = 1 } = o;
  const th = Array.from({ length: layers }, (_, k) => 0.7 + hash01(salt, k, 1) * 0.8), sum = th.reduce((a, b) => a + b, 0);
  const ys = [0]; for (let k = 0; k < layers; k++) ys.push(ys[k] + (h * th[k]) / sum);
  const flareH = flare ? Math.min(0.4, h * 0.05) : 0;
  /** @type {{ y: number, scale: number, layer: number, role: 'flare' | 'lower' | 'upper' }[]} */ const rings = [];
  const layerScale = (/** @type {number} */ k) => (1 - taper * ((ys[k] + ys[k + 1]) / 2 / h)) * (1 + (k === 0 ? -Math.abs(hash01(salt, k, 2) - 0.5) * 2 * hard : (hash01(salt, k, 2) - 0.5) * 2 * hard * 2)) * (k === layers - 1 ? 1.03 : 1); // the foot never juts past its collider; the rock above may
  if (flare) rings.push({ y: -0.05, scale: 1 + flare, layer: 0, role: 'flare' });
  for (let k = 0; k < layers; k++) {
    rings.push({ y: k === 0 ? (flare ? flareH : -0.05) : ys[k], scale: layerScale(k), layer: k, role: 'lower' });
    rings.push({ y: ys[k + 1], scale: layerScale(k) * (k === layers - 1 ? 0.97 : 1), layer: k, role: 'upper' });
  }
  const colN = Array.from({ length: segs }, (_, i) => hash01(i * 1.7, salt, 3)); // each column's own character: low is a gully, high a rib
  const jit = Array.from({ length: segs }, (_, i) => hash01(i * 2.3, salt, 4) - 0.5);
  const streakI = Array.from({ length: segs }, (_, i) => hash01(i * 5.9, salt, 6) > 1 - streak);
  const lichI = Array.from({ length: segs }, (_, i) => hash01(i * 5.3, salt, 8) > 1 - lichen);
  const ledgeOf = /** @type {WeakMap<Vert, number[]>} */ (new WeakMap()); // each vertex's colour as the dusty ledge it also is
  const grid = rings.map((rg, j) => Array.from({ length: segs + 1 }, (_, ii) => {
    const i = ii % segs, a = ((i + jit[i] * 0.45) / segs) * Math.PI * 2, k = rg.layer, lay = hash01(i * 3.1, salt, k + 5);
    let off = ((colN[i] - 0.5) * 0.6 + (lay - 0.5) * 0.4) * 2 * grit * (k > 0 && rg.role !== 'flare' ? 1.7 : 1); // the ribs and gullies stand out most up the face
    if (k === 0 && rg.role !== 'flare') off = -Math.abs(off) * 1.6; // at the foot the gullies cut in and nothing juts out past the collider
    if (rg.role === 'flare') off *= 0.5; else if (rg.role === 'upper') off += (hash01(i * 1.3, salt, k + 40) - 0.5) * grit * 0.5;
    const R = r * rg.scale * (1 + off), yf = Math.max(0, rg.y) / h;
    let tone = lift + ((colN[i] - 0.5) * 0.22 + (lay - 0.5) * 0.12) * vary, dust = 0, to = SAND, shade = 1;
    if (colN[i] < 0.22) shade *= 0.88; // the gully's shadow
    if (streakI[i] && k > 0) shade *= 0.6 + 0.32 * (1 - yf); // desert varnish: dark streaks hang from the top
    if (rg.role === 'lower' && k > 0) shade *= 0.92; // and the foot of a wall sits in its own shade
    if (rg.role === 'flare') { dust = 0.6; shade *= 0.95; } else if (j === 1 && flare) dust = 0.28;
    if (lichI[i] && k < 2 && rg.role !== 'flare') { dust = 0.26; to = LICHEN; }
    tone *= k % 2 ? 1 - band : 1 + band * 0.4; // a darker, softer band between the lighter ones
    const [cr, cg, cb] = col(palette[(phase + k) % palette.length], tone, dust, to, shade);
    const [lr, lg, lb] = col(palette[(phase + k) % palette.length], tone * 1.04, 0.5, SAND, shade > 0.9 ? 1 : 0.9); // the dusty ledge the wall above stands on
    const v = /** @type {Vert} */ ([x + Math.cos(a) * R, rg.y, z - Math.sin(a) * R, cr, cg, cb]);
    ledgeOf.set(v, [lr, lg, lb]);
    return v;
  }));
  const asLedge = (/** @type {Vert} */ v) => /** @type {Vert} */ ([v[0], v[1], v[2], ...(ledgeOf.get(v) ?? [v[3], v[4], v[5]])]);
  /** @type {Soup} */ const s = { p: [], c: [] };
  for (let j = 0; j + 1 < rings.length; j++) {
    for (let i = 0; i < segs; i++) {
      const ledge = rings[j].role === 'upper' && rings[j + 1].role === 'lower', q = (/** @type {Vert} */ v) => (ledge ? asLedge(v) : v);
      tri(s, q(grid[j][i]), q(grid[j][i + 1]), q(grid[j + 1][i]));
      tri(s, q(grid[j][i + 1]), q(grid[j + 1][i + 1]), q(grid[j + 1][i]));
    }
  }
  const top = grid[rings.length - 1], capY = h + 0.04; // the worn cap: pale, a touch domed and lichened
  const mid = /** @type {Vert} */ ([x, capY, z, ...col(palette[(phase + layers - 1) % palette.length], 1.02, 0.4, LICHEN, 0.98)]);
  for (let i = 0; i < segs; i++) {
    const a = top[i], b = top[i + 1], pale = (/** @type {Vert} */ v) => /** @type {Vert} */ ([v[0], v[1], v[2], v[3] * 1.1 + 0.02, v[4] * 1.08 + 0.015, v[5] * 1.05 + 0.01]);
    tri(s, pale(a), pale(b), mid);
  }
  return finish(s);
}

/**
 * One fin: a long slab of layered rock, `w` wide at most (so it stays inside its collider row), `h` high, lowered and narrowed at its ends, its layers recessing and jutting, its crest chipped
 * station by station, dark varnish streaks and lichen low on the face. `zMin` to `zMax` along z; the top is the pale cat-sized ground (`topHex`).
 */
export function finGeometry(/** @type {{ x: number, zMin: number, zMax: number, w: number, h: number, stations: number, palette: number[], topHex: number, salt: number }} */ o) {
  const { x, zMin, zMax, w, h, stations: S, palette, topHex, salt } = o, L = 3;
  const th = Array.from({ length: L }, (_, k) => 0.8 + hash01(salt, k, 11) * 0.6), sum = th.reduce((a, b) => a + b, 0);
  const fr = [0]; for (let k = 0; k < L; k++) fr.push(fr[k] + th[k] / sum);
  const m = Array.from({ length: L }, (_, k) => 0.84 + hash01(salt, k, 12) * 0.16); // the layer's half width as a share of the widest
  const rows = /** @type {{ f: number, k: number, role: 'foot' | 'lower' | 'upper' | 'crest' }[]} */ ([{ f: -0.04, k: 0, role: 'foot' }]);
  for (let k = 0; k < L; k++) { rows.push({ f: k === L - 1 ? 0.93 : fr[k + 1], k, role: 'upper' }); if (k + 1 < L) rows.push({ f: fr[k + 1], k: k + 1, role: 'lower' }); }
  rows.push({ f: 1, k: L - 1, role: 'crest' }); // the crest is rounded off: a narrower, paler top
  const streakS = Array.from({ length: S }, (_, s) => hash01(s * 3.7, salt, 13) > 0.78);
  /** @type {Vert[][][]} */ const V = [];
  for (let s = 0; s < S; s++) {
    const end = s === 0 || s === S - 1, z = zMin + ((zMax - zMin) * s) / (S - 1);
    const hw = (w / 2) * (end ? 0.82 : 0.9 + hash01(s, salt, 14) * 0.1), topY = h * (end ? 0.92 : 1 - hash01(s, salt, 15) * 0.1);
    const sway = (hash01(s, salt, 20) - 0.5) * (end ? 0.04 : 0.14); // the fin is not a straight plank
    V.push(rows.map((rw, j) => [-1, 1].map((side) => {
      const wob = 1 - hash01(s * 1.9 + side, salt, 16 + rw.k) * 0.22, half = Math.min(w / 2 - Math.abs(sway), hw * m[rw.k] * wob * (rw.role === 'crest' ? 0.72 : 1));
      const y = rw.f * topY, up = rw.role === 'upper';
      let tone = 1.06 + (hash01(s, salt, 17 + rw.k) - 0.5) * 0.34, dust = up ? 0.04 : 0, shade = 1, to = SAND;
      if (streakS[s] && rw.k > 0) shade *= 0.62 + 0.3 * (1 - rw.f);
      if (rw.role === 'lower') shade *= 0.92;
      if (rw.k === 0 && hash01(s * 2.1 + side, salt, 18) > 0.5) { dust = 0.38; to = LICHEN; }
      if (j === rows.length - 1) { const [r0, g0, b0] = col(topHex, 1 + (hash01(s, salt, 19) - 0.5) * 0.12, 0.12); return /** @type {Vert} */ ([x + sway + side * half, y, z, r0, g0, b0]); }
      if (rw.k % 2) tone *= 0.95;
      const [cr, cg, cb] = col(palette[(salt + rw.k) % palette.length], tone, dust, to, shade);
      return /** @type {Vert} */ ([x + sway + side * half, y, z, cr, cg, cb]);
    })));
  }
  const top = rows.length - 1;
  /** @type {Soup} */ const sp = { p: [], c: [] };
  for (let s = 0; s + 1 < S; s++) {
    for (let j = 0; j + 1 < rows.length; j++) {
      for (const side of [0, 1]) { // 0 the west face (looks -x), 1 the east (looks +x)
        const A = V[s][j][side], B = V[s + 1][j][side], C = V[s][j + 1][side], D = V[s + 1][j + 1][side], dir = side ? 1 : -1;
        const ledge = rows[j + 1].f === rows[j].f, dy = ledge ? (Math.abs(C[0] - x) < Math.abs(A[0] - x) ? 1 : -1) : 0; // a step inward faces up, outward faces down
        triFacing(sp, A, B, C, ledge ? 0 : dir, dy, 0);
        triFacing(sp, B, D, C, ledge ? 0 : dir, dy, 0);
      }
    }
    triFacing(sp, V[s][top][0], V[s + 1][top][0], V[s][top][1], 0, 1, 0);
    triFacing(sp, V[s + 1][top][0], V[s + 1][top][1], V[s][top][1], 0, 1, 0);
  }
  for (const [s, dz] of /** @type {[number, number][]} */ ([[0, -1], [S - 1, 1]])) { // the two ends: one fan each over the loop up the west face and down the east
    const loop = [...V[s].map((r) => r[0]), ...V[s].map((r) => r[1]).reverse()], n = loop.length;
    const mean = [3, 4, 5].map((c) => (loop.reduce((a, v) => a + v[c], 0) / n) * 0.9); // an end is one worn face: a single tone
    const flat = loop.map((v) => /** @type {Vert} */ ([v[0], v[1], v[2], mean[0], mean[1], mean[2]]));
    for (let i = 1; i + 1 < n; i++) triFacing(sp, flat[0], flat[i], flat[i + 1], 0, 0, dz);
  }
  return finish(sp);
}

const STRATA = [0x9a4a32, 0xb0563a, 0xc06a44, 0xa8503a, 0xbd6a46]; // the rock's bands, dark foot to pale top (the stage's own)
const BUTTE = [0x9a4430, 0xbd6a3a, 0xa44a32, 0xb86e46, 0xb0523a]; // a butte's layers: maroon silt, orange sandstone, red, a buff band, rust
const MESA = [0xd2a597, 0xc79a8d, 0xbf9290, 0xcdb0a4]; // far mesas in haze

/** Every butte the plan names, as layered rock standing on its own collider circle (the foot reaches 1.1 r at most, as the old drums did). */
export function addButtes(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M, /** @type {{ x: number, z: number, r: number, h: number }[]} */ buttes) {
  buttes.forEach((t, i) => kit.put('buttes', M.paint, towerGeometry({ x: t.x, z: t.z, r: t.r, h: t.h, segs: 12, layers: 6, palette: BUTTE, salt: 10 + i, phase: i * 2, flare: 0.04, taper: 0.12, grit: 0.09, hard: 0.05, band: 0.08, lichen: 0.25, streak: 0.3, vary: 1.9 })));
}

/** The six fins as layered slabs, never wider than the plan's `w` (so never wider than their collider row). */
export function addFins(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M, /** @type {{ cols: readonly number[], minZ: number, maxZ: number, w: number, h: number }} */ F) {
  const half = (Math.abs(F.maxZ - F.minZ) + F.w) / 2, cz = (F.minZ + F.maxZ) / 2;
  F.cols.forEach((x, i) => kit.put('fins', M.paint, finGeometry({ x, zMin: cz - half, zMax: cz + half, w: F.w, h: F.h, stations: 5, palette: STRATA, topHex: 0xc9835a, salt: 20 + i })));
}

/** The far flat-topped mesas as terraced, gullied blocks ([x, z, radius at the foot, height] each). */
export function addMesas(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M, /** @type {number[][]} */ mesas) {
  mesas.forEach(([x, z, r, h], i) => kit.put('far', M.paint, towerGeometry({ x, z, r, h, segs: 7, layers: 3, palette: MESA, salt: 40 + i, flare: 0, taper: 0.26, grit: 0.08, hard: 0.07, lichen: 0, streak: 0.18, vary: 2.2, band: 0.14, lift: 1.22 }), { noCast: true }));
}

/** Balanced Rock's pedestal: a short column of the same layered rock (the boulder on top is the stage's own). */
export function addPedestal(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M, /** @type {{ x: number, z: number, r: number }} */ B) {
  kit.put('rocks', M.paint, towerGeometry({ x: B.x, z: B.z, r: B.r * 0.72, h: 2.6, segs: 8, layers: 2, palette: STRATA, salt: 3, flare: 0.1, taper: 0.1, grit: 0.08, hard: 0.05, lichen: 0.3, streak: 0.2 }));
}
