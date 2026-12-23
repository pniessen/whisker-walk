// =============================================================================
// THE GREAT WALL (slice 1: the layout). A wall along a misty ridge: a 5 m deck with 1.3 m parapets climbing west to east, a stair up from the south Gate, three beacon
// towers (a stair and a platform each; the beacons light in slice 2, greatwalllive.js), a garden court on the south shoulder, pines, and far ridges with tiny towers in the haze.
// Behind ?greatwall=1 only: no catalog row, no map place, no gate, no walk count, no save key. No leaps and no falls: every edge is a continuous parapet or a rim.
// Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are greatwallplan.js; the drawn pieces come from the lazy stage
// (greatwallstages.js); the camera cap is greatwalllife.js, the walk's life (slice 2: beacons, lamps, scroll, magpie, hares, wind) its own lazy stage (greatwallstagelife.js). Design: docs/superpowers/specs/2026-12-09-great-wall-design.md.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './greatwallplan.js';
import { createGreatwallLife } from './greatwalllife.js';
import { ST } from './greatwallstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { GREATWALL_NAME, GREATWALL_BOUNDS, GREATWALL_SPAWN } from './greatwallplan.js';

/** The camera cap's life and, when its stage is in and there is a scene, the live one (beacons, scroll, magpie...): one life for the walk. */
function withLive(/** @type {ReturnType<typeof createGreatwallLife>} */ cam, /** @type {ReturnType<typeof import('./greatwalllive.js').createGreatwallLive> | null | undefined} */ live) {
  if (!live) return cam;
  return { promptAt: live.promptAt, interact: live.interact, update: live.update, jobs: live.jobs, get gateDown() { return live.gateDown; }, dispose() { live.dispose(); cam.dispose(); } };
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('greatwall-build', () => {
    b.applySky(scene, P.LOOK.top, P.LOOK.horizon);
    const fog = /** @type {import('three').Fog} */ (scene.fog);
    fog.near = P.LOOK.fogNear; // fog hides the north slope's fall line and melts the far ridges into haze
    fog.far = P.LOOK.fogFar;
    ST.b?.draw?.(scene);
    const ground = P.createGreatwallGround(); // the deck, the shoulder, the stairs and the platforms; every edge is a rim
    const area = {
      name: P.GREATWALL_NAME,
      bounds: { ...P.GREATWALL_BOUNDS },
      spawn: { ...P.GREATWALL_SPAWN },
      ground,
      colliders: P.greatwallColliders(),
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.GREATWALL_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: (/** @type {Parameters<typeof createGreatwallLife>[0] & Partial<import('./greatwalllive.js').LiveCtx>} */ ctx) => withLive(createGreatwallLife(ctx), ctx.scene ? ST.life?.create?.(ctx, { ground }) : null),
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
