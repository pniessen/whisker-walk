// FLOATING MARKET: BIG PLANTS (the tall green of a warm wet-season canal bank). Two meshes, no collider, no light:
//   (1) THE PALM CROWNS, instanced on the top of every palm trunk the plan already draws (6 to 8 arching, drooping fronds, a crownshaft, a dead frond, nuts; the trunks, rings and colliders are the plan's and the bark pass's, so nothing
//       moves). Every palm keeps a crown on every setting (LOW four fronds, LITE five plain ones: keep: 'all') and every crown shades the ground (a simple stand-in lump in the shadow map only: shadow: 'all');
//   (2) BANANA CLUMPS (an old stem with its hanging bunch, a middle one and a sucker in broad drooping leaves) in small groves on the near lawn and in front of the far bank's houses, well off the walks so no leaf fills the walk camera.
// Palms and bananas on a canal bank are a true company (a river-delta village); the kit (docs/nature-kit/plants.md) has no palm and no banana, so these shapes are written here, with the kit's own mesher and assembler
// (natureplantgeo.js, natureplantbase.js), so they take the kit's wind, tiers and reduced-motion still frame. Seeded only (hash01 / mulberry32), no clock, no Math.random. Part of the lazy stage (floatingmarketstageb.js chains addPlants onto the life); nothing here runs at start-up.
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

/** One palm's crown at the origin, scale 1, in grey-green shades the instance colour tints (the stage places and sizes it on the top of the plan's trunk): 6 to 8 fronds arching out and drooping (every third hangs low), a green crownshaft, young spears in the heart, a dead frond, a nut cluster. LOW: four fronds. LITE: five plain fronds of two bends, the crown still there on the cheapest setting. */
export function palmCrownGeometry(/** @type {'high' | 'low' | 'lite'} */ level) {
  const m = createMesher();
  m.tint = 1;
  const N = level === 'high' ? 8 : level === 'low' ? 4 : 5, bend = (/** @type {number} */ x, /** @type {number} */ _y, /** @type {number} */ z) => clamp(Math.hypot(x, z) / 2.4, 0, 1) * 0.8;
  if (level !== 'lite') m.tube([[0, -0.35, 0], [0, 0.12, 0]], (t) => 0.15 - 0.04 * t, 5, [0.6, 0.62, 0.5], [0.95, 0.97, 0.8], 0); // the crownshaft: where the fronds come out
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + (hash01(i, N, 301) - 0.5) * 0.5, lo = i % 3;
    const L = 1.9 + hash01(i, 2, 301) * 0.6 + lo * 0.2, rise = 1 + hash01(i, 3, 301) * 0.4 - lo * 0.22, droop = 1.4 + hash01(i, 4, 301) * 0.6 + lo * 0.5;
    const dx = Math.cos(a), dz = Math.sin(a), n = level === 'lite' ? 3 : 4;
    const pts = /** @type {V3[]} */ (Array.from({ length: n }, (_, q) => { const t = q / (n - 1); return [dx * L * t, 0.06 + rise * t - droop * t * t, dz * L * t]; }));
    m.ribbon(pts, (t) => 0.52 * Math.sin(Math.PI * (0.1 + 0.9 * t)) ** 0.8 + 0.03, [-dz, dx], [0.5 + (i % 4) * 0.07, 0.52 + (i % 4) * 0.07, 0.42 + (i % 4) * 0.06], [1.1 + hash01(i, 5, 301) * 0.25, 1.15 + hash01(i, 5, 301) * 0.25, 0.9], bend, 0);
  }
  if (level === 'high') {
    m.ribbon([[0, 0.05, 0], [0.12, 0.4, 0.08], [0.2, 0.7, 0.18]], (t) => 0.18 * (1 - t) + 0.02, [-0.8, 0.6], [0.8, 0.9, 0.55], [1, 1.05, 0.7], bend, 0); // a young spear in the heart, pale
    m.ribbon([[0.1, -0.1, -0.05], [0.5, -0.4, -0.3], [0.75, -1.1, -0.45], [0.8, -1.7, -0.5]], (t) => 0.5 * (1 - t * 0.8) + 0.02, [0.5, 0.85], [0.8, 0.62, 0.35], [1, 0.85, 0.5], bend, 0); // a dead frond, brown, hanging straight down
    m.blob([-0.1, -0.35, 0.12], [0.16, 0.12, 0.16], 7, [0.95, 0.8, 0.45], [0.55, 0.42, 0.25], 0, { detail: 0 }); // a nut cluster under the crown
  }
  return m.build();
}

/** The shade stand-in for every palm crown: a closed low lump the width of the fronds (the kit's rule: written by the stage, cast into the shadow map only). */
function palmShade() {
  const m = createMesher();
  m.blob([0, 0.15, 0], [1.9, 0.7, 1.9], 3, [1, 1, 1], [1, 1, 1], 0, { detail: 0, jitter: 0.1 });
  return m.build();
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
      const x = gx + (rnd() - 0.5) * 4.2, z = gz + (rnd() - 0.5) * 2.2, s = 0.7 + rnd() * 0.35, r = 1.1 * s;
      if (x < B.minX + 1 + r || x > B.maxX - 1 - r || z < B.minZ + 1 + r || z > B.maxZ - 1 - r) continue;
      if (P.pathGap(x, z) < 3.4 * s + 1.4 || P.inWater(x, z)) continue; // (a leaf reaches about 2.3 s: none hangs over a walk or fills the walk camera)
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

/** The banana groves as one geometry in world coordinates (LOW: every other clump). */
export function bankGeometry(/** @type {boolean} */ low = false) {
  const m = createMesher();
  bananaSites().forEach((s, i) => { if (!low || i % 2 === 1) bananaClump(m, s); });
  return m.build();
}

/** Adds the meshes to a life object (floatingmarketlife.js's): chains update and dispose onto it. The palm crowns are drawn on every setting (LITE too, in a cheap shape; keep: 'all') and shade the ground (shadow: 'all'); the banana groves are LOW half, LITE none. */
export function addPlants(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean } | undefined} */ ctx) {
  const tier = tierName(ctx?.tier);
  if (!life.group) return life;
  const common = { tier: /** @type {const} */ ('high'), reducedMotion: !!ctx?.reducedMotion, seed: 41 }; // (the tier is applied here: the crown's shape by setting, every crown kept)
  const crowns = assemble({ ...common, kind: 'floatingmarket-palms', geometry: palmCrownGeometry(tier), keep: 'all', shadow: 'all', shadowGeometry: palmShade(), amp: 0.12, push: 0, reach: 0,
    placements: palmCrowns().map((c) => ({ x: c.x, y: c.y, z: c.z, scale: c.scale * (0.95 + hash01(c.x, c.z, 29) * 0.3), yaw: hash01(c.x, c.z, 37) * TAU, colour: c.colour })) });
  crowns.object.name = 'floatingmarket:palms';
  const bank = tier === 'lite' ? null : assemble({ ...common, kind: 'floatingmarket-bank', geometry: bankGeometry(tier === 'low'), placements: [{ x: 0, z: 0, yaw: 0, scale: 1 }], amp: 0.14, push: 0, reach: 0 });
  if (bank) bank.object.name = 'floatingmarket:bank';
  life.group.add(crowns.object, ...(bank ? [bank.object] : []));
  let done = false;
  return {
    ...life,
    plants: { crowns, bank },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ at, /** @type {unknown[]} */ ...rest) {
      Reflect.apply(life.update, life, [dt, t, at, ...rest]); // the life's own update, whatever else the walk passes
      crowns.update(t, at);
      bank?.update(t, at);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(crowns.object);
      crowns.dispose();
      if (bank) { life.group.remove(bank.object); bank.dispose(); }
    },
  };
}
