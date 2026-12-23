// =============================================================================
// CHIMNEY VALLEY (Cappadocia Valley), slice 1: the place. A pale, soft-rock valley, 96 x 84 m: twelve cone chimneys with round doors cut in, a wall of pigeon-house holes down the west side, round
// houses, a bakery, a pottery yard, a village well, apricot and poplar strips and, in the north-east, a launch field with six basket rings; a winding lane links them. Walkable and quiet: nothing alive,
// no story, no jobs, no map circle, no catalogue row. This landing holds the sky, the light, the ground and the lane; the drawn pieces are the lazy stage (chimneyvalestageb.js).
// Behind ?chimneyvale=1 only: no catalog row, no map place, no gate, no save key (the id is reserved already, src/reservedplaces.js). Always the soft first-light sun (the walk's "evening" switch: no
// weather). Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are cappadociavalleyplan.js (via chimneyvaleplan.js).
// Design: docs/superpowers/specs/2026-12-10-cappadocia-valley-design.md.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3 } from './dressing.js';
import * as P from './chimneyvaleplan.js';
import { ST } from './chimneyvalestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { CHIMNEYVALE_NAME, CHIMNEYVALE_BOUNDS, CHIMNEYVALE_SPAWN } from './chimneyvaleplan.js';

const L = P.LOOK;
const SKY = Object.freeze({ top: L.top, horizon: L.horizon });
const GROUND = 0xc8c08c; // pale dry soft-rock ground (the plan's green strips are tinted back toward LOOK.grass)
const GREEN = [0.72, 1.12, 0.6]; // what the ground colour is multiplied by to read as the orchard grass
const HORIZON = Object.freeze({ kind: 'hills', inner: 70, outer: 130, height: 8, wavelength: 46, color: L.rock, salt: 17, nearColor: GROUND });
const _g = [1, 1, 1];

/** The ground's tint at (x, z): pale soft-rock ground in the open, the green kept under the orchard strips, the yard's earth and the field. */
function valleyGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.19 + Math.sin(z * 0.15) * 2) * Math.cos(z * 0.17 - x * 0.1);
  const o = P.ZONES.find((k) => k.id === 'orchard');
  const green = o ? 1 - smoothstep(6, 16, Math.hypot(x - o.x, (z - o.z) * 0.8)) : 0;
  const c = lerp3([m, m, m], [GREEN[0] * m, GREEN[1] * m, GREEN[2] * m], Math.min(1, green));
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('chimneyvale-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const fog = /** @type {import('three').Fog} */ (scene.fog);
    fog.near = P.DAWN.fogNear;
    fog.far = P.DAWN.fogFar; // the pale morning mist
    const lawn = b.ground(160, GROUND, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, valleyGroundTint);
    scene.add(lawn);
    scene.add(b.horizonBand(HORIZON));
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.PATH_COLOUR }, 'chimneyvale', { edge: P.CHIMNEYVALE_BOUNDS.maxZ, extend: 6 });
    ST.b?.draw?.(scene);
    const area = {
      name: P.CHIMNEYVALE_NAME,
      bounds: { ...P.CHIMNEYVALE_BOUNDS },
      spawn: { ...P.CHIMNEYVALE_SPAWN },
      ground: P.createChimneyvaleGround(), // the launch field's low flat and its three ramps (the rest of the valley is level)
      colliders: P.cappadociaValleyColliders(),
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.CHIMNEYVALE_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): nothing alive yet, so no spotting or pouncing; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: GROUND,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...P.DAWN, groundDim: 0.95, lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }) },
      evening: true, // the walk's one switch for "no weather": the soft first-light sun is the place's own light
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier, people: ctx?.people, lodNear: ctx?.lodNear, ground: ctx?.ground }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively layer adds finds, perches, animals and playthings (lively/plans/chimneyvale.js)
  });
}
