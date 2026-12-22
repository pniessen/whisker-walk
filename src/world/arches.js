// =============================================================================
// ARCHES (slice 1: the place). Behind ?arches=1 only: no catalog row, no map place, no gate, no walk count, no save key. A red-rock desert of slickrock, sandstone fins and stone windows, 100 x 80 m:
// the landing (this file) holds the warm sky, the red-rock ground, the light slickrock paths and the solid things' colliders; the fins, the arches, Balanced Rock, the bowl, the dry potholes, the
// crust gardens, the rim, the north wall and the far mountains are the lazy stage (archesstageb.js, archesparts.js). Always a bright desert day with no weather (the walk's "evening" switch carries
// a daylight look, as the Dune Oasis does). Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are archesplan.js; slice 2 adds the ambient animals (archeslife.js, lazy); the story and the jobs are later slices.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin } from './dressing.js';
import * as P from './archesplan.js';
import { ST } from './archesstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { ARCHES_NAME, ARCHES_BOUNDS, ARCHES_SPAWN } from './archesplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const DAY_LIGHT = Object.freeze({
  sunColor: 0xffe6c0, sunIntensity: 0.85, hemiSky: 0xf2e2c8, hemiIntensity: 0.62, groundDim: 0.95, envScale: 0.55, fogNear: 55, fogFar: 150,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
const SLICK = lin(P.LOOK.slickrock).map((v, i) => v / lin(P.LOOK.rock)[i]); // what the red rock is multiplied by to read as the pale slickrock
const CRUST = lin(P.LOOK.crust).map((v, i) => v / lin(P.LOOK.rock)[i]); // ... and as the dark crust
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a mottle of red rock, pale slickrock on the landing shelf and in the bowl, dark crust in the gardens. */
export function archesGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const w = x * 0.85 + z * 0.52, n = 0.6 * Math.sin(w * 0.55 + Math.sin((x * 0.52 - z * 0.85) * 0.09) * 2.4) + 0.4 * Math.sin(w * 0.8 + (x * 0.52 - z * 0.85) * 0.06 + 1.7), m = 0.93 + 0.07 * Math.sin(x * 0.27 + Math.sin(z * 0.21) * 2) * Math.cos(z * 0.23 - x * 0.12) + 0.04 * Math.sin(x * 0.8 + z * 0.65); // n: sandy wash and iron-dark bands, stretched along the wind (the drifts' own direction)
  let c = [m * (1 + 0.2 * n), m * (1 + 0.12 * n), m * (1 + 0.03 * n)];
  const slick = Math.max(1 - smoothstep(3, 7, Math.hypot(x - P.LANDING.x, z - P.LANDING.z)), 1 - smoothstep(P.BOWL.across / 2 - 1.5, P.BOWL.across / 2 + 1, Math.hypot(x - P.BOWL.x, z - P.BOWL.z))); // the landing shelf and the bowl floor
  if (slick > 0) c = lerp3(c, [m * SLICK[0], m * SLICK[1], m * SLICK[2]], slick * 0.95);
  for (const g of P.CRUST_GARDENS) {
    const crust = 1 - smoothstep(g.r - 0.4, g.r + 0.8, Math.hypot(x - g.x, z - g.z));
    if (crust > 0) c = lerp3(c, [m * CRUST[0], m * CRUST[1], m * CRUST[2]], crust * 0.6);
  }
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('arches-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = DAY_LIGHT.fogNear; scene.fog.far = DAY_LIGHT.fogFar; } // warm haze: the mountains and mesas melt into the horizon
    const rock = b.ground(120, P.LOOK.rock, { surface: 'sand' });
    rock.updateMatrix();
    tintGround(rock, archesGroundTint);
    scene.add(rock);
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'arches', { edge: P.ARCHES_BOUNDS.maxZ, extend: 4 });
    ST.b?.draw?.(scene);
    return {
      name: P.ARCHES_NAME,
      bounds: { ...P.ARCHES_BOUNDS },
      spawn: { ...P.ARCHES_SPAWN },
      colliders: [...P.archesColliders(), ...(ST.b?.colliders?.() ?? [])].map((c) => ({ ...c })),
      waters: [], // no water here: the potholes are dry, drawn dishes
      waterFx: [],
      perches: [],
      pois: P.ARCHES_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.rock,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...DAY_LIGHT },
      evening: true, // the walk's one switch for "no weather": no rain in the desert (the shower is a later slice)
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
  });
}
