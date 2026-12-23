// Sunset Savanna beauty pass: water and weather. The watering hole's bank gets a wide dark wet band with a few broken foam wisps where the water laps the mud (the shared nature kit's
// makeShoreline, docs/nature-kit/water.md), and the shallows get pebbles and small rocks showing their wet tops (makeStones): two draws in all, no light, no collider, no Points.
// Part of the lazy stage (savannastageb.js): the kit is only downloaded with this world. Seeded; the clock is the walk's own; reduced motion holds one still frame; LOW draws half, LITE none.
import * as P from './savannaplan.js';
import { makeShoreline } from './naturewatershore.js';
import { makeStones, shallowSpots } from './naturewaterbed.js';
/** @import * as THREE from 'three' */

const SEED = 0x5a7a;
export const WATER_Y = 0.03; // the hole's surface height (savanna.js)
/** The hole as the kit reads a water (the same record savanna.js gives the water code). */
const HOLE = Object.freeze({ id: 'hole', kind: 'circle', x: P.HOLE.cx, z: P.HOLE.cz, r: P.HOLE.r, shallow: P.HOLE.shallow });
const STONE_COUNT = 18;

export function createSavannaWater(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const waters = [HOLE];
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  // dusk on a dry-season hole: the water is the teal one, the foam is lifted toward the warm sky (never white), the wet is dark brown mud
  const shore = makeShoreline({ ...base, waters, y: WATER_Y, ground: 0.012, strength: 0, wetWidth: 3.2, water: 0xa8cbc4, light: P.LOOK.hemiSky, wet: 0x2e2012 });
  const spots = shallowSpots({ waters, count: STONE_COUNT, seed: SEED, near: 0.25, far: 1.5, clump: 3 });
  const stones = makeStones({ ...base, spots, y: WATER_Y, size: 0.3 });
  const pieces = [shore, stones];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; p.object.userData.noCast = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
