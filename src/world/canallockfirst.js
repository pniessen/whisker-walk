// Canal Lock, beauty pass "first view": what a child sees in the first ten seconds, from the arrival meadow to the first bend of the towpath. The old picture was a bare green lawn (about three fifths of the screen)
// with a blunt path stub in it. This lays a hay meadow over it, the way a wet English meadow by a canal really grows: clumps of tall cocksfoot and fescue grass (bent blades, dark at the foot and bright at the tip),
// a longer grass fringe along both edges of the meadow path and the towpath so the way in is plain, drifts of ox-eye daisies and meadow buttercups in the open, and cow parsley (white umbels on tall stems) where the grass is rank
// by the hedge-side willows and the water. Nothing sacred, nothing named. Plain triangles merged into one bucket of their own, 'meadow' (one new draw call), no light, nothing solid, no collider.
// Seeded only (hash01 of the piece's own place; no random number, no clock). Nothing moves, so reduced motion is the same still picture.
// Rungs: HIGH all of it; LOW about half (every other clump); LITE (no shadows, or rung 5 and below) nothing. Part of the lazy stage (canallockstageb.js).
import * as THREE from 'three';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./canallockkit.js').Mats} Mats */
/** @typedef {[number, number, number]} V3 */
const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);

/** The meadow the first view covers: the south-west lawn from the spawn to the towpath and the water's edge on the right of the way in. */
export const FIRST_ZONE = Object.freeze({ minX: -58, maxX: -30, minZ: 8, maxZ: 34 });
export const FIRST_LIMITS = Object.freeze({ maxTris: 2400, lowShare: 0.5 });

/** How much of the dressing the rung gets: 1 whole, 0.5 about half, 0 none (the lite rungs: no shadows, or rung 5 and below). */
export function firstAmount(/** @type {unknown} */ tierIn) {
  const t = /** @type {{ shadows?: boolean, name?: string, rung?: number } | string | null | undefined} */ (tierIn);
  if (!t) return 1;
  if (typeof t === 'string') return t === 'low' ? 0.5 : 1;
  if (t.shadows === false || (t.rung ?? 0) >= 5) return 0;
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 0.5 : 1;
}

const _c = new THREE.Color();
const mix = (/** @type {number} */ h1, /** @type {number} */ h2, /** @type {number} */ t) => new THREE.Color(h1).lerp(_c.setHex(h2), t).getHex();

/** A heap of coloured triangles that ends as one geometry with the attributes the kit's other pieces carry. */
class Heap {
  /** @type {number[]} */ pos = [];
  /** @type {number[]} */ nor = [];
  /** @type {number[]} */ col = [];
  get tris() { return this.pos.length / 9; }
  /** One triangle wound to face `face`; the stored normal is `soft` (up-leaning, so a blade shades like grass and not like a card). */
  tri(/** @type {V3} */ p, /** @type {V3} */ q, /** @type {V3} */ r, /** @type {V3} */ face, /** @type {V3} */ soft, /** @type {number} */ c0, /** @type {number} */ c1, /** @type {number} */ c2) {
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * face[0] + n[1] * face[1] + n[2] * face[2] < 0) { [q, r, c1, c2] = [r, q, c2, c1]; }
    for (const [pt, c] of /** @type {[V3, number][]} */ ([[p, c0], [q, c1], [r, c2]])) {
      this.pos.push(pt[0], pt[1], pt[2]); this.nor.push(soft[0], soft[1], soft[2]);
      _c.setHex(c); this.col.push(_c.r, _c.g, _c.b);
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

const GRASS_FOOT = Object.freeze([0x3f5a30, 0x4a6636, 0x55703a]);
const GRASS_TIP = Object.freeze([0x9cb86a, 0xaec878, 0x8fae5e, 0xc2cf86]); // fresh green to the straw of seed heads

/** A blade from (x, y, z): one wide triangle, foot dark and tip bright, leaning outward along `a` and facing out (3 corners; the tip bent over a little). */
function blade(/** @type {Heap} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ a, /** @type {number} */ ht, /** @type {number} */ lean, /** @type {number} */ w, /** @type {number} */ foot, /** @type {number} */ tip) {
  const ox = Math.cos(a), oz = Math.sin(a), tx = -oz, tz = ox; // outward and sideways
  const face = /** @type {V3} */ ([ox, 0.25, oz]), soft = /** @type {V3} */ ([ox * 0.3, 0.95, oz * 0.3]);
  h.tri([x - tx * w, y, z - tz * w], [x + tx * w, y, z + tz * w], [x + ox * lean, y + ht - lean * 0.25, z + oz * lean], face, soft, foot, foot, tip);
}

/** A clump of grass: `n` blades fanned round (x, z), `ht` tall. One triangle a blade. */
function tuft(/** @type {Heap} */ h, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ht, /** @type {number} */ n, /** @type {number} */ salt) {
  const y = gy(x, z) - 0.02, foot = GRASS_FOOT[Math.floor(hash01(x, z, salt) * 3)], tip = GRASS_TIP[Math.floor(hash01(z, x, salt + 1) * 4)];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + hash01(x + i, z, salt + 2) * 0.9, r = 0.02 + hash01(i, x + z, salt + 3) * 0.06;
    blade(h, x + Math.cos(a) * r, y, z + Math.sin(a) * r, a, ht * (0.6 + hash01(i, z, salt + 4) * 0.6), ht * (0.2 + hash01(z, i, salt + 5) * 0.5), 0.07 + 0.03 * hash01(i, x, salt + 6), foot, tip);
  }
}

/** A flower: a flat fan of `petals` triangles (bright eye at the middle, petals out to the rim) on a one-triangle stem, tilted a little to the light. */
function flower(/** @type {Heap} */ h, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ht, /** @type {number} */ rad, /** @type {number} */ petal, /** @type {number} */ eye, /** @type {number} */ salt, petals = 6) {
  const y = gy(x, z) - 0.02, lean = (hash01(x, z, salt) - 0.5) * 0.14, a = hash01(z, x, salt + 1) * 6.2832;
  const cx = x + Math.cos(a) * lean, cz = z + Math.sin(a) * lean, cy = y + ht;
  const up = /** @type {V3} */ ([0, 1, 0]);
  h.tri([x - 0.014 * Math.sin(a), y, z + 0.014 * Math.cos(a)], [x + 0.014 * Math.sin(a), y, z - 0.014 * Math.cos(a)], [cx, cy - 0.01, cz], [Math.cos(a), 0, Math.sin(a)], up, 0x3f5a30, 0x3f5a30, 0x6b8a44);
  for (let i = 0; i < petals; i++) {
    const a0 = (i / petals) * 6.2832 + a, a1 = ((i + 1) / petals) * 6.2832 + a;
    h.tri([cx, cy + 0.01, cz], [cx + Math.cos(a0) * rad, cy - rad * 0.2, cz + Math.sin(a0) * rad], [cx + Math.cos(a1) * rad, cy - rad * 0.2, cz + Math.sin(a1) * rad], up, up, eye || petal, petal, petal);
  }
}

/** One umbellet: a small closed cluster of florets (a squat bipyramid on three uneven points: white on top, cream-green below), solid from every side, so it never shows as a flat paper triangle from the cat's low eye. */
function umbellet(/** @type {Heap} */ h, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ rad, /** @type {number} */ salt) {
  const q = hash01(cx, cz, salt) * 6.2832, top = /** @type {V3} */ ([cx, cy + rad * 0.55, cz]), bot = /** @type {V3} */ ([cx, cy - rad * 0.45, cz]);
  /** @type {V3[]} */ const eq = [];
  for (let i = 0; i < 3; i++) {
    const a = q + (i / 3) * 6.2832 + (hash01(i, cx, salt + 1) - 0.5) * 0.6, r = rad * (0.8 + 0.4 * hash01(cz, i, salt + 2));
    eq.push([cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r]);
  }
  for (let i = 0; i < 3; i++) {
    const p = eq[i], r = eq[(i + 1) % 3], mx = (p[0] + r[0]) / 2 - cx, mz = (p[2] + r[2]) / 2 - cz;
    h.tri(top, p, r, [mx, 0.8, mz], [mx * 0.3, 1, mz * 0.3], 0xfdfbf2, i % 2 ? 0xe9eedc : 0xf3f4e6, 0xe4ead2);
    h.tri(bot, p, r, [mx, -0.8, mz], [mx * 0.3, 0.6, mz * 0.3], 0xcfd9b4, 0xe4ead2, 0xf0f2e0);
  }
}

/** Cow parsley (a hedge-bank umbellifer): two lacy leaves at the foot, a thin stem, and a flat-topped umbel: 7 thin rays fanning from the stem's top, each ending in an umbellet of six florets (about 55 triangles a plant). */
function parsley(/** @type {Heap} */ h, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ht, /** @type {number} */ salt) {
  const y = gy(x, z) - 0.02, up = /** @type {V3} */ ([0, 1, 0]), STEM = 0x587a3e;
  for (let i = 0; i < 2; i++) { // lacy basal leaves: low, wide, pale green at the tip
    const a = (i / 2) * 6.2832 + hash01(x, z, salt) * 6;
    blade(h, x + Math.cos(a) * 0.03, y, z + Math.sin(a) * 0.03, a, 0.34 + 0.1 * hash01(i, x, salt + 1), 0.3, 0.1, 0x3c5a30, 0x7aa65a);
  }
  const lean = (hash01(x, z, salt + 2) - 0.5) * 0.12, la = hash01(z, x, salt + 3) * 6.2832, tx = x + Math.cos(la) * lean, tz = z + Math.sin(la) * lean, ty = y + ht;
  h.tri([x - 0.012, y, z], [x + 0.012, y, z + 0.004], [tx, ty, tz], [0, 0, 1], up, 0x4a6a38, 0x4a6a38, STEM);
  const rays = 8, r0 = hash01(x, z, salt + 4) * 6.2832;
  for (let k = 0; k < rays; k++) {
    const a = r0 + (k / rays) * 6.2832 + (hash01(k, x, salt + 5) - 0.5) * 0.4, reach = 0.085 + 0.045 * hash01(k, z, salt + 6);
    const ex = tx + Math.cos(a) * reach, ez = tz + Math.sin(a) * reach, ey = ty + 0.05 - reach * 0.3 + (hash01(k, x + z, salt + 7) - 0.5) * 0.02;
    const sx = -Math.sin(a) * 0.004, sz = Math.cos(a) * 0.004;
    h.tri([tx - sx, ty - 0.01, tz - sz], [tx + sx, ty - 0.01, tz + sz], [ex, ey, ez], [Math.cos(a), 0.2, Math.sin(a)], up, STEM, STEM, 0x7a9a58);
    umbellet(h, ex, ey, ez, 0.075, salt + 10 + k);
  }
  umbellet(h, tx, ty + 0.06, tz, 0.08, salt + 30); // the middle of the head, a little raised so the whole umbel domes
  blade(h, x, y + ht * 0.35, z, la + 2.2, 0.2, 0.17, 0.05, 0x4a6a38, 0x7aa65a); // one stem leaf
}

/** Is (x, z) a place the dressing may stand: inside the zone, off the path, clear of the spawn, the water, the cottage and the willows' trunks? */
export function firstRoom(/** @type {number} */ x, /** @type {number} */ z, gap = 0.45) {
  const Z = FIRST_ZONE;
  if (x < Z.minX || x > Z.maxX || z < Z.minZ || z > Z.maxZ) return false;
  if (P.pathGap(x, z) < gap) return false;
  if (P.inWater(x, z) || z < P.POUNDS.lower.maxZ + 1.4) return false; // the bank's kerb and the water
  if (Math.hypot(x - P.CANALLOCK_SPAWN.x, z - P.CANALLOCK_SPAWN.z) < 1.6) return false;
  for (const t of P.willows()) if (Math.hypot(x - t.x, z - t.z) < 0.7 * t.s + 0.25) return false;
  return true;
}

/** Everything the first view is, into one list of triangles (a Heap). `amount` is the rung's share (1 or 0.5). */
function build(/** @type {number} */ amount) {
  const h = new Heap();
  const every = amount < 1 ? 2 : 1;
  const trees = P.willows();
  const ok = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ gap) => firstRoom(x, z, gap) && !trees.some((t) => Math.hypot(x - t.x, z - t.z) < 0.7 * t.s + 0.25);
  // 1. the grass fringe along the meadow path (both edges, from the spawn to the towpath) and the towpath's south edge: taller, rank grass that leads the eye in
  let k = 0;
  // (uneven on purpose: each side walks its own irregular steps, some long gaps, some close pairs, the distance from the path and the height both wander)
  for (const s of [-1, 1]) for (let z = 33.5 - hash01(s, 1, 607) * 1.5, i = 0; z > 9; i++) {
    z -= 0.5 + hash01(i, s, 608) * hash01(i, s, 609) * 5.5;
    const x = -52 + s * (1.2 + hash01(z, s, 601) * hash01(s, z, 600) * 3.2), zz = z + (hash01(s, z, 602) - 0.5) * 0.8;
    if (!ok(x, zz, 0.3) || k++ % every) continue;
    tuft(h, x, zz, 0.3 + hash01(x, zz, 603) * 0.65, 5 + Math.floor(hash01(zz, x, 604) * 4) - (every - 1), 610 + k);
  }
  for (let x = -57, i = 0; x < -30; i++) {
    x += 0.8 + hash01(i, 5, 614) * hash01(i, 6, 615) * 5.5;
    const zz = 5.9 + hash01(x, 6, 605) * 1.1;
    if (!ok(x, zz, 0.3) || k++ % every) continue;
    tuft(h, x, zz, 0.3 + hash01(x, zz, 606) * 0.55, 5 + Math.floor(hash01(zz, x, 616) * 4) - (every - 1), 620 + k);
  }
  // 2. hay-meadow clumps over the open lawn, thicker the farther from the path (so the near ground is not hidden and the far lawn is not bare)
  for (let i = 0, n = 0; i < 400 && n < 22; i++) {
    const x = FIRST_ZONE.minX + hash01(i, 11, 631) * (FIRST_ZONE.maxX - FIRST_ZONE.minX), z = FIRST_ZONE.minZ + hash01(i, 12, 632) * (FIRST_ZONE.maxZ - FIRST_ZONE.minZ);
    if (!ok(x, z, 0.9)) continue;
    n++;
    if (n % every) continue;
    tuft(h, x, z, 0.5 + hash01(x, z, 633) * 0.5, 12 - 3 * (every - 1), 640 + i);
  }
  // 3. drifts of ox-eye daisy and meadow buttercup: a few big patches, flowers close in each
  const drifts = [[-48.6, 26, 0], [-55.6, 22, 1], [-49, 16, 1], [-55.4, 14, 0], [-42, 12.5, 0], [-36, 11, 1], [-45.5, 10.5, 1], [-39, 19, 0]];
  let fl = 0;
  drifts.forEach(([cx, cz, kind], di) => {
    for (let i = 0; i < 11; i++) {
      const a = hash01(di, i, 651) * 6.2832, d = Math.sqrt(hash01(i, di, 652)) * 1.5, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.8;
      if (!ok(x, z, 0.7) || fl++ % every) continue;
      if (kind === 0) flower(h, x, z, 0.36 + hash01(x, z, 653) * 0.25, 0.15, 0xf8f6ee, 0xf0c63a, 654 + i, 6);
      else flower(h, x, z, 0.3 + hash01(x, z, 655) * 0.2, 0.12, 0xf6d02a, 0xe8a81c, 656 + i, 5);
    }
  });
  // 4. cow parsley where the grass is rank: the foot of the willows and the bank by the water on the far side of the way in
  // two small stands, one each side of the way in, where the path-side eye falls; a few stems each, close but not touching
  const stands = [[-49.4, 23.5], [-55.2, 17.5], [-48.8, 12.5]];
  stands.forEach(([cx, cz], si) => {
    for (let i = 0; i < 2; i++) {
      const a = hash01(si, i, 661) * 6.2832, d = 0.15 + hash01(i, si, 662) * 0.9, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (!ok(x, z, 0.8) || i % every) continue;
      parsley(h, x, z, 0.7 + hash01(x, z, 663) * 0.3, 670 + si * 7 + i);
    }
  });
  return h;
}

/** Everything the first view is, into its own bucket (one new draw call). `tier` is the walk's quality. Returns the triangle count. */
export function drawFirstView(/** @type {import('./hollowkit.js').Kit} */ kit, /** @type {Mats} */ M, /** @type {unknown} */ tier = null) {
  const amount = firstAmount(tier);
  if (amount <= 0) return 0;
  const h = build(amount);
  if (h.tris === 0) return 0;
  kit.put('meadow', M.paint, h.geometry(), { noCast: true });
  return h.tris;
}

/** The triangle count at an amount (for the contract). */
export function firstTriangles(/** @type {unknown} */ tier = null) {
  const amount = firstAmount(tier);
  return amount <= 0 ? 0 : build(amount).tris;
}
