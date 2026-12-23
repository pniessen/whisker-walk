// =============================================================================
// RED ROCK DESERT (slice 1: the place). Behind ?redrockdesert=1 only: no catalog row, no map place, no gate, no walk count. The landing (this file) holds the sky, the red ground, the paths, the
// rock pool, the dry wash bed, the dry potholes and the living crust; the rim, buttes, fins, arches, cairns, plants and the far mesas are the lazy stage (redrockdesertstageb.js).
// Draws no random number and reads no clock; builds in withLocalUuids. Every number is the plan's (redrockdesertplan.js). Walkable and nothing alive: the life, the weather and the story are later slices.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin } from './dressing.js';
import * as P from './redrockdesertplan.js';
import * as K from './hollowkit.js'; // the painted-and-merged drawing kit (shared with the Hollow)
import { ST } from './redrockdesertstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { REDROCKDESERT_NAME, REDROCKDESERT_BOUNDS, REDROCKDESERT_SPAWN } from './redrockdesertplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const SLICK = lin(P.LOOK.slickrock).map((v, i) => v / lin(P.LOOK.sand)[i]); // what the sand is multiplied by to read as the pale red slickrock of the Windows
const RED = lin(P.LOOK.rock).map((v, i) => v / lin(P.LOOK.sand)[i]); // ... and as the red rock showing through the flats
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a mottle of sand and red rock on the Flats, slickrock in the Windows, the rim's rock where the two meet. */
export function redrockdesertGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.27 + Math.sin(z * 0.21) * 2) * Math.cos(z * 0.23 - x * 0.12) + 0.04 * Math.sin(x * 0.8 + z * 0.65);
  let c = [m, m, m];
  const red = 0.18 + 0.2 * (0.5 + 0.5 * Math.sin(x * 0.11 + Math.cos(z * 0.13) * 2.4)); // patches of red rock through the sand
  c = lerp3(c, [m * RED[0], m * RED[1], m * RED[2]], red);
  const windows = 1 - smoothstep(P.RIM.z - 2.5, P.RIM.z + 1, z); // slickrock beyond the rim
  if (windows > 0) c = lerp3(c, [m * SLICK[0], m * SLICK[1], m * SLICK[2]], windows * 0.6);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

/** The rock pool's water (ankle deep). The dry wash, the pool's rim, the potholes, the crust and the shade are painted into the floor itself (the lazy stage's ground kit). */
function drawGroundPaint(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  ST.b?.water?.(kit, M); // the rock pool (uneven, a wet lip, boulders, pebbles, rushes) and the wash's cobbles: src/world/redrockdesertwater.js, drawn with the lazy stage
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('redrockdesert-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 70; scene.fog.far = 240; } // a huge clear sky: the far mesas are hazed by distance, not washed out
    const rock = b.ground(200, P.LOOK.sand, { surface: 'sand' });
    rock.position.set(0, 0, (P.REDROCKDESERT_BOUNDS.minZ + P.REDROCKDESERT_BOUNDS.maxZ) / 2); // the 100 x 160 m place sits in the middle of the plane
    rock.updateMatrix();
    tintGround(rock, redrockdesertGroundTint);
    scene.add(rock);
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: 0xc8906c }, 'redrockdesert', { edge: P.REDROCKDESERT_BOUNDS.maxZ, extend: 4 });
    const kit = K.createKit('redrockdesert'), M = K.hollowMaterials();
    drawGroundPaint(kit, M);
    for (const m of kit.meshes()) { m.userData.noCast = true; scene.add(m); }
    ST.b?.draw?.(scene);
    const mid = ST.b?.middle, things = mid?.things ?? {}, copy = (/** @type {readonly object[] | undefined} */ a) => (a ?? []).map((t) => ({ ...t })); // the middle's rocks, ledges and things to do (redrockdesertmiddle.js)
    const area = {
      name: P.REDROCKDESERT_NAME,
      bounds: { ...P.REDROCKDESERT_BOUNDS },
      spawn: { ...P.REDROCKDESERT_SPAWN },
      colliders: [...P.redrockdesertColliders(), ...(ST.b?.colliders?.() ?? []), ...(mid?.colliders?.() ?? [])], // the lazy stage's broad buttes add their walls, the middle its rocks and ledges
      waters: [], // the rock pool is ankle deep: she wades, never swims (the plan keeps the paths out of it)
      waterFx: [],
      perches: [...(mid?.perches?.() ?? [])], // the low red ledges' tops
      pois: P.REDROCKDESERT_POIS.map((p) => ({ ...p })),
      collectibles: copy(things.collectibles),
      scenics: copy(things.scenics),
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend', 'collectible', 'scenic', 'hunt']), // only the errands that can be finished here (goals.js)
      tippables: [],
      boxes: [],
      critterSpawns: copy(things.critterSpawns),
      moments: (things.moments ?? []).map((/** @type {{ from: object }} */ m) => ({ ...m, from: { ...m.from } })),
      puddles: [],
      groundBounce: 0xd88a5c, // a warm red-orange bounce off the red rock and sand into the shadow sides (look round two; the plan's pale sand read grey)
      mapGround: P.LOOK.sand, // the minimap keeps the sand colour
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      strayCap: 0, // no strays: the desert's own animals are the life (drawn by the lazy stage)
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier, audio: ctx?.audio ?? null }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
