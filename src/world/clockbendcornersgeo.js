// CLOCKBEND nature corners: the little drawing kit the corners share (clockbendcorners.js). One "soup" of painted, smooth-shaded triangles: logs and stumps with moss painted into the bark by
// vertex colour (no separate lumps), bracket fungi, eggs, shells, stones and mushrooms. Round things are rings of eight to ten sides with their own radial normals, so a log stays a round log.
// Seeded by hash01 of the piece's own numbers only (no Math.random, no clock). Every function returns its triangle count through the soup (soup.tris).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
const clamp = (/** @type {number} */ v, /** @type {number} */ a = 0, /** @type {number} */ b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const _a = new THREE.Color(), _b = new THREE.Color();
/** Mix two hex colours: returns [r, g, b]. */
export function mix(/** @type {number} */ h0, /** @type {number} */ h1, /** @type {number} */ t) { _a.setHex(h0); _b.setHex(h1); _a.lerp(_b, clamp(t)); return /** @type {[number, number, number]} */ ([_a.r, _a.g, _a.b]); }
const shade = (/** @type {[number, number, number]} */ c, /** @type {number} */ k) => /** @type {[number, number, number]} */ ([c[0] * k, c[1] * k, c[2] * k]);

/** @typedef {[number, number, number]} V3 */

export function createSoup() {
  const pos = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const soup = {
    get tris() { return idx.length / 3; },
    v(/** @type {V3} */ p, /** @type {V3} */ n, /** @type {V3} */ c) { const l = Math.hypot(n[0], n[1], n[2]) || 1; pos.push(p[0], p[1], p[2]); nor.push(n[0] / l, n[1] / l, n[2] / l); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1; },
    tri(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) { idx.push(a, b, c); },
    /** A closed ring grid: `rows` rings of `n` vertices (indices rows[i][j]) joined with outward winding. */
    grid(/** @type {number[][]} */ rows, /** @type {boolean} */ flip = false) {
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < rows[i].length; j++) {
        const j2 = (j + 1) % rows[i].length, a = rows[i][j], b = rows[i][j2], c = rows[i + 1][j2], d = rows[i + 1][j];
        if (flip) { soup.tri(a, c, b); soup.tri(a, d, c); } else { soup.tri(a, b, c); soup.tri(a, c, d); }
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.setIndex(idx);
      return g;
    },
  };
  return soup;
}
/** @typedef {ReturnType<typeof createSoup>} Soup */

/** Turns a local (x, z) by `yaw` about the vertical (three's rotateY) and adds the origin. */
const turn = (/** @type {number} */ yaw, /** @type {number} */ lx, /** @type {number} */ lz) => /** @type {[number, number]} */ ([lx * Math.cos(yaw) + lz * Math.sin(yaw), -lx * Math.sin(yaw) + lz * Math.cos(yaw)]);

/** @typedef {{ x: number, y: number, z: number, yaw?: number, len: number, r0: number, r1: number, n?: number, rings?: number, rise?: number, sag?: number, wob?: number, seed: number, bark: number, bark2?: number, moss?: number, mossHex?: readonly number[], heart?: number, capEnds?: boolean }} Log */

/** How far the log's axis is above its start at t (0..1): the far end's rise, the sag in the middle, and the taper (so the underside stays on the ground, sunk a little). */
const lift = (/** @type {Log} */ o, /** @type {number} */ t) => (o.rise ?? 0) * t * t - Math.sin(Math.PI * t) * (o.sag ?? 0) + (o.r1 - o.r0) * t * 0.9;
/** The axis of a log at t (0..1), in the world, with its radius there: where a fungus or a snail sits. */
export function logAt(/** @type {Log} */ o, /** @type {number} */ t) { const yaw = o.yaw ?? 0, [dx, dz] = turn(yaw, t * o.len, 0); return { x: o.x + dx, y: o.y + lift(o, t), z: o.z + dz, r: o.r0 + (o.r1 - o.r0) * t }; }

/** A log along local x from (x, y, z): tapered, lumpy, lifted at the far end by `rise`, bark streaked and moss painted on the upward faces by `moss` (0 none, 1 buried). Radial normals keep it round. */
export function log(/** @type {Soup} */ S, /** @type {Log} */ o) {
  const n = o.n ?? 9, rings = o.rings ?? 5, yaw = o.yaw ?? 0, wob = o.wob ?? 0.12, moss = o.moss ?? 0, mossHex = o.mossHex ?? [0x55702f, 0x667f3a, 0x4a6429];
  const bark2 = o.bark2 ?? o.bark, rows = /** @type {number[][]} */ ([]);
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, row = /** @type {number[]} */ ([]), lx = t * o.len, ly = lift(o, t);
    const rr = (o.r0 + (o.r1 - o.r0) * t) * (1 + (hash01(o.seed, i, 11) - 0.5) * wob * 1.6);
    for (let j = 0; j < n; j++) {
      const th = (j / n) * TAU, ny = Math.cos(th), nz = Math.sin(th), r = rr * (1 + (hash01(o.seed + i * 7, j, 13) - 0.5) * wob);
      const [dx, dz] = turn(yaw, lx, r * nz), [nx, nzz] = turn(yaw, 0, nz);
      const streak = hash01(o.seed + j, 5, 17), w = smooth(0.15, 0.75, ny + (hash01(o.seed, i * 13 + j, 19) - 0.5) * 0.8 + (moss - 0.5) * 1.2) * (0.75 + 0.25 * hash01(o.seed, i, j));
      const bark = shade(mix(o.bark, bark2, streak), 0.88 + 0.2 * hash01(o.seed, j, i + 3));
      const mc = mix(mossHex[(i + j) % mossHex.length], mossHex[(i * 2 + j + 1) % mossHex.length], 0.5);
      const c = /** @type {V3} */ ([bark[0] + (mc[0] - bark[0]) * w, bark[1] + (mc[1] - bark[1]) * w, bark[2] + (mc[2] - bark[2]) * w]);
      row.push(S.v([o.x + dx, o.y + ly + r * ny, o.z + dz], [nx, ny, nzz], c));
    }
    rows.push(row);
  }
  S.grid(rows);
  if (o.capEnds === false) return;
  for (const [i, sgn] of /** @type {[number, number][]} */ ([[0, -1], [rings, 1]])) { // the sawn or broken ends: pale heartwood in a darker ring
    const t = i / rings, lx = t * o.len, ly = lift(o, t), [ax, az] = turn(yaw, sgn, 0);
    const heart = o.heart ?? 0xc9b48a, centre = S.v([o.x + turn(yaw, lx, 0)[0], o.y + ly, o.z + turn(yaw, lx, 0)[1]], [ax, 0, az], mix(heart, 0xe0cfa4, 0.4));
    const cap = rows[i].map((_, j) => S.v(capPoint(o, i, (j / n) * TAU, yaw, lx, ly), [ax, 0, az], shade(mix(heart, o.bark, 0.55 + 0.1 * hash01(o.seed, j, 23)), 0.95)));
    for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; if (sgn > 0) S.tri(centre, cap[j], cap[j2]); else S.tri(centre, cap[j2], cap[j]); }
  }
}
/** The ring point of a log's end (the same lumpy radius as the body's ring i). */
function capPoint(/** @type {Log} */ o, /** @type {number} */ i, /** @type {number} */ th, /** @type {number} */ yaw, /** @type {number} */ lx, /** @type {number} */ ly) {
  const n = o.n ?? 9, rings = o.rings ?? 5, wob = o.wob ?? 0.12, t = i / rings, j = Math.round((th / TAU) * n) % n;
  const rr = (o.r0 + (o.r1 - o.r0) * t) * (1 + (hash01(o.seed, i, 11) - 0.5) * wob * 1.6), r = rr * (1 + (hash01(o.seed + i * 7, j, 13) - 0.5) * wob);
  const [dx, dz] = turn(yaw, lx, r * Math.sin(th));
  return /** @type {V3} */ ([o.x + dx, o.y + ly + r * Math.cos(th), o.z + dz]);
}

/** @typedef {{ x: number, y: number, z: number, r: number, h: number, flare?: number, n?: number, rings?: number, seed: number, bark: number, moss?: number, mossHex?: readonly number[], top?: number }} Stump */
/** A stump: a column with a flared foot, a sawn top (pale wood, a darker rim) and moss painted up the shaded side and over the rim. */
export function stump(/** @type {Soup} */ S, /** @type {Stump} */ o) {
  const n = o.n ?? 10, rings = o.rings ?? 4, flare = o.flare ?? 0.35, moss = o.moss ?? 0.5, mossHex = o.mossHex ?? [0x55702f, 0x667f3a, 0x4a6429], rows = /** @type {number[][]} */ ([]);
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, row = /** @type {number[]} */ ([]), y = o.y + t * o.h;
    for (let j = 0; j < n; j++) {
      const th = (j / n) * TAU, r = o.r * (1 + flare * (1 - t) ** 3) * (1 + (hash01(o.seed, i, j) - 0.5) * 0.14), s = Math.cos(th - 2.2); // moss climbs the side that faces away from the sun
      const w = 0.85 * smooth(0.1, 0.8, s * 0.7 + (hash01(o.seed, j, i + 40) - 0.5) * 0.7 + moss - 0.55 + (1 - t) * 0.1);
      const bark = shade(mix(o.bark, 0x3b3128, hash01(o.seed + j, 2, 3) * 0.5), 0.9 + 0.2 * hash01(o.seed, j, 5)), mc = mix(mossHex[j % mossHex.length], mossHex[(j + i) % mossHex.length], 0.5);
      row.push(S.v([o.x + Math.cos(th) * r, y, o.z + Math.sin(th) * r], [Math.cos(th), 0.15, Math.sin(th)], [bark[0] + (mc[0] - bark[0]) * w, bark[1] + (mc[1] - bark[1]) * w, bark[2] + (mc[2] - bark[2]) * w]));
    }
    rows.push(row);
  }
  S.grid(rows, true);
  const topY = o.y + o.h, centre = S.v([o.x, topY + 0.01, o.z], [0, 1, 0], mix(o.top ?? 0xc2a878, 0xd9c79a, 0.5));
  const ring = rows[rings].map((_, j) => { const th = (j / n) * TAU, r = o.r * (1 + (hash01(o.seed, rings, j) - 0.5) * 0.14); return S.v([o.x + Math.cos(th) * r * 0.97, topY, o.z + Math.sin(th) * r * 0.97], [0, 1, 0], mix(hash01(o.seed, j, 61) < 0.5 ? 0x7a6a45 : 0x8a7a50, 0x5a7a30, moss * 0.45 * hash01(o.seed, j, 62) + 0.1)); });
  for (let j = 0; j < n; j++) S.tri(centre, ring[(j + 1) % n], ring[j]);
}

/** A bracket fungus: a half-disc shelf stuck on a trunk at (x, y, z), standing out toward `yaw`, tilted a little down, pale rim and darker underside (4 fans, 16 triangles). */
export function bracket(/** @type {Soup} */ S, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ r, /** @type {number} */ seed, top = 0xb89a68, rim = 0xefe2c0) {
  const n = 4, drop = r * 0.18, thick = r * 0.12, topRow = /** @type {number[]} */ ([]), rimRow = /** @type {number[]} */ ([]), lowRow = /** @type {number[]} */ ([]);
  const base = S.v([x, y, z], [0, 1, 0.2], mix(top, 0x5a4a30, 0.5));
  for (let j = 0; j <= n; j++) {
    const a = -Math.PI / 2 + (j / n) * Math.PI, rr = r * (0.9 + 0.2 * hash01(seed, j, 3)), [dx, dz] = turn(yaw, Math.cos(a) * rr, Math.sin(a) * rr * 1.15);
    const band = mix(top, 0x6a5232, 0.35 + 0.3 * hash01(seed, j, 4));
    topRow.push(S.v([x + dx, y - drop, z + dz], [0, 1, 0.1], band));
    rimRow.push(S.v([x + dx, y - drop - thick, z + dz], [dx, 0.1, dz], mix(rim, top, 0.1)));
    lowRow.push(S.v([x + dx * 0.98, y - drop - thick, z + dz * 0.98], [0, -1, 0], mix(0xd9c7a0, 0x8a7550, 0.3)));
  }
  const under = S.v([x, y - thick * 0.5, z], [0, -1, 0], mix(0xd9c7a0, 0x8a7550, 0.3));
  for (let j = 0; j < n; j++) { S.tri(base, topRow[j + 1], topRow[j]); S.tri(topRow[j], topRow[j + 1], rimRow[j + 1]); S.tri(topRow[j], rimRow[j + 1], rimRow[j]); S.tri(under, lowRow[j], lowRow[j + 1]); }
}

/** A lumpy ball or egg: a low-poly sphere (`seg` x `seg / 2`) scaled (rx, ry, rz), turned, jittered a little by `lump`, coloured by `colour(vertexIndex, height 0..1)`. Smooth normals. */
export function ball(/** @type {Soup} */ S, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ seed, /** @type {(j: number, h: number) => V3} */ colour, seg = 7, lump = 0.08) {
  const rows = /** @type {number[][]} */ ([]), half = Math.max(2, Math.floor(seg / 2));
  const lo = S.v([x, y - ry, z], [0, -1, 0], colour(0, 0)), hi = S.v([x, y + ry, z], [0, 1, 0], colour(1, 1));
  for (let i = 1; i < half; i++) {
    const ph = (i / half) * Math.PI, row = /** @type {number[]} */ ([]);
    for (let j = 0; j < seg; j++) {
      const th = (j / seg) * TAU, k = 1 + (hash01(seed, i, j) - 0.5) * lump * 2, ex = Math.sin(ph) * Math.cos(th), ey = -Math.cos(ph), ez = Math.sin(ph) * Math.sin(th);
      const [dx, dz] = turn(yaw, ex * rx * k, ez * rz * k);
      row.push(S.v([x + dx, y + ey * ry * k, z + dz], [ex / rx, ey / ry, ez / rz], colour(j + i * seg, (ey + 1) / 2)));
    }
    rows.push(row);
  }
  S.grid(rows);
  const first = rows[0], last = rows[rows.length - 1];
  for (let j = 0; j < seg; j++) { S.tri(lo, first[(j + 1) % seg], first[j]); S.tri(hi, last[j], last[(j + 1) % seg]); }
}

/** A thin stalk lying or leaning from (x0, y0, z0) to (x1, y1, z1): 4 sides, one segment (8 triangles), tapering to a point. */
export function stalk(/** @type {Soup} */ S, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ r, /** @type {V3} */ c0, /** @type {V3} */ c1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, ux = dx / l, uy = dy / l, uz = dz / l;
  let px = -uz, pz = ux, pl = Math.hypot(px, pz); if (pl < 1e-4) { px = 1; pz = 0; pl = 1; } px /= pl; pz /= pl;
  const qx = uy * pz, qy = uz * px - ux * pz, qz = -uy * px, ring = /** @type {number[]} */ ([]);
  for (let j = 0; j < 4; j++) { const th = (j / 4) * TAU + 0.6, cx = Math.cos(th), sy = Math.sin(th); ring.push(S.v([a[0] + (px * cx + qx * sy) * r, a[1] + (qy * sy) * r, a[2] + (pz * cx + qz * sy) * r], [px * cx + qx * sy, qy * sy, pz * cx + qz * sy], c0)); }
  const tip = S.v(b, [ux, uy, uz], c1);
  for (let j = 0; j < 4; j++) { S.tri(ring[j], ring[(j + 1) % 4], tip); }
  const back = S.v(a, [-ux, -uy, -uz], c0);
  for (let j = 0; j < 4; j++) S.tri(back, ring[(j + 1) % 4], ring[j]);
}

/** A mushroom: a pale stalk (6 sides) with a rounded cap (8 sides, one ring): 30 triangles. */
export function mushroom(/** @type {Soup} */ S, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ r, /** @type {number} */ seed, cap = 0xb48a52, stem = 0xe6dcc0, lean = 0) {
  const stemRows = /** @type {number[][]} */ ([]);
  for (const [t, rr] of [[0, 0.3], [1, 0.22]]) { const row = /** @type {number[]} */ ([]); for (let j = 0; j < 6; j++) { const th = (j / 6) * TAU; row.push(S.v([x + Math.cos(th) * r * rr + lean * t * h, y + t * h, z + Math.sin(th) * r * rr], [Math.cos(th), 0, Math.sin(th)], mix(stem, 0xa09470, t === 0 ? 0.3 : 0))); } stemRows.push(row); }
  S.grid(stemRows, true);
  const cx = x + lean * h, rim = /** @type {number[]} */ ([]), mid = /** @type {number[]} */ ([]), top = S.v([cx, y + h + r * 0.34, z], [0, 1, 0], mix(cap, 0x6a4a2a, 0.15));
  for (let j = 0; j < 8; j++) { const th = (j / 8) * TAU, k = 1 + (hash01(seed, j, 3) - 0.5) * 0.14; rim.push(S.v([cx + Math.cos(th) * r * k, y + h - r * 0.02, z + Math.sin(th) * r * k], [Math.cos(th), -0.25, Math.sin(th)], mix(cap, 0xd8c08a, 0.45)));
    mid.push(S.v([cx + Math.cos(th) * r * 0.66 * k, y + h + r * 0.24, z + Math.sin(th) * r * 0.66 * k], [Math.cos(th) * 0.6, 0.8, Math.sin(th) * 0.6], mix(cap, 0x5a3e22, 0.2 * hash01(seed, j, 9)))); }
  const under = S.v([cx, y + h, z], [0, -1, 0], mix(0xd9c9a0, stem, 0.4));
  for (let j = 0; j < 8; j++) { const j2 = (j + 1) % 8; S.tri(rim[j], mid[j2], mid[j]); S.tri(rim[j], rim[j2], mid[j2]); S.tri(top, mid[j], mid[j2]); S.tri(under, rim[j], rim[j2]); }
}
