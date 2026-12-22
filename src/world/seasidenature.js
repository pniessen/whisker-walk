// The Seaside, water pass (docs/nature-kit/water.md): the sea's long beach edge gets the kit's shoreline (a darker, damper bank and short broken wisps of foam that come and go with each wave)
// and a scatter of wet pebbles and small rocks in the shallows, in the grey-brown of a sand-and-flint shore. Two draw calls, about 2.3k triangles on HIGH, half on LOW, nothing on LITE.
// Part of the Seaside's chunk (seasidelife.js makes it with the life). Seeded; the clock is the walk's own; no light, no collider; it draws no water of its own (the sea is the world's `waters`).
import { makeShoreline, makeStones, shallowSpots } from './naturewater.js';
/** @import * as THREE from 'three' */

const SEED = 0x5ea5;
const SEA_Y = 0.05; // the sea's surface (createWater `y`, seaside.js)
const SEA = Object.freeze({ id: 'sea', kind: 'rect', minX: 25, maxX: 105, minZ: -70, maxZ: 70, shallow: 1.5 });
// Only the beach the cat can reach gets a shore: two masks (which clip the sea's outline, the way two overlapping waters do) hide the sea's far corners, its east side and both ends.
const MASKS = Object.freeze([
  { id: 'mask-n', kind: 'rect', minX: 24, maxX: 200, minZ: -200, maxZ: -31 },
  { id: 'mask-s', kind: 'rect', minX: 24, maxX: 200, minZ: 47, maxZ: 200 },
  { id: 'mask-e', kind: 'rect', minX: 60, maxX: 300, minZ: -200, maxZ: 200 },
]);
const STONES = 12; // 80 triangles each
const WET_STONES = Object.freeze([0x55524c, 0x6a655c, 0x7b7466, 0x4a4a48, 0x8c8474, 0x60584c]);
const STEPS = Object.freeze([[25.8, 22], [25.9, 16], [25.8, 10], [26, 5]]); // the Sea Legs trial's stepping rocks (seaside.js addSealRock)
export const WATERS = Object.freeze([SEA, ...MASKS]);
const SEAL_ROCK = Object.freeze({ x: 31.2, z: 1 }), BOTTLE = Object.freeze({ x: 29.6, z: 4.6 }), PIER = Object.freeze({ minZ: -12.6, maxZ: -7.4 });
/** Off the pier's posts, the seal's rock and the bottle (and off the sea's far corners). */
export const clearOfThings = (/** @type {{ x: number, z: number }} */ s) => Math.hypot(s.x - SEAL_ROCK.x, s.z - SEAL_ROCK.z) > 2.2 && Math.hypot(s.x - BOTTLE.x, s.z - BOTTLE.z) > 1.6 && !(s.z > PIER.minZ && s.z < PIER.maxZ) && STEPS.every(([x, z]) => Math.hypot(s.x - x, s.z - z) > 1.5) && s.z > -31 && s.z < 47;

export function createSeasideNature(/** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | string | null }} */ ctx) {
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const shore = makeShoreline({ ...base, waters: WATERS, ids: ['sea'], y: SEA_Y, ground: 0.012, strength: 1, width: 3, wetWidth: 1, foam: 0xf3f8fb, wet: 0x5a4a30, minAcross: 0 }); // a sea beach: wide damp sand, foam along most of it
  const all = shallowSpots({ waters: WATERS, ids: ['sea'], count: 50, seed: SEED, near: 0.6, far: 2.1, clump: 2 }).filter(clearOfThings).sort((a, b) => a.z - b.z);
  const spots = Array.from({ length: Math.min(STONES, all.length) }, (_, i) => all[Math.floor((i * all.length) / STONES)]); // spread evenly along the beach, so some are always in view from the path
  const stones = makeStones({ ...base, spots, y: SEA_Y, size: 0.34, top: 0.13, colors: [...WET_STONES] }); // wet flint and granite: dark, with a few pale ones
  const pieces = [shore, stones];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces, spots,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
