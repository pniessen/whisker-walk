// =============================================================================
// ROCK CANYON (slice 1: the place). A winding sandstone canyon, 110 x 70 m, one way in and one way up: a chain of seven-metre-wide floors rolling a little under her feet, a spring at the
// entrance, a narrow water channel along the wall foot to a round cistern, a carved stair (0.2 m risers, walked) up to a terrace with a plain hall, three echo pads and a lamp niche, and twelve
// painted facades on the leaning walls under a pale strip of sky. The numbers are rockcanyonplan.js's (the plan), through canyonplan.js; the land is drawn by the lazy stage (canyonstageb.js).
// On for everyone (?canyon=0 turns it off): a catalog row and map place after two Docks walks, no walk count of its own, no save key. Always the warm low light (the walk's "evening" switch: no weather). Slice 2 adds the animals (canyonlife.js, lazy); no
// story, no jobs. Draws no random number and reads no clock; builds in withLocalUuids.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './canyonplan.js';
import { createCanyonGround } from './canyonground.js';
import { ST } from './canyonstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { CANYON_NAME, CANYON_BOUNDS, CANYON_SPAWN } from './canyonplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const CANYON_LIGHT = Object.freeze({
  sunColor: 0xffe2b0, sunIntensity: 0.8, hemiSky: 0xe6e0d0, hemiIntensity: 0.62, groundDim: 0.95, envScale: 0.6, fogNear: 55, fogFar: 150,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('canyon-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    ST.b?.draw?.(scene);
    const area = {
      name: P.CANYON_NAME,
      bounds: { ...P.CANYON_BOUNDS },
      spawn: { ...P.CANYON_SPAWN },
      colliders: (ST.b?.colliders?.() ?? []).map((/** @type {{ x: number, z: number, r: number }} */ c) => ({ ...c })),
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.CANYON_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.floor,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...CANYON_LIGHT },
      evening: true, // the walk's one switch for "no weather": the low warm sun is the place's own light
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
      ground: createCanyonGround(), // the rolling floor, the stair's treads, the terrace; the rock beside the walk is a wall both ways
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
