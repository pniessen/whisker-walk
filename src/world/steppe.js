// =============================================================================
// THE STEPPE (slice 1: the place). Behind ?steppe=1 only: no catalog row, no map place, no gate, no walk count. A wide grassland under a big pale sky: the camp's fold where the cat arrives, a slow
// river with one ford, two far hollows and a broad rise with a plain stone cairn, all from the plan (steppeplan.js). The landing (this file) holds the sky, the light, the grass (one heightfield,
// steppeland.js), the river's ribbon and its water footprints, the tracks and the far ridge; the tents, the rack, the lone trees, the springs, the ford stones and the cairn are the lazy stage
// (steppestageb.js), which also carries the life (slice 2: the herd, flock, cranes, smoke and calm sounds, steppelife.js; no story or jobs yet). Always a plain bright day with no weather.
// The place draws no random number and reads no clock; builds in withLocalUuids.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import * as P from './steppeplan.js';
import * as G from './steppeground.js';
import { drawGround, drawRiver } from './steppeland.js';
import { ST } from './steppestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { STEPPE_NAME, STEPPE_BOUNDS, STEPPE_SPAWN } from './steppeplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const FOG = Object.freeze({ near: 140, far: 520 }); // the usual haze, wide: the far ridge and the rise stay in sight
const TRACK = 0xab9d6c; // the tracks: trodden dry earth a shade under the grass (the plan's pale path colour read as a chalk band from the walk)
const SUN_LIGHT = Object.freeze({
  sunColor: 0xffe9c8, sunIntensity: 0.92, hemiSky: 0xd4e2f2, hemiIntensity: 0.5, groundDim: 0.96, envScale: 0.65, fogNear: FOG.near, fogFar: FOG.far,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
const B = P.STEPPE_BOUNDS;
const RIDGE = Object.freeze({ // the low blue-grey ridge at the very edge: the hills band round the bounds' rectangle
  kind: /** @type {const} */ ('hills'), inner: G.GROUND_MARGIN - 4, outer: 190, height: 22, wavelength: 90, color: 0x8796ae, salt: 53,
  rect: Object.freeze({ cx: (B.minX + B.maxX) / 2, cz: (B.minZ + B.maxZ) / 2, ex: (B.maxX - B.minX) / 2, ez: (B.maxZ - B.minZ) / 2 }),
  nearColor: 0xb59f5a,
});

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('steppe-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = FOG.near; scene.fog.far = FOG.far; }
    scene.add(drawGround());
    scene.add(drawRiver());
    const legs = P.PATHS.map((g) => ({ w: g.w, segs: g.segs.slice(1).map((p, i) => [...g.segs[i], ...p]) })); // the plan's polylines of points, as one (x1, z1, x2, z2) per leg
    addTrails(scene, legs, { surface: 'sand', color: TRACK }, 'steppe', { edge: 1e6 });
    scene.add(b.horizonBand({ ...RIDGE }));
    ST.b?.draw?.(scene);
    const area = {
      name: P.STEPPE_NAME,
      bounds: { ...P.STEPPE_BOUNDS },
      spawn: { ...P.STEPPE_SPAWN },
      colliders: [...P.steppeColliders(), ...(ST.b?.colliders?.() ?? [])].map((c) => ({ ...c })),
      ground: G.createSteppeGround(), // flat but for the broad rise: never steeper than 1 in 3, walkable everywhere
      waters: G.steppeWaters(),
      waterFx: [],
      perches: [],
      pois: P.STEPPE_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...SUN_LIGHT },
      evening: true, // the walk's one switch for "no weather": a plain bright day
      strayCap: 0,
      life: (/** @type {Parameters<typeof import('./steppelife.js').createSteppeLife>[0]} */ ctx) => ST.b?.life?.(ctx) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
