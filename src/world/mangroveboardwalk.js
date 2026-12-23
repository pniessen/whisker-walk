// =============================================================================
// MANGROVE BOARDWALK (slice 1: the place). Behind ?mangroveboardwalk=1 only: no catalog row, no map place, no gate, no walk count. A tide-lit wooden walk 1.6 m above the mud, through mangrove roots, from a sandy landing
// to a stilt hut; the walk (this file) holds the sky, the warm late-afternoon light, the mud under the water and the ground she walks on (mangroveboardwalkground.js); the planks, roots, thickets, hut and water are the lazy stage
// (mangroveboardwalkstageb.js). Nothing alive yet, no story, no jobs; the water stands at low tide (the tide clock is a later slice). Draws no random number and reads no clock; builds in withLocalUuids.
// The plan's numbers are mangroveboardwalkplan.js.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './mangroveboardwalkplan.js';
import { MANGROVE_GROUND } from './mangroveboardwalkground.js';
import { ST } from './mangroveboardwalkstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { MANGROVEBOARDWALK_NAME, MANGROVEBOARDWALK_BOUNDS, MANGROVEBOARDWALK_SPAWN } from './mangroveboardwalkplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
// A fixed warm late afternoon (the spec cuts night): a low amber sun, a warm sky light and a long haze to the east.
const LIGHT = Object.freeze({
  sunColor: 0xffc27a, sunIntensity: 0.95, hemiSky: 0xf0d8a8, hemiIntensity: 0.62, groundDim: 0.92, envScale: 0.55, fogNear: 45, fogFar: 170,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('mangroveboardwalk-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const mud = b.ground(120, P.LOOK.mud, { surface: 'sand', segs: 16 }); // flat under the water: few rows
    mud.position.y = -0.35; // the mud under the water; she walks on the shapes of mangroveboardwalkground.js
    scene.add(mud);
    ST.b?.draw?.(scene);
    const area = {
      name: P.MANGROVEBOARDWALK_NAME,
      bounds: { ...P.MANGROVEBOARDWALK_BOUNDS },
      spawn: { ...P.MANGROVEBOARDWALK_SPAWN },
      colliders: [...(ST.b?.colliders?.() ?? [])],
      ground: MANGROVE_GROUND, // the sand, the ramp, the planks, the root tops, the stairs and the mud-flat ribbon; a drop (a wall to her) beyond every one
      waters: [], // belly-deep wading at most, and she cannot reach it: no swimming
      waterFx: [],
      perches: [],
      pois: P.MANGROVEBOARDWALK_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.mud,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...LIGHT },
      evening: true, // the walk's one switch for "no weather": the warm low sun is the place's own light
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} }, // the heron, the crabs and the mudskippers (lazy)
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/mangroveboardwalk.js), added by the stage that draws it
  });
}
