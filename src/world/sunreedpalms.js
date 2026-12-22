// =============================================================================
// SUNREED, BIG PLANTS: THE DATE PALMS. The village's ~25 palms (pyramidsplan.js palms(): the plan's places and trunk colliders stay exactly as they were) drawn as real date palms in place of the old
// stacked cones: a ringed, curving trunk with a flared foot, a crown of feathered fronds (a rachis with paired leaflets that droop to a V) from upright young ones in the middle to long arching old ones
// at the rim, a skirt of dry hanging fronds and a bunch of dates on the tall old trees. Two shapes ('tall' and 'full'), each one InstancedMesh (2 draws, the kit's assembler: wind, still frame under reduced
// motion, tiers); an age (scale), a turn and a green per place, all hash01 of the place. Built from the shared nature kit's mesher (natureplantgeo.js, docs/nature-kit/plants.md), because the kit has no palm.
// Date palms and the Nile's green bank belong together: the shape is the real one (a single straight-ish trunk, no branches, a ring of pinnate fronds). Trunks are rigid (the planned colliders match them);
// only the fronds bend. HIGH draws every palm in full; LOW every palm with fewer fronds and leaflets (under half the triangles); LITE none (sunreedlife.js leaves the old cone palms standing).
// No Math.random, no clock of its own: the walk's time comes in through update().
// =============================================================================
import * as THREE from 'three';
import { createMesher, rgb, lerp3, clamp } from './natureplantgeo.js';
import { assemble, tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import { palms } from './pyramidsplan.js';

/** @typedef {import('./natureplantgeo.js').V3} V3 */
const GOLDEN = 2.39996;
/** Greens a palm's fronds take (the plan's three, and two more yellow-and-blue ones, so no two neighbours match). */
const GREENS = [0x7fa35e, 0x8fb46a, 0x74975a, 0x9bb25e, 0x6a9a58];
const BARK = [0x5f4a33, 0x8a6f4b];
const DEAD = 0xa8905c;

/** The shapes' numbers: trunk height, how far it leans, fronds, leaflet pairs, trunk rings and sides, how long a frond runs. */
const SHAPES = {
  tall: { h: 4.4, lean: 0.55, fronds: 11, pairs: 5, rings: 10, sides: 6, len: 2.5, skirt: 5, dates: true },
  full: { h: 3.0, lean: 0.25, fronds: 13, pairs: 5, rings: 8, sides: 6, len: 2.2, skirt: 0, dates: false },
};
/** LOW: the same tree with fewer parts (well under half the triangles). */
const SHAPES_LOW = {
  tall: { h: 4.4, lean: 0.55, fronds: 6, pairs: 3, rings: 5, sides: 5, len: 2.5, skirt: 0, dates: false },
  full: { h: 3.0, lean: 0.25, fronds: 7, pairs: 3, rings: 4, sides: 5, len: 2.2, skirt: 0, dates: false },
};

/**
 * One palm at scale 1 (the place the trunk meets the ground is the origin), as a geometry for the kit's assembler.
 * @param {'tall' | 'full'} kind @param {boolean} low
 */
function palmGeometry(kind, low) {
  const S = (low ? SHAPES_LOW : SHAPES)[kind], m = createMesher();
  const c0 = rgb(BARK[0]), c1 = rgb(BARK[1]);
  // ---- the trunk: a gentle S, ringed (the alternate rings are the old frond bases, a hair wider), flared at the foot, a collar under the crown ----
  const lean = S.lean, pts = /** @type {V3[]} */ ([]);
  for (let i = 0; i < S.rings; i++) {
    const t = i / (S.rings - 1);
    pts.push([lean * t * t + 0.06 * Math.sin(t * 5), t * S.h, 0.07 * Math.sin(t * 3.4 + 1)]);
  }
  m.tube(pts, (t) => {
    const k = Math.round(t * (S.rings - 1));
    const ring = k % 2 ? 0.9 : 1;
    return 0.2 * (1 - 0.38 * t) * ring * (1 + 0.3 * Math.max(0, 1 - t * 7)) * (t > 0.97 ? 1.25 : 1);
  }, S.sides, c0, c1, 0);
  const top = pts[pts.length - 1];
  const bendAt = (/** @type {number} */ r) => (/** @type {number} */ x, /** @type {number} */ _y, /** @type {number} */ z) => clamp(Math.hypot(x - top[0], z - top[2]) / r, 0.08, 1);
  // ---- the crown: fronds by the golden angle, steep and short in the middle (the young ones), long and drooping toward the rim (the old ones) ----
  m.tint = 1;
  for (let i = 0; i < S.fronds; i++) {
    const u = i / (S.fronds - 1), a = i * GOLDEN + (kind === 'tall' ? 0.3 : 1.1);
    const e = 1.25 - 1.0 * u + 0.08 * Math.sin(i * 3.1), L = S.len * (0.62 + 0.38 * Math.min(1, u * 1.6)), d = 0.5 + 0.55 * u;
    const dir = [Math.cos(a), Math.sin(a)], side = /** @type {[number, number]} */ ([-dir[1], dir[0]]);
    /** @param {number} s @returns {V3} */
    const at = (s) => [top[0] + dir[0] * L * s * Math.cos(e), top[1] + 0.05 + L * (s * Math.sin(e) - d * s * s), top[2] + dir[1] * L * s * Math.cos(e)];
    const bend = bendAt(L * 1.1);
    const shade = 0.78 + 0.22 * (i % 3) / 2; // a touch of difference frond to frond
    const base = /** @type {V3} */ ([0.62 * shade, 0.66 * shade, 0.6 * shade]), tip = /** @type {V3} */ ([1.02 * shade, 1.0 * shade, 0.92 * shade]);
    const rach = [at(0), at(0.5), at(1)];
    m.ribbon(rach, (t) => 0.07 * (1 - t) + 0.012, side, rgb(0x8b8a4d), rgb(0xa6a566), bend);
    for (let k = 0; k < S.pairs; k++) {
      const s0 = 0.16 + (k / S.pairs) * 0.74, s1 = s0 + 0.85 * (0.74 / S.pairs), l = (0.2 + 0.2 * Math.sin(((k + 0.55) / (S.pairs + 0.3)) * Math.PI)) * L; // leaflets a little apart, like a comb
      const p0 = at(s0), p1 = at(s1), cb = lerp3(base, tip, s0), ct = lerp3(base, tip, s1 + 0.05);
      for (const sg of [-1, 1]) {
        const q = /** @type {V3} */ ([p1[0] + side[0] * sg * l * 0.92 + dir[0] * l * 0.28, p1[1] - l * 0.5, p1[2] + side[1] * sg * l * 0.92 + dir[1] * l * 0.28]);
        m.tri(p0, p1, q, cb, cb, ct, bend);
      }
    }
    const t0 = at(0.9), t1 = at(1);
    m.tri([t0[0] + side[0] * 0.07, t0[1] - 0.05, t0[2] + side[1] * 0.07], [t0[0] - side[0] * 0.07, t0[1] - 0.05, t0[2] - side[1] * 0.07], [t1[0] + dir[0] * 0.12, t1[1] - 0.1, t1[2] + dir[1] * 0.12], tip, tip, tip, bend);
  }
  m.tint = 0;
  // ---- the old tree: a skirt of dry fronds hanging under the crown and a bunch of dates ----
  for (let i = 0; i < S.skirt; i++) {
    const a = i * GOLDEN * 1.7 + 0.5, dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx;
    const o = /** @type {V3} */ ([top[0] + dx * 0.12, top[1] - 0.15 - 0.12 * (i % 2), top[2] + dz * 0.12]);
    const mid = /** @type {V3} */ ([o[0] + dx * 0.45, o[1] - 0.3, o[2] + dz * 0.45]), end = /** @type {V3} */ ([o[0] + dx * 0.62, o[1] - 0.95, o[2] + dz * 0.62]);
    m.ribbon([o, mid, end], (t) => 0.3 * (1 - t) + 0.03, [sx, sz], rgb(DEAD, 0.8), rgb(DEAD, 1.05), bendAt(0.9));
  }
  if (S.dates) m.blob([top[0] + 0.1, top[1] - 0.42, top[2] + 0.08], [0.16, 0.2, 0.16], 7, rgb(0xb3622d), rgb(0x6a3a1e), 0.15, { detail: 0, jitter: 0.3, lowest: 1 });
  return m.build();
}

/**
 * The palms, ready for the scene.
 * @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} [o]
 * @returns {{ object: import('three').Group, update: (t: number, cat?: { x: number, z: number } | null) => void, dispose: () => void, stats: { palms: number, trianglesHigh: number, draws: number } }}
 */
export function makeSunreedPalms(o = {}) {
  const tier = tierName(o.tier);
  const list = tier === 'lite' ? [] : palms();
  /** @type {Record<string, import('./natureplantbase.js').Placement[]>} */
  const by = { tall: [], full: [] };
  for (const t of list) {
    const kind = hash01(t.x, t.z, 77) < 0.5 ? 'tall' : 'full';
    const age = 0.82 + 0.38 * hash01(t.x, t.z, 78); // young to old
    by[kind].push({ x: t.x, z: t.z, scale: (t.s / 1.4) * age * (kind === 'tall' ? 1.05 : 1.2), yaw: hash01(t.x, t.z, 79) * 6.283, colour: GREENS[Math.floor(hash01(t.x, t.z, 80) * GREENS.length) % GREENS.length] });
  }
  const parts = (/** @type {'tall' | 'full'} */ k) => assemble({ placements: by[k], tier: 'high', reducedMotion: o.reducedMotion, seed: 11, kind: `palm-${k}`, geometry: palmGeometry(k, tier === 'low'), amp: 0.16, push: 0, reach: 0 });
  const made = tier === 'lite' ? [] : [parts('tall'), parts('full')].filter((p) => p.stats.count > 0);
  const object = new THREE.Group();
  object.name = 'sunreed:palms';
  for (const p of made) object.add(...p.object.children);
  return {
    object,
    update: (t, cat) => { for (const p of made) p.update(t, cat); },
    dispose() { for (const p of made) p.dispose(); object.clear(); },
    stats: { palms: list.length, trianglesHigh: made.reduce((n, p) => n + p.stats.trianglesEach * p.stats.count, 0), draws: made.length },
  };
}
