// ANDEAN TERRACES: THE UNDERGROWTH (a beauty pass), built from the shared nature kit (natureplant.js, docs/nature-kit/plants.md). Lazy: part of stage b, never of start-up.
// Three drifts of puna meadow fill the banks beside the arrival and the main path (makeMeadow: broad arching grass with small flowers through it, never on the path), and a few low white and yellow
// cushion-daisies stand in the same drifts (makeFlowers 'open'): the bunchgrass, paper-daisy and buttercup family a 3,500 m terrace really carries beside the ichu. A fourth drift greens the bank at the first flight's head.
// No tulips, no shrub, no vine, no fern (the kit's redraws are not in yet). Seeded only (hash01 and the kit's streams), no collider, no light, no shadow; two draws (the meadow, the daisies), under 2,500 triangles.
// LOW draws about half (the kit's own rule), the bare tier and LITE none; reduced motion holds the kit's one still frame. The kit parts the plants round the cat.
import { makeMeadow } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { meadowPlacements } from './natureplantmeadow.js';
import * as P from './terracesplan.js';
import { blocked, firstViewPlan } from './terracesfirstview.js';

export const UNDERGROWTH = Object.freeze({ seed: 63, maxTriangles: 2500 });
/** The drifts: a rectangle each, how many tufts, and which side grows tall (away from the path). Puna colours: paper-daisy white, buttercup yellow, a violet lupin. */
export const DRIFTS = Object.freeze([
  Object.freeze({ id: 'east', area: Object.freeze({ minX: 5.6, maxX: 9.6, minZ: 19.2, maxZ: 24.8 }), count: 23, daisies: 2 }),
  Object.freeze({ id: 'south', area: Object.freeze({ minX: -14, maxX: -1.5, minZ: 23.4, maxZ: 29.4 }), count: 11, daisies: 1 }),
  Object.freeze({ id: 'north', area: Object.freeze({ minX: -12.5, maxX: -2, minZ: 14, maxZ: 19.2 }), count: 9, daisies: 1 }),
  Object.freeze({ id: 'upper', area: Object.freeze({ minX: -21, maxX: -12.5, minZ: 4, maxZ: 9.4 }), count: 3, daisies: 0 }),
]);
const MEADOW_COLOURS = Object.freeze([0xf0c53a, 0xf6f2e4, 0xf0c53a, 0xa27cc4]);
const GRASS_OLIVE_GOLD = 0x9a9442; // the blade colour: olive-gold, taken from the ochre ground it stands on (never the kit's lawn green)
const DAISY_COLOURS = Object.freeze([0xf6f2e4, 0xf3d04a, 0xf6f2e4]);
const GROUND = P.createTerracesGround();
const TUSSOCKS = firstViewPlan().clumps;

/** True where an undergrowth plant may stand: not on a path, flight, the pool or a collider, and not on an ichu tussock. */
export function free(/** @type {number} */ x, /** @type {number} */ z) {
  if (blocked(x, z, 1.35)) return false;
  return !TUSSOCKS.some((c) => Math.hypot(c.x - x, c.z - z) < 0.55);
}

const inDrift = (/** @type {number} */ x, /** @type {number} */ z) => DRIFTS.some((d) => x >= d.area.minX && x <= d.area.maxX && z >= d.area.minZ && z <= d.area.maxZ) && free(x, z);
const BOX = Object.freeze({ minX: -21, maxX: 10, minZ: 4, maxZ: 29.4 });
const TUFTS = DRIFTS.reduce((n, d) => n + d.count, 0), DAISIES = DRIFTS.reduce((n, d) => n + d.daisies, 0);
/** The meadow's options: one patch over the four drifts (the kit thins it toward each drift's edge), taller toward the bank's back (north). */
const meadowOptions = (/** @type {number} */ count, /** @type {number} */ seed, /** @type {number} */ flowers) => ({ area: BOX, ok: inDrift, count, back: /** @type {[number, number]} */ ([0, -1]), y: GROUND.y, edge: 1.2, flowers, colours: [...MEADOW_COLOURS], grass: GRASS_OLIVE_GOLD, seed });

/** The spots (pure, same every time): tufts for the meadow, placements for the daisies. */
export function undergrowthPlan() {
  const tufts = meadowPlacements(meadowOptions(TUFTS, UNDERGROWTH.seed, 0.55));
  const daisies = meadowPlacements(meadowOptions(DAISIES, UNDERGROWTH.seed + 20, 0)).map((p, i) => ({ x: p.x, z: p.z, y: p.y, scale: 0.8 + 0.08 * (i % 3), colour: DAISY_COLOURS[i % 3] }));
  return { tufts, daisies };
}

/** @param {{ scene: import('three').Object3D, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} opts */
export function createTerracesUndergrowth({ scene, tier = null, reducedMotion = false }) {
  const none = !!tier && (tier.bare === true || tier.name === 'lite' || (tier.rung ?? 0) >= 5);
  if (none) return { objects: [], triangles: 0, update() {}, dispose() {} };
  const plan = undergrowthPlan();
  const meadow = makeMeadow({ ...meadowOptions(TUFTS, UNDERGROWTH.seed, 0.55), tier, reducedMotion });
  const daisies = makeFlowers({ head: 'open', placements: plan.daisies, colours: [...DAISY_COLOURS], eye: 0xd9a21c, tier, reducedMotion, seed: UNDERGROWTH.seed });
  const objects = [meadow.object, daisies.object];
  for (const o of objects) { o.name ||= 'terraces:undergrowth'; scene.add(o); }
  meadow.object.name = 'terraces:undergrowth-meadow';
  daisies.object.name = 'terraces:undergrowth-daisies';
  let done = false;
  return {
    objects,
    triangles: meadow.stats.count * meadow.stats.trianglesEach + daisies.stats.count * daisies.stats.trianglesEach,
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { meadow.update(t, cat); daisies.update(t, cat); },
    dispose() {
      if (done) return;
      done = true;
      for (const o of objects) scene.remove(o);
      meadow.dispose();
      daisies.dispose();
    },
  };
}
