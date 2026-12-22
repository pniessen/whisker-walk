// =============================================================================
// SUNREED (slice 1: the place). Behind ?sunreed=1 only: no catalog row, no map place, no gate, no walk count beyond the reserved key. The landing (this file) holds the sky and the dawn light, the ground and its
// slope, the paths, the river, the rail, the jetties and the wall; the village, the palms and the monuments are the lazy stage (sunreedstageb.js). The plan's numbers are pyramidsplan.js (through
// sunreedplan.js). Slice 2 adds the ambient animals (sunreedlife.js, lazy); the felucca and the story are later slices. Draws no random number and reads no clock; builds in withLocalUuids.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { tintGround } from './dressing.js';
import { createGround } from '../ground.js';
import * as P from './sunreedplan.js';
import * as K from './hollowkit.js'; // the painted-and-merged drawing kit (shared with the Hollow)
import { drawPaths, drawWater, drawReeds, drawRail, drawJetties, drawWall, drawSkirts, riseGround } from './sunreedparts.js'; import { groundTint as sunreedGroundTint } from './sunreedground.js'; // the ground's tint: the plan's, enriched (sunreedground.js)
import { ST } from './sunreedstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { SUNREED_NAME, SUNREED_BOUNDS, SUNREED_SPAWN } from './sunreedplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
// Dawn-gold over the riverbank: the walk's dusk machinery with warm daylight numbers (the way Dune Oasis holds its sun), so no weather rolls.
const DAWN_LIGHT = Object.freeze({
  sunColor: 0xffd49a, sunIntensity: 0.8, hemiSky: 0xf2dcc0, hemiIntensity: 0.55, groundDim: 0.95, envScale: 0.6, fogNear: 90, fogFar: 330,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('sunreed-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = DAWN_LIGHT.fogNear; scene.fog.far = DAWN_LIGHT.fogFar; } // warm haze: the monuments and the far bank melt into it
    const lawn = b.ground(120, P.LOOK.grass, { surface: 'grass' });
    riseGround(lawn);
    lawn.updateMatrix();
    tintGround(lawn, sunreedGroundTint);
    scene.add(lawn);
    const M = K.hollowMaterials();
    const kit = K.createKit('sunreed');
    drawSkirts(kit, M);
    drawWater(kit, M);
    drawPaths(kit, M);
    drawReeds(kit, M);
    drawRail(kit, M);
    drawJetties(kit, M);
    drawWall(kit, M);
    for (const m of kit.meshes()) {
      if (!m.castShadow) m.userData.noCast = true;
      if (m.name === 'sunreed:flat') m.userData.ground = true; // the river, the paths and the floor are laid on the ground (the paths climb the sand's slope: not props)
      scene.add(m);
    }
    ST.b?.draw?.(scene);
    return {
      name: P.SUNREED_NAME,
      bounds: { ...P.SUNREED_BOUNDS },
      spawn: { ...P.SUNREED_SPAWN },
      colliders: P.pyramidsColliders(),
      ground: createGround(P.pyramidsGroundSpec()), // the sand's slope up to the wall (2 m over 40 m) and the three short ramps onto the jetties
      waters: [], // nobody swims: the rail and the jetty edges are colliders, so the river is never entered
      waterFx: [],
      perches: [],
      pois: P.SUNREED_POIS.map((p) => ({ ...p })),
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
      duskLight: { ...DAWN_LIGHT },
      evening: true, // the walk's one switch for "no weather": a dry riverbank
      strayCap: 0, // no strays: the village's own animals are the life below (the felucca and the story are later slices)
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
  });
}
