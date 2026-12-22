// =============================================================================
// RED ROCK DESERT (slice 1: the place). Behind ?redrockdesert=1 only: no catalog row, no map place, no gate, no walk count. The landing (this file) holds the sky, the red ground, the paths, the
// rock pool, the dry wash bed, the dry potholes and the living crust; the rim, buttes, fins, arches, cairns, plants and the far mesas are the lazy stage (redrockdesertstageb.js).
// Draws no random number and reads no clock; builds in withLocalUuids. Every number is the plan's (redrockdesertplan.js). Walkable and nothing alive: the life, the weather and the story are later slices.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin, ribbon } from './dressing.js';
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

/** The pieces painted flat on the ground: the dry wash bed, the rock pool, the nine dry potholes and the living crust. */
function drawGroundPaint(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const W = P.DRY_WASH;
  const bed = [[W.from.x, W.from.z], [(W.from.x + W.to.x) / 2 + 3, (W.from.z + W.to.z) / 2 - 2], [W.to.x, W.to.z]];
  kit.put('paint', M.paint, K.paint(K.place(ribbon(bed, 3.2, { salt: 31, wobble: 0.1 }), 0, 0.02, 0), P.LOOK.wash), { noCast: true }); // the dry bed: pale pebbly sand
  kit.put('paint', M.paint, K.paint(K.place(ribbon(bed, 1.2, { salt: 37, wobble: 0.12 }), 0, 0.028, 0), 0xb89572), { noCast: true }); // its channel, a shade darker
  const R = P.ROCK_POOL, cx = (R.minX + R.maxX) / 2, cz = (R.minZ + R.maxZ) / 2;
  kit.put('paint', M.paint, K.paint(K.place(new THREE.PlaneGeometry(R.maxX - R.minX + 1.2, R.maxZ - R.minZ + 1.2), cx, 0.03, cz, { pitch: -Math.PI / 2 }), 0xa88866), { noCast: true }); // a wet rim of stone round it
  for (const w of P.WATERS) kit.put('water', M.paint, K.paint(K.place(new THREE.PlaneGeometry(w.maxX - w.minX, w.maxZ - w.minZ), (w.minX + w.maxX) / 2, 0.05, (w.minZ + w.maxZ) / 2, { pitch: -Math.PI / 2 }), P.LOOK.water), { noCast: true });
  kit.put('water', M.paint, K.paint(K.place(new THREE.PlaneGeometry(R.maxX - R.minX - 3, R.maxZ - R.minZ - 3), cx, 0.056, cz, { pitch: -Math.PI / 2 }), 0x86b5c4), { noCast: true }); // the deeper middle, paler where the sky shows
  const H = P.POTHOLES; // nine shallow dishes (0.8 to 2.5 m across), dry until rain: dark floors on a pale lip
  for (let i = 0; i < H.count; i++) {
    const a = i * 2.39996, d = H.r * Math.sqrt((i + 0.5) / H.count), across = 0.8 + ((i * 5) % 9) * 0.2125, x = H.x + Math.cos(a) * d, z = H.z + Math.sin(a) * d;
    kit.put('paint', M.paint, K.paint(K.place(new THREE.CircleGeometry(across / 2 + 0.25, 10, 0, Math.PI * 2), x, 0.022, z, { pitch: -Math.PI / 2 }), 0xd9b48e), { noCast: true });
    kit.put('paint', M.paint, K.paint(K.place(new THREE.CircleGeometry(across / 2, 10, 0, Math.PI * 2), x, 0.03, z, { pitch: -Math.PI / 2 }), 0x8f5e44, i * 0.2), { noCast: true });
  }
  const C = P.CRUST; // the living crust: dark, knobbly, ringed by its cairns (drawn with the stage)
  kit.put('paint', M.paint, K.paint(K.place(new THREE.CircleGeometry(C.r - 0.2, 16, 0, Math.PI * 2), C.x, 0.025, C.z, { pitch: -Math.PI / 2 }), 0x4a4036), { noCast: true });
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39996, d = (C.r - 0.6) * Math.sqrt((i + 0.5) / 14);
    kit.put('paint', M.paint, K.paint(K.place(new THREE.CircleGeometry(0.35 + (i % 3) * 0.12, 7, 0, Math.PI * 2), C.x + Math.cos(a) * d, 0.032, C.z + Math.sin(a) * d, { pitch: -Math.PI / 2 }), i % 2 ? 0x5d6446 : 0x38322a), { noCast: true }); // dark and greenish crust knobs
  }
}

export function build(/** @type {import('three').Scene} */ scene, { water = /** @type {{ quality?: unknown, reducedMotion?: boolean }} */ ({}) } = {}) {
  return withLocalUuids('redrockdesert-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 70; scene.fog.far = 240; } // a huge clear sky: the far mesas are hazed by distance, not washed out
    const rock = b.ground(200, P.LOOK.sand, { surface: 'sand' });
    rock.position.set(0, 0, (P.REDROCKDESERT_BOUNDS.minZ + P.REDROCKDESERT_BOUNDS.maxZ) / 2); // the 100 x 160 m place sits in the middle of the plane
    rock.updateMatrix();
    tintGround(rock, redrockdesertGroundTint);
    scene.add(rock);
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'redrockdesert', { edge: P.REDROCKDESERT_BOUNDS.maxZ, extend: 4 });
    const kit = K.createKit('redrockdesert'), M = K.hollowMaterials();
    drawGroundPaint(kit, M);
    for (const m of kit.meshes()) { m.userData.noCast = true; scene.add(m); }
    ST.b?.draw?.(scene, water.quality, water.reducedMotion);
    return {
      name: P.REDROCKDESERT_NAME,
      bounds: { ...P.REDROCKDESERT_BOUNDS },
      spawn: { ...P.REDROCKDESERT_SPAWN },
      colliders: P.redrockdesertColliders(),
      waters: [], // the rock pool is ankle deep: she wades, never swims (the plan keeps the paths out of it)
      waterFx: [],
      perches: [],
      pois: P.REDROCKDESERT_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.sand,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      strayCap: 0, // no strays: the desert's own animals are the life (drawn by the lazy stage)
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier, audio: ctx?.audio ?? null }) ?? { update() {}, dispose() {} },
    };
  });
}
