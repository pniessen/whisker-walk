// =============================================================================
// AURORA ICE BAY (slice 1: the place). A snow shore round a frozen bay in a held polar night, with the northern lights over the open water. The landing (this file) holds the sky,
// the ground, the ice, the trails and the edge ridge; the slide groove, the colony's ledges, the lookout, the ice cave, the floes and the northern lights are the lazy stage
// (aurorastageb.js). Behind ?aurora=1 only: no catalog row, no map place, no gate, no walk count, no save key. Draws no random number and reads no clock; builds in
// withLocalUuids. Slice 1 has no life: the ride, the penguins and the story are later slices. The numbers are auroraplan.js.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import * as P from './auroraplan.js';
import { createKit } from './aurorakit.js';
import { ST } from './aurorastages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { AURORA_NAME, AURORA_BOUNDS, AURORA_SPAWN } from './auroraplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const NIGHT_LIGHT = Object.freeze({
  sunColor: P.LOOK.sunColor, sunIntensity: P.LOOK.sunIntensity, hemiSky: P.LOOK.hemiSky, hemiIntensity: P.LOOK.hemiIntensity, groundDim: 0.9,
  envScale: P.LOOK.envScale, fogNear: P.LOOK.fogNear, fogFar: P.LOOK.fogFar,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

/** A flat polygon of [x, z] points at height y. */
function sheet(/** @type {readonly (readonly number[])[]} */ pts, /** @type {number} */ y) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))));
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('aurora-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const kit = createKit('aurora');
    // the snow stops at the north shore, where the black water starts
    const snow = sheet([[-60, P.SHORE_Z], [60, P.SHORE_Z], [60, 60], [-60, 60]], 0);
    kit.add('snow', snow, P.LOOK.snow, { noCast: true });
    kit.add('water', sheet([[-120, -130], [120, -130], [120, P.SHORE_Z], [-120, P.SHORE_Z]], -0.01), P.LOOK.water, { noCast: true });
    kit.add('ice', sheet(P.BAY, 0.004), P.LOOK.ice, { noCast: true });
    for (const k of P.ridge()) {
      const mound = new THREE.IcosahedronGeometry(k.r, 1);
      mound.scale(1, k.h / k.r, 1);
      mound.translate(k.x, 0, k.z);
      kit.add('ridge', mound, k.ice ? 0x8fc6e8 : 0xdbe8f8);
    }
    for (const m of kit.meshes()) {
      if (m.name === 'aurora:snow') m.userData.ground = true; // the walk's one tag for the lawn
      scene.add(m);
    }
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'aurora', { edge: P.AURORA_BOUNDS.maxZ, extend: 8 });
    ST.b?.draw?.(scene);
    const area = {
      name: P.AURORA_NAME,
      bounds: { ...P.AURORA_BOUNDS },
      spawn: { ...P.AURORA_SPAWN },
      colliders: P.auroraColliders(),
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.AURORA_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): no animals yet, so no spotting; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.snow,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...NIGHT_LIGHT },
      evening: true, // the walk's one switch for "no weather": the polar night is the place's own light
      strayCap: 0,
      life: (/** @type {import('./auroraslidelive.js').SlideCtx & { tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) => {
        const slide = ST.c?.slide({ reducedMotion: ctx?.reducedMotion, audio: ctx?.audio }); // the slide ride (slice 2)
        const colony = ST.d?.life({ scene, slide, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }); // the colony, Fizz, the pup and the lookout's lights (slice 3)
        const drips = ST.b?.drips?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier }); // the cave's icicles drip (auroradrips.js)
        const base = colony ?? {
          update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('./auroraslidelive.js').CatPos} */ catPos, /** @type {import('three').Camera} */ camera, /** @type {import('./auroraslidelive.js').SSession} */ session) { slide?.frame(dt, t, catPos, camera, session); },
          promptAt: (/** @type {import('./auroraslidelive.js').CatPos} */ catPos) => slide?.promptAt(catPos) ?? null,
          interact: () => slide?.interact() ?? null,
          dispose() { slide?.dispose(); },
        };
        if (!drips) return base;
        return { ...base, update(/** @type {Parameters<typeof base.update>} */ ...a) { base.update(...a); drips.update(a[0], a[1], a[2]); }, dispose() { base.dispose(); drips.dispose(); } };
      },
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/aurora.js), added by the stage that draws it
  });
}
