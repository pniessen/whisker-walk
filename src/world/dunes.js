// =============================================================================
// DUNE OASIS (slice 1: the place). Its catalog row, map place, gate and walk count are behind the switch (?dunes=0 turns it off; src/dunesflag.js). The landing (this file) holds the sky, the sand (one
// heightfield, dunesground.js), the pool and the solid things' colliders; the palms, the caravan camp, the ruined gate, the rocks, the tufts and the far buttes are the lazy stage
// (dunesstageb.js, with slice 2's board and dig life). Always a hot bright day with no weather (the walk's "evening" switch carries a daylight look, as Snowville's does). Draws no random number and reads no clock;
// builds in withLocalUuids. The plan's numbers are dunesplan.js. Slice 2 adds the sand board and the dig (dunesboardplan.js, dunesboardlive.js, in the stage); Slice 3 (life, behind the same switch) adds the camels, the wind in the plants and the glints and blown sand (duneslife.js, in the stage); Sahar and the story are later slices.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './dunesplan.js';
import * as K from './hollowkit.js'; // the painted-and-merged drawing kit (shared with the Hollow)
import { drawGround, } from './dunesground.js';
import { drawPool } from './dunesparts.js';
import { ST } from './dunesstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { DUNES_NAME, DUNES_BOUNDS, DUNES_SPAWN } from './dunesplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
// A hot bright day: the walk's dusk machinery with daylight numbers (the way Snowville holds its snow light), so no weather rolls.
const SUN_LIGHT = Object.freeze({
  sunColor: 0xfff0d2, sunIntensity: 0.72, hemiSky: 0xd9e6f6, hemiIntensity: 0.55, groundDim: 0.95, envScale: 0.6, fogNear: P.LOOK.fogNear, fogFar: P.LOOK.fogFar,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

export function build(/** @type {import('three').Scene} */ scene, /** @type {{ water?: { quality?: { bare?: boolean, rung?: number, name?: string } | null } }} */ opts = {}) {
  return withLocalUuids('dunes-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = P.LOOK.fogNear; scene.fog.far = P.LOOK.fogFar; } // warm haze: the far dunes and buttes melt into the horizon
    scene.add(drawGround());
    const M = K.hollowMaterials();
    const kit = K.createKit('dunes');
    drawPool(kit, M);
    for (const m of kit.meshes()) scene.add(m);
    ST.b?.draw?.(scene);
    const area = {
      name: P.DUNES_NAME,
      bounds: { ...P.DUNES_BOUNDS },
      spawn: { ...P.DUNES_SPAWN },
      colliders: [...P.dunesColliders(), ...(ST.b?.colliders?.(((t) => (!t ? 'high' : t.bare || (t.rung ?? 0) >= 5 ? 'lite' : t.name === 'low' || (t.rung ?? 0) >= 3 ? 'low' : 'high'))(opts.water?.quality)) ?? [])].map((c) => ({ ...c })),
      ground: P.createDunesGround(), // the dunes: soft rises, never steeper than 0.55 (30 degrees), walkable everywhere
      waters: [], // no swimming in slice 1: the pool is shallow
      waterFx: [],
      perches: [],
      pois: P.DUNES_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.bounce,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...SUN_LIGHT },
      evening: true, // the walk's one switch for "no weather": no rain in the desert
      strayCap: 0,
      life: (/** @type {import('./dunesboardlive.js').BoardCtx} */ ctx) => ST.b?.life?.(ctx) ?? { update() {}, dispose() {} }, // the board and the dig (slice 2, stage b); the camels, wind and glints are slice 3 (duneslife.js); Sahar and the story are later
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/dunes.js), added by the stage that draws it
  });
}
