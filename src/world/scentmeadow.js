// =============================================================================
// SCENT MEADOW (slice 1: the place). Behind ?scentmeadow=1 only: no catalog row, no map place, no gate, no walk count. A wide summer hay meadow in warm morning light: long grass that moves,
// drifts of daisies, poppies and cornflowers, a mown path that is easy to follow, the great oak, the hawthorn hedge and the haycocks. This landing holds the sky, the warm light, the ground
// mesh, the mown path and the horizon; everything drawn on it is the lazy stage (scentmeadowstageb.js). Draws no random number and reads no clock; builds in withLocalUuids.
// The plan's numbers are scentmeadowplan.js. No trails, animals or sounds yet (slice 2 on): nothing here is pressed yet, so no button says anything.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import * as P from './scentmeadowplan.js';
import { ST } from './scentmeadowstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { SCENTMEADOW_NAME, SCENTMEADOW_BOUNDS, SCENTMEADOW_SPAWN } from './scentmeadowplan.js';

const GRASS = P.LOOK.grass;
const SKY = Object.freeze({ top: 0x8fc0e6, horizon: 0xf4e6c8 }); // a clear blue overhead, a warm cream haze at the rim: morning
// A dry, bright, early day: the walk's dusk machinery with warm daylight numbers (the way Silverleaf holds its day), so no weather rolls and the sun stays low and golden.
const MORNING = Object.freeze({
  sunColor: 0xffdca4, sunIntensity: 0.92, hemiSky: 0xcfe2f4, hemiIntensity: 0.6, groundDim: 0.9, envScale: 0.6, fogNear: 60, fogFar: 240, collarIntensity: 0,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1.03, 1, 0.96]) }),
});
const HORIZON = Object.freeze({ kind: 'hills', inner: 50, outer: 110, height: 5, wavelength: 40, color: 0x9bb27a, salt: 61, nearColor: GRASS });

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('scentmeadow-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(120, GRASS, { surface: 'grass' });
    lawn.name = 'scentmeadow:ground';
    scene.add(lawn);
    scene.add(b.horizonBand(HORIZON));
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'scentmeadow', { edge: P.SCENTMEADOW_BOUNDS.maxZ, extend: 2 });
    ST.b?.draw?.(scene, water.quality ?? 'high', water.reducedMotion ?? false);
    return {
      name: P.SCENTMEADOW_NAME,
      bounds: { ...P.SCENTMEADOW_BOUNDS },
      spawn: { ...P.SCENTMEADOW_SPAWN },
      colliders: P.scentmeadowcolliders().map((c) => ({ ...c })),
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.SCENTMEADOW_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): nothing alive yet (no critter), widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: GRASS,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...MORNING },
      evening: true, // the walk's one switch for "no weather": the meadow's own light, a dry summer morning
      strayCap: 0,
      life: (/** @type {Record<string, unknown> | undefined} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier, audio: /** @type {never} */ (ctx?.audio) }) ?? { update() {}, dispose() {} },
    };
  });
}
