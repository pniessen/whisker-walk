// Lighthouse Point, beauty pass: the rock pools' water and weather, from the shared nature kit (docs/nature-kit/water.md). The six pools on the cove's shelf are still water: each gets a dark damp
// bank that fades out over the grey shelf (makeShoreline, strength 0 and no foam: still water has none), and pebbles that break its surface (makeStones). Two draw calls, about 2,200 triangles at HIGH,
// half at LOW, nothing at LITE. Seeded; the clock is the walk's own; no light, no collider. Made by the story stage (lighthousestagestory.js), once a walk.
import { POOLS } from './lighthouseplan.js';
import { makeShoreline, makeStones, shallowSpots } from './naturewater.js';
/** @import * as THREE from 'three' */

const SEED = 0x11a7;
const POOL_Y = 0.056; // the pools' water (lighthouseparts.drawPools)
const SHELF_Y = 0.047; // the damp lies on the shelf (its top is 0.045), always under the water
const WET = 0x141f24; // wet slate: the shelf where the pool wets it
const WATER = 0x5fb6c4; // the pool water's colour (lighthousekit COL.water)
const SKY = 0xe6b890; // the evening's light on the wet
const PEBBLES = [0x6e6f6c, 0x56595a, 0x867b6c, 0x4c5253, 0x9a8f7e]; // dark, wet and a few warm: what lies in a Cornish or Maine rock pool

export function createLighthouseWater(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const ids = POOLS.map((p) => p.id);
  const waters = POOLS.map((p) => ({ ...p }));
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const bank = makeShoreline({ ...base, waters, ids, minAcross: 0, strength: 0, width: 0.005, wetWidth: 0.95, y: POOL_Y, ground: SHELF_Y, water: WATER, light: SKY, wet: WET });
  const spots = shallowSpots({ waters, ids, count: 16, seed: SEED, near: 0.35, far: 1.0, clump: 2 });
  const stones = makeStones({ ...base, spots, y: POOL_Y, size: 0.2, colors: PEBBLES });
  const pieces = [bank, stones];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; p.object.userData.noCast = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
