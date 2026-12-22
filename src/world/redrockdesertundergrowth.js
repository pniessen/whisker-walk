// Red Rock Desert, the UNDERGROWTH: a few tight drifts of desert grass and wildflowers where such plants really root, on the shared nature kit (docs/nature-kit/plants.md), nothing hand-modelled.
// Where: the two banks of the road beside the arrival (run-off from the hard road collects there) and the banks of the dry wash where it crosses the road (a wash is where a desert's seedlings thicken).
// What: a straw-and-olive bunch grass in the meadow's tufts (Indian ricegrass and galleta are the real ones) with a few orange (a globemallow) and yellow (a desert marigold) flowers and some lilac (a sand
// verbena) through it; one 'open' flower beside some of the tufts, each on its own root. Nothing on a path, a collider or the water. The kit is fetched when the walk starts (a lazy import: only a world that uses it downloads it).
// Two draw calls (meadow, flowers), about 2,300 triangles on HIGH; the kit itself draws about half on LOW; LITE draws nothing here. Seeded only (the kit's hash01 and streams): no clock of its own,
// no Math.random; the wind is the walk's own time handed to update(). Reduced motion holds the kit's one still frame. No collider, no light.
import * as P from './redrockdesertplan.js';

const GRASS = 0x86964c; // olive-straw: the colour of bunch grass on sand, never a lawn green
const SEEDS = [0xd9c98a, 0xc9b074, 0xd6cf9a]; // the dry seed heads
const BLOOM = [0xe0702a, 0xf2c230, 0xd08ac4]; // globemallow orange, desert marigold yellow, sand verbena lilac
const SEED = 41;
const COUNT = 60; // tufts asked for (the kit places fewer where a drift is thin); a test pins the number placed

/** The distance from (x, z) to the polyline through `pts`. */
function lineGap(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[][]} */ pts) {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len2 = (bx - ax) ** 2 + (bz - az) ** 2;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / len2));
    best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)));
  }
  return best;
}

const WASH = [[P.DRY_WASH.from.x, P.DRY_WASH.from.z], [(P.DRY_WASH.from.x + P.DRY_WASH.to.x) / 2 + 3, (P.DRY_WASH.from.z + P.DRY_WASH.to.z) / 2 - 2], [P.DRY_WASH.to.x, P.DRY_WASH.to.z]]; // the bed's own line (redrockdesert.js)
const POOL = P.ROCK_POOL;
/** @type {{ x: number, z: number, r: number }[] | null} */ let solids = null;

/** The drifts: where the undergrowth may stand (before the paths, colliders and water are kept clear). */
function inDrift(/** @type {number} */ x, /** @type {number} */ z) {
  if (((x - 3.7) / 1.6) ** 2 + ((z - 28) / 4.2) ** 2 < 1) return true; // the east bank of the road
  if (((x + 3.7) / 1.6) ** 2 + ((z - 29) / 3.4) ** 2 < 1) return true; // the west bank, nearer the arrival
  if (x > 2.4 && x < 8 && lineGap(x, z, WASH) > 1.9 && lineGap(x, z, WASH) < 3.7) return true; // the east bank of the dry wash, where it crosses the road
  return false;
}

/** True where a plant may root: in a drift, clear of every path, collider and the pool, and not at the arrival. */
export function undergrowthOk(/** @type {number} */ x, /** @type {number} */ z) {
  if (!inDrift(x, z) || P.pathGap(x, z) < 0.9) return false;
  if (x > POOL.minX - 0.9 && x < POOL.maxX + 0.9 && z > POOL.minZ - 0.9 && z < POOL.maxZ + 0.9) return false;
  if (Math.hypot(x - P.REDROCKDESERT_SPAWN.x, z - P.REDROCKDESERT_SPAWN.z) < 4) return false;
  solids ??= P.redrockdesertColliders();
  for (const c of solids) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.7) return false;
  return true;
}

/** The kit's own files, fetched when first wanted (one lazy chunk, shared with the other worlds that use it). */
export async function loadUndergrowthKit() {
  const k = await import('./redrockdesertundergrowthkit.js');
  return { makeFlowers: k.makeFlowers, makeMeadow: k.makeMeadow, meadowPlacements: k.meadowPlacements, tierName: k.tierName };
}
/** @typedef {Awaited<ReturnType<typeof loadUndergrowthKit>>} Kit */
/** @typedef {Parameters<Kit['tierName']>[0]} Tier */

/** What the kit asks for: the same options for the meadow, the tests and the pictures. */
export function undergrowthOptions(/** @type {{ tier?: Tier, reducedMotion?: boolean }} */ ctx = {}) {
  return { area: { minX: -6, maxX: 10, minZ: -10, maxZ: 33 }, ok: undergrowthOk, count: COUNT, edge: 0.6, flowers: 0.35, colours: BLOOM, grass: GRASS, seedColours: SEEDS, height: 1, seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
}

/** The wildflowers: one beside some of the tufts, so each drift has its flowers where its grass is (the same seeded spots every run). */
export function undergrowthFlowers(/** @type {Kit['meadowPlacements']} */ meadowPlacements) {
  return meadowPlacements(undergrowthOptions()).filter((_, i) => i % 7 === 2).map((p, i) => ({ x: p.x + (i % 2 ? 0.4 : -0.4), z: p.z + (i % 3 ? 0.3 : -0.3), colour: BLOOM[i % 2], scale: 1 })).filter((p) => undergrowthOk(p.x, p.z));
}

/** The undergrowth for one walk: added to the scene once the kit has loaded (`ready` resolves then), moved by the walk's own time, taken away again by dispose(). */
export function createUndergrowth(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const o = undergrowthOptions(ctx);
  /** @type {{ meadow: import('./natureplantbase.js').PlantResult, flowers: import('./natureplantbase.js').PlantResult } | null} */ let made = null;
  let gone = false;
  const ready = loadUndergrowthKit().then((kit) => {
    if (gone || kit.tierName(o.tier) === 'lite') return;
    made = { meadow: kit.makeMeadow(o), flowers: kit.makeFlowers({ head: 'open', placements: undergrowthFlowers(kit.meadowPlacements), colours: [BLOOM[0], BLOOM[1]], seed: SEED, tier: o.tier, reducedMotion: o.reducedMotion }) };
    ctx.scene.add(made.meadow.object, made.flowers.object);
  });
  return {
    ready,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { if (made && !gone) { made.meadow.update(t, cat); made.flowers.update(t, cat); } },
    dispose() { if (gone) return; gone = true; if (made) { ctx.scene.remove(made.meadow.object, made.flowers.object); made.meadow.dispose(); made.flowers.dispose(); } },
    stats: () => (made ? { meadow: made.meadow.stats, flowers: made.flowers.stats } : null),
  };
}

/** The life of the place with the undergrowth beside it: the same object the life made, its update and dispose also moving and freeing the plants. */
/** @template {{ update: (dt: number, t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} L @param {L} life @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: Tier }} ctx */
export function withUndergrowth(life, ctx) {
  const g = createUndergrowth(ctx);
  return { ...life, undergrowth: g, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); g.update(t, cat); }, dispose() { g.dispose(); life.dispose(); } };
}
