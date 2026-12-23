// =============================================================================
// REDWOOD FOG (slice 1: the place). Behind ?redwoodfog=1 only: no catalog row, no map place, no gate, no story, no jobs, nothing alive. Draws no random number and reads no clock; builds in
// withLocalUuids. The plan's numbers are redwoodfogplan.js (the paths, the creek, the logs, the colliders, the ground she can climb); the drawn grove is the lazy stage (redwoodfogstageb.js).
// The fog is set at its mid value here; the slow rise and fall (design section 4) is the life's (slice 2: redwoodfoglife.js, lazy: a jay, five slugs, the fog, the sound spots).
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep } from './dressing.js';
import * as P from './redwoodfogplan.js';
import { ST } from './redwoodfogstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { REDWOODFOG_NAME, REDWOODFOG_BOUNDS, REDWOODFOG_SPAWN } from './redwoodfogplan.js';

const FOG = Object.freeze({ near: 12, far: 62 }); // between the design's low fog (22 to 85) and its high fog (6 to 38); never under 5 and 35
const _g = [1, 1, 1];

/** The floor's tint at (x, z): a mottle of fern green, deeper under the giant trunks, damp by the creek, a little gold where the fog is thin. */
export function redwoodfogGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  let m = 0.9 + 0.1 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.23 - x * 0.1) + 0.05 * Math.sin(x * 0.7 + z * 0.6);
  for (const t of P.BIG_TREES.spots) m *= 1 - 0.25 * (1 - smoothstep(t.s, t.s + 6, Math.hypot(x - t.x, z - t.z)));
  const damp = 1 - smoothstep(0.8, 3.5, P.creekDist(x, z));
  _g[0] = m * (1 - 0.1 * damp); _g[1] = m * (1 + 0.04 * damp); _g[2] = m * (1 + 0.02 * damp);
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('redwoodfog-build', () => {
    b.applySky(scene, P.LOOK.top, P.LOOK.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = FOG.near; scene.fog.far = FOG.far; }
    const floor = b.ground(120, P.LOOK.fern, { surface: 'grass' });
    floor.updateMatrix();
    tintGround(floor, redwoodfogGroundTint);
    scene.add(floor);
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'redwoodfog');
    ST.b?.draw?.(scene);
    const area = {
      name: P.REDWOODFOG_NAME,
      bounds: { ...P.REDWOODFOG_BOUNDS },
      spawn: { ...P.REDWOODFOG_SPAWN },
      colliders: [...P.redwoodfogColliders(), ...(ST.b?.colliders?.() ?? [])],
      ground: P.REDWOODFOG_GROUND, // the footbridge's deck and the two walk-along logs with their ramps of roots (no ceiling)
      waters: [], // no swimming: the creek is shallow and walled off by its bank circles (the plan's creekBanks), crossed on the ford and the footbridge
      waterFx: [],
      perches: [],
      pois: P.REDWOODFOG_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.fern,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
