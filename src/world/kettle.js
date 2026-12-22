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
const BASE = [0.97, 0.91, 0.8], GOLD = [0.95, 0.8, 0.55], RUST = [0.86, 0.58, 0.4];
const _g = [1, 1, 1];
/** The crust's tint at (x, z): soft patches of gold and rust over the pale ground, paler round the pools. */
function kettleGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const gold = Math.max(0, Math.sin(x * 0.11 + Math.sin(z * 0.09) * 2) * Math.cos(z * 0.13 - x * 0.05));
  const rust = Math.max(0, Math.sin(x * 0.07 - z * 0.1 + 1.7) * Math.sin(x * 0.04 + z * 0.06)) ** 2;
  const wg = Math.min(1, gold * 1.6), wr = Math.min(1, rust * 2.2);
  for (let i = 0; i < 3; i++) _g[i] = BASE[i] + (GOLD[i] - BASE[i]) * wg * 0.9 + (RUST[i] - BASE[i]) * wr * 0.7;
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('kettle-build', () => {
    b.applySky(scene, L.top, L.horizon);
    const fog = /** @type {import('three').Fog} */ (scene.fog);
    fog.near = 45;
    fog.far = 115; // the soft steam haze: the far edge fades into the sky
    const crust = b.ground(150, L.crust);
    crust.updateMatrix();
    tintGround(crust, kettleGroundTint);
    scene.add(crust);
    ST.b?.draw?.(scene);
    return {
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
  });
}
