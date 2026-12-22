// Lake and Fen at Dusk: the shared nature kit's first proof (docs/nature-kit/water.md). The lake's and the pools' edges get a wet band and a soft, broken, breathing foam; the shallows get
// pebbles and streaming weed (seeded places from the world's own `waters`); and willow leaves come off the willow behind the camp, tumble down and are blown across the lawn. Part of the
// lazy stage (lakefenstageb.js): the kit is only downloaded with this world. Seeded; the clock is the walk's own; nothing here makes a light, a collider or a draw call beyond four.
import { createLakefenWeather } from './lakefenweather.js';
import * as P from './lakefenplan.js';
import { makeShoreline, makeStones, makeWaterPlants, shallowSpots, makeDrift } from './naturewater.js';
/** @import * as THREE from 'three' */

const SEED = 0x1a4e;
const WILLOW = Object.freeze({ x: -12.06, z: 32.61, r: 2.6, height: 2.7 }); // the willow on the camp lawn (the plan's ringTrees): its leaves are the drift
const WILLOW_LEAVES = Object.freeze([0x9fb454, 0xc4b04a, 0x7f9a4c, 0xb7a244]); // dusk-lit willow: yellow-green, a few gone gold
const clearOfTheCamp = (/** @type {{ x: number, z: number }} */ s) => Math.hypot(s.x - P.CANOE.x, s.z - P.CANOE.z) > 1.9 && !(s.x > P.JETTY.minX - 0.8 && s.x < P.JETTY.maxX + 0.8 && s.z > P.JETTY.minZ - 0.8);

export function createLakefenNature(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const waters = P.lakefenWaters();
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const shore = makeShoreline({ ...base, waters, y: 0.03, ground: 0.012, water: P.LOOK.water, light: P.LOOK.hemiSky, wet: 0x1f2a1c }); // a calm lake at dusk: a damp bank, a few faint wisps; the small fen pools get nothing
  const spots = shallowSpots({ waters, count: 120, seed: SEED, near: 0.3, far: 1.7, clump: 3 }).filter(clearOfTheCamp);
  const stones = makeStones({ ...base, spots: spots.filter((_, i) => i % 3 !== 0), y: 0.03, size: 0.16 });
  const plants = makeWaterPlants({ ...base, weed: spots.filter((_, i) => i % 3 === 0), y: 0.03, bed: 0, weedColor: 0x5f8a45 });
  const drift = makeDrift({ ...base, kind: 'leaf', sources: [WILLOW], count: 40, size: 1.3, colors: [...WILLOW_LEAVES], wind: { x: 0.5, z: -0.28 }, ground: 0.014 });
  const pieces = [shore, stones, plants, drift, ...createLakefenWeather(ctx)]; // + dusk mist and rising fish (lakefenweather.js)
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
