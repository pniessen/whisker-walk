// =============================================================================
// FLOATING MARKET (slice 1: the place). A wide slow brown-green canal on a bright morning that never ends: a plank walkway on the near bank, a bridge arching over the middle, boats moored close
// together, stilt houses on the far bank. The landing (this file) holds the sky, the lawn and the canal; the walkways, rails, boats, bridge, houses and trees are the lazy stage (floatingmarketstageb.js).
// Behind ?floatingmarket=1 only: no catalog row, no map place, no gate, no walk count, no save key. Slice 2 adds ambient life only (floatingmarketlife.js, lazy, in the stage); no story, no jobs (later slices). The cat never enters the water: the rails
// are colliders for every cat (Sea Legs included) and the boats are drawn pads, not ground. Draws no random number and reads no clock; builds in withLocalUuids. The numbers are floatingmarketplan.js.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './floatingmarketplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { ST } from './floatingmarketstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { FLOATINGMARKET_NAME, FLOATINGMARKET_BOUNDS, FLOATINGMARKET_SPAWN } from './floatingmarketplan.js';

const GRASS = 0x6aa850;
const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const REACH = 70; // the canal runs on past the bounds, out into the haze

/** The canal: one flat sheet of brown-green water with a few pale ripple lines, and a dark bank beam along each edge so the water reads as lower than the land. */
function drawCanal(/** @type {THREE.Scene} */ scene) {
  const M = K.hollowMaterials();
  const kit = K.createKit('floatingmarket-canal');
  const C = P.CANAL, w = C.maxZ - C.minZ;
  kit.put('water', M.paint, K.paint(K.place(new THREE.PlaneGeometry(REACH * 2, w), 0, 0.045, (C.minZ + C.maxZ) / 2, { pitch: -Math.PI / 2 }), P.LOOK.water), { noCast: true });
  for (let i = 0; i < 26; i++) { // slow ripple lines along the canal
    const len = 2.5 + hash01(i, 1, 71) * 5, x = (hash01(i, 2, 71) - 0.5) * REACH * 2, z = C.minZ + 0.6 + hash01(i, 3, 71) * (w - 1.2);
    kit.put('ripples', M.paint, K.paint(K.place(new THREE.PlaneGeometry(len, 0.07), x, 0.05, z, { pitch: -Math.PI / 2 }), P.LOOK.ripple, hash01(i, 4, 71) - 0.5), { noCast: true });
  }
  for (const z of [C.minZ - 0.1, C.maxZ + 0.1]) kit.put('bank', M.paint, K.paint(K.place(new THREE.BoxGeometry(REACH * 2, 0.16, 0.3), 0, 0.06, z), 0x5a4630, 0));
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('floatingmarket-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    scene.add(b.ground(120, GRASS, { surface: 'grass' }));
    drawCanal(scene);
    ST.b?.draw?.(scene);
    const area = {
      name: P.FLOATINGMARKET_NAME,
      bounds: { ...P.FLOATINGMARKET_BOUNDS },
      spawn: { ...P.FLOATINGMARKET_SPAWN },
      colliders: P.floatingMarketColliders(),
      ground: P.FLOATINGMARKET_GROUND, // the bridge's two ramps, raised and walkable (no ceiling)
      waters: [], // the canal is never entered (rails close both banks); declared nowhere so no cat is "in water" on the bridge
      waterFx: [],
      perches: [],
      pois: P.FLOATINGMARKET_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: GRASS,
      skyDusk: { ...SKY },
      strayCap: 0, // the lively plan gives strays small homes on dry land
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/floatingmarket.js), added by the stage that draws it
  });
}
