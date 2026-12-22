// =============================================================================
// SUNREED, BEAUTY PASS "undergrowth": the green bank's weeds and wild flowers, as two drifts that fill the verges beside the arrival and the main path (not dots on the lawn). Built from the shared nature kit
// (docs/nature-kit/plants.md): ONE meadow (makeMeadow: broad grass tufts with straw seed heads and small crown-daisy yellow, poppy red and chamomile cream flowers through them) and ONE patch of chamomile
// (makeFlowers 'daisy', a few small clumps in the meadow's middle). Nature is true: grasses and field weeds (crown daisy, corn poppy, chamomile) are what grow wild along the edge of a Nile-valley field and a
// bank path, thickest by the water side of the bank and by the market's shade. The drifts leave every path, the bean rows, the grain yard, the stalls, the stores, the sacks, the palms and the spawn clear.
// Seeded by the kit (hash01 of each place) and the plan's own numbers only: no Math.random, no clock of its own (the walk's clock moves the wind), no collider, no light. Two instanced draw calls on HIGH and LOW;
// LOW draws about half, LITE nothing, and reduced motion holds the kit's one still frame. It rides the village's life, as the far view does (withUndergrowth).
// =============================================================================
import * as THREE from 'three';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';

/** @typedef {import('./natureplantbase.js').PlantResult} PlantResult */
/** Each drift an ellipse: centre, radii. A: the verge along the main path's first leg, beside the arrival. B: the verge along the bank path, by the market's east side. */
export const DRIFTS = Object.freeze([
  Object.freeze({ id: 'A', x: 14.4, z: 20.6, rx: 4.0, rz: 2.0 }),
  Object.freeze({ id: 'B', x: 15.7, z: 8.6, rx: 2.3, rz: 4.2 }),
]);
export const MEADOW_COUNT = 80, DAISY_CLUMPS = 3;
const MEADOW_COLOURS = [0xe8c33a, 0xc8412f, 0xf2eed8]; // crown daisy, corn poppy, chamomile
const SEEDS = { meadow: 71, daisy: 72 };
const GRASS = 0x6f9a48;
const AREA = Object.freeze({ minX: -0.5, maxX: 19, minZ: -8, maxZ: 23 });

const solids = () => P.pyramidsColliders();
/** True where a plant of the undergrowth may stand: inside a drift, clear of paths, the beans, the yard, the spawn and everything solid. */
export function growthOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number, r: number }[]} */ cs = solids()) {
  if (!DRIFTS.some((d) => ((x - d.x) / d.rx) ** 2 + ((z - d.z) / d.rz) ** 2 <= 1)) return false;
  if (P.pathGap(x, z) < 0.7 || P.inWater(x, z)) return false;
  if (x < -1.2) return false; // grass lives on the green bank, not the sand
  if (P.BEAN_FIELDS.some((f) => x > f.minX - 0.6 && x < f.maxX + 0.6 && z > f.minZ - 0.6 && z < f.maxZ + 0.6)) return false;
  if (Math.hypot(x - P.GRAIN_YARD.x, z - P.GRAIN_YARD.z) < P.GRAIN_YARD.r + 0.5) return false;
  if (Math.hypot(x - P.PYRAMIDS_SPAWN.x, z - P.PYRAMIDS_SPAWN.z) < 4) return false;
  return !cs.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6);
}

/** The meadow's options (also what a test places from). */
export function meadowOptions(/** @type {unknown} */ tier, reducedMotion = false) {
  const cs = solids();
  return { area: AREA, ok: (/** @type {number} */ x, /** @type {number} */ z) => growthOk(x, z, cs), count: MEADOW_COUNT, edge: 0.9, flowers: 0.6, colours: MEADOW_COLOURS, grass: GRASS, height: 1.3, back: /** @type {[number, number]} */ ([-1, 0]), y: P.sandY, seed: SEEDS.meadow, tier: tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier)), reducedMotion };
}

/** Where the chamomile clumps stand: seeded, from the meadow's own spots, one near the heart of each drift first. */
export function daisySpots() {
  const spots = meadowPlacements(meadowOptions('high'));
  /** @type {{ x: number, z: number, scale: number }[]} */ const out = [];
  for (const d of DRIFTS) {
    const mine = spots.filter((s) => ((s.x - d.x) / d.rx) ** 2 + ((s.z - d.z) / d.rz) ** 2 < 0.6).sort((a, b) => hash01(a.x, a.z, 5) - hash01(b.x, b.z, 5));
    for (const s of mine.slice(0, 2)) out.push({ x: s.x + 0.45 * (hash01(s.x, s.z, 6) - 0.5), z: s.z + 0.45 * (hash01(s.x, s.z, 7) - 0.5), scale: 1 + 0.25 * hash01(s.x, s.z, 8) });
  }
  return out.slice(0, DAISY_CLUMPS);
}

/** The undergrowth for one walk. Null on LITE. */
export function createUndergrowth(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const tier = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (ctx.tier));
  if (tier === 'lite') return null;
  const still = !!ctx.reducedMotion;
  const meadow = makeMeadow(meadowOptions(ctx.tier, still));
  const daisies = makeFlowers({ head: 'daisy', placements: daisySpots(), colours: [0xf4f1e6], seed: SEEDS.daisy, tier, reducedMotion: still });
  const group = new THREE.Group();
  group.name = 'sunreed:undergrowth';
  group.add(meadow.object, daisies.object);
  ctx.scene.add(group);
  /** @type {PlantResult[]} */ const parts = [meadow, daisies];
  let disposed = false;
  return {
    group, parts,
    triangles: () => parts.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { if (!disposed) for (const p of parts) p.update(t, cat); },
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(group); for (const p of parts) p.dispose(); },
  };
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void }} LifeLike */
/** Wraps the village's life so the undergrowth sways with the walk's clock and goes with it; the life's own object is returned.
 * @template {LifeLike} T
 * @param {T} life
 * @param {Parameters<typeof createUndergrowth>[0]} ctx
 * @returns {T} */
export function withUndergrowth(life, ctx) {
  const g = createUndergrowth(ctx);
  if (!g) return life;
  const upd = life.update, dis = life.dispose;
  life.update = (dt, t, cat) => { g.update(t, cat); return upd(dt, t, cat); };
  life.dispose = () => { g.dispose(); dis(); };
  return life;
}
