// =============================================================================
// THE LONG HILL (slice 1: the place). Behind ?hillpath=1 only: no catalog row, no map place, no gate, no walk count beyond the reserved key. Slice 2 adds the ambient life (a tea-house cat, an old cat and a fox kit: hillpathlife.js, lazy, animals only); no story and no jobs yet.
// The landing (this file) holds the sky and the pale daylight, the hill's ground and the packed-earth paths; the red posts, the tea house with its yard and bell, the bench, the cedars, the mossy rocks and the bamboo are
// the lazy stage (hillpathstageb.js). The plan's numbers are hillpathplan.js (the walk's own height is hillpathground.js). Draws no random number and reads no clock; builds in withLocalUuids.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './hillpathplan.js';
import { HILLPATH_GROUND } from './hillpathground.js';
import * as K from './hollowkit.js'; // the painted-and-merged drawing kit (shared with the Hollow)
import { GRASS, drawGround, drawPaths } from './hillpathparts.js';
import { ST } from './hillpathstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { HILLPATH_NAME, HILLPATH_BOUNDS, HILLPATH_SPAWN } from './hillpathplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
// Pale daylight, never dark: the walk's dusk machinery with soft daytime numbers (the way Sunreed holds its sun), so no weather rolls and the place keeps its own mist.
const DAY_LIGHT = Object.freeze({
  sunColor: 0xfff1de, sunIntensity: 0.95, hemiSky: 0xdfe8dc, hemiIntensity: 0.62, groundDim: 0.95, envScale: 0.62, fogNear: 55, fogFar: 200,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

export function build(/** @type {import('three').Scene} */ scene, { water = /** @type {{ quality?: unknown }} */ ({}) } = {}) {
  return withLocalUuids('hillpath-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = DAY_LIGHT.fogNear; scene.fog.far = DAY_LIGHT.fogFar; } // a pale haze: the far hillside melts into it
    drawGround(scene);
    const kit = K.createKit('hillpath');
    drawPaths(kit);
    for (const m of kit.meshes()) {
      m.userData.noCast = true;
      m.userData.ground = true; // the paths are laid on the ground (they climb its slope: not props)
      m.castShadow = false;
      scene.add(m);
    }
    ST.b?.draw?.(scene, water.quality); // the walk's quality tier: the ground texture draws half on LOW and none on LITE
    const area = {
      name: P.HILLPATH_NAME,
      bounds: { ...P.HILLPATH_BOUNDS },
      spawn: { ...P.HILLPATH_SPAWN },
      colliders: P.hillPathColliders(),
      ground: HILLPATH_GROUND, // the climb: level landings at the bends, even ramps between, the foot and the lookout level, and a drop (a wall to her) beyond every verge
      waters: [], // no water on this hill
      waterFx: [],
      perches: [],
      pois: P.HILLPATH_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: GRASS,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...DAY_LIGHT },
      evening: true, // the walk's one switch for "no weather": a dry, calm hill
      strayCap: 0, // no strays: the hill's own three animals are the life
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier, audio: ctx?.audio ?? null }) ?? { update() {}, dispose() {} },
    };
    return ST.lively?.lively?.(scene, area) ?? area; // the lively plan, added by its lazy stage (hillpathstagelively.js)
  });
}
