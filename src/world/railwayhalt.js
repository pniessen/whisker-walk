// =============================================================================
// RAILWAY HALT (in the game: Hazel Halt), slice 1: the place. A little country station on a bright afternoon, 80 x 48 m: one straight track with a buffer at each end and a train standing at the Halt, one platform
// with its shelter, the stationmaster's office, a red-brick signal box with a veranda she can climb to, the timetable board, a gravel lane over the level crossing, the Far End platform and a shallow pond, and a sheep
// meadow behind the south fence with an oak and a bench. Slice 2 adds ambient life (railwayhaltlife.js, lazy); walkable and quiet: no story, no jobs, no map circle, no catalogue row (the timetable and the life are slice 2).
// Behind ?railwayhalt=1 only: no catalog row, no map place, no gate, no save key (the id is reserved already, src/reservedplaces.js). Draws no random number and reads no clock; builds in withLocalUuids.
// The plan's numbers are railwayhaltplan.js; the ground is railwayhaltground.js; the drawn pieces come from the lazy stage (railwayhaltstages.js). Design: docs/superpowers/specs/2026-12-10-railway-halt-design.md.
// =============================================================================

import * as b from './builder.js';
import { createWater, PARK_POND_LOOK } from '../render/water.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround } from './dressing.js';
import { hash01 } from './hashmath.js';
import * as P from './railwayhaltplan.js';
import { RAILWAYHALT_WATERS, createRailwayhaltGround } from './railwayhaltground.js';
import { ST } from './railwayhaltstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { RAILWAYHALT_NAME, RAILWAYHALT_BOUNDS, RAILWAYHALT_SPAWN } from './railwayhaltplan.js';

const L = P.LOOK;
const HORIZON = Object.freeze({ kind: 'hills', inner: 80, outer: 135, height: 2.4, wavelength: 52, color: 0xa9c29a, salt: 17, nearColor: L.grass });
const _g = [1, 1, 1];
/** The grass's tint at (x, z): a soft mottle. */
function groundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.19 + Math.sin(z * 0.15) * 2) * Math.cos(z * 0.17 - x * 0.08) + 0.04 * (hash01(Math.floor(x / 3), Math.floor(z / 3), 5) - 0.5);
  _g[0] = m; _g[1] = m; _g[2] = m;
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('railwayhalt-build', () => {
    b.applySky(scene, L.top, L.horizon);
    const lawn = b.ground(160, L.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, groundTint);
    scene.add(lawn);
    scene.add(b.horizonBand(HORIZON));
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: L.path }, 'railwayhalt', { edge: P.RAILWAYHALT_BOUNDS.maxZ, extend: 4 });
    const pond = createWater(RAILWAYHALT_WATERS[0], { quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, waters: RAILWAYHALT_WATERS, ...PARK_POND_LOOK, color: L.water, y: 0.04 });
    scene.add(pond.mesh);
    ST.b?.draw?.(scene, water.quality);
    const area = {
      name: P.RAILWAYHALT_NAME,
      bounds: { ...P.RAILWAYHALT_BOUNDS },
      spawn: { ...P.RAILWAYHALT_SPAWN },
      spawnFace: -2.0, // she arrives looking east down the platform, a little toward the line, the train beside her (facing -z put the camera inside the standing train)
      ground: createRailwayhaltGround(), // the two platforms and the signal box veranda, raised and walkable by their ramps (no ceiling)
      colliders: P.railwayhaltColliders(), // the fence posts, trees, oak, office, signal box, shelter posts, buffers and the standing train
      waters: RAILWAYHALT_WATERS, // the pond, wade-only
      waterFx: [pond],
      perches: [],
      pois: P.RAILWAYHALT_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): nothing alive yet, so no spotting or pouncing; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: L.grass,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      strayCap: 0, // the lively plan sets its own
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/railwayhalt.js), added by the stage that draws it
  });
}
