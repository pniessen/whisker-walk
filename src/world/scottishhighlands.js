// =============================================================================
// SCOTTISH HIGHLANDS (slice 1: the place). Behind ?scottishhighlands=1 only: no catalog row, no map place, no gate, no walk count. A still loch in a narrow glen between two heather
// slopes. This file is the landing: the sky, the ground, the trails, the three waters and the solid things; the bothy, the stones, the footbridge, the wall, the ridge and the trees are
// the lazy stage (scottishhighlandsstageb.js). Every number is scottishhighlandsplan.js's. Draws no random number and reads no clock; builds in withLocalUuids.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep } from './dressing.js';
import { createWater } from '../render/water.js';
import * as P from './scottishhighlandsplan.js';
import { ST } from './scottishhighlandsstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { SCOTTISHHIGHLANDS_NAME, SCOTTISHHIGHLANDS_BOUNDS, SCOTTISHHIGHLANDS_SPAWN } from './scottishhighlandsplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a soft mottle of grass and moss on the glen floor, heather-violet up the two slopes, a pale rim of stones round the loch's edge. */
export function scottishhighlandsGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.27 + Math.sin(z * 0.21) * 2) * Math.cos(z * 0.24 - x * 0.1) + 0.04 * Math.sin(x * 0.8 + z * 0.6);
  const slope = smoothstep(14, 31, Math.abs(x - 2)) * 0.85; // up both sides of the glen
  const rim = 1 - smoothstep(0, 1.6, Math.min(...P.WATERS.map((w) => Math.hypot(Math.max(w.minX - x, 0, x - w.maxX), Math.max(w.minZ - z, 0, z - w.maxZ)))));
  _g[0] = m * (1 + slope * 0.02 + rim * 0.04); _g[1] = m * (1 - slope * 0.16 + rim * 0.02); _g[2] = m * (1 + slope * 0.12 + rim * 0.0);
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('scottishhighlands-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(120, P.LOOK.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, scottishhighlandsGroundTint);
    scene.add(lawn);
    const waters = P.scottishhighlandsWaters();
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'scottishhighlands',
      { edge: P.SCOTTISHHIGHLANDS_BOUNDS.maxZ, extend: 14, decks: waters.flatMap((w) => w.decks), waters });
    const opts = { quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, waters, y: 0.03, color: P.LOOK.water, foamStrength: 0.06 };
    const waterFx = waters.map((w) => createWater(w, opts));
    for (const f of waterFx) scene.add(f.mesh);
    ST.b?.draw?.(scene);
    const area = {
      name: P.SCOTTISHHIGHLANDS_NAME,
      bounds: { ...P.SCOTTISHHIGHLANDS_BOUNDS },
      spawn: { ...P.SCOTTISHHIGHLANDS_SPAWN },
      colliders: P.scottishhighlandsColliders(),
      waters,
      waterFx,
      perches: [],
      pois: P.SCOTTISHHIGHLANDS_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      life: (/** @type {{ reducedMotion?: boolean, audio?: Record<string, ((arg?: number | string) => void) | undefined> | null, tier?: { bare?: boolean } | null } | undefined} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
