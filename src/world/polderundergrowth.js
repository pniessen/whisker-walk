// =============================================================================
// TULIP POLDER, UNDERGROWTH (a beauty pass). The mown lawn beside the arrival and the farm track was bare. Here the nature kit's meadow (docs/nature-kit/plants.md, makeMeadow) fills two drifts
// of long grass with flowers through it, and nothing else: (1) the grass bank west of the entry track, from the barn lawn's edge to the track, where the walk begins; (2) the two verges of the farm
// track east of the canal, between the track and the tulip fields' ditches. What grows there is what a Dutch polder's grassy dyke and ditch verge really carries in April and May: tussocks of
// cock's-foot and meadow foxtail with their straw and pale-green seed heads, dandelions and buttercups (yellow), daisies (white) and cuckoo flower (the pale lilac of lady's smock, which loves the
// damp by a ditch). No garden tulips in the wild (the tulips stay in their fields). Two draws in all (one meadow each); no collider, no light, no shadow; seeded (the same walk, the same plants);
// nothing on a path, in water, in a collider, or in the lapwings' feeding grass. LOW draws about half the tufts, LITE none; reduced motion holds one still frame. Part of the lazy stage
// (polderstageb.js): nothing here runs at start-up.
// =============================================================================

import { Group } from 'three';
import { makeMeadow } from './natureplantmeadow.js';
import { tierName } from './natureplantbase.js';
import { pathGap, inWater, polderColliders, TULIPPOLDER_SPAWN, BARN, STORK_POLE } from './polderplan.js';
import { LAPWING_GROUND } from './polderbirds.js';

/** The flowers' colours: dandelion and buttercup yellow, daisy white, the pale lilac of cuckoo flower (lady's smock). */
export const WILD_COLOURS = Object.freeze([0xf0cf2e, 0xf7f4ea, 0xd9b9e0, 0xf0cf2e]);
/** The two drifts: their ground (a rectangle each) and how many tufts they carry on HIGH (about 38 triangles a tuft). */
export const DRIFTS = Object.freeze([
  Object.freeze({ id: 'entry-bank', seed: 21, count: 40, rects: Object.freeze([{ minX: 40, maxX: 47.4, minZ: 33.5, maxZ: 44.2 }]) }),
  Object.freeze({ id: 'farm-verges', seed: 22, count: 22, rects: Object.freeze([{ minX: 35, maxX: 45.5, minZ: -10.8, maxZ: -8.9 }, { minX: 35, maxX: 45.5, minZ: -21.5, maxZ: -19.6 }]) }),
]);
/** The most tufts the pass draws on HIGH, and the triangle ceiling (about 38 a tuft). */
export const MAX_TUFTS = DRIFTS.reduce((n, d) => n + d.count, 0);
export const MAX_TRIANGLES = 2500;

/** True where a tuft of drift `d` may stand: inside its ground, 1 m from every path, clear of water, the colliders, the barn, the stork pole, the spawn and the lapwings' grass. */
export function driftOk(/** @type {(typeof DRIFTS)[number]} */ d, /** @type {number} */ x, /** @type {number} */ z, circles = polderColliders()) {
  if (!d.rects.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ)) return false;
  if (pathGap(x, z) < 1) return false;
  if (inWater(x, z) || inWater(x + 0.6, z) || inWater(x - 0.6, z) || inWater(x, z + 0.6) || inWater(x, z - 0.6)) return false;
  if (circles.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8)) return false;
  if (x > BARN.x - BARN.w / 2 - 1.5 && x < BARN.x + BARN.w / 2 + 1.5 && z > BARN.z - BARN.d / 2 - 1.5 && z < BARN.z + BARN.d / 2 + 1.5) return false;
  if (Math.hypot(x - STORK_POLE.x, z - STORK_POLE.z) < 2.5 || Math.hypot(x - TULIPPOLDER_SPAWN.x, z - TULIPPOLDER_SPAWN.z) < 3.5) return false;
  const G = LAPWING_GROUND;
  return !(x > G.minX - 0.8 && x < G.maxX + 0.8 && z > G.minZ - 0.8 && z < G.maxZ + 0.8);
}

/** The areas of a drift as the kit wants them: the box round its rectangles. */
export const boxOf = (/** @type {(typeof DRIFTS)[number]} */ d) => ({ minX: Math.min(...d.rects.map((r) => r.minX)), maxX: Math.max(...d.rects.map((r) => r.maxX)), minZ: Math.min(...d.rects.map((r) => r.minZ)), maxZ: Math.max(...d.rects.map((r) => r.maxZ)) });

/** The slot in each scene the undergrowth is mounted in (drawn with the place, so the life's own group keeps its mesh and triangle budget). */
const SLOTS = /** @type {WeakMap<object, Group>} */ (new WeakMap());
export function undergrowthSlot(/** @type {import('three').Object3D} */ scene) {
  let slot = SLOTS.get(scene);
  if (!slot) { slot = new Group(); slot.name = 'polder:undergrowth-slot'; SLOTS.set(scene, slot); scene.add(slot); }
  return slot;
}

/**
 * The polder's undergrowth: { object (a group of two meshes), update(t, cat), dispose(), info }.
 * @param {{ tier?: { bare?: boolean, rung?: number } | string | null, reducedMotion?: boolean }} ctx
 */
export function createPolderUndergrowth(ctx) {
  const tier = tierName(ctx.tier), circles = polderColliders(), object = new Group();
  object.name = 'polder:undergrowth';
  const parts = tier === 'lite' ? [] : DRIFTS.map((d) => makeMeadow({
    area: boxOf(d), ok: (x, z) => driftOk(d, x, z, circles), count: tier === 'low' ? Math.ceil(d.count / 2) : d.count, edge: 0.5, flowers: 0.8, colours: [...WILD_COLOURS],
    seed: d.seed, tier, reducedMotion: !!ctx.reducedMotion,
  }));
  for (const p of parts) object.add(p.object);
  return {
    object, parts,
    info: Object.freeze({ drawCalls: parts.length, count: parts.reduce((n, p) => n + p.stats.count, 0), triangles: parts.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0) }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { for (const p of parts) p.update(t, cat ?? undefined); },
    dispose() { for (const p of parts) p.dispose(); object.removeFromParent(); },
  };
}
