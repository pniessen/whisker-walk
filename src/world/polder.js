// =============================================================================
// TULIP POLDER (slice 1: the layout). A flat green polder under a big spring sky: on the west a long straight dyke (top path 3.5 m up, two ramps) holds back a river seen only from its top;
// a windmill by the dyke; four striped tulip fields cut by ditches with plank bridges; a straight canal crossed by a white lifting bridge; a bulb barn with a quay and the stork's pole;
// the lambs' meadow (empty for now); poplar rows on the north and east, pollard willows on the south. Walkable and quiet: nothing alive, no story, no jobs, no map circle, no catalogue row
// (the mill's inside, the rides and the animals are slice 2, the story is slice 3). This landing holds the sky, the ground, the canal and the river; the rest is the lazy stage (polderstageb.js).
// Behind ?polder=1 only: no catalog row, no map place, no gate, no save key (the id is reserved already, src/reservedplaces.js). Draws no random number and reads no clock; builds in
// withLocalUuids. The plan's numbers are tulippolderplan.js (via polderplan.js); the drawn pieces come from the lazy stage (polderstages.js).
// Design: docs/superpowers/specs/2026-12-10-tulip-polder-design.md.
// =============================================================================

import * as b from './builder.js';
import { createWater, PARK_POND_LOOK } from '../render/water.js';
import { withLocalUuids } from './localuuids.js';
import { tintGround } from './dressing.js';
import { hash01 } from './hashmath.js';
import * as P from './polderplan.js';
import { ST } from './polderstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { POLDER_NAME, POLDER_BOUNDS, POLDER_SPAWN } from './polderplan.js';

const L = P.LOOK;
const HORIZON = Object.freeze({ kind: 'hills', inner: 80, outer: 135, height: 2.6, wavelength: 48, color: 0xa9c29a, salt: 41, nearColor: L.grass });
const _g = [1, 1, 1];
/** The grass's tint at (x, z): a soft mottle, a little lighter on the dyke's foot. */
function polderGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.08 * Math.sin(x * 0.17 + Math.sin(z * 0.13) * 2) * Math.cos(z * 0.15 - x * 0.09) + 0.04 * (hash01(Math.floor(x / 4), Math.floor(z / 4), 3) - 0.5), w = Math.sin(x * 0.07 - z * 0.11 + Math.sin(x * 0.05) * 2); // m: light and dark; w: yellower or bluer
  _g[0] = m * (1 + 0.06 * w); _g[1] = m; _g[2] = m * (1 - 0.05 * w);
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('polder-build', () => {
    b.applySky(scene, L.top, L.horizon);
    const fog = /** @type {import('three').Fog} */ (scene.fog);
    fog.near = 38;
    fog.far = 95; // a soft spring haze: the last of the horizon blends into the sky (the design's 85 m cap on the bare rung)
    const lawn = b.ground(160, L.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, polderGroundTint);
    scene.add(lawn);
    scene.add(b.horizonBand(HORIZON));
    const opts = { quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, waters: P.WATERS };
    const look = { ...PARK_POND_LOOK, color: L.water }; // the calm green-blue pond look: a hard glint on the river's big sheet read as white tiles from the dyke top
    const canal = createWater(P.CANAL, { ...opts, ...look, y: 0.03 });
    const river = createWater(P.RIVER, { ...opts, ...look, y: 1, foamStrength: 0.15 }); // seen from the dyke top only
    scene.add(canal.mesh, river.mesh);
    ST.b?.draw?.(scene, opts.quality);
    const area = {
      name: P.POLDER_NAME,
      bounds: { ...P.POLDER_BOUNDS },
      spawn: { ...P.POLDER_SPAWN },
      ground: P.createPolderGround(), // the polder floor, the dyke's top path and its two ramps; the dyke's slope is a rim of 4 m
      colliders: P.polderColliders(), // the plan's trees, mill, barn, stork pole and winch post, and the bulb crates at the north jetty
      waters: P.WATERS,
      waterFx: [canal, river],
      perches: [],
      pois: P.POLDER_POIS.map((p) => ({ ...p })),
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
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.lively?.lively?.(scene, area) ?? area;
  });
}
