// =============================================================================
// LAVENDER VALLEY (slice 1: the layout). A pale summer valley on a still gold afternoon: three stone-walled terraces climb north (1.3 m risers, each with ramps), a dry stream (never water) runs down the middle under
// a small stone bridge, a sandy cart track climbs from the south-east corner to a stone farmhouse with blue shutters and on to a drying barn, a hidden hive (an old olive behind a rosemary hedge) lies in the south-west
// and a bench on the top terrace looks north to a painted hilltop village. Curving rows of lavender follow the terraces' contours. Walkable and quiet: nothing alive, no story, no jobs, no map circle, no catalogue row
// (slice 2 adds the ambient life: lavenderlife.js, lazy; the story, jobs and map are later slices). This landing holds the sky, the ground and the light; the rest is the lazy stage (lavenderstageb.js).
// Behind ?lavender=1 only: no catalog row, no map place, no gate, no save key (the id is reserved already, src/reservedplaces.js). Draws no random number and reads no clock; builds in withLocalUuids.
// The plan's numbers are lavendervalleyplan.js (via lavenderplan.js); the drawn pieces come from the lazy stage (lavenderstages.js). Design: docs/superpowers/specs/2026-12-10-lavender-valley-design.md.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { tintGround } from './dressing.js';
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';
import { ST } from './lavenderstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { LAVENDER_NAME, LAVENDER_BOUNDS, LAVENDER_SPAWN } from './lavenderplan.js';

const L = P.LOOK, G = P.LIGHT;
const SKY = Object.freeze({ top: L.top, horizon: L.horizon });
const LAVENDER_LIGHT = Object.freeze({
  sunColor: G.sunColor, sunIntensity: G.sunIntensity, hemiSky: G.hemiSky, hemiIntensity: G.hemiIntensity, groundDim: 0.95,
  envScale: G.envScale, fogNear: G.fogNear, fogFar: G.fogFar,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
const HORIZON = Object.freeze({ kind: 'hills', inner: 78, outer: 140, height: 7, wavelength: 64, color: 0x98ac86, salt: 53, nearColor: G.dryGrass });
const _g = [1, 1, 1];
/** The ground's tint at (x, z): a soft mottle of dry and green grass (the part outside the terraces, seen from the walk's edge). */
function lavenderGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.13 + Math.sin(z * 0.11) * 2) * Math.cos(z * 0.12 - x * 0.07) + 0.05 * (hash01(Math.floor(x / 5), Math.floor(z / 5), 3) - 0.5);
  _g[0] = m; _g[1] = m; _g[2] = m;
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene, { water = /** @type {{ quality?: unknown, reducedMotion?: boolean }} */ ({}) } = {}) {
  return withLocalUuids('lavender-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const fog = /** @type {import('three').Fog} */ (scene.fog);
    fog.near = G.fogNear;
    fog.far = G.fogFar; // a warm summer haze: the far hills melt into the sky
    const lawn = b.ground(180, G.dryGrass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, lavenderGroundTint);
    scene.add(lawn);
    scene.add(b.horizonBand(HORIZON));
    ST.b?.draw?.(scene, water);
    const area = {
      name: P.LAVENDER_NAME,
      bounds: { ...P.LAVENDER_BOUNDS },
      spawn: { ...P.LAVENDER_SPAWN },
      ground: P.createLavenderGround(), // three terraces, the dry stream's trench with its cascades, the ramps and the bridge's deck; every riser is a rim of 1.3 m
      colliders: P.lavenderColliders(), // the plan's farmhouse, barn, trees, hedge and wall, and the hedge and wall's own run
      waters: [], // none: the stream is dry, the one thing that cannot hurt her
      waterFx: [],
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
      perches: [],
      pois: P.LAVENDER_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): nothing alive yet, so no spotting or pouncing; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: G.grass,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...LAVENDER_LIGHT },
      evening: true, // the walk's one switch for "no weather": the still gold afternoon is the place's own light
      strayCap: 0,
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
