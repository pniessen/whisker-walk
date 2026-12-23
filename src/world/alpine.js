// =============================================================================
// ALPINE VILLAGE (slice 1: the place). A high mountain-meadow village on one green slope, 96 x 84 m, climbing 10 m from the arrival lane at the south to a 3 m rock wall at the north with the snowy
// peaks standing behind it: six chalets, the dairy and the fountain in the village core, the home pasture, four hay huts, three far meadows joined by a path loop, and the cable car's two stations.
// On for everyone (?alpine=0 turns it off): no gate, no walk-count change, no save change. The landing (this file) holds the sky, the sloped lawn, the paths and the walk's ground;
// the peaks, the wall, the rim, the pines, the boulders, the flowers and every building are the lazy stage (alpinestageb.js). Draws no random number and reads no clock; builds in withLocalUuids.
// The plan's numbers are alpinevillageplan.js (read through alpineplan.js). Nothing here is alive yet: the herd, the bells, the story and the ride are later slices.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin } from './dressing.js';
import * as P from './alpineplan.js';
import { ST } from './alpinestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { ALPINE_NAME, ALPINE_BOUNDS, ALPINE_SPAWN } from './alpineplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const MOWN = lin(0x8fb264).map((v, i) => v / lin(P.LOOK.grass)[i]); // the village's mown grass
const GOLD = lin(0xa3ae5c).map((v, i) => v / lin(P.LOOK.grass)[i]); // sunlit high meadow
const STONY = lin(0x8c8a76).map((v, i) => v / lin(P.LOOK.grass)[i]); // scree under the rock wall
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a soft mottle of green, mown in the village, golden up the slope's meadows, stony under the wall. */
export function alpineGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.92 + 0.08 * Math.sin(x * 0.23 + Math.sin(z * 0.19) * 2) * Math.cos(z * 0.21 - x * 0.11) + 0.04 * Math.sin(x * 0.7 + z * 0.6);
  let c = [m, m, m];
  const mown = 1 - smoothstep(0, 5, Math.hypot(Math.max(P.VILLAGE.minX - x, 0, x - P.VILLAGE.maxX), Math.max(P.VILLAGE.minZ - z, 0, z - P.VILLAGE.maxZ)));
  if (mown > 0) c = lerp3(c, [m * MOWN[0], m * MOWN[1], m * MOWN[2]], mown * 0.8);
  const gold = smoothstep(8, -30, z) * 0.55 * (1 - mown);
  if (gold > 0) c = lerp3(c, [m * GOLD[0], m * GOLD[1], m * GOLD[2]], gold);
  const stone = 1 - smoothstep(-40.5, -33, z);
  if (stone > 0) c = lerp3(c, [m * STONY[0], m * STONY[1], m * STONY[2]], stone * 0.8);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

/** Lifts a flat mesh's vertices onto the plan's slope (the geometry is in world x, z already: the lawn once its matrix is baked, the soft trail mesh as made). */
function lay(/** @type {THREE.Mesh} */ mesh, /** @type {boolean} */ rotated) {
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    if (rotated) pos.setZ(i, P.slopeY(x, -pos.getY(i))); // the lawn plane stands up with rotation.x = -90 deg: its local y is -z, its local z is up
    else pos.setY(i, pos.getY(i) + P.slopeY(x, pos.getZ(i)));
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  mesh.geometry.computeBoundingSphere();
  mesh.geometry.computeBoundingBox();
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('alpine-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 70; scene.fog.far = 230; } // a clear mountain day: the peaks are hazed by distance, not washed out
    const lawn = b.ground(160, P.LOOK.grass, { surface: 'grass', segs: 40 }); // 4 m squares: the slope is exactly flat between them, the tint needs no more
    lawn.updateMatrix();
    tintGround(lawn, alpineGroundTint);
    lay(lawn, true);
    scene.add(lawn);
    const trails = addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: 0xcdbb94 }, 'alpine', { edge: P.ALPINE_BOUNDS.maxZ, extend: 4 });
    if (trails.mesh) lay(trails.mesh, false);
    ST.b?.draw?.(scene);
    const area = {
      name: P.ALPINE_NAME,
      bounds: { ...P.ALPINE_BOUNDS },
      spawn: { ...P.ALPINE_SPAWN },
      colliders: P.ALPINE_COLLIDERS(),
      ground: P.ALPINE_GROUND, // the slope: 10 m up from the lane to the wall, nowhere steeper than 1 in 8
      waters: [], // the fountain is a basin: no swimming
      waterFx: [],
      perches: [],
      pois: P.ALPINE_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { top: 0x7f9fc8, horizon: 0xf0cfa0 }, // the evening is a warm gold, never darkness
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.lively?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/alpine.js), added by its lazy stage (alpinestagelively.js)
  });
}
