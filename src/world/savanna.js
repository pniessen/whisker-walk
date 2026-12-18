// =============================================================================
// SUNSET SAVANNA (slice 1: layout + trail). Golden grass to the horizon, a watering hole at the centre, a kopje to climb,
// flat-topped acacias scattered across the plains, the tall-grass patch and the gazelle ribbon line, the safari trail loop, and
// Zuri's den at the kopje's foot. Behind ?savanna=1 only: no catalog row, no map place, no gate, no walk count, no save key.
// A walk's one switch for look is "evening" (low warm sun, golden hour). Draws no random number and reads no clock; builds in
// withLocalUuids. Slice 1 has no life: animals, jobs and story are later slices (design 2026-12-09, section 10).
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { tintGround, lin } from './dressing.js';
import * as P from './savannaplan.js';
import { ST } from './savannastages.js';

export { SAVANNA_NAME, SAVANNA_BOUNDS, SAVANNA_SPAWN } from './savannaplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const SAVANNA_LIGHT = Object.freeze({
  sunColor: P.LOOK.sunColor, sunIntensity: P.LOOK.sunIntensity, hemiSky: P.LOOK.hemiSky, hemiIntensity: P.LOOK.hemiIntensity, groundDim: 0.9,
  envScale: P.LOOK.envScale, fogNear: P.LOOK.fogNear, fogFar: P.LOOK.fogFar,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

const GRASS_COLOR = lin(P.LOOK.grass);

export function savannaGroundTint(x, z) {
  const tint = P.savannaGroundTint(x, z);
  const c = [GRASS_COLOR[0] * tint[0], GRASS_COLOR[1] * tint[1], GRASS_COLOR[2] * tint[2]];
  return c;
}

export const GRASS_HOOKS = Object.freeze([
  {
    name: 'bare',
    test: (x, z) => {
      // Bare patch: tall grass zone
      return x >= P.TALL_GRASS_PATCH.minX && x <= P.TALL_GRASS_PATCH.maxX &&
             z >= P.TALL_GRASS_PATCH.minZ && z <= P.TALL_GRASS_PATCH.maxZ;
    },
    tint: [0.6, 0.55, 0.5],
  },
]);

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('savanna-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);

    // Ground: golden grass
    const lawn = b.ground(160, P.LOOK.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, savannaGroundTint);
    scene.add(lawn);

    // Call stage b if it exists (animals, story come in later slices)
    ST.b?.draw?.(scene);

    // Watering hole: circle water footprint with wading depth
    const waterFootprint = Object.freeze({ kind: 'circle', id: 'hole', x: P.HOLE.cx, z: P.HOLE.cz, r: Math.max(P.HOLE.rx, P.HOLE.rz), shallow: 0.4 });

    return {
      name: P.SAVANNA_NAME,
      bounds: { ...P.SAVANNA_BOUNDS },
      spawn: { ...P.SAVANNA_SPAWN },
      colliders: P.savannaColliders(),
      waters: [waterFootprint],
      waterFx: [],
      perches: [P.KOPJE.topPerch],
      pois: P.SAVANNA_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo']),
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...SAVANNA_LIGHT },
      evening: true,
      strayCap: 0,
      life: () => ({ update() {}, dispose() {} }),
    };
  });
}
