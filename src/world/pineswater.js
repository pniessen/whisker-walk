// The Pines beauty pass, water and weather: the shared nature kit's banks and pond lilies (docs/nature-kit/water.md) put where a walker sees them. The water was a flat sheet with a hard edge on bare grass; now the banks
// beside the paths are damp, a dark peaty brown with a few faint foam wisps (the kit's shoreline, only near the bay's north shore by the truce path, the Black Mire's crossing at the stepping stones and the first bog),
// and yellow pond lilies (Nuphar, which really grow in the cool, still, peaty waters of northern pine country) float in the bay's shallows and the mire. Peaty, not sea-like: calm strength, a brown damp.
// Two draw calls (one shoreline mesh, one lily mesh), no light, no collider, no Points. Part of the Pines' life (pinesjob.js), so only a walk with the bigger Pines downloads and draws it. Seeded; the clock is the walk's own;
// LOW draws about half, LITE nothing, reduced motion holds one still frame.
import { makeShoreline, makeWaterPlants, shallowSpots } from './naturewater.js';
/** @import * as THREE from 'three' */

export const PINES_WATER_SEED = 0x91e5;
/** The banks that get the dressing: discs round the bay's north shore, the Black Mire at the stepping stones and the first bog. The shore fades out toward each disc's edge. */
export const PINES_BANKS = Object.freeze([
  Object.freeze({ x: 12, z: 5, r: 12 }), // the bay, beside the truce path's last stretch
  Object.freeze({ x: -42, z: -8.5, r: 9 }), // the mire at the stepping stones
  Object.freeze({ x: -40, z: 16, r: 6 }), // the first bog, beside the swamp path (it has its own pads already: no lilies of ours)
]);
const LILIES = Object.freeze([ // [water id, bank, lilies]
  Object.freeze({ id: 'lake-bay', bank: 0, n: 12 }),
  Object.freeze({ id: 'mire-west', bank: 1, n: 9 }),
]);

/** The seeded lily places: a few clumps in the shallows of each dressed bank, within the bank's disc, a flower on every fourth. */
export function pinesLilies(/** @type {readonly unknown[]} */ waters) {
  /** @type {{ x: number, z: number, r: number, flower: boolean }[]} */ const out = [];
  for (const g of LILIES) {
    const d = PINES_BANKS[g.bank];
    const here = shallowSpots({ waters, ids: [g.id], count: 500, seed: PINES_WATER_SEED + g.bank, near: 0.7, far: 2.6, clump: 4 }).filter((s) => Math.hypot(s.x - d.x, s.z - d.z) < d.r * 0.7);
    here.slice(0, g.n).forEach((s, i) => out.push({ x: s.x, z: s.z, r: 0.38 + 0.12 * ((i * 7) % 4) / 3, flower: i % 4 === 1 }));
  }
  return out;
}

/** `ctx.waters` is the area's own `waters` (the grown ones: the one source of where water is). */
export function createPinesWater(/** @type {{ scene: THREE.Scene, waters: readonly unknown[], reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const base = { seed: PINES_WATER_SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const shore = makeShoreline({ ...base, waters: ctx.waters, near: PINES_BANKS, y: 0.03, ground: 0.012, minAcross: 0, strength: 0.7, width: 1.2, wetWidth: 1.2, dampAlpha: 1.6, water: 0x5f98a8, light: 0xcfd8d0, wet: 0x2e2616 });
  const lilies = makeWaterPlants({ ...base, pads: pinesLilies(ctx.waters), y: 0.03, padColor: 0x6aa84c, flowerColor: 0xf0cf3a });
  const pieces = [shore, lilies];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
