// Granite Valley, the undergrowth (beauty pass, 2026-12-22): two drifts of the nature kit's wild meadow (docs/nature-kit/plants.md) that fill the banks beside the arrival path and the river by the bridge
// (tufts of mountain grass, with the pale seed heads of a dry Sierra meadow, and a few yellow monkeyflowers, white yarrow-like heads and violet lupine-like heads). Plants that really grow together on a granite valley floor beside a river. Nothing on a path, in the water, near a collider, at the camp, on ground the
// climb lifts or near the arrival spot. One draw (the meadow), no light, no collider; seeded, the kit's wind, reduced motion holds its still frame; LOW draws about half; LITE none.
// Lazy: only the life stage imports it (granitegroundkit.js's withGround wraps the life, granitestagelife.js).
import * as P from './graniteplan.js';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { tierName } from './natureplantbase.js';

const SOLID = P.graniteColliders();
const raised = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) => P.GRANITE_GROUND.y(x + dx, z + dz) > 0.01);
/** Ground a plant may stand on at all: off paths, water, colliders, the camp, the spawn and the lifted ground. */
const free = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => {
  const B = P.GRANITE_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (P.pathGap(x, z) < 0.8 + r || P.riverGap(x, z) < 0.7 + r || Math.hypot(x - P.POOL.x, z - P.POOL.z) < P.POOL.r + 0.8) return false;
  if (Math.hypot(x - P.CAMP.x, z - P.CAMP.z) < P.CAMP.r - 0.5 || Math.hypot(x - P.GRANITE_SPAWN.x, z - P.GRANITE_SPAWN.z) < 6) return false;
  if (SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.5)) return false;
  return !raised(x, z, r + 0.5);
};
/** The two drifts: the banks beside the arrival path (from the ramp's foot to the camp), and the damp banks of the river round the bridge on the main path. */
export const arrivalBank = (/** @type {number} */ x, /** @type {number} */ z) => x > -42 && x < -25 && z > 15 && z < 33 && P.pathGap(x, z) < 2.7 && free(x, z, 0.3);
export const riverBank = (/** @type {number} */ x, /** @type {number} */ z) => x > -32 && x < -13 && z > -3 && z < 7.5 && P.riverGap(x, z) < 2.6 && free(x, z, 0.3);
/** The verges of the overlook's ramp, seen first from the arrival spot. */
export const rampBank = (/** @type {number} */ x, /** @type {number} */ z) => x > -42 && x < -30 && Math.abs(z - 29) > 2.4 && Math.abs(z - 29) < 5.2 && free(x, z, 0.3);
const ok = (/** @type {number} */ x, /** @type {number} */ z) => arrivalBank(x, z) || riverBank(x, z) || rampBank(x, z);
const AREA = Object.freeze({ minX: -42, maxX: -13, minZ: -3, maxZ: 34.5 });
const WILD = [0xf0c82e, 0xf2eee0, 0x8a6cc4, 0xe8a63a]; // monkeyflower yellow, yarrow white, lupine violet, a few paintbrush orange
const OPTS = { area: AREA, ok, count: 64, edge: 0.6, flowers: 0.55, colours: WILD, seed: 59, back: /** @type {[number, number]} */ ([-1, 1]) };

/** The tufts' places (the same every time). */
export const growthTufts = () => meadowPlacements(OPTS);
/** Adds the undergrowth to the scene and wraps the life's update and dispose. @template {{ dispose: () => void, update?: (dt: number, clock: number, cat: { x: number, z: number } | null, ...rest: never[]) => unknown }} T */
export function withGrowth(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  if (tierName(tier) === 'lite') return life; // LITE: none
  const reducedMotion = !!ctx.reducedMotion;
  const meadow = makeMeadow({ ...OPTS, tier, reducedMotion });
  meadow.object.name = 'granite:undergrowth:meadow';
  ctx.scene.add(meadow.object);
  const done = life.dispose, step = life.update;
  if (step) {
    life.update = /** @type {typeof step} */ ((dt, clock, cat, ...rest) => {
      meadow.update(clock, cat ?? undefined);
      return step.call(life, dt, clock, cat, ...rest);
    });
  }
  life.dispose = () => { ctx.scene.remove(meadow.object); meadow.dispose(); done.call(life); };
  return life;
}
