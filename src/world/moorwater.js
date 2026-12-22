// The Moor beauty pass: water and weather (docs/nature-kit/water.md). The three places a cat meets water on a walk, the ford over the south river, the fallen-log bridge over the west river
// and the lake's shore at the end of the bridge path, get a dark, damp peat bank (makeShoreline, strength 0: a peaty moorland stream and a still lake have no foam) and pebbles and small
// rocks that break the surface of the shallows (makeStones). Two draws, about 2,400 triangles at HIGH, half of it at LOW, nothing at LITE. Seeded, and a still frame at strength 0 (nothing in it moves). NOT WIRED INTO moor.js YET: the Moor's worst-spot budget (test/moornorth.test.js, 70,000 triangles) has about 100 triangles of room and
// the Moor is not a registry world, so a `life` hook is refused by test/gorgelife.test.js. Wire it with `createMoorWater({ scene, waters: MOOR_WATERS, levels, tier, reducedMotion: true })` in build() once there is room. No light, no collider, no Points.
import { makeShoreline, makeStones, shallowSpots } from './naturewater.js';
import { waterClearance } from './water.js';
/** @import * as THREE from 'three' */
/** @typedef {{ id?: string, kind: string, minX: number, maxX: number, minZ: number, maxZ: number, shallow?: number, decks?: readonly unknown[] }} RectWater */

export const MOOR_WATER_SEED = 0x300a;
/** Where the pass lives: a stretch of each water, as a rectangle. The bank is dressed only inside it (makeShoreline `within`), and the pebbles lie in the water inside it. */
export const ZONES = Object.freeze({
  'river-south': Object.freeze({ minX: 16, maxX: 25, minZ: 22, maxZ: 38 }), // the ford (the stepping stones are at z 30)
  'river-west': Object.freeze({ minX: -1, maxX: 9, minZ: -6, maxZ: 3 }), // the log bridge (x 4)
  lake: Object.freeze({ minX: -18, maxX: -12, minZ: 14, maxZ: 34 }), // the lake's north-east corner, where the bridge path comes down to the shore
});
const WET = 0x15120a; // dark wet peat
const WATER = 0x5f98a8;
const SKY = 0xe4e6d8;
const PEBBLES = Object.freeze([0x8d8a86, 0x77746f, 0x9a9286, 0x6a6a68, 0x7d7b6c]);

/** The records of `waters` this pass dresses, each cut to its zone (same id, same decks, same shallows). @param {readonly RectWater[]} waters */
export function moorWaterZones(waters) {
  return waters.filter((w) => w.id !== undefined && Object.hasOwn(ZONES, w.id)).map((w) => {
    const z = /** @type {Record<string, Partial<RectWater>>} */ (ZONES)[/** @type {string} */ (w.id)];
    return { ...w, minX: Math.max(w.minX, z.minX ?? w.minX), maxX: Math.min(w.maxX, z.maxX ?? w.maxX), minZ: Math.max(w.minZ, z.minZ ?? w.minZ), maxZ: Math.min(w.maxZ, z.maxZ ?? w.maxZ) };
  });
}

/** The surface height of the water each pebble stands in (the three waters are drawn at three heights). @param {readonly RectWater[]} zones @param {readonly { x: number, z: number }[]} spots */
function onSurface(zones, spots, /** @type {Record<string, number>} */ ys) {
  return spots.map((s) => {
    const w = zones.find((q) => waterClearance([q], s.x, s.z) < 0);
    return { ...s, y: ys[/** @type {string} */ (w?.id)] ?? 0.03 };
  });
}

/** @param {{ scene: THREE.Scene, waters: readonly RectWater[], levels: Record<string, number>, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | string | null }} ctx */
export function createMoorWater(ctx) {
  const zones = moorWaterZones(ctx.waters);
  const base = { seed: MOOR_WATER_SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const shore = makeShoreline({ ...base, waters: ctx.waters, within: Object.values(ZONES).map((z) => ({ ...z })), ids: Object.keys(ZONES), y: 0.045, ground: 0.012, water: WATER, light: SKY, wet: WET, strength: 0, wetWidth: 1.4, minAcross: 0 });
  const spots = onSurface(zones, shallowSpots({ waters: zones, count: 15, seed: MOOR_WATER_SEED, near: 0.3, far: 1.3, clump: 2 }), ctx.levels);
  const pebbles = makeStones({ ...base, spots, y: 0.03, size: 0.28, top: 0.05, colors: [...PEBBLES] });
  const pieces = [shore, pebbles];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces, zones, spots,
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
