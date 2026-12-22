// THE RIVER AND MARSHES, water and weather beauty pass (2026-12-22), from the shared nature kit (docs/nature-kit/water.md). Two meshes, both seeded, both on the walk's own clock, no light, no collider:
//  - the standing water's banks: round the pond and the three pools a soft wet darkening of the bank and short broken wisps of foam that breathe in and out (makeShoreline). The long rivers keep the water's own
//    foam band and the mud banks: a shore ribbon cut off part-way along a river would show its end across the water, so only closed outlines (no ends) are dressed.
//  - the shallows: pebbles and small rocks that break the surface where the paths come to the water, at the log bridge and the stepping stones, and in the pond's edge (makeStones; a stone's wet top shows
//    because the game's water is opaque, so it is only seen where it comes up through it).
// Part of the River's own lazy area chunk (areas.js): river.js hands its life hook to withRiverNature, with its own records (so this file never imports river.js). `nature: false` leaves it out (the "before"
// pictures). LOW draws half, LITE nothing, reduced motion holds one still frame.
import { makeShoreline, makeStones, shallowSpots } from './naturewater.js';
/** @import * as THREE from 'three' */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Rect */
/** @typedef {{ id?: string, kind?: string, minX?: number, maxX?: number, minZ?: number, maxZ?: number, decks?: readonly Rect[] }} WaterRec */
/** @typedef {{ waters: readonly WaterRec[], decks: readonly Rect[] }} RiverRecords */
/** @typedef {{ scene?: THREE.Scene, nature?: boolean, reducedMotion?: boolean, tier?: import('./naturewatercore.js').KitBase['tier'] }} NatureCtx */

const SEED = 0x7f31;
export const RIVER_WATER_Y = 0.04; // between the rivers' 0.035 and the pond's 0.045 (WATER_LOOK in river.js)
const ROUND_IDS = Object.freeze(['pond', 'pool-1', 'pool-2', 'pool-3']);
const STONE_COUNT = 12;

/** The standing waters (closed outlines, no ends) that get the damp bank. */
export function riverRoundWaters(/** @type {RiverRecords} */ R) {
  return Object.freeze(R.waters.filter((w) => ROUND_IDS.includes(w.id ?? '')));
}

/** Where stones may lie: windows of the real waters (same id, shallow band and decks) at the log bridge and the stepping stones, and the pond. The kit never puts one under a deck. */
export function riverStoneWaters(/** @type {RiverRecords} */ R) {
  const byId = (/** @type {string} */ id) => R.waters.find((w) => w.id === id);
  const decks = (/** @type {WaterRec} */ w) => R.decks.filter((d) => d.minX >= (w.minX ?? 0) && d.maxX <= (w.maxX ?? 0) && d.minZ >= (w.minZ ?? 0) && d.maxZ <= (w.maxZ ?? 0) + 2.5);
  const win = (/** @type {WaterRec | undefined} */ w0, /** @type {number} */ minX, /** @type {number} */ maxX) => ((w) => Object.freeze({ ...w, minX, maxX, decks: Object.freeze(decks(w)) }))(w0 ?? {});
  return Object.freeze([win(byId('river-west'), -29, -15), win(byId('river-east'), 17, 39), byId('pond'), byId('pool-1')]);
}

/** The two kit meshes of the River's water; `scene` is the walk's. */
export function createRiverNature(/** @type {NatureCtx & { scene: THREE.Scene }} */ ctx, /** @type {RiverRecords} */ R) {
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const shore = makeShoreline({ ...base, waters: riverRoundWaters(R), y: RIVER_WATER_Y, ground: 0.022, water: 0x5f98a8, light: 0xdde8dc, wet: 0x26331e, minAcross: 0, strength: 0.8, width: 1.1, wetWidth: 0.9 });
  const spots = shallowSpots({ waters: riverStoneWaters(R), count: STONE_COUNT, seed: SEED, near: 0.3, far: 1.2, clump: 3 });
  const stones = makeStones({ ...base, spots, y: RIVER_WATER_Y, size: 0.3 });
  const pieces = [shore, stones];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}

/** The River's life plus the nature kit as one thing to update and dispose (the walk's hook calls update(dt, t, cat, camera)). */
export function withRiverNature(/** @type {{ update(dt: number, t?: number, cat?: unknown, camera?: unknown): void, dispose(): void }} */ marsh, /** @type {NatureCtx | undefined} */ ctx, /** @type {RiverRecords} */ R) {
  const nature = ctx?.scene && ctx.nature !== false ? createRiverNature({ ...ctx, scene: ctx.scene }, R) : null;
  let T = 0;
  return {
    ...marsh,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown} */ camera) {
      marsh.update(dt, t, cat, camera);
      if (dt > 0) T += Math.min(dt, 0.1);
      nature?.update(T, cat);
    },
    dispose() { nature?.dispose(); marsh.dispose(); },
  };
}
