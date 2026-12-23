// =============================================================================
// ANDEAN TERRACES (slice 1: the layout). Five stone terraces climbing a mountainside, 1.2 m apart, joined by four flights of stairs and (on the third) a plank bridge over a narrow gap; a pool on the
// lowest, a store, a standing stone and a pen on the way up; cool thin light, a glacier-blue sky and two layers of mist drifting across the steps. Walkable; the life (terraceslife.js: the llama family, the vizcacha, the condors, the sun-stone's shadow, its own lazy
// stage) and the jobs (src/jobs/places/terraces*.js) are slice 2. The story is Quilla and the hiding cloud (src/placestory/terraces/). Behind the terraces flag (?terraces=0 turns it off): a catalog row, a map place and Juniper's World Tour stop (src/tour/stops.js), all in src/progcatalogue.js. Every edge is a rim of 1.2 m or more with a low wall inside it: nothing falls, nothing leaps.
// Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are terracesplan.js; the drawn pieces and the mist come from the lazy stage (terracesstages.js).
// Design: docs/superpowers/specs/2026-12-09-andean-terraces-design.md.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './terracesplan.js';
import { ST } from './terracesstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { TERRACES_NAME, TERRACES_BOUNDS, TERRACES_SPAWN } from './terracesplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
/** The altitude light (render/dusk.js, the same switch as the Savanna's): a cool, thin key light and a pale sky fill, short fog so the far side of every gap fades. A daylight place all day. */
const ALTITUDE_LIGHT = Object.freeze({
  sunColor: P.LOOK.sunColor, sunIntensity: P.LOOK.sunIntensity, hemiSky: P.LOOK.hemiSky, hemiIntensity: P.LOOK.hemiIntensity, groundDim: 0.9, envScale: P.LOOK.envScale,
  fogNear: P.LOOK.fogNear, fogFar: P.LOOK.fogFar, collarIntensity: 0.3,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

/** @typedef {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} LifeTier */
/** @typedef {{ update?: (dt: number, t: number, cat?: unknown, camera?: unknown) => void, dispose?: () => void }} LifePart */
/** The mist and the life as one area life: both move every frame and both go when the walk ends; the life's own hooks (the family, the sun, the photo subjects) show through. */
function joinLife(/** @type {LifePart | undefined} */ mist, /** @type {LifePart | undefined} */ life) {
  if (!mist && !life) return { update() {}, dispose() {} };
  return {
    ...(life ?? {}),
    update: (/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ cat, /** @type {unknown} */ camera) => { mist?.update?.(dt, t, cat, camera); life?.update?.(dt, t, cat, camera); },
    dispose() { mist?.dispose?.(); life?.dispose?.(); },
  };
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('terraces-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const fog = /** @type {import('three').Fog} */ (scene.fog);
    fog.near = P.LOOK.fogNear;
    fog.far = P.LOOK.fogFar;
    ST.b?.draw?.(scene);
    const area = {
      name: P.TERRACES_NAME,
      bounds: { ...P.TERRACES_BOUNDS },
      spawn: { ...P.TERRACES_SPAWN },
      ground: P.createTerracesGround(), // the five terraces, four flights and the bridge; everything else is the pit (a rim, a wall)
      colliders: P.terracesColliders(),
      waters: [],
      waterFx: [],
      // the plan's perches are the hop proof (terracesplan.js); in the walk every terrace is real ground and she takes the stairs, so none is offered
      perches: [],
      pois: P.TERRACES_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...ALTITUDE_LIGHT },
      evening: true, // the walk's one switch for "no weather" and a set light: a bright, thin mountain day at any hour, never rain
      strayCap: 0,
      // the mist (stage b) and the life (the llama family, the vizcacha, the condors, the sun-stone: stage life); a walk with no stage loaded (a test of the landing) is quiet
      life: (/** @type {Record<string, unknown>} */ ctx) => joinLife(
        ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: /** @type {LifeTier} */ (ctx?.tier) }),
        ST.life?.create?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: /** @type {LifeTier} */ (ctx?.tier) }),
      ),
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/terraces.js), added by the stage that draws it
  });
}
