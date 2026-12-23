// =============================================================================
// GRANITE VALLEY (slices 1 and 2: the place and its life). On for everyone; ?granite=0 turns it off; a catalog row, map place, and gate all follow the switch. The landing (this file) holds the sky, the meadow, the paths,
// the river and the falls pool, the great wall with its falls; the ramps, the overlook, the camp, the grove, the pines, the dome and the far ridges are the lazy stage (granitestageb.js).
// Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are graniteplan.js. Slice 2 (the life, granitelive.js) is its own lazy stage; the story and the jobs are slice 3.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin, ribbon } from './dressing.js';
import * as P from './graniteplan.js';
import * as K from './hollowkit.js'; // the painted-and-merged drawing kit (shared with the Hollow)
import { drawWall, drawFalls, graniteMaterials, addKit } from './granitewall.js';
import { ST } from './granitestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { GRANITE_NAME, GRANITE_BOUNDS, GRANITE_SPAWN } from './graniteplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const TALUS = lin(0x9a9080).map((v, i) => v / lin(P.LOOK.grass)[i]); // what the grass colour is multiplied by to read as stony ground
const DAMP = lin(0x4f7f46).map((v, i) => v / lin(P.LOOK.grass)[i]); // the river's mossy banks
const GOLD = lin(0x93ad52).map((v, i) => v / lin(P.LOOK.grass)[i]); // sunlit meadow grass
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a mottle of green, golden in the open meadow, stony under the wall, mossy by the water. */
export function graniteGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.92 + 0.08 * Math.sin(x * 0.23 + Math.sin(z * 0.19) * 2) * Math.cos(z * 0.21 - x * 0.11) + 0.04 * Math.sin(x * 0.7 + z * 0.6);
  let c = [m, m, m];
  const gold = smoothstep(-5, 25, z) * (1 - smoothstep(35, 50, Math.abs(x)));
  if (gold > 0) c = lerp3(c, [m * GOLD[0], m * GOLD[1], m * GOLD[2]], gold * 0.6);
  const stone = 1 - smoothstep(-37, -24, z);
  if (stone > 0) c = lerp3(c, [m * TALUS[0], m * TALUS[1], m * TALUS[2]], stone * 0.85);
  const bank = 1 - smoothstep(0, 2.2, Math.min(P.riverGap(x, z), Math.hypot(x - P.POOL.x, z - P.POOL.z) - P.POOL.r));
  if (bank > 0) c = lerp3(c, [m * DAMP[0], m * DAMP[1], m * DAMP[2]], bank * 0.7);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

function drawWater(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof graniteMaterials>} */ M) {
  const pts = P.RIVER.points.map((p) => [...p]);
  kit.put('water', M.paint, K.paint(K.place(ribbon(pts, P.RIVER.half, { salt: 17, wobble: 0.2 }), 0, 0.045, 0), P.LOOK.water), { noCast: true });
  kit.put('water', M.paint, K.paint(K.place(ribbon(pts, P.RIVER.half * 0.45, { salt: 23, wobble: 0.45 }), 0, 0.052, 0), 0x9fd6e6), { noCast: true });
  kit.put('water', M.paint, K.paint(K.place(new THREE.CircleGeometry(P.POOL.r, 20, 0, Math.PI * 2), P.POOL.x, 0.05, P.POOL.z, { pitch: -Math.PI / 2 }), 0x5aa9cc), { noCast: true });
  kit.put('water', M.paint, K.paint(K.place(new THREE.RingGeometry(P.POOL.r - 0.5, P.POOL.r + 0.5, 20), P.POOL.x, 0.056, P.POOL.z, { pitch: -Math.PI / 2 }), 0xcfeaf2), { noCast: true }); // a pale rim of shallows
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('granite-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 70; scene.fog.far = 230; } // a long clear valley: the wall is hazed by distance, not washed out
    const lawn = b.ground(120, P.LOOK.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, graniteGroundTint);
    scene.add(lawn);
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'granite', { edge: P.GRANITE_BOUNDS.maxZ, extend: 4 });
    const M = graniteMaterials();
    const kit = K.createKit('granite');
    drawWater(kit, M);
    drawWall(kit, M);
    drawFalls(kit, M);
    addKit(scene, kit);
    ST.b?.draw?.(scene);
    const area = {
      name: P.GRANITE_NAME,
      bounds: { ...P.GRANITE_BOUNDS },
      spawn: { ...P.GRANITE_SPAWN },
      colliders: P.graniteColliders(),
      ground: P.GRANITE_GROUND, // the overlook terrace, its ramp, the climb's ramps and ledges, the lookout and the bridge, raised and walkable (no ceiling)
      waters: [], // no swimming in slice 1: the river and the pool are shallow
      waterFx: [],
      perches: P.granitePerches(), // the three hop stones at the wall's foot and the marmot's rock
      pois: P.GRANITE_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: (/** @type {Partial<import('./granitelive.js').LifeCtx>} */ ctx = {}) => (ctx.scene ? ST.life?.create?.(ctx, { ground: P.GRANITE_GROUND }) : null) ?? { update() {}, dispose() {} }, // slice 2: the cast, the gags, the float, the mist and the glow (granitelive.js)
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/granite.js), added by the stage that draws it
  });
}
