// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS, THE UNDERGROWTH. Three tight drifts of the shared nature kit's meadow (tufts of broad grass with small seed heads) and a few low open flowers of the same drifts, packed where
// such plants really root beside the arrival: round the little moss pool's edge, and at the foot of the trees east of the signpost. Tufts stand at the kit's own size (height 1), coloured olive and straw from
// the ground they stand on, never a lawn green. Two new draw calls (the meadow, the flowers), about 2,400 triangles on the high setting. Lives in the lazy story stage (junglestagestory.js).
// Seeded only (the kit's own seeds); no collider, no light, no mesh of its own. LOW draws about half (the kit thins it: not halved again here), LITE draws none; reduced motion holds the kit's still frame.
// =============================================================================
import { mulberry32 } from '../rng.js';
import * as P from './jungleplan.js';

/** The drifts: { x, z, r } a soft blob each (metres). The pool's drift hugs the water's edge on its far side; the second rises at the tree foot east of the signpost; the third lines the lodge yard's edge. */
export const DRIFTS = Object.freeze([{ x: -8.4, z: 28.6, r: 3.6 }, { x: 7.8, z: 31.2, r: 3.6 }, { x: 5.4, z: 23.6, r: 2.8 }].map((d) => Object.freeze(d)));
export const UNDER = Object.freeze({ tufts: 34, flowers: 12, poolTufts: 12, poolGrass: 0x89c16b, poolSeeds: [0xa9c97a, 0xbfd08a, 0xc8c47c], grass: 0x77953a, seeds: [0xcdbf7a, 0xb9bd78, 0xc8b070], petals: [0xe65a86, 0xf08c34, 0xf3ecd8], seed: 0x6a75 });
/** Where the cat's arrival path runs: the spawn, the ring and the walk from the ring to the lodge's steps keep a clear lane of this half-width (metres). */
const LANE = 2.4;

const laneDist = (/** @type {number} */ x, /** @type {number} */ z) => {
  const seg = [[0, 38, 0, 28], [0, 28, -6, 20], [-6, 20, -6, 16]]; let best = 1e9;
  for (const [ax, az, bx, bz] of seg) { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t))); }
  return best;
};

/** True where a tuft or flower may stand: inside a drift, off the path lane, the ring, the pool's water, the signpost, the colliders, the river and the lodge. Pure. */
export function undergrowthOk(/** @type {number} */ x, /** @type {number} */ z, solid = P.jungleColliders(), /** @type {readonly { x: number, z: number, r: number }[]} */ drifts = DRIFTS) {
  if (!drifts.some((d) => Math.hypot(x - d.x, z - d.z) < d.r)) return false;
  if (laneDist(x, z) < LANE) return false;
  if (Math.hypot(x - P.RING.x, z - P.RING.z) < 4.2) return false;
  if (Math.hypot(x - P.MOSS_POOL.x, z - P.MOSS_POOL.z) < P.MOSS_POOL.r + 0.35) return false; // the water itself stays clear
  if (Math.hypot(x - P.SIGNPOST.x, z - P.SIGNPOST.z) < 1.5) return false;
  if (P.riverDist(x, z) < P.RIVER_W + 1.2) return false;
  if (x > P.LODGE.x0 - 2.5 && x < P.LODGE.x1 + 2.5 && z > P.LODGE.z0 - 2.5 && z < P.LODGE.z1 + 4) return false;
  return !solid.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.55);
}

/** The wildflowers' places: seeded, inside the drifts, a little apart. Pure. */
export function flowerSpots(n = UNDER.flowers, solid = P.jungleColliders()) {
  const rnd = mulberry32(UNDER.seed ^ 0x77);
  /** @type {{ x: number, z: number, y: number, scale: number }[]} */
  const out = [];
  for (let i = 0; i < n * 60 && out.length < n; i++) {
    /** @type {{ x: number, z: number, r: number }} */ const d = DRIFTS[out.length % DRIFTS.length]; /** @type {number} */ const a = rnd() * Math.PI * 2; /** @type {number} */ const r = Math.sqrt(rnd()) * d.r * 0.85; /** @type {number} */ const x = d.x + Math.cos(a) * r; /** @type {number} */ const z = d.z + Math.sin(a) * r;
    if (!undergrowthOk(x, z, solid) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.55)) continue;
    out.push({ x, z, y: P.jungleY(x, z), scale: 0.9 + rnd() * 0.1 });
  }
  return out;
}

/** @typedef {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} KitPlants */
/** The kit's own tier words from the world's tier (the lite rung, 5 and up or bare, draws none). */
const rungOf = (/** @type {string | { name?: string, rung?: number, bare?: boolean } | null | undefined} */ tier) => (!tier ? 'high' : typeof tier === 'string' ? (tier === 'lite' || tier === 'low' ? tier : 'high') : tier.bare || (tier.rung ?? 0) >= 5 ? 'lite' : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high');

/** `ctx` = { scene, tier, reducedMotion }. Returns { meadow, flowers, ready, update(t, cat), dispose() }; the kit loads lazily (its own chunk), so meadow and flowers are null until `ready` resolves; on LITE nothing is ever drawn. */
export function createUndergrowth(/** @type {{ scene: { add: (o: object) => void, remove: (o: object) => void }, tier?: string | { name?: string, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} */ { scene, tier = 'high', reducedMotion = false }) {
  const rung = rungOf(tier);
  /** @type {{ meadow: KitPlants | null, pool: KitPlants | null, flowers: KitPlants | null, ready: Promise<void>, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} */
  const self = { meadow: null, pool: null, flowers: null, ready: Promise.resolve(), update() {}, dispose() {} };
  if (rung === 'lite') return self;
  let gone = false;
  self.ready = import('./natureplant.js').then(({ makeMeadow, makeFlowers }) => {
    if (gone) return;
    const solid = P.jungleColliders();
    /** One kit meadow for a set of drifts, in the colour of the ground they stand on. */
    const meadowOf = (/** @type {{ x: number, z: number, r: number }[]} */ ds, /** @type {number} */ count, /** @type {number} */ grass, /** @type {number[]} */ seeds, /** @type {number} */ seed) => {
      const xs = ds.map((d) => d.x); const zs = ds.map((d) => d.z); const R = Math.max(...ds.map((d) => d.r));
      return makeMeadow({
        area: { minX: Math.min(...xs) - R, maxX: Math.max(...xs) + R, minZ: Math.min(...zs) - R, maxZ: Math.max(...zs) + R }, ok: (x, z) => undergrowthOk(x, z, solid, ds), count, edge: 0.9, back: [0, -1],
        flowers: 0.3, colours: UNDER.petals, grass, seedColours: seeds, height: 1, y: P.jungleY, seed, tier: rung, reducedMotion,
      });
    };
    const meadow = meadowOf(DRIFTS.slice(1), UNDER.tufts - UNDER.poolTufts, UNDER.grass, [...UNDER.seeds], UNDER.seed);
    // The moss-pool drift takes the lawn's own green (about 0x89c16b lit), with greener seed heads.
    const pool = meadowOf(DRIFTS.slice(0, 1), UNDER.poolTufts, UNDER.poolGrass, [...UNDER.poolSeeds], UNDER.seed + 9);
    const flowers = makeFlowers({ head: 'open', placements: flowerSpots(UNDER.flowers, solid), colours: [...UNDER.petals], seed: UNDER.seed + 5, tier: rung, reducedMotion });
    scene.add(meadow.object); scene.add(pool.object); scene.add(flowers.object); self.meadow = meadow; self.pool = pool; self.flowers = flowers;
  });
  self.update = (t, cat) => { self.meadow?.update(t, cat); self.pool?.update(t, cat); self.flowers?.update(t, cat); };
  self.dispose = () => { gone = true; for (const k of [self.meadow, self.pool, self.flowers]) if (k) { scene.remove(k.object); k.dispose(); } self.meadow = null; self.pool = null; self.flowers = null; };
  return self;
}
