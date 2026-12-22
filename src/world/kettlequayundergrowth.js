// KETTLE QUAY, beauty pass "undergrowth": what really roots on an old paved ferry quay at dusk, drawn with the shared nature kit (docs/nature-kit/plants.md), nothing modelled by hand.
// Weeds and wild herbs take hold only where paving meets something: the foot of the railing at the water's edge, the foot of the plaster walls that flank the tea garden's entry, the roots of the
// garden's plane trees; and the terraces' flowerpots hold flowers. So: two drifts of tufts at the railing's foot beside the arrival, one on each side of the garden entry, a ring at the foot of each plane tree,
// with a few yellow, white and red open flowers (wood sorrel, mayweed, poppy: the weeds of Mediterranean paving) among them, and one open flower in every pot.
// The tufts are the kit's meadow tuft at its own size (olive and straw, because the paving is pale sand); the flowers are the kit's 'open' head at scale 1. Two instanced draws in all, no light, no collider.
// Seeded only (hash01 and the kit's own stream), no random number, no clock: the walk's clock moves them; reduced motion holds the kit's still frame; LOW draws about half; LITE nothing.
import * as THREE from 'three';
import { assemble, tierName } from './natureplantbase.js';
import { meadowPlacements, tuft } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { hash01 } from './hashmath.js';
import * as R from './istanbulcatsplan.js';
import * as P from './kettlequayplan.js';
import * as L from './istanbulcatslifeplan.js';
import * as Q from './kettlequaylifepose.js';
import { PLATES } from './kettlequayfolkdata.js';

/** @typedef {import('./natureplantbase.js').Placement} Placement */
/** Each drift: a strip of ground at the foot of something, the tufts it holds (at most) and the open flowers among them. `ring`: round a tree's foot instead of a rectangle. */
export const DRIFTS = Object.freeze([
  Object.freeze({ id: 'rail-west', minX: 13.6, maxX: 19.4, minZ: 34.7, maxZ: 35.8, tufts: 12, flowers: 2 }), // the railing's foot, west of the spawn: where the arrival looks
  Object.freeze({ id: 'rail-east', minX: 24.6, maxX: 33.4, minZ: 34.7, maxZ: 35.8, tufts: 2, flowers: 0 }), // the same strip east of the fish corner
  Object.freeze({ id: 'entry-west', minX: 26.6, maxX: 28.0, minZ: 19.2, maxZ: 24.8, tufts: 8, flowers: 1 }), // the foot of the wall on the garden entry's west side
  Object.freeze({ id: 'entry-east', minX: 32.0, maxX: 33.6, minZ: 19.2, maxZ: 24.8, tufts: 8, flowers: 0 }), // and on its east side
  Object.freeze({ id: 'plane-1', cx: 35, cz: 1, r0: 1.5, r1: 2.7, tufts: 2, flowers: 1 }), // the roots of the garden's plane trees
  Object.freeze({ id: 'plane-2', cx: 20, cz: -2, r0: 1.5, r1: 2.7, tufts: 2, flowers: 0 }),
]);
/** The flowers' colours: wood sorrel (yellow), mayweed (white), poppy (red). */
export const WILD = Object.freeze([0xe9c93a, 0xf4f1e6, 0xc9392b, 0xe9c93a, 0xf4f1e6]);
/** What the pots hold (the pots' own old colours). */
export const POT_FLOWERS = Object.freeze([0xc0392b, 0xd9a441, 0x7a4a6e, 0xf2ead6]);
/** Olive on pale paving: the blade green. */
export const GRASS = 0x8a9446;
const SEED = 41;
/** Keep this far from every animal's spot and route, every plate and every perch (metres). */
const ANIMAL_GAP = 1.5;

/** @type {{ x: number, z: number }[] | null} */ let keepClear = null;
/** Where an animal or a plate is or goes: nothing grows between the cat's arrival and a creature. */
function animalSpots() {
  keepClear ??= [...Q.CATS.flatMap((c) => [c.spot, ...(c.route ?? [])]), ...Q.BIRDS.map((b) => b.spot), ...L.PEOPLE_SPOTS, ...PLATES];
  return keepClear;
}
/** @type {{ x: number, z: number, r: number }[] | null} */ let solids = null;
/** True where a plant may stand: off every path by half a metre, clear of every collider (a block's wall may be touched: its ring stands flush with the wall), the spawn and every creature, in the quay's bounds, out of the water. */
export function undergrowthOk(/** @type {number} */ x, /** @type {number} */ z) {
  const B = R.ISTANBULCATS_BOUNDS;
  if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > R.RAIL.z - 0.2 || R.inWater(x, z)) return false;
  if (R.pathGap(x, z) < 0.5) return false;
  if (Math.hypot(x - R.ISTANBULCATS_SPAWN.x, z - R.ISTANBULCATS_SPAWN.z) < 2.5) return false;
  solids ??= R.istanbulCatsColliders();
  for (const c of solids) if (Math.hypot(x - c.x, z - c.z) < (c.r >= 0.95 ? c.r - 0.2 : c.r + 0.25)) return false;
  for (const a of animalSpots()) if (Math.hypot(x - a.x, z - a.z) < ANIMAL_GAP) return false;
  return true;
}
const inDrift = (/** @type {typeof DRIFTS[number]} */ d, /** @type {number} */ x, /** @type {number} */ z) => ('r0' in d
  ? Math.hypot(x - d.cx, z - d.cz) >= d.r0 && Math.hypot(x - d.cx, z - d.cz) <= d.r1
  : x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ);
const area = (/** @type {typeof DRIFTS[number]} */ d) => ('r0' in d ? { minX: d.cx - d.r1, maxX: d.cx + d.r1, minZ: d.cz - d.r1, maxZ: d.cz + d.r1 } : { minX: d.minX, maxX: d.maxX, minZ: d.minZ, maxZ: d.maxZ });

/** Every plant's place, seeded: the tufts (the kit's meadow spots inside each drift), the wild flowers (between the tufts) and the pots' flowers. */
export function undergrowthSpots() {
  const ground = P.createKettlequayGround();
  /** @type {Placement[]} */ const tufts = [];
  /** @type {Placement[]} */ const flowers = [];
  DRIFTS.forEach((d, k) => {
    const ok = (/** @type {number} */ x, /** @type {number} */ z) => inDrift(d, x, z) && undergrowthOk(x, z);
    const mine = meadowPlacements({ area: area(d), ok, count: d.tufts, edge: 0.2, flowers: 0.35, colours: [...WILD], seedColours: [0xcfc07a, 0xbcb872, 0xd6cf9a], seed: SEED + k })
      .map((p) => ({ ...p, y: ground.y(p.x, p.z) }));
    tufts.push(...mine);
    // the open flowers stand in the gaps (0.8 m from any tuft), seeded on a grid walk over the drift
    const A = area(d);
    let placed = 0;
    for (let i = 0; i < 400 && placed < d.flowers; i++) {
      const x = A.minX + hash01(i, k, SEED + 51) * (A.maxX - A.minX), z = A.minZ + hash01(k, i, SEED + 52) * (A.maxZ - A.minZ);
      if (!ok(x, z) || mine.some((t) => Math.hypot(t.x - x, t.z - z) < 0.8) || flowers.some((f) => Math.hypot(f.x - x, f.z - z) < 1.1)) continue;
      flowers.push({ x, z, y: ground.y(x, z), scale: 1, colour: WILD[Math.floor(hash01(x, z, SEED + 53) * WILD.length) % WILD.length] });
      placed++;
    }
  });
  const pots = R.FLOWER_POTS.map((p) => ({ x: p.x, z: p.z, y: ground.y(p.x, p.z) + 0.43, scale: 1, colour: POT_FLOWERS[((Math.round(p.x) % 4) + 4) % 4] }));
  return { tufts, flowers, pots };
}

/**
 * The undergrowth: { object, update(t, cat), dispose(), stats: { triangles, draws } }. `ctx`: { scene, tier, reducedMotion }.
 * @param {{ scene: import('three').Scene, tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} ctx
 */
export function createKettlequayUndergrowth(ctx) {
  const tier = ctx.tier, reducedMotion = !!ctx.reducedMotion, name = tierName(tier), spots = undergrowthSpots();
  const object = new THREE.Group();
  object.name = 'kettlequay:undergrowth';
  /** @type {import('./natureplantbase.js').PlantResult[]} */ const parts = [];
  if (name !== 'lite') {
    parts.push(assemble({ kind: 'undergrowth-grass', geometry: tuft(name === 'high', SEED, GRASS), placements: spots.tufts, colours: [0xffffff], seed: SEED, tier, reducedMotion, amp: 0.13, push: 0.14, reach: 0.7 }));
    parts.push(makeFlowers({ head: 'open', petals: 5, placements: [...spots.flowers, ...spots.pots], colours: [...WILD], seed: SEED + 7, tier, reducedMotion }));
    for (const p of parts) object.add(p.object);
  }
  ctx.scene.add(object);
  let gone = false;
  return {
    object,
    stats: { triangles: parts.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0), draws: parts.reduce((n, p) => n + (p.stats.count ? p.stats.draws : 0), 0) },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { if (!gone) for (const p of parts) p.update(t, cat); },
    dispose() { if (gone) return; gone = true; for (const p of parts) p.dispose(); object.removeFromParent(); },
  };
}
