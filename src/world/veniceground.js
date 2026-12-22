// =============================================================================
// VENICE, BEAUTY PASS "GROUND TEXTURE" (2026-12-22). The ground was one flat beige with faint joint lines. It is now paved the way Venice really is: big uneven trachyte slabs (every one its
// own tone, chipped, with sand and a little moss in the joints) over the whole walkable ground, the walks in clay brick (a basket weave) edged with pale Istrian stone, and the square in darker slabs;
// tint that changes across the place (greener and darker at the water, paler in the open); and the weather's work on such stone: dark damp and green algae along every canal's kerb, salt-stained
// damp at the foot of every wall, soft stains, small stones, grit, and the little tufts of pellitory-of-the-wall and ivy-leaved toadflax that really grow in Venetian joints.
//   WHY THESE: a lagoon town of stone and brick on salt water really has trachyte and Istrian stone, brick lanes, rising damp with its white salt, algae at the waterline and wall-plants in the cracks. No sacred site, no sign, no figure.
// HOW: TWO meshes, no collider, no light, no motion (so reduced motion is the same still frame): "venice:paving" (opaque, laid a few mm over the old ground: slab cells, walk strips, edge bands,
// the square) and "venice:weather" (thin alpha-cut decals). Every place is seeded (hash01 of the place), none is random. LOW is about half; LITE draws none. Lives in the lazy stage (venicestageb.js).
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './veniceplan.js';
import { TILES_A, TILES_B, ATLAS_A, ATLAS_B, BRICK_M, uvRect, pavingAtlas, weatherAtlas } from './venicegroundtex.js';

export const GROUND = Object.freeze({ maxTriangles: 2500, drawCalls: 2 });
/** Where the paving reaches (a little past the bounds; the fog hides the rest) and the layers' heights (the old paths are at 0.01 and the square's stone at 0.02, the inlay at 0.024). */
export const ZONE = Object.freeze({ minX: -40, maxX: 40, minZ: -36, maxZ: 27 });
const Y = Object.freeze({ stone: 0.005, path: 0.0175, band: 0.018, square: 0.0215, wStone: 0.008, wPath: 0.0195, wSquare: 0.0262 });

/** The rung a tier asks for: 'high', 'low' (a low tier) or 'lite' (no shadows at all).
 * @param {unknown} tier */
export function groundRung(tier) {
  if (typeof tier === 'string') return tier === 'lite' || tier === 'low' ? tier : 'high';
  const t = /** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ (tier);
  if (!t) return 'high';
  if (t.shadows === false || t.name === 'lite') return 'lite';
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 'low' : 'high';
}

// ---- the plan's facts, as tests --------------------------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, z: number, w: number, d: number }} Box */
/** @type {Box[]} The buildings' footprints: every house, the domed front, the glassmaker's and the long house behind the arcade. */
const BUILDINGS = [...P.HOUSES, P.FRONT, P.WORKSHOP, { x: P.ARCADE.x - 4, z: (P.ARCADE.minZ + P.ARCADE.maxZ) / 2, w: 4, d: P.ARCADE.maxZ - P.ARCADE.minZ }].map(({ x, z, w, d }) => ({ x, z, w, d }));
/** How far (x, z) is from the nearest water (0 in it). */
export function waterDist(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const w of P.WATERS) best = Math.min(best, Math.hypot(Math.max(w.minX - x, 0, x - w.maxX), Math.max(w.minZ - z, 0, z - w.maxZ)));
  return best;
}
/** On a deck (a bridge or the jetty) or within `m` of one. */
export function onDeck(/** @type {number} */ x, /** @type {number} */ z, m = 0) {
  return Object.values(P.DECKS).some((k) => x > k.minX - m && x < k.maxX + m && z > k.minZ - m && z < k.maxZ + m);
}
const dry = (/** @type {number} */ x, /** @type {number} */ z, m = 0.3) => waterDist(x, z) > m && !onDeck(x, z, m);
const inBuilding = (/** @type {number} */ x, /** @type {number} */ z, m = 0) => BUILDINGS.some((b) => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m);
const inSquare = (/** @type {number} */ x, /** @type {number} */ z) => x > P.SQUARE.minX && x < P.SQUARE.maxX && z > P.SQUARE.minZ && z < P.SQUARE.maxZ;
const COLLIDERS = P.veniceColliders();
const SPECIAL = [...P.VENICE_POIS, ...P.SCENICS, ...P.FINDS, P.LAMP_HOOK, P.PARCEL_PICKUP, ...Object.values(P.PARCEL_GATE), ...P.LAMP_CALM.stones, P.LAMP_CALM.spray, ...P.CAFES];
/** Clear of every solid thing and every place the game sends her to. */
export const free = (/** @type {number} */ x, /** @type {number} */ z) =>
  dry(x, z, 0.4) && !inBuilding(x, z, 0.35) && COLLIDERS.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.25) && SPECIAL.every((p) => Math.hypot(x - p.x, z - p.z) > 1.4);
/** The height a decal lies at, by what it lies on. */
const lift = (/** @type {number} */ x, /** @type {number} */ z) => (inSquare(x, z) ? Y.wSquare : P.onPath(x, z) ? Y.wPath : Y.wStone);

// ---- tint across the place -------------------------------------------------------------------------------------------------------------------------
const smooth = (/** @type {number} */ t) => t * t * (3 - 2 * t);
function vnoise(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ f, /** @type {number} */ salt) {
  const gx = x * f, gz = z * f, ix = Math.floor(gx), iz = Math.floor(gz), fx = smooth(gx - ix), fz = smooth(gz - iz);
  const a = hash01(ix, iz, salt), b = hash01(ix + 1, iz, salt), c = hash01(ix, iz + 1, salt), d = hash01(ix + 1, iz + 1, salt);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
const _c = new THREE.Color();
/** @param {number} hex @param {number} gain @param {number} x @param {number} z */
function tinted(hex, gain, x, z) {
  _c.setHex(hex);
  const damp = 1 - smooth(Math.min(1, waterDist(x, z) / 7)), n = vnoise(x, z, 0.07, 11) - 0.5, m = vnoise(x, z, 0.23, 12) - 0.5;
  const k = gain * (1 + n * 0.3 + m * 0.12 - damp * 0.13);
  return [_c.r * k * (1 - damp * 0.05 + m * 0.06), _c.g * k * (1 + damp * 0.03), _c.b * k * (1 + damp * 0.03 - n * 0.06)];
}

// ---- geometry -----------------------------------------------------------------------------------------------------------------------------------------
class Buf {
  /** @type {number[]} */ p = [];
  /** @type {number[]} */ c = [];
  /** @type {number[]} */ u = [];
  tris = 0;
  /** A quad (corners in a loop) with a colour at each corner, facing up whichever way it was given.
   * @param {number[][]} q @param {number[][]} uv @param {number[][]} col */
  quad(q, uv, col) {
    const ax = q[1][0] - q[0][0], az = q[1][2] - q[0][2], bx = q[3][0] - q[0][0], bz = q[3][2] - q[0][2];
    const o = az * bx - ax * bz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 3, 2, 0, 2, 1];
    for (const i of o) { this.p.push(q[i][0], q[i][1], q[i][2]); this.u.push(uv[i][0], uv[i][1]); this.c.push(col[i][0], col[i][1], col[i][2]); }
    this.tris += 2;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
const WHITE = [1, 1, 1];
/** @typedef {{ u0: number, u1: number, v0: number, v1: number }} UVRect */
/** The four uv corners of a tile, turned by `rot` quarters and mirrored or not (so no two cells look alike).
 * @param {UVRect} r @param {number} rot @param {boolean} mirror */
function tileUv(r, rot, mirror) {
  const c = [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]];
  const m = mirror ? [c[1], c[0], c[3], c[2]] : c;
  return [0, 1, 2, 3].map((i) => m[(i + rot) % 4]);
}

/** One flat rectangle of paving, cut into cells the size of a tile; every cell its own turn of the tile, its corners tinted by where they lie.
 * @param {Buf} buf @param {number} x0 @param {number} x1 @param {number} z0 @param {number} z1 @param {number} cell @param {number} y @param {UVRect} uv @param {number} hex @param {number} gain @param {number} salt */
function cells(buf, x0, x1, z0, z1, cell, y, uv, hex, gain, salt) {
  const nx = Math.max(1, Math.ceil((x1 - x0) / cell)), nz = Math.max(1, Math.ceil((z1 - z0) / cell));
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const ax = x0 + ((x1 - x0) * i) / nx, bx = x0 + ((x1 - x0) * (i + 1)) / nx, az = z0 + ((z1 - z0) * j) / nz, bz = z0 + ((z1 - z0) * (j + 1)) / nz;
      const q = [[ax, y, az], [bx, y, az], [bx, y, bz], [ax, y, bz]];
      buf.quad(q, tileUv(uv, Math.floor(hash01(i, j, salt) * 4), hash01(i, j, salt + 1) < 0.5), q.map(([x, , z]) => tinted(hex, gain, x, z)));
    }
  }
}

/** The land the stone lies on: the bounds' land, cut round the three canals (the rio's mouth and the grand canal).
 * @type {[number, number, number, number][]} */
const LAND = [[ZONE.minX, 18, ZONE.minZ, 3], [23, ZONE.maxX, ZONE.minZ, 3], [ZONE.minX, ZONE.maxX, 10, ZONE.maxZ]];

/** The dry stretches of a path's segment, as [from, to] along it (the canals and the decks are cut out).
 * @param {readonly number[]} seg */
function dryRuns(seg) {
  const [ax, az, bx, bz] = seg, len = Math.hypot(bx - ax, bz - az), runs = /** @type {number[][]} */ ([]);
  let from = -1;
  for (let t = 0; t <= len + 1e-6; t += 0.1) {
    const f = Math.min(1, t / len), x = ax + (bx - ax) * f, z = az + (bz - az) * f, ok = waterDist(x, z) > 0.02 && !onDeck(x, z, 0.05);
    if (ok && from < 0) from = t;
    if (!ok && from >= 0) { runs.push([from, t - 0.1]); from = -1; }
  }
  if (from >= 0) runs.push([from, len]);
  return runs.filter(([a, b]) => b - a > 0.6);
}
/** The stretches across which another walk crosses this one (no edge band runs through a crossing).
 * @param {readonly number[]} seg @param {number} gi */
function crossings(seg, gi) {
  const [ax, az, bx, bz] = seg, alongX = az === bz, out = /** @type {number[][]} */ ([]);
  P.PATHS.forEach((g, j) => {
    if (j === gi) return;
    for (const [cx, cz, dx, dz] of g.segs) {
      if ((cz === dz) === alongX) continue; // parallel
      const at = alongX ? cx : cz, lo = alongX ? Math.min(cz, dz) : Math.min(cx, dx), hi = alongX ? Math.max(cz, dz) : Math.max(cx, dx), line = alongX ? az : ax;
      if (line < lo - g.w / 2 - 0.01 || line > hi + g.w / 2 + 0.01) continue;
      const base = alongX ? ax : az, sign = (alongX ? bx - ax : bz - az) > 0 ? 1 : -1;
      out.push([sign * (at - base) - g.w / 2 - 0.15, sign * (at - base) + g.w / 2 + 0.15].sort((p, q) => p - q));
    }
  });
  return out;
}
/** Subtract cut stretches from runs. @param {number[][]} runs @param {number[][]} cuts */
function without(runs, cuts) {
  let out = runs;
  for (const [c0, c1] of cuts) out = out.flatMap(([a, b]) => (c1 <= a || c0 >= b ? [[a, b]] : [[a, Math.min(b, c0)], [Math.max(a, c1), b]].filter(([p, q]) => q - p > 0.5)));
  return out;
}

/** The paving (opaque): slab cells over the land, the walks in brick with their pale edges, the square.
 * @param {'high' | 'low'} rung */
export function buildPaving(rung) {
  const buf = new Buf(), low = rung === 'low';
  const slabs = uvRect(TILES_A, ATLAS_A, 'slabs'), bricks = uvRect(TILES_A, ATLAS_A, 'bricks'), band = uvRect(TILES_A, ATLAS_A, 'band');
  for (const [x0, x1, z0, z1] of LAND) cells(buf, x0, x1, z0, z1, low ? 7.5 : 4, Y.stone, slabs, P.LOOK.stone, 1.55, 3);
  const S = P.SQUARE;
  cells(buf, S.minX, S.maxX, S.minZ, S.maxZ, low ? 8 : 4, Y.square, slabs, P.LOOK.square, 1.75, 7);
  P.PATHS.forEach((g, gi) => g.segs.forEach((seg, si) => {
    const [ax, az, bx, bz] = seg, alongX = az === bz, len = Math.hypot(bx - ax, bz - az), dir = [(bx - ax) / len, (bz - az) / len];
    const at = (/** @type {number} */ s, /** @type {number} */ t, /** @type {number} */ y) => (alongX ? [ax + dir[0] * s, y, az + t] : [ax + t, y, az + dir[1] * s]);
    const half = g.w / 2, nAcross = Math.max(1, Math.ceil(g.w / BRICK_M - 1e-6)), sw = g.w / nAcross;
    const pieces = (/** @type {number[][]} */ runs, /** @type {number} */ max, /** @type {(a: number, b: number, k: number) => void} */ each) => runs.forEach(([a, b], ri) => {
      const n = Math.max(1, Math.ceil((b - a) / max));
      for (let k = 0; k < n; k++) each(a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n, ri * 7 + k);
    });
    const runs = dryRuns(seg);
    // the weave repeats every sixth of a tile: a piece starts where the last one ended (in the weave's step) so the bricks run on unbroken
    const per = 1 / 6, fc = sw / BRICK_M;
    const place = (/** @type {number} */ phase, /** @type {number} */ frac, /** @type {number} */ rnd) => {
      const base = ((phase % per) + per) % per, room = Math.max(0, Math.floor((1 - frac - base) / per + 1e-9));
      return Math.max(0, Math.min(1 - frac, base + Math.floor(rnd * (room + 1)) * per));
    };
    /** @type {number[]} */ const across0 = [];
    for (let w = 0; w < nAcross; w++) across0.push(place(w ? across0[w - 1] + fc : 0, fc, hash01(gi * 3 + si, w, 22)));
    let phaseA = 0;
    pieces(runs, BRICK_M, (s0, s1, k) => { // the brick: a window of the tile, as long and as wide as the piece of walk (a brick stays a brick's size)
      const fa = (s1 - s0) / BRICK_M, a0 = place(phaseA, fa, hash01(gi * 3 + si, k, 21));
      phaseA = a0 + fa;
      for (let w = 0; w < nAcross; w++) {
        const t0 = -half + w * sw, t1 = t0 + sw;
        const along = [a0, a0 + fa], across = [across0[w], across0[w] + fc];
        const wu = (/** @type {number} */ f) => bricks.u0 + f * (bricks.u1 - bricks.u0), wv = (/** @type {number} */ f) => bricks.v0 + f * (bricks.v1 - bricks.v0);
        const q = [at(s0, t0, Y.path), at(s1, t0, Y.path), at(s1, t1, Y.path), at(s0, t1, Y.path)];
        const uv = alongX
          ? [[wu(along[0]), wv(across[0])], [wu(along[1]), wv(across[0])], [wu(along[1]), wv(across[1])], [wu(along[0]), wv(across[1])]]
          : [[wu(across[0]), wv(along[0])], [wu(across[0]), wv(along[1])], [wu(across[1]), wv(along[1])], [wu(across[1]), wv(along[0])]];
        buf.quad(q, uv, q.map(([x, , z]) => tinted(0xe4dccf, 1.0, x, z)));
      }
    });
    if (low) return;
    for (const side of [-1, 1]) { // the pale stone along each edge, broken where another walk crosses
      pieces(without(runs, crossings(seg, gi)), 5, (s0, s1) => {
        const t0 = side * (half - 0.2), t1 = side * half, q = [at(s0, t0, Y.band), at(s1, t0, Y.band), at(s1, t1, Y.band), at(s0, t1, Y.band)];
        buf.quad(q, [[band.u0, band.v0], [band.u1, band.v0], [band.u1, band.v1], [band.u0, band.v1]], q.map(([x, , z]) => tinted(0xf2ecdc, 0.9, x, z)));
      });
    }
  }));
  return { geometry: buf.geometry(), tris: buf.tris };
}

// ---- the weather's decals --------------------------------------------------------------------------------------------------------------------------
/** A strip laid from an origin along `s` (a unit vector) and out along `t`: `len` long, `out` wide, its foot (t = 0) on the origin's line.
 * @param {Buf} buf @param {number} ox @param {number} oz @param {number[]} s @param {number[]} t @param {number} len @param {number} out @param {number} y @param {UVRect} uv @param {boolean} flip */
function strip(buf, ox, oz, s, t, len, out, y, uv, flip) {
  const h = len / 2, pt = (/** @type {number} */ a, /** @type {number} */ b) => [ox + s[0] * a + t[0] * b, y, oz + s[1] * a + t[1] * b];
  const [u0, u1] = flip ? [uv.u1, uv.u0] : [uv.u0, uv.u1];
  buf.quad([pt(-h, 0), pt(h, 0), pt(h, out), pt(-h, out)], [[u0, uv.v0], [u1, uv.v0], [u1, uv.v1], [u0, uv.v1]], [WHITE, WHITE, WHITE, WHITE]);
}
/** A square patch centred on (x, z), turned by `yaw`.
 * @param {Buf} buf @param {number} x @param {number} z @param {number} w @param {number} d @param {number} yaw @param {UVRect} uv @param {boolean} flip */
function patch(buf, x, z, w, d, yaw, uv, flip) {
  const s = [Math.cos(yaw), Math.sin(yaw)], t = [-Math.sin(yaw), Math.cos(yaw)];
  strip(buf, x - t[0] * d / 2, z - t[1] * d / 2, s, t, w, d, lift(x, z), uv, flip);
}
/** Every face of every building as [x, z, outward nx, nz, length].
 * @returns {number[][]} */
function faces() {
  return BUILDINGS.flatMap((b) => [[b.x, b.z - b.d / 2, 0, -1, b.w], [b.x, b.z + b.d / 2, 0, 1, b.w], [b.x - b.w / 2, b.z, -1, 0, b.d], [b.x + b.w / 2, b.z, 1, 0, b.d]]);
}
/** The first `n` of a list, spread evenly (so a smaller rung keeps the whole look, thinner).
 * @template T @param {T[]} list @param {number} n */
const thin = (list, n) => (list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]));

/** The decals: the quays' damp and algae, the walls' rising damp and salt, stains, small stones, grit and wall-plants.
 * @param {'high' | 'low'} rung */
export function buildWeather(rung) {
  const buf = new Buf(), low = rung === 'low', share = low ? 0.5 : 1;
  const T = (/** @type {string} */ n) => uvRect(TILES_B, ATLAS_B, n);
  /** @type {{ kind: string, x: number, z: number, [k: string]: number | string }[]} */ const out = [];
  // along each canal's kerb, on the land side
  /** @type {{ x: number, z: number, nx: number, nz: number, len: number }[]} */ const kerb = [];
  P.QUAY_EDGES.forEach(([x1, z1, x2, z2]) => {
    const len = Math.hypot(x2 - x1, z2 - z1), s = [(x2 - x1) / len, (z2 - z1) / len], n = Math.max(1, Math.round(len / 2.5));
    const land = [-s[1], s[0]].map((v) => v * (dry(x1 + s[0] * len / 2 - s[1] * 1.2, z1 + s[1] * len / 2 + s[0] * 1.2, 0.3) ? 1 : -1));
    for (let k = 0; k < n; k++) {
      const m = ((k + 0.5) / n) * len;
      kerb.push({ x: x1 + s[0] * m + land[0] * 0.22, z: z1 + s[1] * m + land[1] * 0.22, nx: land[0], nz: land[1], len: (len / n) * 1.04 });
    }
  });
  for (const k of thin(kerb, Math.round(110 * share))) {
    if (onDeck(k.x, k.z, 0.2) || waterDist(k.x, k.z) < 0.05) continue;
    const s = [-k.nz, k.nx];
    strip(buf, k.x, k.z, s, [k.nx, k.nz], k.len, 1.05, lift(k.x + k.nx * 0.4, k.z + k.nz * 0.4), T('fringe'), hash01(k.x, k.z, 31) < 0.5);
    out.push({ kind: 'fringe', x: k.x + k.nx * 0.5, z: k.z + k.nz * 0.5 });
  }
  // along the foot of every wall
  /** @type {{ x: number, z: number, nx: number, nz: number, len: number }[]} */ const feet = [];
  for (const [fx, fz, nx, nz, flen] of faces()) {
    const n = Math.max(1, Math.round(flen / 2.4));
    for (let k = 0; k < n; k++) {
      const m = ((k + 0.5) / n - 0.5) * flen, x = fx + (nx ? 0 : m), z = fz + (nz ? 0 : m), px = x + nx * 0.6, pz = z + nz * 0.6;
      if (!dry(px, pz, 0.4) || inBuilding(px, pz, 0.05) || Math.abs(px) > 38 || pz < -35) continue;
      feet.push({ x, z, nx, nz, len: (flen / n) * 1.04 });
    }
  }
  for (const f of thin(feet, Math.round(150 * share))) {
    const s = [-f.nz, f.nx];
    strip(buf, f.x, f.z, s, [f.nx, f.nz], f.len, 0.95, lift(f.x + f.nx * 0.4, f.z + f.nz * 0.4), T('foot'), hash01(f.x, f.z, 32) < 0.5);
    out.push({ kind: 'foot', x: f.x + f.nx * 0.5, z: f.z + f.nz * 0.5 });
  }
  // the scatter: soft stains anywhere, small stones, grit, and wall-plants by the walls and the kerbs
  /** @type {{ kind: string, x: number, z: number, size: number, yaw: number }[]} */ const spots = [];
  for (let gx = -33; gx < 33; gx += 1.9) {
    for (let gz = -34; gz < 26; gz += 1.9) {
      const x = gx + hash01(gx, gz, 41) * 1.9, z = gz + hash01(gx, gz, 42) * 1.9, r = hash01(gx, gz, 43), yaw = hash01(gx, gz, 44) * 6.28;
      if (!dry(x, z, 0.5)) continue;
      const nearWall = inBuilding(x, z, 2.4), nearKerb = waterDist(x, z) < 2.6;
      if (r < 0.1 && !inBuilding(x, z, 0.1) && waterDist(x, z) > 1.8) spots.push({ kind: 'stain', x, z, size: 1.8 + hash01(gx, gz, 45) * 1.6, yaw });
      if (!free(x, z) || P.pathGap(x, z) < 0.4) continue;
      const damp = nearWall || nearKerb;
      if (r > 0.1 && r < (damp ? 0.5 : 0.24)) spots.push({ kind: damp && hash01(gx, gz, 46) < 0.55 ? 'sprigs' : 'pebbles', x, z, size: 0.7 + hash01(gx, gz, 47) * 0.45, yaw });
      else if (r > 0.62 && r < (damp ? 0.84 : 0.7) && P.pathGap(x, z) < 3) spots.push({ kind: 'grit', x, z, size: 1.5 + hash01(gx, gz, 48), yaw });
    }
  }
  const cap = { stain: 60, pebbles: 100, sprigs: 100, grit: 60 };
  for (const kind of /** @type {const} */ (['stain', 'pebbles', 'sprigs', 'grit'])) {
    const mine = spots.filter((q) => q.kind === kind);
    for (const p of thin(mine, Math.round(Math.min(cap[kind], mine.length) * share))) {
      const name = kind === 'stain' ? (hash01(p.x, p.z, 49) < 0.5 ? 'stain0' : 'stain1') : kind;
      patch(buf, p.x, p.z, p.size * (kind === 'grit' ? 1.6 : 1), p.size, p.yaw, T(name), hash01(p.x, p.z, 50) < 0.5);
      out.push({ kind, x: p.x, z: p.z });
    }
  }
  return { geometry: buf.geometry(), tris: buf.tris, placed: out };
}

/** The whole layer for a tier: { paving, weather, tris } (each null where the tier draws none).
 * @param {'high' | 'low' | 'lite'} rung */
export function buildGround(rung) {
  if (rung === 'lite') return { paving: null, weather: null, tris: 0, placed: /** @type {{ kind: string, x: number, z: number }[]} */ ([]) };
  const paving = buildPaving(rung), weather = buildWeather(rung);
  return { paving: paving.geometry, weather: weather.geometry, tris: paving.tris + weather.tris, placed: weather.placed };
}

/** Lay the layer on the scene: two meshes (none on LITE). Nothing moves, so reduced motion is the same frame.
 * @param {THREE.Scene} scene @param {unknown} tier */
export function addGroundTexture(scene, tier) {
  const rung = groundRung(tier), g = buildGround(rung), made = /** @type {THREE.Mesh[]} */ ([]);
  if (!g.paving || !g.weather || rung === 'lite') return made;
  const scale = rung === 'low' ? 0.5 : 1;
  const flags = { noContactShadow: true, noMerge: true };
  const paving = new THREE.Mesh(g.paving, litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, map: pavingAtlas(scale) }));
  paving.name = 'venice:paving';
  const weather = new THREE.Mesh(g.weather, litMaterial(0xffffff, { roughness: 0.95, map: weatherAtlas(scale), transparent: true, alphaTest: 0.03, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  weather.name = 'venice:weather'; weather.renderOrder = 1;
  for (const m of [paving, weather]) { m.castShadow = false; m.receiveShadow = true; Object.assign(m.userData, flags); scene.add(m); made.push(m); }
  return made;
}
