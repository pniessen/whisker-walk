// =============================================================================
// CANAL LOCK (slice 1: the place). Behind ?canallock=1 only: no catalog row, no map place, no gate, no walk count. The landing (this file) holds the sky and the mist, the meadow, the flat paths and the two pounds of water; the terrace, the stone lock,
// the boats, the cottage, the willows, reeds, hedge and the far fields are the lazy stage (canallockstageb.js). Slice 2 adds ambient life only (in the lazy stage); no story, no jobs. Draws no random number and reads no clock; builds in withLocalUuids.
// The plan's numbers are canallockplan.js (the heights, the ground and the water the walk reads are canallockground.js).
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { createWater } from '../render/water.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin } from './dressing.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { ST } from './canallockstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { CANALLOCK_NAME, CANALLOCK_BOUNDS, CANALLOCK_SPAWN } from './canallockplan.js';

const GRASS = 0x78985f; // a soft grey-green meadow under the mist (the terrace's top is painted the same hex: canallockbuild.js)
const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const WATER_Y = 0.04; // the water plane's lift over its pound's ground
const DAMP = lin(0x5f8658).map((v, i) => v / lin(GRASS)[i]); // the greener grass by the water
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a soft mottle, greener along the banks. */
export function canalLockGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.92 + 0.07 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.19 - x * 0.1) + 0.03 * Math.sin(x * 0.7 + z * 0.6) + 0.08 * Math.sin(x * 0.06 + 1) * Math.sin(z * 0.08 + 2), dry = Math.sin(x * 0.085 - z * 0.12 + 0.5) * Math.sin(z * 0.05 + x * 0.03), wear = 1 - smoothstep(0.2, 2.4, P.pathGap(x, z)); // dry and lush turf in broad drifts, the grass worn browner beside a path
  const bank = 1 - smoothstep(0, 5, Math.abs(z + 3) - 5);
  const c = bank > 0 ? lerp3([m, m, m], [m * DAMP[0], m * DAMP[1], m * DAMP[2]], bank * 0.6) : [m, m, m];
  _g[0] = c[0] * (1 + 0.15 * dry + 0.14 * wear); _g[1] = c[1] * (1 - 0.02 * dry - 0.04 * wear); _g[2] = c[2] * (1 - 0.2 * dry - 0.22 * wear);
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene, { water = /** @type {{ quality?: string, reducedMotion?: boolean }} */ ({}) } = {}) {
  return withLocalUuids('canallock-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 22; scene.fog.far = 85; } // always a little misty: the fog line caps at 85 m
    const lawn = b.ground(200, GRASS, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, canalLockGroundTint);
    scene.add(lawn);
    // the flat paths (the meadow path, the lower towpath, the footbridge's way); the paths on the raised ground are painted with the terrace (canallockbuild.js)
    const lowTow = [P.TOWPATH.minX, P.TOWPATH.z, G.STAIR_RUN.x0, P.TOWPATH.z];
    addTrails(scene, [{ w: P.PATHS[0].w, segs: [...P.PATHS[0].segs] }, { w: P.PATHS[1].w, segs: [lowTow] }, { w: P.PATHS[3].w, segs: [...P.PATHS[3].segs] }], { surface: 'sand', color: P.LOOK.earth }, 'canallock', { edge: 1000, extend: 0, decks: [...G.LOWER_WATER.decks], waters: [...G.CANALLOCK_WATERS] });
    const waterFx = G.CANALLOCK_WATERS.map((w) => {
      const fx = createWater(w, { y: (w.id === 'canallock-upper' ? P.POUNDS.upper.waterY : P.POUNDS.lower.waterY) + WATER_Y, color: P.LOOK.water, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, waters: [...G.CANALLOCK_WATERS] });
      scene.add(fx.mesh);
      return fx;
    });
    ST.b?.draw?.(scene, water.quality);
    return {
      name: P.CANALLOCK_NAME,
      bounds: { ...P.CANALLOCK_BOUNDS },
      spawn: { ...P.CANALLOCK_SPAWN },
      colliders: G.canalLockSolids(),
      ground: G.CANALLOCK_GROUND, // the lawn and the stone steps, the upper bank and its north ramp, and the lock's block: raised, and walked by the ground's own edge rule
      waters: [...G.CANALLOCK_WATERS], // both pounds are swimmable, a bank every few metres; the footbridge is a deck over the lower one
      waterFx,
      perches: [],
      pois: P.CANALLOCK_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: GRASS,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
  });
}
