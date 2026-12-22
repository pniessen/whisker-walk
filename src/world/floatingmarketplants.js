// FLOATING MARKET: BIG PLANTS (the tall green of a warm wet-season canal bank). Two meshes, two draw calls, no collider, no light:
//   (1) THE BANK PLANTING, one merged mesh in world coordinates: a real crown of arching, drooping fronds on top of every palm trunk the plan already draws (every palm its own: its own number of fronds, length, droop,
//       a dead frond hanging on some, nuts on some; the trunks, their rings and their colliders are the plan's and the bark pass's, so nothing moves) and BANANA CLUMPS (an old stem with its hanging bunch, a middle
//       one and a sucker in broad drooping leaves) in small groves on the near lawn and in front of the far bank's houses, with gaps between the groves;
//   (2) THE FAR TREES' CURTAINS, instanced on each of the plan's far trees: strands of leaves hanging under the round crown (a rain tree or weeping fig on a river bank), so the big crowns stop being plain blobs.
// Palms, bananas and a fig on a canal bank are a true company (a river-delta village); the kit (docs/nature-kit/plants.md) has no palm, no banana and no curtain, so these shapes are written here, with the kit's own
// mesher and assembler (natureplantgeo.js, natureplantbase.js), so they take the kit's wind, tiers and reduced-motion still frame. Seeded only (hash01 / mulberry32), no clock, no Math.random. LOW draws exactly every
// other one, LITE none. Part of the lazy stage (floatingmarketstageb.js chains addPlants onto the life); nothing here runs at start-up.
import { createMesher, rgb, clamp } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './floatingmarketplan.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {ReturnType<typeof createMesher>} Mesher */
export const PLANTS = Object.freeze({ maxTriangles: 2500 });
const TAU = Math.PI * 2;

/** Where each palm crown sits: the top of the plan's trunk (3.6 m times its size, leaning like the trunk), in the plan's green. */
export function palmCrowns() {
  return P.palms().map((t) => {
    const lean = (hash01(t.x, t.z, 17) - 0.5) * 0.2, h = 3.6 * t.s;
    return { x: Math.round((t.x + Math.sin(lean) * h * 0.9) * 100) / 100, z: t.z, y: Math.round((h - 0.1 * t.s) * 100) / 100, scale: t.s, colour: t.colour };
  });
}

/** One palm's crown at (c.x, c.y, c.z): 6 to 8 fronds arching out and drooping (every third hangs low), young spears in the heart, a green crownshaft, a dead frond on some, a nut cluster on some. */
function palmCrown(/** @type {Mesher} */ m, /** @type {ReturnType<typeof palmCrowns>[number]} */ c, /** @type {number} */ k, /** @type {boolean} */ low) {
  const sc = c.scale * (0.95 + hash01(c.x, c.z, 29) * 0.3), N = low ? 4 : 6 + Math.floor(hash01(c.x, c.z, 31) * 3), turn = hash01(c.x, c.z, 37) * TAU;
  const bend = (/** @type {number} */ x, /** @type {number} */ _y, /** @type {number} */ z) => clamp(Math.hypot(x - c.x, z - c.z) / (2.4 * sc), 0, 1) * 0.8;
  if (!low) m.tube([[c.x, c.y - 0.35 * sc, c.z], [c.x, c.y + 0.12 * sc, c.z]], (t) => (0.15 - 0.04 * t) * sc, 5, rgb(c.colour, 0.6), rgb(c.colour, 0.95), 0); // the crownshaft: where the fronds come out
  for (let i = 0; i < N; i++) {
    const a = turn + (i / N) * TAU + (hash01(i, k, 301) - 0.5) * 0.6, lo = i % 3;
    const L = (1.75 + hash01(i, k + 2, 301) * 0.65 + lo * 0.2) * sc, rise = (0.9 + hash01(i, k + 3, 301) * 0.5 - lo * 0.22) * sc, droop = (1.3 + hash01(i, k + 4, 301) * 0.7 + lo * 0.5) * sc;
    const dx = Math.cos(a), dz = Math.sin(a);
    const pts = /** @type {V3[]} */ ([0, 1, 2, 3].map((q) => { const t = q / 3; return [c.x + dx * L * t, c.y + 0.06 * sc + rise * t - droop * t * t, c.z + dz * L * t]; }));
    m.ribbon(pts, (t) => (0.52 * Math.sin(Math.PI * (0.1 + 0.9 * t)) ** 0.8 + 0.03) * sc, [-dz, dx], rgb(c.colour, 0.55 + (i % 4) * 0.07), rgb(c.colour, 1.1 + hash01(i, k + 5, 301) * 0.25), bend, 0);
  }
  const a0 = turn + 0.7, ux = Math.cos(a0), uz = Math.sin(a0); // a young spear in the heart: short, upright, pale
  if (!low) m.ribbon([[c.x, c.y + 0.05 * sc, c.z], [c.x + ux * 0.16 * sc, c.y + 0.4 * sc, c.z + uz * 0.12 * sc], [c.x + ux * 0.22 * sc, c.y + 0.7 * sc, c.z + uz * 0.22 * sc]], (t) => (0.18 * (1 - t) + 0.02) * sc, [-uz, ux], rgb(0x9cc060, 0.8), rgb(0xb8d878, 1), bend, 0);
  if (!low && hash01(c.x, c.z, 41) < 0.4) { // a dead frond, brown and hanging straight down from the crown
    const a = turn + 2.6, dx = Math.cos(a), dz = Math.sin(a);
    m.ribbon([[c.x + dx * 0.1 * sc, c.y - 0.1 * sc, c.z + dz * 0.1 * sc], [c.x + dx * 0.5 * sc, c.y - 0.4 * sc, c.z + dz * 0.5 * sc], [c.x + dx * 0.75 * sc, c.y - 1.1 * sc, c.z + dz * 0.75 * sc], [c.x + dx * 0.8 * sc, c.y - 1.7 * sc, c.z + dz * 0.8 * sc]], (t) => (0.5 * (1 - t * 0.8) + 0.02) * sc, [-dz, dx], rgb(0x8a6a3a, 0.9), rgb(0xb89a5c, 1), bend, 0);
  }
}

/** One banana stem at world (x, z): a pale green pseudostem, then its leaves (broad, arching, drooping, one old one yellow); the tall one carries a hanging bunch with its dark heart. */
function stem(/** @type {Mesher} */ m, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ leaves, /** @type {number} */ salt, /** @type {boolean} */ bunch, /** @type {number} */ sc) {
  const lean = (hash01(x, z, salt) - 0.5) * 0.3 * sc, top = /** @type {V3} */ ([x + lean, h * sc, z + lean * 0.5]);
  m.tube([[x, -0.02, z], top], (t) => 0.2 * sc * (1 - t * 0.45) * (h < 1.3 ? 0.7 : 1), 6, rgb(0x5a7e34), rgb(0x8fae50), 0);
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * TAU + hash01(x, z, salt + i) * 1.2, dx = Math.cos(a), dz = Math.sin(a);
    const L = (1.45 + hash01(x, i, salt + 7) * 0.5) * (0.75 + h * 0.12) * sc, rise = (0.8 + hash01(z, i, salt + 9) * 0.5) * sc, droop = (1.3 + hash01(x, z + i, salt + 11) * 0.8) * sc;
    const pts = /** @type {V3[]} */ ([0, 1, 2, 3].map((q) => { const t = q / 3; return [top[0] + dx * L * t, Math.max(0.08, top[1] + rise * t - droop * t * t), top[2] + dz * L * t]; }));
    const old = i === 1 && h > 2, c0 = old ? rgb(0x8a8a3a) : rgb(0x3f7a30), c1 = old ? rgb(0xc4b45a) : rgb(0x7fb04a);
    m.ribbon(pts, (t) => (0.95 * Math.sin(Math.PI * (0.08 + 0.92 * t)) ** 0.6 + 0.03) * sc, [-dz, dx], c0, c1, (/** @type {number} */ px, /** @type {number} */ _py, /** @type {number} */ pz) => clamp(Math.hypot(px - top[0], pz - top[2]) / (1.8 * sc), 0, 1) * 0.9, 0);
  }
  if (bunch) m.tube([[top[0] + 0.05, top[1] - 0.05, top[2]], [top[0] + 0.25 * sc, top[1] - 1.05 * sc, top[2] + 0.1 * sc]], (t) => (0.2 - 0.1 * t) * sc, 5, rgb(0x7a3a4a), rgb(0xc9b43a), 0.1); // heart to green fingers
}

/** A banana clump at a site: three stems of three ages (old, middle, sucker), about 2.6 m tall and 3 m across at scale 1, turned by the site's yaw. */
function bananaClump(/** @type {Mesher} */ m, /** @type {{ x: number, z: number, scale: number, yaw: number }} */ s) {
  const cs = Math.cos(s.yaw), sn = Math.sin(s.yaw), at = (/** @type {number} */ lx, /** @type {number} */ lz) => /** @type {[number, number]} */ ([s.x + (lx * cs - lz * sn) * s.scale, s.z + (lx * sn + lz * cs) * s.scale]);
  const [ax, az] = at(0, 0), [bx, bz] = at(0.6, 0.3), [cx, cz] = at(-0.45, 0.55);
  stem(m, ax, az, 2.1, 5, 321, true, s.scale);
  stem(m, bx, bz, 1.45, 3, 322, false, s.scale);
  stem(m, cx, cz, 0.85, 1, 323, false, s.scale);
}

/** Where a banana clump may stand: clear of the paths, the water, the steps, every house, palm and far tree (their colliders and a metre more) and the other clumps. Seeded: the same every time. */
export function bananaSites() {
  const rnd = mulberry32(0x3b17), houses = P.stiltHouses(), palms = P.palms(), trees = P.farTrees();
  const B = P.FLOATINGMARKET_BOUNDS;
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ const out = [];
  const groves = [[-30, 15.5], [-9, 19], [14, 15.2], [-24, -14.3], [7, -14.6]]; // loose groves: near lawn three, far bank two
  for (const [gx, gz] of groves) {
    const want = 2, before = out.length;
    for (let i = 0; i < 60 && out.length - before < want; i++) {
      const x = gx + (rnd() - 0.5) * 4.2, z = gz + (rnd() - 0.5) * 2.2, s = 0.8 + rnd() * 0.5, r = 1.1 * s;
      if (x < B.minX + 1 + r || x > B.maxX - 1 - r || z < B.minZ + 1 + r || z > B.maxZ - 1 - r) continue;
      if (P.pathGap(x, z) < 2.3 * s + 0.4 || P.inWater(x, z)) continue; // (a leaf reaches about 2.3 s, so none hangs over a walk)
      if (Math.hypot(x - P.STEPS.x, z - P.STEPS.z) < 3.5 + r) continue;
      if (houses.some((h) => Math.hypot(x - h.x, z - h.z) < 1.6 * h.s + r + 1.4)) continue;
      if (palms.some((p) => Math.hypot(x - p.x, z - p.z) < 0.3 * p.s + r + 0.9)) continue;
      if (trees.some((p) => Math.hypot(x - p.x, z - p.z) < 0.5 * p.s + r + 0.9)) continue;
      if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 1.1 * (s + p.scale) * 0.55 + 0.5)) continue;
      out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: Math.round(s * 100) / 100, yaw: Math.round(rnd() * TAU * 100) / 100 });
    }
  }
  return out;
}

/** The bank planting (palm crowns and banana clumps) as one geometry in world coordinates (LOW: four fronds a palm and every other clump). */
export function bankGeometry(/** @type {boolean} */ low = false) {
  const m = createMesher();
  palmCrowns().forEach((c, i) => palmCrown(m, c, i, low)); // (every palm keeps a crown, a lighter one at LOW)
  bananaSites().forEach((s, i) => { if (!low || i % 2 === 1) bananaClump(m, s); });
  return m.build();
}

/** The curtain for one far tree at scale 1 = the tree's own size (the stage draws it 1.5 times its plan size, so the instance's scale is 1.5 s): eight strands hanging from the crown's rim to under its belly, grey-green to pale at the tips. */
export function curtainGeometry() {
  const m = createMesher();
  m.tint = 1;
  const bend = (/** @type {number} */ _x, /** @type {number} */ y) => clamp((2.6 - y) / 1.6, 0, 1) * 0.9;
  for (let i = 0; i < 8; i++) { // eight slim strands in two staggered rings, long and short, the way a rain tree hangs its leaves
    const a = (i / 8) * TAU + (hash01(i, 1, 331) - 0.5) * 0.7, r = 0.95 + (i % 2) * 0.3 + hash01(i, 2, 331) * 0.2, len = 1.3 + hash01(i, 3, 331) * 0.8, dx = Math.cos(a), dz = Math.sin(a);
    const pts = /** @type {V3[]} */ ([0, 1, 2].map((q) => { const t = q / 2; return [dx * (r + 0.12 * t * t), 2.55 - len * t, dz * (r + 0.12 * t * t)]; }));
    m.ribbon(pts, (t) => 0.28 * Math.sin(Math.PI * (0.2 + 0.8 * t)) ** 0.7 + 0.02, [-dz, dx], [0.55 + (i % 2) * 0.1, 0.58, 0.5], [1.25, 1.3, 1.05], bend, 0);
  }
  return m.build();
}

/** Adds the two meshes to a life object (floatingmarketlife.js's): chains update and dispose onto it. LITE adds nothing. */
export function addPlants(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean } | undefined} */ ctx) {
  const tier = tierName(ctx?.tier);
  if (tier === 'lite' || !life.group) return life;
  const common = { tier: /** @type {const} */ ('high'), reducedMotion: !!ctx?.reducedMotion, seed: 41 }; // (LOW is cut here, exactly every other one, so "at most half" holds for any count)
  /** @template T @param {T[]} list @returns {T[]} */
  const half = (list) => (tier === 'low' ? list.filter((_, i) => i % 2 === 1) : list);
  const bank = assemble({ ...common, kind: 'floatingmarket-bank', geometry: bankGeometry(tier === 'low'), placements: [{ x: 0, z: 0, yaw: 0, scale: 1 }], amp: 0.14, push: 0, reach: 0 });
  const curtains = assemble({ ...common, kind: 'floatingmarket-curtains', geometry: curtainGeometry(), placements: half(P.farTrees()).map((t) => ({ x: t.x, z: t.z, scale: t.s * 1.5, colour: t.colour })), amp: 0.12, push: 0, reach: 0 });
  bank.object.name = 'floatingmarket:bank';
  curtains.object.name = 'floatingmarket:curtains';
  life.group.add(bank.object, curtains.object);
  let done = false;
  return {
    ...life,
    plants: { bank, curtains },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ at, /** @type {unknown[]} */ ...rest) {
      Reflect.apply(life.update, life, [dt, t, at, ...rest]); // the life's own update, whatever else the walk passes
      bank.update(t, at);
      curtains.update(t, at);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(bank.object, curtains.object);
      bank.dispose();
      curtains.dispose();
    },
  };
}
