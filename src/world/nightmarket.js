// =============================================================================
// NIGHT MARKET (slice 1: the place). Behind ?nightmarket=1 only: no catalog row, no map place, no gate, no walk count, no save key. The landing (this file) holds the always-evening sky and light, the wet stone
// floor, the lanes and the walk's own raised ground (the iron stairs, the roof and the temple step); the blocks, stalls, stairs, roof, temple step and the lantern field are the lazy stage (nightmarketstageb.js).
// Slice 2 adds ambient life only (Kumquat, pigeons, stallholders, strollers, steam and quiet sounds: the lazy stage); no story, no jobs. Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are nightmarketplan.js.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import * as P from './nightmarketplan.js';
import { ST } from './nightmarketstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { NIGHTMARKET_NAME, NIGHTMARKET_BOUNDS, NIGHTMARKET_SPAWN } from './nightmarketplan.js';

const FLOOR = 0x4a4452; // wet stone, dark and warm
const LANE = 0x7a6a64; // the swept lanes
const SKY = Object.freeze({ top: 0x2a2f5c, horizon: 0xb8705e }); // always evening: a deep blue over a warm glow
// The fixed night grade (areaData.duskLight, the Aurora's way): a low warm sun and a bright cool fill, so the cat and the lanes are always readable.
const NIGHT_LIGHT = Object.freeze({
  sunColor: 0xffb88a, sunIntensity: 0.6, hemiSky: 0x8f9ad0, hemiIntensity: 0.75, groundDim: 0.85,
  envScale: 0.4, fogNear: 32, fogFar: 105,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('nightmarket-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = NIGHT_LIGHT.fogNear; scene.fog.far = NIGHT_LIGHT.fogFar; }
    scene.add(b.ground(120, FLOOR, { surface: 'wetStone' }));
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'flagstone', color: LANE }, 'nightmarket', { edge: P.NIGHTMARKET_BOUNDS.maxZ, extend: 0 });
    ST.b?.draw?.(scene);
    const area = {
      name: P.NIGHTMARKET_NAME,
      bounds: { ...P.NIGHTMARKET_BOUNDS },
      spawn: { ...P.NIGHTMARKET_SPAWN },
      colliders: P.nightMarketColliders(),
      ground: P.NIGHTMARKET_GROUND, // the stairs' ramp, the roof and the temple step, raised and walkable (their edges are walls)
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.NIGHTMARKET_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // the lively plan widens this
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: FLOOR,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...NIGHT_LIGHT },
      evening: true, // the walk's one switch for "always evening, no weather": the place's own light
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier, audio: ctx?.audio }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/nightmarket.js), added by the stage that draws it
  });
}
