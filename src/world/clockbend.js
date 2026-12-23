// =============================================================================
// CLOCKBEND (slice 1: the place). A grey, drizzled river town, 88 x 76 m: a south bank with the embankment, the landing and a parked red bus, a wide railed river you look across (never
// entered), two iron footbridges, a swan pond and a raven keep on the north bank, and a clock tower in Clock Court. Every coordinate is clockbendplan.js; the landing (this file) holds the
// sky, the ground, the paths, the water and the colliders, and the drawn pieces are the lazy stage (clockbendstageb.js). Slice 2 adds ambient animals (clockbendlife.js, lazy); the bus, the tide and
// the story are later slices. Behind ?clockbend=1 only: no catalog row, no map place, no gate, no walk count beyond the reserved id. Draws no random number and reads no clock; builds in withLocalUuids.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { solidWalls } from './solidwalls.js';
import { PLAN as LIVELY } from './lively/plans/clockbend.js';
import { createWater } from '../render/water.js';
import { litMaterial } from '../render/materials.js';
import * as P from './clockbendplan.js';
import { ST } from './clockbendstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { CLOCKBEND_NAME, CLOCKBEND_BOUNDS, CLOCKBEND_SPAWN } from './clockbendplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const DUSK = Object.freeze({ top: 0x2b3a52, horizon: 0x7d7a80 });

export function build(/** @type {import('three').Scene} */ scene, { water = /** @type {{ quality?: string, reducedMotion?: boolean }} */ ({}) } = {}) {
  return withLocalUuids('clockbend-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    scene.add(b.ground(120, P.LOOK.lawn, { surface: 'grass' }));
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'flagstone', color: P.LOOK.path }, 'clockbend', { edge: P.CLOCKBEND_BOUNDS.maxZ, extend: 2, decks: Object.values(P.DECKS), waters: P.WATERS });
    const opts = { quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, waters: P.WATERS, color: P.LOOK.water, y: 0.03, foamStrength: 0.2 };
    const [river, pond] = P.WATERS.map((w) => createWater(w, opts));
    scene.add(river.mesh, pond.mesh);
    const far = litMaterial(P.LOOK.water); // the river runs on to the edge of the fog, past both ends of the place
    for (const s of [-1, 1]) {
      const reach = new THREE.Mesh(new THREE.PlaneGeometry(20, 18), far);
      reach.rotation.x = -Math.PI / 2;
      reach.position.set(s * 54, 0.03, -1);
      reach.receiveShadow = false;
      scene.add(reach);
    }
    scene.add(b.horizonBand({ kind: 'skyline', inner: 50, outer: 112, height: 11, wavelength: 46, blocks: 52, color: 0x8d969b, salt: 29 }));
    ST.b?.draw?.(scene, water.quality, water.reducedMotion);
    const area = {
      name: P.CLOCKBEND_NAME,
      bounds: { ...P.CLOCKBEND_BOUNDS },
      spawn: { ...P.CLOCKBEND_SPAWN },
      colliders: solidWalls(P.clockbendColliders(), P.clockbendSolids()),
      waters: P.WATERS,
      waterFx: [river, pond],
      perches: [],
      pois: P.CLOCKBEND_POIS.map((p) => ({ ...p })),
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.lawn,
      skyDusk: { ...DUSK },
    };
    return ST.b?.lively?.(scene, area, LIVELY) ?? area; // the lively plan (lively/plans/clockbend.js), added by the stage that draws it
  });
}
