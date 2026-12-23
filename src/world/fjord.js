// =============================================================================
// FJORD HARBOUR (slice 1: the place). Behind ?fjord=1 only: no catalog row, no map place, no gate, no walk count, no save key. The landing (this file) holds the sky, the ground and its paths,
// the water, the rock walls, the three falls and the far ridges; the village, the jetty, the shelf path's stone, the niche, the bluff, the cove and the scatter are the lazy stage (fjordstageb.js).
// Slice 2 adds ambient life only (gulls, a dipper, an otter, all in the lazy stage); the boat, the jobs and the story are later slices. Draws no random number and reads no clock; builds in withLocalUuids.
// The plan's numbers are fjordharbourplan.js (fjordplan.js is its generator-named face).
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin } from './dressing.js';
import * as K from './hollowkit.js';
import * as P from './fjordharbourplan.js';
import { fjordMaterials, addKit } from './fjordkit.js';
import { drawWater, drawWalls, drawFalls, drawRidges } from './fjordwall.js';
import { ST } from './fjordstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { FJORD_NAME, FJORD_BOUNDS, FJORD_SPAWN } from './fjordplan.js';

const MEADOW = 0x6f9a5a, PATH = 0x9a9486;
const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
/** The blue hour's own light (areaData.duskLight): a low cool sun, a deep blue sky fill, no warm wash. The windows carry the warmth. */
const DUSK_LIGHT = Object.freeze({
  sunColor: 0xc8b4d8, sunIntensity: 0.95, hemiSky: 0x7f93c8, hemiIntensity: 0.7, groundDim: 0.85,
  envScale: 0.5, fogNear: 55, fogFar: 200,
  lawnTint: Object.freeze({ desat: 0.08, dark: 0.95, cool: Object.freeze([0.96, 1.0, 1.06]) }),
});
const STONE_TINT = lin(0x8a8a82).map((v, i) => v / lin(MEADOW)[i]); // what the meadow's colour is multiplied by to read as stony shore
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a mottle of green, stony toward the water and under the walls. */
export function fjordGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.23 + Math.sin(z * 0.19) * 2) * Math.cos(z * 0.21 - x * 0.11) + 0.04 * Math.sin(x * 0.7 + z * 0.6);
  let c = [m, m, m];
  const bank = 1 - smoothstep(0, 4, Math.abs(x) - P.halfWidth(z));
  const wall = smoothstep(28, 35, Math.abs(x)) + smoothstep(-62, -69, z);
  const stone = Math.min(1, Math.max(bank * (P.halfWidth(z) > 0 ? 1 : 0), wall));
  if (stone > 0) c = lerp3(c, [m * STONE_TINT[0], m * STONE_TINT[1], m * STONE_TINT[2]], stone * 0.7);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene, /** @type {{ water?: { quality?: { name?: string } | null, reducedMotion?: boolean } }} */ opts = {}) {
  return withLocalUuids('fjord-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 55; scene.fog.far = 200; } // a long view between the walls: hazed by distance, not washed out
    const lawn = b.ground(200, MEADOW, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, fjordGroundTint);
    scene.add(lawn);
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: PATH }, 'fjord');
    const M = fjordMaterials();
    const kit = K.createKit('fjord');
    drawWater(kit, M);
    drawWalls(kit, M);
    drawFalls(kit, M);
    drawRidges(kit, M);
    addKit(scene, kit);
    ST.b?.draw?.(scene, opts?.water?.quality, opts?.water);
    const area = {
      name: P.FJORDHARBOUR_NAME,
      bounds: { ...P.FJORDHARBOUR_BOUNDS },
      spawn: { ...P.FJORDHARBOUR_SPAWN }, spawnFace: 2.05, // she starts looking north-west at the boathouse and Tangle (play-test 15: facing the sea, Tangle was out of sight)
      colliders: P.fjordHarbourColliders(),
      ground: P.FJORDHARBOUR_GROUND, // the shelf path's ramp and the ledge's floor, raised and walkable (no ceiling)
      waters: [], // no swimming in slice 1: the shore chain keeps her out of the water (the boat is slice 2)
      waterFx: [],
      perches: [],
      pois: P.FJORDHARBOUR_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: MEADOW,
      skyDusk: { top: SKY.top, horizon: SKY.horizon },
      skySunset: { top: SKY.top, horizon: SKY.horizon },
      duskLight: { ...DUSK_LIGHT },
      evening: true, // the walk's one switch for "always the dusk look, no weather": a fixed blue hour at every clock time
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/fjord.js), added by the stage that draws it
  });
}
