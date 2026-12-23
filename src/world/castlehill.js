// =============================================================================
// CASTLE HILL (slice 1: the place). A hilltop castle the plants have taken back, read as a garden: a meadow, a winding path up a round hill, the dry ditch, the drawbridge down for
// good, a courtyard with a lidded well and an apple tree, the curtain wall's walk with its stairs, three lookout nooks and the Bell Tower. Walkable; slice 2 adds ambient life only (castlehilllife.js, lazy): no
// story, no jobs. On for everyone (?castlehill=0 turns it off): no catalog row, no map place, no gate, no walk count beyond the reserved id, no save change.
// Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are castlehillplan.js (the ground is made from the same pieces the stage draws); the drawn
// pieces come from the lazy stage (castlehillstages.js).
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './castlehillplan.js';
import { ST } from './castlehillstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { CASTLEHILL_NAME, CASTLEHILL_BOUNDS, CASTLEHILL_SPAWN } from './castlehillplan.js';

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string } }} */ ({})) {
  return withLocalUuids('castlehill-build', () => {
    b.applySky(scene, P.LOOK.top, P.LOOK.horizon);
    const fog = /** @type {import('three').Fog} */ (scene.fog);
    fog.near = P.LOOK.fogNear;
    fog.far = P.LOOK.fogFar;
    scene.add(b.ground(320, P.LOOK.grass, { surface: 'grass' })); // the meadow (y 0); the hill and its bank are drawn over it by the stage
    ST.b?.draw?.(scene, water);
    const area = {
      name: P.CASTLEHILL_NAME,
      bounds: { ...P.CASTLEHILL_BOUNDS },
      spawn: { ...P.CASTLEHILL_SPAWN },
      ground: P.createCastleHillGround(), // the hill, the bank, the wall's walk and the stairs: every edge a rim, nothing she can fall from
      cameraGround: P.createCastleHillCameraGround(), // the same, with lids under the gate's arch: the camera never rises into the arch or the lintel
      colliders: P.castleHillColliders(water.quality === 'lite'),
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.CASTLEHILL_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      life: (/** @type {{ audio?: { meow?: (v?: number, p?: number, voice?: object, kind?: string) => void } | null, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null } | undefined} */ ctx) => ST.b?.life?.({ scene, audio: ctx?.audio ?? null, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
    };
    return ST.lively?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/castlehill.js), drawn by its lazy stage (castlehillstagelively.js)
  });
}
