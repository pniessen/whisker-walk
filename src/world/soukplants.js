// MARRAKECH SOUK, BIG PLANTS (beauty pass). What a courtyard in an old North-African town really grows, and where it grows:
//   * four bitter-orange trees in their pots (a short bent trunk, a dense dark crown of lumps, fruit on the outside), each a different age and size, on the plan's own pot spots (so the pots' colliders still stand under them);
//   * date palms in the gardens BEYOND the courtyard's walls (a ringed trunk, a crown of feathered fronds), four ages from a young one to a tall one: only their crowns show over the wall tops, so they need no collider;
//   * bougainvillea over the arcade beams (magenta bracts on green, in two layers where it is old and thick): overhead, so nothing to bump into.
// Two meshes, two draw calls, about 2,300 triangles, built with the nature kit's mesher and assembler (natureplantgeo.js, natureplantbase.js: the same wind, the same still frame under reduced motion). The kit's own
// broadleaf crown costs 832 triangles a tree (four would be 3,300) and the kit has no palm, so these two shapes are ours, drawn with the kit's pieces. Each mesh is ONE baked instance at the world origin, so every plant keeps
// its own shape and age (no copies). Seeded only (hash01 and a seeded stream), no Math.random, no clock of its own. HIGH draws all; LOW about half the lumps, fronds and fruit; LITE draws the world's old plain
// trees and nothing new. Part of the lazy stage (soukstageb.js): nothing here runs at start-up.
import * as THREE from 'three';
import { createMesher, rgb, lerp3, stream, clamp } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { makeVine } from './natureplantvine.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as P from './soukplan.js';

/** @typedef {import('./natureplantgeo.js').V3} V3 */
/** @typedef {{ x: number, z: number, h: number, lean: number, yaw: number }} Palm */
const TAU = Math.PI * 2;

/** The date palms: in the neighbouring gardens beyond the north wall and the east arcade wall (outside the walkable box, or walled in), four ages. Metres of trunk, the lean at the top, the turn. */
export const PALMS = /** @type {readonly Palm[]} */ (Object.freeze([
  Object.freeze({ x: -6.8, z: -31.0, h: 6.8, lean: 0.55, yaw: 0.5 }), // an old one behind the north wall's west half
  Object.freeze({ x: 6.2, z: -31.2, h: 5.6, lean: -0.7, yaw: 2.3 }), // a middle-aged one behind its east half
  Object.freeze({ x: 14.8, z: -14.6, h: 7.8, lean: 0.8, yaw: 1.2 }), // the tallest, over the east arcade
  Object.freeze({ x: 14.4, z: -24.4, h: 4.8, lean: -0.5, yaw: 3.7 }), // a young one beside it
]));

/** The bougainvillea (the kit's hanging vine, makeVine): each one's stem foot against the arcade's back wall (east and west, between the blue doors) and the north wall (between the posts), its face turned out into the courtyard. Overhead: the mass hangs from the wall top to about 2 m, so the cat walks under it. */
export const VINES = /** @type {readonly { x: number, z: number, yaw: number, scale: number }[]} */ (Object.freeze([
  Object.freeze({ x: 11.55, z: -14.5, yaw: -Math.PI / 2, scale: 1 }), Object.freeze({ x: 11.55, z: -24.5, yaw: -Math.PI / 2, scale: 1.08 }),
  Object.freeze({ x: -11.55, z: -19.5, yaw: Math.PI / 2, scale: 1.05 }),
  Object.freeze({ x: -4.5, z: -29.0, yaw: 0, scale: 1.05 }), Object.freeze({ x: 3.0, z: -29.0, yaw: 0, scale: 1 }),
]));

const LEAF = [0x3e7a38, 0x4d8a3b, 0x366f35];

/** One orange tree in its pot at the plan's spot: the crown has more lumps and more fruit with age. @param {ReturnType<typeof createMesher>} m @param {{ x: number, z: number, s: number }} t @param {number} i @param {boolean} lo */
function orange(m, t, i, lo) {
  const rnd = stream(900 + i * 17), s = t.s, y0 = 0.58 * s, bark = rgb(0x6b4a30), barkTip = rgb(0x7d5c3a);
  const leanA = rnd() * TAU, lean = 0.12 * s * (0.6 + rnd()), ht = (0.95 + 0.3 * rnd()) * s; // the trunk's bend and height
  const tx = t.x + Math.cos(leanA) * lean, tz = t.z + Math.sin(leanA) * lean, top = y0 + ht;
  m.tube([[t.x, y0 - 0.05, t.z], [t.x + (tx - t.x) * 0.3, y0 + ht * 0.4, t.z + (tz - t.z) * 0.3], [tx, top + 0.25 * s, tz]], (u) => 0.085 * s * (1 - 0.35 * u) + 0.03 * s * Math.max(0, 1 - u * 5), lo ? 5 : 6, bark, barkTip, 0);
  const bend = (/** @type {number} */ _x, /** @type {number} */ y) => clamp((y - top) / (1.7 * s), 0, 1) * 0.7;
  const R = (0.74 + 0.1 * rnd()) * s, cy = top + 0.3 * s;
  /** @type {{ c: V3, r: number }[]} */ const lumps = [];
  const put = (/** @type {V3} */ c, /** @type {number} */ r, /** @type {number} */ k) => { lumps.push({ c, r }); m.blob(c, [r * 1.1, r * 1.02, r * 1.1], 20 + i * 8 + k, rgb(LEAF[(i + k) % 3], 1.22), rgb(LEAF[(i + k) % 3], 0.4), bend, { detail: 0, jitter: 0.3, lowest: 0.75 }); };
  put([tx, cy, tz], R, 0);
  const sides = lo ? 1 : 3 + (i % 2);
  for (let k = 0; k < sides; k++) { const a = leanA + (k / sides) * TAU + rnd() * 0.5, d = R * (0.5 + 0.12 * rnd()); put([tx + Math.cos(a) * d, cy - 0.08 * s + rnd() * 0.3 * s, tz + Math.sin(a) * d], R * (0.56 + 0.12 * rnd()), k + 1); }
  put([tx + (rnd() - 0.5) * 0.2, cy + R * 0.7, tz + (rnd() - 0.5) * 0.2], R * 0.5, 9);
  m.tint = 1; // the oranges take the instance's colour
  const fruit = lo ? 2 : 5 + (i % 3), fc = /** @type {V3} */ ([1, 1, 1]), fd = /** @type {V3} */ ([0.78, 0.74, 0.7]), q = 0.11 * s;
  for (let k = 0; k < fruit; k++) {
    const L = lumps[k % lumps.length], a = rnd() * TAU, e = -0.5 + rnd() * 0.9, rr = L.r * 1.02;
    const cx = L.c[0] + Math.cos(a) * Math.cos(e) * rr * 1.12, cyy = L.c[1] + Math.sin(e) * rr * 0.85, cz = L.c[2] + Math.sin(a) * Math.cos(e) * rr * 1.12;
    const px = /** @type {V3} */ ([cx + q, cyy, cz]), nx = /** @type {V3} */ ([cx - q, cyy, cz]), py = /** @type {V3} */ ([cx, cyy + q, cz]), ny = /** @type {V3} */ ([cx, cyy - q, cz]), pz = /** @type {V3} */ ([cx, cyy, cz + q]), nz = /** @type {V3} */ ([cx, cyy, cz - q]);
    for (const [a1, a2] of [[px, pz], [pz, nx], [nx, nz], [nz, px]]) { m.tri(py, a1, a2, fc, fc, fc, bend); m.tri(ny, a2, a1, fd, fd, fd, bend); }
  }
  m.tint = 0;
}

/** One date palm: a ringed trunk leaning a little, a crown of feathered fronds (a thin spine with leaflets hanging off both sides), old fronds drooping and young ones standing. @param {ReturnType<typeof createMesher>} m @param {Palm} p @param {number} i @param {boolean} lo */
function palm(m, p, i, lo) {
  const rnd = stream(300 + i * 31), lx = Math.cos(p.yaw) * p.lean, lz = Math.sin(p.yaw) * p.lean, k = 0.8 + p.h / 40;
  const at = (/** @type {number} */ t) => /** @type {V3} */ ([p.x + lx * t * t, p.h * t, p.z + lz * t * t]);
  const segs = lo ? 4 : 5, rings = [rgb(0x8c7556), rgb(0x6f5a40)], sides = lo ? 5 : 6;
  for (let j = 0; j < segs; j++) {
    const t0 = j / segs, t1 = (j + 1) / segs, c = rings[j % 2];
    m.tube([at(t0 === 0 ? -0.006 : t0), at(t1)], (u) => k * (0.2 * (1 - 0.32 * (t0 + (t1 - t0) * u)) + 0.1 * Math.max(0, 1 - (t0 + (t1 - t0) * u) * 7)), sides, c, c, 0);
  }
  const T = at(1), nF = lo ? 5 : 8, stations = lo ? 4 : 5, scale = 1.0 + p.h / 30;
  const bend = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => clamp(Math.hypot(x - T[0], z - T[2]) / (2.6 * scale) + (y - T[1] + 1) * 0.05, 0.05, 1) * 0.9;
  for (let f = 0; f < nF; f++) {
    const a = p.yaw + f * 2.39996 + rnd() * 0.3, u = (f * 0.618034 + 0.07) % 1, el = 1.25 - 1.85 * u, L = (2.3 + rnd() * 0.5) * scale;
    const dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx, droop = 0.35 + 0.65 * u;
    const green = rgb([0x4f8238, 0x5f9340, 0x6f9c47][f % 3]), spine = /** @type {V3[]} */ ([]);
    for (let j = 0; j <= stations; j++) { const t = j / stations; spine.push([T[0] + dx * L * t * Math.cos(el), T[1] + 0.12 + L * t * Math.sin(el) - droop * L * t * t * 0.62, T[2] + dz * L * t * Math.cos(el)]); }
    m.ribbon(spine, (t) => 0.09 * (1 - 0.75 * t), [sx, sz], rgb(0x8a8a4a), rgb(0x7a9a4a), bend, 0);
    for (let j = 0; j < stations; j++) {
      const t = (j + 0.5) / stations, ell = 0.7 * scale * Math.sin(Math.PI * (0.18 + 0.78 * t)) * (0.85 + 0.3 * hash01(f, j, 77 + i)), a0 = spine[j], a1 = spine[j + 1];
      for (const sg of [-1, 1]) {
        const tip = /** @type {V3} */ ([(a0[0] + a1[0]) / 2 + sx * sg * ell + dx * 0.6 * ell, (a0[1] + a1[1]) / 2 - 0.5 * ell - 0.18 * ell * u, (a0[2] + a1[2]) / 2 + sz * sg * ell + dz * 0.6 * ell]);
        m.tri(a0, a1, tip, lerp3(green, [1, 1, 0.6], 0.15), lerp3(green, [1, 1, 0.6], 0.15), rgb(0x2f5a2c, 0.9 + 0.4 * u), bend);
      }
    }
  }
  m.tint = 1; // a hanging bunch of dates under the crown (the instance's colour)
  const dt = /** @type {V3} */ ([1, 1, 1]);
  if (!lo) for (let j = 0; j < 2; j++) { const a = p.yaw + 1 + j * 3, cx = T[0] + Math.cos(a) * 0.28, cz = T[2] + Math.sin(a) * 0.28, q = 0.2 * k; m.tri([cx, T[1] - 0.05, cz], [cx + q * 0.4, T[1] - 0.05, cz + q * 0.2], [cx + q * 0.15, T[1] - 0.7, cz + q * 0.1], dt, dt, rgb(0x7a3a1a, 1), 0.2); }
  m.tint = 0;
}

/** The shade stand-ins (the kit's rule, docs/nature-kit/plants.md: a closed low lump on a 3-sided post, 20 to 26 triangles a tree, drawn only into the shadow map): the orange crowns, and the palms' crowns. @param {boolean} palms */
function shade(palms) {
  const m = createMesher(), k = /** @type {V3} */ ([0, 0, 0]);
  if (!palms) for (const t of P.orangeTrees()) { m.tube([[t.x, 0, t.z], [t.x, 1.7 * t.s, t.z]], () => 0.09 * t.s, 3, k, k, 0); m.blob([t.x, 2.0 * t.s, t.z], [0.95 * t.s, 0.8 * t.s, 0.95 * t.s], 66, k, k, 0, { jitter: 0, lowest: 0.8 }); }
  else for (const p of PALMS) {
    const sc = 1.0 + p.h / 30, tx = p.x + Math.cos(p.yaw) * p.lean, tz = p.z + Math.sin(p.yaw) * p.lean;
    m.tube([[p.x, 0, p.z], [tx, p.h, tz]], () => 0.16, 3, k, k, 0); m.blob([tx, p.h + 0.2, tz], [2.3 * sc, 0.7 * sc, 2.3 * sc], 67, k, k, 0, { jitter: 0, lowest: 1 });
  }
  return m.build();
}

/** The palms' and oranges' baked geometry for a tier ('low' = about half), with the shade stand-ins. Returns triangle counts too (a test reads them). @param {boolean} lo */
export function soukPlantGeometry(lo) {
  const a = createMesher(), b = createMesher();
  P.orangeTrees().forEach((t, i) => orange(a, t, i, lo));
  PALMS.forEach((p, i) => palm(b, p, i, lo));
  return { oranges: a.build(), garden: b.build(), orangeShade: shade(false), palmShade: shade(true) };
}

/** The old plain orange tree (a trunk and one lump), kept for LITE, and a plain palm (a post and a flat crown) for each of ours: every tree is drawn on every setting, and its crown casts. @param {THREE.Scene} scene */
function plainOranges(scene) {
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }), parts = /** @type {THREE.Mesh[]} */ ([]);
  const col = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  for (const t of P.orangeTrees()) {
    const trunk = new THREE.Mesh(col(new THREE.CylinderGeometry(0.07 * t.s, 0.1 * t.s, 1.4 * t.s, 6), 0x7a5430), mat), crown = new THREE.Mesh(col(new THREE.IcosahedronGeometry(0.95 * t.s, 1), 0x4f8a3c), mat);
    trunk.position.set(t.x, 1.2 * t.s, t.z); crown.position.set(t.x, 2.1 * t.s, t.z);
    for (const o of [trunk, crown]) { Object.assign(o.userData, { noMerge: true, noContactShadow: true }); parts.push(o); scene.add(o); }
    crown.castShadow = true;
  }
  for (const p of PALMS) {
    const trunk = new THREE.Mesh(col(new THREE.CylinderGeometry(0.14, 0.2, p.h, 5), 0x7a6548), mat), crown = new THREE.Mesh(col(new THREE.IcosahedronGeometry(1, 0), 0x5f9340), mat), sc = 1.0 + p.h / 30;
    trunk.position.set(p.x + Math.cos(p.yaw) * p.lean * 0.3, p.h / 2, p.z + Math.sin(p.yaw) * p.lean * 0.3); crown.position.set(p.x + Math.cos(p.yaw) * p.lean, p.h + 0.2, p.z + Math.sin(p.yaw) * p.lean); crown.scale.set(2.2 * sc, 0.6 * sc, 2.2 * sc);
    for (const o of [trunk, crown]) { Object.assign(o.userData, { noMerge: true, noContactShadow: true }); parts.push(o); scene.add(o); }
    crown.castShadow = true;
  }
  return { dispose() { for (const o of parts) { scene.remove(o); o.geometry.dispose(); } mat.dispose(); } };
}

/**
 * The pass for the world's life(): two instanced meshes (or the plain old trees on LITE). `update(t, cat)` is the walk's own clock; reduced motion holds the kit's still frame.
 * @param {{ scene: THREE.Scene, tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} ctx
 */
export function createSoukPlants(ctx) {
  const tier = tierName(ctx.tier);
  if (tier === 'lite') { const plain = plainOranges(ctx.scene); return { update() {}, dispose: plain.dispose, stats: { triangles: 0, draws: 0 } }; }
  const { oranges, garden, orangeShade, palmShade } = soukPlantGeometry(tier === 'low');
  const opts = { placements: [{ x: 0, z: 0, yaw: 0, scale: 1 }], tier: 'high', reducedMotion: !!ctx.reducedMotion, seed: 11, shadow: /** @type {const} */ (true) };
  const o = assemble({ ...opts, kind: 'souk-oranges', geometry: oranges, colours: [0xe8a13c], amp: 0.16, push: 0, reach: 0, shadowGeometry: orangeShade });
  const g = assemble({ ...opts, kind: 'souk-garden', geometry: garden, colours: [0x8a4a22], amp: 0.3, push: 0, reach: 0, shadowGeometry: palmShade });
  const v = makeVine({ placements: VINES.map((p) => ({ x: p.x, z: p.z, yaw: p.yaw, scale: p.scale })), colours: [0xd0338c, 0xc4206c, 0xdc4a92], seed: 5, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion, width: 3.2, height: 2.8, shadow: true });
  ctx.scene.add(o.object, g.object, v.object);
  let done = false;
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { if (done) return; o.update(t, cat); g.update(t, cat); v.update(t, cat); },
    dispose() { if (done) return; done = true; ctx.scene.remove(o.object, g.object, v.object); o.dispose(); g.dispose(); v.dispose(); },
    stats: { triangles: o.stats.trianglesEach + g.stats.trianglesEach + v.stats.trianglesEach * v.stats.count, draws: o.stats.draws + g.stats.draws + v.stats.draws },
  };
}
