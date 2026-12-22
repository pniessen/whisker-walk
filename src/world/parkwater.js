// City Park, water and weather beauty pass (docs/nature-kit/water.md): the duck pond gets a damp, uneven bank with a few broken wisps of foam where the lawn meets the water (the lawn used to stop
// in a hard line at a pale ring), and the water itself gets a lily pond's life: ribbon weed streaming in the shallows and groups of lily pads, some in flower (frogbit and white water-lily are
// what a town duck pond really grows). Built from the shared kit's builders, coloured for the Park's day light; two meshes, no light, no collider, no Points. Seeded; the clock is the walk's
// own; reduced motion holds one still frame; LOW draws half and LITE nothing (the kit's own rules). The pond record (`waters`) stays the one source of where water is.
import { makeShoreline, makeWaterPlants, shallowSpots } from './naturewater.js';
import { hash01 } from './hashmath.js';
/** @import * as THREE from 'three' */

export const PARK_WATER_SEED = 0x9a2d;
const POND = Object.freeze({ id: 'pond', kind: 'circle', x: -14, z: 2, r: 7, shallow: 1.2 }); // the same record as park.js's POND (a contract row proves it)
const SURFACE = 0.02; // the pond's own height (park.js: createWater y)
const GROUPS = Object.freeze([{ a: 0.35, r: 4.4, n: 6 }, { a: 2.45, r: 3.7, n: 5 }, { a: 4.3, r: 4.9, n: 6 }, { a: 5.5, r: 3.2, n: 4 }]); // where the pad groups float: angle, distance from the centre, pads
export const PARK_PAD_MAX = 21;

/** The lily pads: groups of pads at least 0.75 m apart, in open water well inside the rim (a pad and its edge stay 1.2 m or more from the bank). Same on every call. */
export function parkPads() {
  /** @type {{ x: number, z: number, r: number, flower: boolean, yaw: number }[]} */ const out = [];
  let k = 0;
  for (const g of GROUPS) {
    const ga = g.a + (hash01(g.n, g.r, 71) - 0.5) * 0.5;
    let placed = 0;
    for (let tries = 0; tries < 60 && placed < g.n; tries++) {
      const a = ga + (hash01(tries, g.n, 72) - 0.5) * 1.5, d = g.r + (hash01(tries, g.a, 73) - 0.5) * 1.4;
      if (d > POND.r - 1.9) continue;
      const x = POND.x + Math.cos(a) * d, z = POND.z + Math.sin(a) * d;
      if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 0.75)) continue;
      out.push({ x, z, r: 0.28 + 0.17 * hash01(tries, k, 74), flower: placed % 3 === 1, yaw: hash01(tries, k, 75) * 6.2832 });
      placed++; k++;
    }
  }
  return out;
}

/** The ribbon weed clumps: in the shallows of the rim, seeded places from the pond's own record. */
export function parkWeed() {
  return shallowSpots({ waters: [POND], count: 7, seed: PARK_WATER_SEED, near: 0.35, far: 1.5, clump: 2 });
}

export function createParkWater(/** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  if (!ctx || !ctx.scene) return { pieces: [], update() {}, dispose() {} };
  const base = { seed: PARK_WATER_SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const shore = makeShoreline({ ...base, waters: [POND], y: SURFACE + 0.004, ground: 0.014, water: 0x6fa6b0, light: 0xe3f2ee, wet: 0x3a3f1f, strength: 0.25, wetWidth: 1.5 });
  const plants = makeWaterPlants({ ...base, weed: parkWeed(), pads: parkPads(), y: SURFACE, bed: 0, weedColor: 0x7aa844, padColor: 0x6cb257, flowerColor: 0xfff2f6 });
  const pieces = [shore, plants];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
