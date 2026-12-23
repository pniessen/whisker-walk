// The Moor beauty pass: undergrowth. Two tight drifts of the shared nature kit's meadow (grass tufts with tormentil, bedstraw and harebell colour through them) on the verges of the north path where the cat arrives and walks,
// with a few tormentil plants rooted in the same drifts. The grass is the colour of the heath it stands on (olive, with straw seed heads), tufts at the kit's own size, never enlarged. Nothing on the path, none of it on
// the heather, the gorse, the rocks or the trunks. Seeded only (the kit's streams and hash01); two draws (one meadow, one flower mesh), no collider, no light. LOW is the kit's own half (not halved again); LITE draws none.
// The wind rides on the lake's clock, as the cloud shade does; reduced motion holds the kit's still frame. Lazy: part of the Moor's own chunk, never start-up.
import * as THREE from 'three';
import { makeMeadow } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { meadowPlacements } from './natureplantmeadow.js';

/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ fits: (x: number, z: number, rule: Record<string, number>) => boolean, heather: readonly Spot[], gorse: readonly Spot[], tier?: unknown, reducedMotion?: boolean }} UndergrowthCtx */

/** The two drifts, as boxes: the verge of the north path at its arrival end on the west side (the heather cushions kept clear), and the east side, running out to the wall. `LANE_X` is the path's x. */
export const DRIFTS = Object.freeze([
  Object.freeze({ id: 'arrival-west', minX: 40.8, maxX: 43.7, minZ: 28, maxZ: 42 }),
  Object.freeze({ id: 'arrival-east', minX: 48.3, maxX: 51.6, minZ: 28, maxZ: 42 }),
]);
const AREA = Object.freeze({ minX: 40.8, maxX: 51.6, minZ: 28, maxZ: 42 });
const LANE_X = 46, LANE_HALF = 1.5, SPAWN = { x: 46, z: 44 };
/** The colours: tormentil, heath bedstraw, harebell; the grass is the olive of the moor turf (0x6f8044) a little lifted; seed heads straw. */
const FLOWERS = [0xf0cf36, 0xf2eee2, 0x8f9de0];
const GRASS = 0x7a8c46;
const SEEDS = [0xcfc88e, 0xb9bd80, 0xc4b584];
const TORMENTIL = 0xf0cf36;

/** The kit's tier name for the walk's quality (a name, or the quality record). */
export function undergrowthTier(/** @type {unknown} */ q) {
  const r = /** @type {{ bare?: boolean, rung?: number, name?: string } | null} */ (typeof q === 'object' ? q : null);
  const s = typeof q === 'string' ? q : '';
  if (s === 'lite' || r?.bare || (r?.rung ?? 0) >= 5) return 'lite';
  if (s === 'low' || r?.name === 'low' || (r?.rung ?? 0) >= 3) return 'low';
  return 'high';
}

const near = (/** @type {readonly Spot[]} */ list, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => list.some((p) => Math.abs(p.x - x) < d && Math.abs(p.z - z) < d && Math.hypot(p.x - x, p.z - z) < d);

/** The meadow's options: one patch over both drifts, ground rules from the world. The kit's own scatter and thinning decide the tufts. */
export function meadowOptions(/** @type {UndergrowthCtx} */ ctx) {
  const rule = { water: 1.5, deck: 2, path: 2.4, trail: 2, clear: 2, spawn: 3.5, tor: 1, trunk: 1.2, camp: 0 };
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => {
    if (!DRIFTS.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ)) return false;
    if (Math.abs(x - LANE_X) < LANE_HALF + 0.9 || Math.hypot(x - SPAWN.x, z - SPAWN.z) < 3.5) return false;
    if (near(ctx.heather, x, z, 0.9) || near(ctx.gorse, x, z, 1.6)) return false;
    return x > 49.8 || ctx.fits(x, z, rule); // past the bounds there is only grass and the wall's foot: no path, no collider
  };
  return { area: AREA, ok, count: 52, edge: 1.1, flowers: 0.55, colours: FLOWERS, seedColours: SEEDS, grass: GRASS, height: 0.9, seed: 41 };
}

/** Where the tufts stand at HIGH (the kit's own scatter). */
export const driftTufts = (/** @type {UndergrowthCtx} */ ctx) => meadowPlacements(meadowOptions(ctx));

/** Where the tormentil plants stand: a hand's breadth off every tenth tuft. */
export function tormentilSpots(/** @type {UndergrowthCtx} */ ctx) {
  return driftTufts(ctx).filter((_, i) => i % 10 === 4).map((t, i) => ({ x: Math.round((t.x + 0.3) * 100) / 100, z: Math.round((t.z - 0.22) * 100) / 100, scale: 0.7 + 0.1 * (i % 3), colour: TORMENTIL }));
}

/**
 * Draw the undergrowth into the scene. `clock` is the lake's handle (its update is the walk's own clock); with none, or under reduced motion, the plants stand still.
 * @param {import('three').Scene} scene @param {{ update(dt?: number): void } | undefined} clock @param {UndergrowthCtx} ctx
 */
export function addUndergrowth(scene, clock, ctx) {
  const tier = undergrowthTier(ctx.tier), reducedMotion = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'moor:undergrowth';
  if (tier === 'lite') return { group, parts: [] };
  const meadow = makeMeadow({ ...meadowOptions(ctx), tier, reducedMotion });
  const flowers = makeFlowers({ head: 'open', placements: tormentilSpots(ctx), colours: [TORMENTIL], seed: 43, tier, reducedMotion });
  const parts = [meadow, flowers];
  for (const p of parts) group.add(p.object);
  scene.add(group);
  if (!reducedMotion && clock) {
    const tick = clock.update.bind(clock);
    let t = 0;
    clock.update = (dt = 0) => { tick(dt); t += dt; for (const p of parts) p.update(t); };
  }
  return { group, parts };
}
