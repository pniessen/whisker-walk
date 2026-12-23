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
const SKY = Object.freeze({ top: 0x6fa8de, horizon: 0xdfe6d2 }); // a clear blue overhead, a soft pale haze at the rim: morning (a cream rim washed the whole meadow out)
// A dry, bright, early day: the walk's dusk machinery with warm daylight numbers (the way Silverleaf holds its day), so no weather rolls and the sun stays low and golden.
// The sun is the strong light and the sky fill the weak one, so the oak, the hedge and the haycocks have a lit side and a shade side; the haze starts far off.
const MORNING = Object.freeze({
  sunColor: 0xffd696, sunIntensity: 1.12, hemiSky: 0xb8d2ec, hemiIntensity: 0.48, groundDim: 0.7, envScale: 0.5, fogNear: 85, fogFar: 270, collarIntensity: 0,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1.03, 1, 0.96]) }),
});
const HORIZON = Object.freeze({ kind: 'hills', inner: 50, outer: 110, height: 9, wavelength: 34, color: 0x6f9258, salt: 61, nearColor: GRASS });

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('scentmeadow-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(120, GRASS, { surface: 'grass' });
    lawn.name = 'scentmeadow:ground';
    scene.add(lawn);
    scene.add(b.horizonBand(HORIZON));
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'scentmeadow', { edge: P.SCENTMEADOW_BOUNDS.maxZ, extend: 2 });
    ST.b?.draw?.(scene, water.quality ?? 'high', water.reducedMotion ?? false);
    const area = {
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
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/scentmeadow.js), added by the stage that draws it
  });
}
