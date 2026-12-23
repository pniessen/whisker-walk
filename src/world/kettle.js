// =============================================================================
// GEYSER BASIN (slice 1: the place). A warm, pale-gold plain of steaming ground (96 x 84 m) crossed by a wooden boardwalk: the west loop, an east spur past five hot pools to a viewing
// deck facing the big geyser, six vents, a mud-pot patch, the ranger hut and its map sign. Slice 2 adds the ambient life (kettlelife.js, lazy: two basin cats, two rangers, two ravens, small and ground birds, two sound spots); no story, no jobs, no map circle, no catalogue row.
// Behind ?kettle=1 only: no catalog row, no map place, no gate, no save key (the id is reserved already, src/reservedplaces.js). Draws no random number and reads no clock; builds in
// withLocalUuids. The plan's numbers are kettleplan.js (geyserbasinplan.js); the drawn pieces come from the lazy stage (kettlestages.js, kettledraw.js).
// Design: docs/superpowers/specs/2026-12-10-geyser-basin-design.md.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { tintGround } from './dressing.js';
import * as P from './kettleplan.js';
import { ST } from './kettlestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { KETTLE_NAME, KETTLE_BOUNDS, KETTLE_SPAWN } from './kettleplan.js';

const L = P.LOOK;
// The basin's real colours (multipliers on the pale crust): white sinter round the pools, orange and rust mats in patches, green grass rising to the rims.
const SINTER = [1.1, 1.12, 1.18], ORANGE = [1.0, 0.7, 0.42], RUST = [0.8, 0.5, 0.34], GRASS = [0.56, 0.74, 0.44], FOREST = [0.4, 0.5, 0.34];
const SKY_TOP = 0x6fa8d8, SKY_HORIZON = 0xdde8ea; // a clear blue morning over a pale steam-white horizon
const _g = [1, 1, 1];
const mix = (/** @type {number[]} */ c, /** @type {number} */ w) => { for (let i = 0; i < 3; i++) _g[i] += (c[i] - _g[i]) * Math.min(1, Math.max(0, w)); };
/** The crust's tint at (x, z): green toward the edges, orange and rust mats in soft patches, white sinter and an orange ring round each pool. */
function kettleGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  _g[0] = 0.84; _g[1] = 0.76; _g[2] = 0.62; // a warm tan crust, so the white sinter round the pools stands out against it
  const B = P.KETTLE_BOUNDS, edge = Math.max(Math.abs(x) / B.maxX, Math.abs(z) / B.maxZ);
  const orange = Math.max(0, Math.sin(x * 0.11 + Math.sin(z * 0.09) * 2) * Math.cos(z * 0.13 - x * 0.05));
  const rust = Math.max(0, Math.sin(x * 0.07 - z * 0.1 + 1.7) * Math.sin(x * 0.04 + z * 0.06)) ** 2;
  mix(ORANGE, orange * 2.2 - 0.1);
  mix(RUST, rust * 3 - 0.15);
  mix(GRASS, (edge - 0.56) * 3.2 + Math.sin(x * 0.21 + z * 0.17) * 0.3 + Math.sin(x * 0.09 - z * 0.13) * 0.25);
  mix(FOREST, (edge - 1.04) * 4); // the needle floor under the pines
  for (const p of P.POOLS) {
    const r = p.w ? Math.max(p.w, p.d ?? 0) / 2 : p.r, d = Math.hypot(x - p.x, z - p.z) - r;
    mix(ORANGE, 1 - Math.abs(d - 4) / 2.5);
    mix(SINTER, 1 - Math.max(0, d - 1) / 3);
  }
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('kettle-build', () => {
    b.applySky(scene, SKY_TOP, SKY_HORIZON);
    const fog = /** @type {import('three').Fog} */ (scene.fog);
    fog.near = 60;
    fog.far = 210; // a light haze: the pines and the hills behind keep their colour, the farthest ring goes blue
    const crust = b.ground(150, L.crust, { surface: 'sand' }); // a fine grain under the colour, so the crust reads as ground and not paper
    crust.updateMatrix();
    tintGround(crust, kettleGroundTint);
    scene.add(crust);
    ST.b?.draw?.(scene);
    const area = {
      name: P.KETTLE_NAME,
      bounds: { ...P.KETTLE_BOUNDS },
      spawn: { ...P.KETTLE_SPAWN },
      colliders: [...P.kettleColliders(), ...(ST.b?.colliders?.() ?? [])], // the plan's hut, vents, pots, geyser cone, rail posts, ledges and shrubs
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.KETTLE_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): nothing alive yet; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: L.crust,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
