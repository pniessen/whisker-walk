// =============================================================================
// TINYTOWN (slice 1: the place). The cat has shrunk to a toy and stands on a giant train table: 64 x 44 m of green felt with a wooden rim and a toy picket, four stations on a loop railway, two hills,
// a toy forest with its hollow log, a pond with a plank bridge and fourteen painted houses, under a cream ceiling with one big round lamp. Behind ?tinytown=1 only: no catalog row, no map place, no gate,
// no walk count. Walkable, with a little toy life (slice 2: tinytownlife.js, lazy); the train, the story and the jobs are later slices (docs/superpowers/specs/2026-12-08-tinytown-design.md). Every number is the plan's
// (tinytownplan.js) or the ground's (tinytownground.js); the drawn table is the lazy stage (tinytownstageb.js). Always the same bright room light (the walk's "evening" switch: no weather).
// Draws no random number and reads no clock; builds in withLocalUuids.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { litMaterial } from '../render/materials.js';
import { addTrails } from './pathribbon.js';
import * as P from './tinytownplan.js';
import { createTinytownGround } from './tinytownground.js';
import { ST } from './tinytownstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { TINYTOWN_NAME, TINYTOWN_BOUNDS, TINYTOWN_SPAWN } from './tinytownplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const TINYTOWN_LIGHT = Object.freeze({
  sunColor: 0xfff0d2, sunIntensity: 1.15, hemiSky: 0xfff4e0, hemiIntensity: 0.85, groundDim: 0.95,
  envScale: 0.7, fogNear: 90, fogFar: 320,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
/** The felt is flat and painted: the grass blades stay out of it. */
export const GRASS_HOOKS = Object.freeze({ tint: null, bare: () => true });

/** The felt baize: one flat plane the size of the table (the plan's bounds), a little lighter at the middle of the table than at the rim. */
function felt() {
  const B = P.TINYTOWN_BOUNDS;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(B.maxX - B.minX, B.maxZ - B.minZ), litMaterial(P.LOOK.felt, { roughness: 1 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.name = 'tinytown:felt';
  mesh.userData.ground = true; // the lawn the rain, the dusk and the pawprints find
  return mesh;
}

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('tinytown-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    scene.add(felt());
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'tinytown', { edge: 1000, extend: 0 });
    const pond = ST.b?.draw?.(scene, water);
    const area = {
      name: P.TINYTOWN_NAME,
      bounds: { ...P.TINYTOWN_BOUNDS },
      spawn: { ...P.TINYTOWN_SPAWN }, spawnFace: P.TINYTOWN_SPAWN_YAW, // a fresh walk starts looking east down the table, past Clack to the hill and the mill (walkself.js)
      ground: createTinytownGround(),
      colliders: P.tinytownColliders(),
      waters: P.WATERS.map((w) => ({ ...w, decks: [...w.decks] })),
      waterFx: pond ? [pond] : [],
      perches: [],
      pois: P.TINYTOWN_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.felt,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...TINYTOWN_LIGHT },
      evening: true, // the walk's one switch for "no weather": the room's lamp is the place's own light
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
