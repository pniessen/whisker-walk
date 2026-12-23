// =============================================================================
// MARRAKECH SOUK (slice 1: the place). Behind ?souk=1 only: no catalog row, no map place, no gate, no walk count, no save key. The landing (this file) holds the sky, the paving, the paths and the walk's own raised ground
// (the roof stair, the roof terrace and the plank); the walls, the lane's floor and slats, the shops, the courtyard, the fountain and the roof's dressing are the lazy stage (soukstageb.js). Slice 2 adds the life (souklife.js, lazy, with the stage); no story, no jobs.
// Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are marrakechsoukplan.js (through soukplan.js).
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import * as P from './soukplan.js';
import { ST } from './soukstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { SOUK_NAME, SOUK_BOUNDS, SOUK_SPAWN } from './soukplan.js';

const PAVING = 0xcdb088; // dusty paving, warm
const PATH = 0xe2c9a0; // the worn lane and walks

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: unknown } }} */ ({})) {
  return withLocalUuids('souk-build', () => {
    b.applySky(scene, 0x6fb3e0, 0xf1e6cf); // always a bright day
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 60; scene.fog.far = 200; } // a clear day: the far roofs are hazed, not washed out
    scene.add(b.ground(120, PAVING, { surface: 'sand' }));
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: PATH }, 'souk', { edge: P.SOUK_BOUNDS.maxZ, extend: 0 });
    ST.b?.draw?.(scene, water);
    const area = {
      name: P.SOUK_NAME,
      bounds: { ...P.SOUK_BOUNDS },
      spawn: { ...P.SOUK_SPAWN },
      colliders: P.marrakechSoukColliders(),
      ground: P.MARRAKECHSOUK_GROUND, // the roof stair, the roof terrace and the plank, raised and walkable (no ceiling)
      waters: [], // no swimming: the fountain's basin is a closed ring collider
      waterFx: [],
      perches: [],
      pois: P.SOUK_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: PAVING,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, tier: /** @type {import('./soukrock.js').Tier} */ (ctx?.tier), reducedMotion: !!ctx?.reducedMotion, audio: /** @type {Record<string, ((...a: number[]) => void) | undefined> | null | undefined} */ (ctx?.audio) }) ?? { update() {}, dispose() {} },
    };
    return ST.lively?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/souk.js), added by its lazy stage (soukstagelively.js)
  });
}
