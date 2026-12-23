// =============================================================================
// WATTLE CREEK (slice 1: the place). A red-earth bush place with a gum-tree creek and a billabong, about 92 x 80 m: the landing on the dry creek's bank in the west, Leaning Rock (a tilted craggy
// bluff) in the north-west, the billabong in the south-west, twelve blue gums in the north-east and a small cattle-station corner in the south-east, joined by a worn track across the red plain.
// Walkable; slice 2 adds the ambient animals (wattlelife.js, lazy; the hop gait is a later gated step); no story, no jobs, no map circle, no catalogue row (the story is slice 3). This landing holds the sky, the haze, the red ground,
// the paths, the dry creek, the pools, the edges and the far ridges; the rock, the trees and the Station are the lazy stage (wattlestageb.js).
// Behind ?wattle=1 only: no catalog row, no map place, no gate, no save key (the id is reserved already, src/reservedplaces.js). Draws no random number and reads no clock; builds in
// withLocalUuids. The plan's numbers are australiaplan.js (via wattleplan.js); the drawn pieces come from the lazy stage (wattlestages.js).
// Design: docs/superpowers/specs/2026-12-10-australia-design.md.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround } from './dressing.js';
import { hollowMaterials, createKit } from './hollowkit.js';
import * as P from './wattleplan.js';
import { GROUND_COLOUR, wattleGroundTint, drawWater, drawEdges } from './wattleland.js';
import { ST } from './wattlestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { WATTLE_NAME, WATTLE_BOUNDS, WATTLE_SPAWN } from './wattleplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const FAR = Object.freeze({ near: 46, far: 150 }); // a warm, low, dusty haze: the far ridges dissolve into it (no shimmer pass, no distortion)
// A bright dry day: the walk's dusk machinery with daylight numbers (the way the Dunes hold their sun), so no weather rolls.
const SUN_LIGHT = Object.freeze({
  sunColor: 0xfff0d2, sunIntensity: 0.74, hemiSky: 0xe6dcc4, hemiIntensity: 0.55, groundDim: 0.95, envScale: 0.6, fogNear: FAR.near, fogFar: FAR.far,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
const RIDGES = Object.freeze([
  { kind: 'hills', inner: 56, outer: 150, height: 5, wavelength: 70, color: 0xb59a86, salt: 11, nearColor: P.LOOK.earth },
]);

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('wattle-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = FAR.near; scene.fog.far = FAR.far; }
    const lawn = b.ground(120, GROUND_COLOUR, { surface: 'sand' });
    lawn.updateMatrix();
    tintGround(lawn, wattleGroundTint);
    scene.add(lawn);
    for (const r of RIDGES) scene.add(b.horizonBand(r)); // one band of far hills (the plan's two ridges are its two crests)
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: 0xc99a74 }, 'wattle', { edge: P.WATTLE_BOUNDS.maxZ, extend: 4 });
    const M = hollowMaterials();
    const base = createKit('wattle');
    const kit = { put: (/** @type {string} */ part, /** @type {import('three').Material} */ mat, /** @type {import('three').BufferGeometry} */ geo, { noCast = false } = {}) => base.put(part === 'grass' ? 'soft' : 'flat', mat, geo, { noCast }), meshes: () => base.meshes() }; // two buckets: the flat painted detail that casts no shadow, and the north edge's soft tall grass (test/solidprops.test.js); the place's draw count is the scarce thing
    drawWater(kit, M);
    drawEdges(kit, M);
    for (const m of kit.meshes()) scene.add(m);
    ST.b?.draw?.(scene);
    const area = {
      name: P.WATTLE_NAME,
      bounds: { ...P.WATTLE_BOUNDS },
      spawn: { ...P.WATTLE_SPAWN },
      colliders: P.wattleColliders(),
      waters: [], // wade-only and never a barrier: the billabong, the rock pool and the creek bed are painted flat
      waterFx: [],
      perches: [],
      pois: P.WATTLE_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): nothing alive yet, so no spotting or pouncing; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.earth,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...SUN_LIGHT },
      evening: true, // the walk's one switch for "no weather": no rain on the red plain
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.lively?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/wattle.js), drawn and added by its lazy stage (wattlestagelively.js)
  });
}
