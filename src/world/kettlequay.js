// =============================================================================
// KETTLE QUAY (Istanbul Cats, slice 1: the place). A made-up harbour city at dusk, 96 x 84 m: a wide strait behind a railing, the ferry quay with its tied-up ferry, the covered spice lane,
// the washing steps up to three rooftop terraces, and the tea garden (docs/superpowers/specs/2026-12-10-istanbul-cats-design.md, section 4). Walkable and quiet: slice 2 adds only animals and boats (kettlequaylife.js, lazy; no person is drawn: spec section 12, D1), no story, no jobs, no
// map circle, no catalogue row. This landing holds the sky, the light, the ground, the strait and the skyline; the drawn pieces are the lazy stage (kettlequaystageb.js).
// Behind ?kettlequay=1 only: no catalog row, no map place, no gate, no save key (the id is reserved already, src/reservedplaces.js). Always dusk (the walk's "evening" switch: no weather). Draws
// no random number and reads no clock; builds in withLocalUuids. The plan's numbers are istanbulcatsplan.js (via kettlequayplan.js).
// =============================================================================

import * as b from './builder.js';
import { createWater, PARK_POND_LOOK } from '../render/water.js';
import { withLocalUuids } from './localuuids.js';
import { tintGround } from './dressing.js';
import { hash01 } from './hashmath.js';
import * as R from './istanbulcatsplan.js';
import * as P from './kettlequayplan.js';
import { ST } from './kettlequaystages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { KETTLEQUAY_NAME, KETTLEQUAY_BOUNDS, KETTLEQUAY_SPAWN } from './kettlequayplan.js';

const L = P.LOOK;
const SKY = Object.freeze({ top: L.top, horizon: L.horizon });
const DUSK = Object.freeze({
  sunColor: 0xffb877, sunIntensity: 0.8, hemiSky: 0xd9c3d8, hemiIntensity: 0.62, groundDim: 0.95, envScale: 0.5, fogNear: 40, fogFar: 150,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
/** The strait: a rect of water the whole south edge and far past it (the plan's strait is the 6 m the quay leaves; the sea runs on to the far shore). Drawn only, never in `waters`: the railing keeps her out. */
const STRAIT_FX = Object.freeze({ id: 'strait', kind: /** @type {const} */ ('rect'), minX: -150, maxX: 150, minZ: R.STRAIT.minZ, maxZ: 120, decks: Object.freeze([]) });
const _g = [1, 1, 1];
/** The paving's tint at (x, z): a soft mottle of warm stone. */
function groundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.19 - x * 0.1) + 0.04 * (hash01(Math.floor(x / 3), Math.floor(z / 3), 3) - 0.5);
  _g[0] = m; _g[1] = m; _g[2] = m * 0.98;
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('kettlequay-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(200, L.ground, { surface: 'flagstone' });
    lawn.updateMatrix();
    tintGround(lawn, groundTint);
    scene.add(lawn);
    const strait = createWater(STRAIT_FX, { quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, waters: [STRAIT_FX], ...PARK_POND_LOOK, color: L.water, y: 0.04, foam: 0.3, foamStrength: 0.2 }); // (the quay's edge: a hint of pale at the kerb, not a white bar)
    scene.add(strait.mesh);
    const band = b.horizonBand({ kind: 'skyline', inner: 62, outer: 125, height: 12, wavelength: 46, blocks: 40, color: 0x7a6f8a, salt: 29, windowGap: 2, avoid: [STRAIT_FX] });
    band.userData.noCast = true;
    band.traverse((m) => { /** @type {import('three').Mesh} */ (m).castShadow = false; });
    scene.add(band);
    ST.b?.draw?.(scene, water);
    const area = {
      name: P.KETTLEQUAY_NAME,
      bounds: { ...P.KETTLEQUAY_BOUNDS },
      spawn: { ...P.KETTLEQUAY_SPAWN },
      ground: P.createKettlequayGround(), // the quay, the ferry's deck, the steps, the three terraces, the garden and their ramps; every rim of 0.3 m or more is a wall
      colliders: R.istanbulCatsColliders(),
      waters: [],
      waterFx: [strait],
      perches: [],
      pois: P.KETTLEQUAY_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: L.ground,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...DUSK },
      evening: true, // the walk's one switch for "no weather": the dusk is the place's own light
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier, people: ctx?.people, lodNear: ctx?.lodNear }) ?? { update() {}, dispose() {} },
    };
    return ST.lively?.lively?.(scene, area) ?? area; // its own lazy stage (kettlequaystagelively.js)
  });
}
