// CLOCKBEND beauty pass: the GROUND. A London river park's lawn is never one green: it is dry and sun-bleached in places, lush and dark in others, worn bare to earth at the foot of a plane tree and along the
// path's edge (where feet cut the corner), strewn with the big brown plane leaves, tufted with long grass where the mower misses (path edges, tree feet, the pond kerb, the wall foot). The paving
// is stained and swept into drifts of leaf grit along the river wall; the Thames foreshore has a dark wet band at the water, shingle, and bits of old brick. Everything here is ground-level and
// inside the place's own bounds.
// Two static meshes, vertex colours (no texture, no transparency): FLAT soft patches and leaves (each patch's rim takes the ground's own colour, so its edge melts into the lawn), and SOLID small
// stones and grass tufts. No light, no collider, no shadow cast, no random number (every number is hash01 of an item's own index), nothing moves, so reduced motion needs nothing.
// A low tier draws about half, the lite or bare tier none. Part of the lazy stage (clockbendlife.js mounts it); nothing runs at start-up.
import * as THREE from 'three';
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { STONE } from './clockbenddraw.js';
import { litMaterial } from '../render/materials.js';

/** @typedef {{ name?: string, rung?: number, shadows?: boolean, bare?: boolean }} Tier */
/** @typedef {[number, number, number]} V3 */
/** @typedef {{ p: number[], c: number[], n: number[] }} Buf */

export const GROUND = Object.freeze({ maxTriangles: 2500, lowShare: 0.45, lawn: 54, paving: 30, tufts: 84, stones: 38, leavesTree: 36, leavesWall: 24, shore: 6, bricks: 12 });
const LAWN = 0x7b9459, SAND = 0xc9bb98; // the lawn as it LOOKS (the ground's own grass as it renders, measured on a picture so a patch's rim melts into it), and the foreshore's sand
const FORE = P.FORESHORE, B = P.CLOCKBEND_BOUNDS, HALL = P.MARKET_HALL;
const LAWNS_TONES = [0x93a466, 0x879b5c, 0x5f8450, 0x56794a, 0x7a9a68, 0x9aa468, 0x6a8f58];
const EARTH = [0x8a7656, 0x7b6848, 0x8d7d5e];
const LEAF = [0xa8803c, 0x8a5a2a, 0x9c8a46, 0x70602e, 0xb08a48];
const GRIT = [0x85837a, 0x7c7a70, 0xcdc8b8, 0xc2bdae, 0x8f8b7a, 0xd2cdbd]; // damp and dirty, and pale and swept
const STONES = [0x8a8f8e, 0x77746d, 0xa59f92, 0x6c716f];
const BRICKS = [0x9a5a44, 0x86503c, 0xb06a4e];
const SHELLS = [0xd9d2bd, 0xcfc7ae];

const _c = new THREE.Color();
/** @type {(hex: number) => V3} */ const rgb = (hex) => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };
/** @type {(a: V3, b: V3, t: number) => V3} */ const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** @type {(a: V3, k: number) => V3} */ const shade = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
/** @type {() => Buf} */ const buf = () => ({ p: [], c: [], n: [] });
const h = (/** @type {number} */ i, /** @type {number} */ k, /** @type {number} */ salt) => hash01(i, k, 1200 + salt);

/** A triangle into `b`; `flat` turns it face-up whichever way it was given (the normal is straight up); otherwise the face's own normal. */
function tri(/** @type {Buf} */ b, /** @type {V3} */ a, /** @type {V3} */ q, /** @type {V3} */ r, /** @type {V3} */ ca, /** @type {V3} */ cq, /** @type {V3} */ cr, flat = true) {
  const ux = q[0] - a[0], uy = q[1] - a[1], uz = q[2] - a[2], vx = r[0] - a[0], vy = r[1] - a[1], vz = r[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  if (flat) { if (ny < 0) { b.p.push(...a, ...r, ...q); b.c.push(...ca, ...cr, ...cq); } else { b.p.push(...a, ...q, ...r); b.c.push(...ca, ...cq, ...cr); } for (let k = 0; k < 3; k++) b.n.push(0, 1, 0); return; }
  nx /= len; ny /= len; nz /= len;
  b.p.push(...a, ...q, ...r); b.c.push(...ca, ...cq, ...cr);
  for (let k = 0; k < 3; k++) b.n.push(nx, ny, nz);
}
/** A ragged soft patch: its heart in `tone`, its rim in `rim` (so it melts into what lies under it), `n` sides, radius r with its own wobble. */
function patch(/** @type {Buf} */ b, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {V3} */ tone, /** @type {V3} */ rim, /** @type {number} */ n, /** @type {number} */ seed, squash = 1) {
  const yaw = h(seed, 5, 1) * 6.28, ring = [];
  for (let k = 0; k < n; k++) { const a = yaw + (k / n) * 6.2832, rr = r * (0.62 + 0.55 * h(seed, k, 2)); ring.push(/** @type {V3} */ ([x + Math.cos(a) * rr, y, z + Math.sin(a) * rr * squash])); }
  const mid = /** @type {V3} */ ([x + (h(seed, 7, 3) - 0.5) * r * 0.3, y, z + (h(seed, 8, 3) - 0.5) * r * 0.3]);
  for (let k = 0; k < n; k++) tri(b, mid, ring[k], ring[(k + 1) % n], tone, rim, rim);
}
/** A plane tree's leaf, lying about: five lobes of its own length, a little curled at the tips. */
function leaf(/** @type {Buf} */ b, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ size, /** @type {number} */ seed, /** @type {V3} */ tone) {
  const yaw = h(seed, 1, 4) * 6.28, ring = [];
  for (let k = 0; k < 5; k++) { const a = yaw + (k / 5) * 6.2832, rr = size * (k === 0 ? 1.15 : 0.55 + 0.4 * h(seed, k, 5)); ring.push(/** @type {V3} */ ([x + Math.cos(a) * rr, y + 0.012 * h(seed, k, 6), z + Math.sin(a) * rr])); }
  const mid = /** @type {V3} */ ([x, y, z]), rim = shade(tone, 0.82);
  for (let k = 0; k < 5; k++) tri(b, mid, ring[k], ring[(k + 1) % 5], tone, rim, rim);
}
/** A little stone: eight faces, squashed, half sunk; its crown a shade lighter than its foot. */
function stone(/** @type {Buf} */ b, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ seed, /** @type {V3} */ tone) {
  const sx = s * (0.8 + 0.5 * h(seed, 1, 7)), sy = s * (0.4 + 0.25 * h(seed, 2, 7)), sz = s * (0.8 + 0.5 * h(seed, 3, 7)), yaw = h(seed, 4, 7) * 3.14;
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  /** @type {(a: number, c: number, d: number) => V3} */ const at = (a, c, d) => [x + (a * sx * cs - d * sz * sn) * (1 + 0.18 * h(seed, a + 2 * d, 8)), y + sy * c * 0.8, z + (a * sx * sn + d * sz * cs) * (1 + 0.18 * h(seed, d + 2 * a, 9))];
  const top = at(0.1, 1, 0), bot = at(0, -0.3, 0), ring = [at(1, 0, 0), at(0, 0, 1), at(-1, 0, 0), at(0, 0, -1)];
  const cTop = shade(tone, 1.14), cMid = tone, cBot = shade(tone, 0.6);
  for (let k = 0; k < 4; k++) { tri(b, top, ring[k], ring[(k + 1) % 4], cTop, cMid, cMid, false); tri(b, bot, ring[(k + 1) % 4], ring[k], cBot, cMid, cMid, false); }
}
/** A tuft of long grass: five blades leaning out, dark at the root, pale at the tip. */
function tuft(/** @type {Buf} */ b, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hgt, /** @type {number} */ seed, /** @type {V3} */ root, /** @type {V3} */ tip) {
  for (let k = 0; k < 5; k++) {
    const a = h(seed, k, 10) * 6.28, ca = Math.cos(a), sa = Math.sin(a), lean = 0.06 + 0.12 * h(seed, k, 11), ht = hgt * (0.6 + 0.4 * h(seed, k, 12));
    const bx = x + ca * 0.04, bz = z + sa * 0.04, w = 0.032;
    tri(b, [bx - sa * w, 0.005, bz + ca * w], [bx + sa * w, 0.005, bz - ca * w], [bx + ca * lean, ht, bz + sa * lean], root, root, tip, false);
  }
}

// ---- where things may go -------------------------------------------------------------------------------------------------------------------
/** @type {{ x: number, z: number, r: number }[] | null} */ let circles = null;
/** @type {ReturnType<typeof P.clockbendSolids> | null} */ let solids = null;
/** True where a tuft, stone or leaf would stand on a collider, a wall, a rail, a bridge or a building (with `pad` metres to spare). */
export function blocked(/** @type {number} */ x, /** @type {number} */ z, pad = 0.2) {
  circles ??= P.clockbendColliders();
  solids ??= P.clockbendSolids();
  if (circles.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad)) return true;
  return solids.some((s) => ('x0' in s ? x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad : Math.hypot(x - s.x, z - s.z) < s.r1 + pad));
}
const inRect = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, pad = 0) => x > r.minX - pad && x < r.maxX + pad && z > r.minZ - pad && z < r.maxZ + pad;
/** Open lawn: the north bank (past the river wall and the riverside walk) and the south lawn beyond the street, off the water, the pond, the court and the hall. */
export function onLawn(/** @type {number} */ x, /** @type {number} */ z, pad = 0.5) {
  if (x < B.minX + 1.5 || x > B.maxX - 1.5 || z < B.minZ + 1.5 || z > B.maxZ - 1.5) return false;
  if (!(z < -10.9 || z > 19.9)) return false;
  if (P.WATERS.some((w) => inRect(x, z, w, pad + 0.4)) || inRect(x, z, P.CLOCK_COURT, 1.2) || inRect(x, z, HALL, 1.5)) return false;
  return true;
}
/** The embankment's paving: between the river wall's foot and the street's kerb, but not the landing steps or the ramp's mouth. */
export function onPaving(/** @type {number} */ x, /** @type {number} */ z) {
  if (z > -15 && z < -13 && x > B.minX + 1 && x < B.maxX - 1) return true; // the north riverside walk
  if (x < B.minX + 1 || x > B.maxX - 1 || z < 8.55 || z > 14.9) return false;
  if (x > P.LANDING.x - P.LANDING.w / 2 - 0.4 && x < P.LANDING.x + P.LANDING.w / 2 + 0.4 && z < 10.9) return false;
  if (x > P.FORESHORE.ramp.x - 1.8 && x < P.FORESHORE.ramp.x + 1.8 && z < 11) return false;
  return true;
}
const onShore = (/** @type {number} */ x, /** @type {number} */ z) => inRect(x, z, FORE, -0.35) && !Object.values(P.DECKS).some((d) => x > d.minX - 0.5 && x < d.maxX + 0.5);

/** How many of `n` a tier draws (all, half or none). */
export function groundShare(/** @type {Tier | null | undefined} */ tier) {
  if (tier && (tier.name === 'lite' || tier.bare || tier.shadows === false)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return GROUND.lowShare;
  return 1;
}

/** A point beside path `which` of the paths' list: along it by u, out from its edge by `off` (to the side s = 1 or -1). */
function besidePath(/** @type {number} */ seed, /** @type {number} */ s, /** @type {number} */ off) {
  const segs = P.PATHS.flatMap((g) => g.segs.map((q) => ({ q, w: g.w })));
  const lens = segs.map((e) => Math.hypot(e.q[2] - e.q[0], e.q[3] - e.q[1]));
  let pick = h(seed, 1, 13) * lens.reduce((a, c) => a + c, 0), i = 0;
  while (i < segs.length - 1 && pick > lens[i]) { pick -= lens[i]; i++; }
  const { q, w } = segs[i], t = pick / lens[i], dx = (q[2] - q[0]) / lens[i], dz = (q[3] - q[1]) / lens[i];
  const o = w / 2 + off;
  return { x: q[0] + (q[2] - q[0]) * t - dz * o * s, z: q[1] + (q[3] - q[1]) * t + dx * o * s };
}

/** Every item of the ground, as plain data (pure: the same walk after walk). `share` 1 for all, 0.5 for the low tier. */
export function groundItems(share = 1) {
  const n = (/** @type {number} */ v) => Math.floor(v * share);
  const lawnRim = rgb(LAWN), stoneRim = rgb(STONE), sandRim = rgb(SAND);
  /** @type {{ x: number, y: number, z: number, r: number, tone: V3, rim: V3, sides: number, seed: number, squash: number }[]} */ const patches = [];
  /** @type {{ x: number, y: number, z: number, s: number, seed: number, tone: V3 }[]} */ const leaves = [];
  /** @type {{ x: number, y: number, z: number, s: number, seed: number, tone: V3 }[]} */ const stones = [];
  /** @type {{ x: number, z: number, hgt: number, seed: number, root: V3, tip: V3 }[]} */ const tufts = [];
  /** @type {{ a: V3, b: V3, y: number, wa: number, wb: number, tone: V3, rim: V3, dir: [number, number] }[]} */ const verge = [];
  const trees = P.parkTrees();
  // the lawn: broad drifts of dry and lush green, spaced so none sits on another
  for (let i = 0, t = 0; patches.length < n(GROUND.lawn) && t < 1500; t++) {
    const r = 1.6 + 2.6 * h(t, 3, 14), x = B.minX + 1.5 + h(t, 1, 14) * (B.maxX - B.minX - 3), z = B.minZ + 1.5 + h(t, 2, 14) * (B.maxZ - B.minZ - 3);
    // none overlaps another (a patch's rim is the lawn's own colour, so one laid over another would show a hard edge) nor a tree's bare ring
    if (!onLawn(x, z, -r * 0.3) || patches.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r + r) * 1.18) || trees.some((tr) => Math.hypot(tr.x - x, tr.z - z) < r * 1.18 + 1.4 * tr.s * 1.17)) continue;
    patches.push({ x, y: 0.003 + (i++ % 8) * 0.0007, z, r, tone: mix(rgb(LAWNS_TONES[Math.floor(h(t, 4, 14) * LAWNS_TONES.length)]), lawnRim, 0.12), rim: lawnRim, sides: 7, seed: t, squash: 0.7 + 0.5 * h(t, 5, 14) });
  }
  // the earth worn bare round each plane tree's foot
  trees.forEach((tr, i) => (share >= 1 || i % 2 === 0) && patches.push({ x: tr.x, y: 0.0095, z: tr.z, r: 1.15 * tr.s, tone: rgb(EARTH[i % 3]), rim: lawnRim, sides: 10, seed: 400 + i, squash: 1 }));
  // the paving: damp grey stains, pale swept patches, and a mossy fringe where the wall meets it
  for (let i = 0, t = 0; i < n(GROUND.paving) && t < 800; t++) {
    const r = 0.9 + 1.7 * h(t, 3, 15), x = B.minX + 2 + h(t, 1, 15) * (B.maxX - B.minX - 4), z = t % 3 === 2 ? -14 + (h(t, 2, 15) - 0.5) * 1.4 : 8.9 + h(t, 2, 15) * 5.6;
    if (!onPaving(x, z) || patches.some((q) => q.y > 0.03 && Math.hypot(q.x - x, q.z - z) < (q.r + r) * 0.7)) continue;
    const moss = (z < 9.6 || z < 0) && h(t, 4, 15) > 0.45;
    patches.push({ x, y: 0.036 + (i++ % 6) * 0.0007, z, r, tone: moss ? rgb(0x8a9473) : rgb(GRIT[Math.floor(h(t, 5, 15) * GRIT.length)]), rim: stoneRim, sides: 8, seed: 600 + t, squash: z < 0 ? 0.3 : 0.55 });
  }
  // the foreshore: a dark wet band at the water's edge, drier shingle patches above it
  for (let i = 0; i < n(GROUND.shore); i++) {
    const x = FORE.minX + 3 + (i + h(i, 1, 16)) * ((FORE.maxX - FORE.minX - 6) / Math.max(1, n(GROUND.shore)));
    if (!onShore(x, 6.4)) continue;
    patches.push({ x, y: 0.062 + i * 0.0006, z: FORE.minZ + 0.55, r: 3.2 + 1.5 * h(i, 2, 16), tone: rgb(0x8f8264), rim: sandRim, sides: 8, seed: 700 + i, squash: 0.2 });
    patches.push({ x: x + 3, y: 0.0665 + i * 0.0006, z: FORE.minZ + 2, r: 1.6 + h(i, 3, 16), tone: rgb(i % 2 ? 0xa8a08c : 0xb7ab86), rim: sandRim, sides: 7, seed: 720 + i, squash: 0.45 });
  }
  // the worn edge of the paths where they cross the lawn: bare earth biting into the grass
  for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, step = share < 1 ? 3.2 : 1.6;
    for (const s of [-1, 1]) for (let k = 0, u = 0; u < len; k++, u += step) {
      const u2 = Math.min(len, u + step), w0 = 0.35 + 0.5 * h(k, s + 3, 17), w1 = 0.35 + 0.5 * h(k + 1, s + 3, 17), o = g.w / 2 - 0.15;
      const a = /** @type {V3} */ ([ax + dx * u - dz * o * s, 0.0085, az + dz * u + dx * o * s]), b = /** @type {V3} */ ([ax + dx * u2 - dz * o * s, 0.0085, az + dz * u2 + dx * o * s]);
      if (!onLawn((a[0] + b[0]) / 2 - dz * s * 0.6, (a[2] + b[2]) / 2 + dx * s * 0.6, 0.2)) continue;
      verge.push({ a, b, y: 0.0085, wa: w0 * (0.5 + h(k, 9, 17)) + 0.25, wb: w1 * (0.5 + h(k + 1, 9, 17)) + 0.25, tone: rgb(EARTH[(k + (s > 0 ? 1 : 0)) % 3]), rim: lawnRim, dir: [-dz * s, dx * s] });
    }
  }
  // the grime line where the river wall meets the paving, and along the street's kerb: dust, grit and a little moss, ragged
  for (const [z0, dz, salt] of [[8.55, 1, 23], [14.9, -1, 24]]) {
    const gs = share < 1 ? 4.4 : 2.2;
    for (let k = 0, x = B.minX + 1.5; x < B.maxX - 3; k++, x += gs) {
      if (!onPaving(x + gs / 2, z0 + dz * 0.3) || !onPaving(x, z0 + dz * 0.3)) continue;
      verge.push({ a: [x, 0.041, z0], b: [x + gs, 0.041, z0], y: 0.041, wa: 0.3 + 0.45 * h(k, 1, salt), wb: 0.3 + 0.45 * h(k + 1, 1, salt), tone: rgb(h(k, 2, salt) > 0.6 ? 0x8a9573 : 0x8c8a7e), rim: stoneRim, dir: [0, dz] });
    }
  }
  // plane-tree leaves under the trees and in drifts along the wall's foot and the street's kerb
  for (let i = 0; i < n(GROUND.leavesTree); i++) {
    const tr = trees[i % trees.length], a = h(i, 1, 18) * 6.28, d = tr.s * (0.5 + 1.5 * h(i, 2, 18)), x = tr.x + Math.cos(a) * d, z = tr.z + Math.sin(a) * d;
    if (!onLawn(x, z, 0) || blocked(x, z, 0.1)) continue;
    leaves.push({ x, y: 0.012, z, s: 0.1 + 0.06 * h(i, 3, 18), seed: i, tone: rgb(LEAF[i % LEAF.length]) });
  }
  for (let i = 0; i < n(GROUND.leavesWall); i++) {
    const x = B.minX + 2 + h(i, 1, 19) * (B.maxX - B.minX - 4), kerb = h(i, 4, 19) > 0.75, z = kerb ? 14.55 + 0.3 * h(i, 2, 19) : 8.6 + 1.3 * h(i, 2, 19) ** 2;
    if (!onPaving(x, z) || blocked(x, z, 0.1)) continue;
    leaves.push({ x, y: 0.045, z, s: 0.09 + 0.05 * h(i, 3, 19), seed: 100 + i, tone: rgb(LEAF[i % LEAF.length]) });
  }
  // little stones along the path edges, under the trees, and the foreshore's shingle, brick and shell
  for (let i = 0, t = 0; i < n(GROUND.stones) && t < 600; t++) {
    const tree = t % 3 === 0 ? trees[t % trees.length] : null;
    const p = tree ? { x: tree.x + Math.cos(t * 2.4) * tree.s * (0.7 + 0.5 * h(t, 1, 20)), z: tree.z + Math.sin(t * 2.4) * tree.s * (0.7 + 0.5 * h(t, 1, 20)) } : besidePath(t, h(t, 2, 20) > 0.5 ? 1 : -1, 0.12 + 0.5 * h(t, 3, 20));
    if (!onLawn(p.x, p.z, 0) || blocked(p.x, p.z, 0.15) || P.pathGap(p.x, p.z) < 0.1) continue;
    stones.push({ x: p.x, y: 0.01, z: p.z, s: 0.1 + 0.1 * h(t, 4, 20), seed: 200 + i++, tone: rgb(STONES[t % STONES.length]) });
  }
  for (let i = 0, t = 0; i < n(GROUND.bricks) && t < 400; t++) {
    const x = FORE.minX + 1 + h(t, 1, 21) * (FORE.maxX - FORE.minX - 2), z = FORE.minZ + 0.5 + 1.9 * h(t, 2, 21);
    if (!onShore(x, z) || blocked(x, z, 0.1)) continue;
    const brick = i % 3 === 0, pal = brick ? BRICKS : i % 3 === 1 ? SHELLS : STONES;
    stones.push({ x, y: 0.06, z, s: (brick ? 0.1 : 0.07) + 0.06 * h(t, 3, 21), seed: 300 + i++, tone: rgb(pal[t % pal.length]) });
  }
  // long grass where the mower misses: path edges, tree feet, the pond's kerb, the wall's foot
  const pond = P.WATERS[1];
  for (let i = 0, t = 0; i < n(GROUND.tufts) && t < 900; t++) {
    const kind = t % 6;
    /** @type {{ x: number, z: number }} */ let p;
    if (kind < 3) p = besidePath(t + 50, h(t, 2, 22) > 0.5 ? 1 : -1, 0.1 + 0.3 * h(t, 3, 22));
    else if (kind === 3) { const tr = trees[t % trees.length], a = h(t, 1, 22) * 6.28; p = { x: tr.x + Math.cos(a) * tr.s * 0.6, z: tr.z + Math.sin(a) * tr.s * 0.6 }; }
    else if (kind === 4) { const x = pond.minX - 0.55 + h(t, 1, 22) * (pond.maxX - pond.minX + 1.1), south = h(t, 2, 22) > 0.5; p = { x, z: south ? pond.maxZ + 0.55 : pond.minZ - 0.55 }; }
    else p = { x: B.minX + 2 + h(t, 1, 22) * (B.maxX - B.minX - 4), z: 8.5 + 0.3 * h(t, 2, 22) };
    const paved = kind === 5;
    if (paved ? !onPaving(p.x, p.z) : !onLawn(p.x, p.z, 0) || P.pathGap(p.x, p.z) < 0.1) continue;
    if (blocked(p.x, p.z, 0.12)) continue;
    const dry = h(t, 5, 22) > 0.55;
    tufts.push({ x: p.x, z: p.z, hgt: 0.2 + 0.16 * h(t, 4, 22) + (kind === 5 ? 0 : 0.04), seed: i++, root: rgb(dry ? 0x5d6a3a : 0x3f5e30), tip: rgb(dry ? 0xb4b077 : 0x8fb064) });
  }
  return { patches, leaves, stones, tufts, verge };
}

/** The two meshes' geometry for `items`: [flat, solid] (the flat one holds the patches, the worn edges and the leaves; the solid one the stones and tufts). */
export function groundGeometry(/** @type {ReturnType<typeof groundItems>} */ items) {
  const flat = buf(), solid = buf();
  for (const p of items.patches) patch(flat, p.x, p.y, p.z, p.r, p.tone, p.rim, p.sides, p.seed, p.squash);
  for (const v of items.verge) {
    const d = v.dir, oa = /** @type {V3} */ ([v.a[0] + d[0] * v.wa, v.y, v.a[2] + d[1] * v.wa]), ob = /** @type {V3} */ ([v.b[0] + d[0] * v.wb, v.y, v.b[2] + d[1] * v.wb]);
    tri(flat, v.a, v.b, oa, v.tone, v.tone, v.rim); tri(flat, v.b, ob, oa, v.tone, v.rim, v.rim);
  }
  for (const l of items.leaves) leaf(flat, l.x, l.y, l.z, l.s, l.seed, l.tone);
  for (const s of items.stones) stone(solid, s.x, s.y, s.z, s.s, s.seed, s.tone);
  for (const t of items.tufts) tuft(solid, t.x, t.z, t.hgt, t.seed, t.root, t.tip);
  return [flat, solid].map((b) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    return g;
  });
}

/** The ground's two meshes under `parent` (null where the tier draws none). Nothing to update: it never moves, so reduced motion is the same still frame. */
export function createGroundDetail(/** @type {import('three').Object3D} */ parent, { tier = null } = /** @type {{ tier?: Tier | null }} */ ({})) {
  const share = groundShare(tier);
  if (!share) return null;
  const mats = [litMaterial(0xffffff, { vertexColors: true, roughness: 0.96 }), litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })];
  const geos = groundGeometry(groundItems(share));
  const meshes = geos.map((g, i) => {
    const m = new THREE.Mesh(g, mats[i]);
    m.name = i ? 'groundSolid' : 'groundFlat';
    m.castShadow = false;
    m.receiveShadow = true;
    Object.assign(m.userData, { noCast: true, noMerge: true, noContactShadow: true });
    parent.add(m);
    return m;
  });
  return { meshes, dispose() { for (const m of meshes) parent.remove(m); geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); } };
}
