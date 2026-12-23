// =============================================================================
// STAR OBSERVATORY (slice 1: the place). Behind ?starobservatory=1 only: no catalog row, no map place, no gate, no walk count, no save key. The landing (this file) holds the sky and
// its light, the hill, the paths and the mirror pond; the dome, the lamp stones, the gate, the hut, the chart table, the hedge and the trees are the lazy stage (starobservatorystageb.js).
// Walkable, with its ambient life (slice 2, lazy: starobservatorylife.js): no story, no jobs. Draws no random number and reads no clock; builds in withLocalUuids. The numbers are starobservatoryplan.js.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { createWater } from '../render/water.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import * as P from './starobservatoryplan.js';
import { ST } from './starobservatorystages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { STAROBSERVATORY_NAME, STAROBSERVATORY_BOUNDS, STAROBSERVATORY_SPAWN } from './starobservatoryplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
// A bright night (the spec's section 3: nothing black, every surface lit): the place is always in this light, its own "evening", so no weather.
const NIGHT_LIGHT = Object.freeze({
  sunColor: 0xc8d0ff, sunIntensity: 1.5, hemiSky: 0xaab4f0, hemiIntensity: 1.7, groundDim: 0.9,
  envScale: 0.8, fogNear: 45, fogFar: 125,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
/** The mirror pond: still water she can wade (the plan's `inWater` rectangle). */
const POND_WATER = Object.freeze({ id: 'starobservatory-pond', kind: /** @type {'rect'} */ ('rect'), minX: P.POND.x - P.POND.w / 2, maxX: P.POND.x + P.POND.w / 2, minZ: P.POND.z - P.POND.h / 2, maxZ: P.POND.z + P.POND.h / 2, shallow: 1 });

export function build(/** @type {import('three').Scene} */ scene, { water = /** @type {{ quality?: string, reducedMotion?: boolean }} */ ({}) } = {}) {
  return withLocalUuids('starobservatory-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = NIGHT_LIGHT.fogNear; scene.fog.far = NIGHT_LIGHT.fogFar; }
    scene.add(b.ground(300, P.LOOK.hill, { surface: 'grass', segs: 24 })); // flat: the meadow is painted on it (starobservatorymeadow.js), so it needs few faces
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs.map((s) => [...s]) })), { surface: 'sand', color: P.LOOK.path }, 'starobservatory', { edge: P.STAROBSERVATORY_BOUNDS.maxZ, extend: 2 });
    const fx = createWater(POND_WATER, { y: 0.04, color: P.LOOK.water, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, waters: [POND_WATER], glare: 0.12, specCap: 0.25, foam: 0 }); // still: a calm pond that mirrors the stars, not a glittering one
    scene.add(fx.mesh);
    ST.b?.draw?.(scene);
    const area = {
      name: P.STAROBSERVATORY_NAME,
      bounds: { ...P.STAROBSERVATORY_BOUNDS },
      spawn: { ...P.STAROBSERVATORY_SPAWN },
      colliders: [...P.starobservatoryColliders(), ...(ST.b?.colliders?.() ?? [])], // and the meadow's shrubs, bent trunks, stones and telescope (starobservatorydress.js)
      waters: [POND_WATER],
      waterFx: [fx],
      perches: [],
      pois: P.STAROBSERVATORY_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): no animals yet, so no spotting; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.hill,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...NIGHT_LIGHT },
      evening: true,
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} }, // slice 2: Quill, fireflies, moths, hedgehog, shooting star, cloud, sound spots (starobservatorylife.js, lazy)
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
