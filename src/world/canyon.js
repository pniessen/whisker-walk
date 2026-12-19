// =============================================================================
// ROCK CANYON (slice 1: the layout). A winding canyon floor, a chain of overlapping rectangles 7 to 12 m wide, walled in by leaning sandstone; twelve carved facades in two rows, a spring at the
// entrance and a water channel along the wall foot that climbs beside one carved flight (0.2 m risers, walked) to a terrace with a round cistern, a plain hall, three echo stones and the lamp wall. Warm low
// light, a pale strip of sky. Walkable and quiet: nothing alive, no story, no jobs, no map circle, no catalogue row (the life and the story are slices 2 and 3).
// Behind ?canyon=1 only: no catalog row, no map place, no gate, no save key (the id is reserved already, src/reservedplaces.js). Draws no random number and reads no clock; builds in
// withLocalUuids. The plan's numbers are rockcanyonplan.js (via canyonplan.js); the drawn pieces come from the lazy stage (canyonstages.js).
// Design: docs/superpowers/specs/2026-12-09-rock-canyon-design.md.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './canyonplan.js';
import { ST } from './canyonstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { CANYON_NAME, CANYON_BOUNDS, CANYON_SPAWN } from './canyonplan.js';

const SKY = Object.freeze({ top: P.CANYON_LOOK.top, horizon: P.CANYON_LOOK.horizon });

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('canyon-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const fog = /** @type {import('three').Fog} */ (scene.fog);
    fog.near = P.CANYON_LIGHT.fogNear;
    fog.far = P.CANYON_LIGHT.fogFar;
    ST.b?.draw?.(scene);
    return {
      name: P.CANYON_NAME,
      bounds: { ...P.CANYON_BOUNDS },
      spawn: { ...P.CANYON_SPAWN },
      ground: P.createCanyonGround(), // the floor chain, the terrace and the flight; everything else is rock (a rim of 4 m)
      colliders: P.canyonColliders(),
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.CANYON_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): nothing alive yet, so no spotting or pouncing; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.CANYON_LOOK.floor,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...P.CANYON_LIGHT },
      evening: true, // the walk's one switch for "no weather" and a set light: a warm, low canyon light at any hour, never rain
      strayCap: 0,
    };
  });
}
