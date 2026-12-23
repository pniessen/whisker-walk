// =============================================================================
// GREECE (slice 1: the place). Behind ?silverleaf=1 only: no catalog row, no map place, no gate, no walk count, no save key (the id is reserved already, src/reservedplaces.js). The landing (this file)
// holds the sky and the haze, the hill (silverleafground.js: the heightfield's mesh, the tiers, the sea, two far islands) and the solid things' colliders; the quay, the hamlet, the grove, the Thread
// Garden, the Tumble Yard, the court and the temple are the lazy stage (silverleafstageb.js). Walkable and quiet: nothing alive, no story, no jobs. A dry bright day with no weather. Draws no random
// number and reads no clock; builds in withLocalUuids. The plan's numbers are greeceplan.js (via silverleafplan.js), the heights silverleafheight.js.
// Design: docs/superpowers/specs/2026-12-10-greece-design.md.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './silverleafplan.js';
import { GREECE_GROUND } from './silverleafheight.js';
import { drawGround } from './silverleafground.js';
import { ST } from './silverleafstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { SILVERLEAF_NAME, SILVERLEAF_BOUNDS, SILVERLEAF_SPAWN } from './silverleafplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
// A dry bright day: the walk's dusk machinery with daylight numbers (the way Snowville and the dunes hold theirs), so no weather rolls.
const SUN_LIGHT = Object.freeze({
  sunColor: 0xfff2d6, sunIntensity: 0.78, hemiSky: 0xdbe8f6, hemiIntensity: 0.55, groundDim: 0.95, envScale: 0.6, fogNear: 70, fogFar: 300,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

export function build(/** @type {import('three').Scene} */ scene, /** @type {{ water?: { quality?: import('./silverleafweathkit.js').Tier } } | undefined} */ ctx = undefined) {
  return withLocalUuids('silverleaf-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = SUN_LIGHT.fogNear; scene.fog.far = SUN_LIGHT.fogFar; } // a clear bright haze: the islands and the far ridge melt into it
    drawGround(scene);
    ST.b?.draw?.(scene, ctx);
    const area = {
      name: P.SILVERLEAF_NAME,
      bounds: { ...P.SILVERLEAF_BOUNDS },
      spawn: { ...P.SILVERLEAF_SPAWN },
      colliders: [...P.greeceColliders(), ...(ST.b?.colliders?.() ?? [])].map((c) => ({ ...c })),
      ground: GREECE_GROUND, // the hill: 7 m from the quay to the court, the Overlook's 2 m, the bowl's nine tiers, walkable everywhere a path or the open hill goes
      waters: [], // the cove and the slip are shallows she wades: no swimming
      waterFx: [], life: (/** @type {Record<string, unknown> | undefined} */ c) => ST.b?.life?.({ scene, reducedMotion: !!c?.reducedMotion, tier: /** @type {{ bare?: boolean, rung?: number } | undefined} */ (c?.tier) }) ?? { update() {}, dispose() {} }, // the birds and insects (silverleaflife.js), lazy
      perches: [],
      pois: P.SILVERLEAF_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): nothing alive yet; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: 0xb0b27c,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...SUN_LIGHT },
      evening: true, // the walk's one switch for "no weather": a dry coast
      strayCap: 0,
    }; return ST.b?.lively?.(scene, area) ?? area;
  });
}
