// =============================================================================
// HIMALAYAN TRAIL. Behind ?himalayantrail=1 only: no catalog row, no map place, no gate, no walk count. Draws no random number and reads no clock; builds in
// withLocalUuids. The plan's numbers are himalayantrailplan.js; the drawn pieces come from the lazy stage (himalayantrailstages.js).
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './himalayantrailplan.js';
import * as F from './himalayantrailfinds.js'; // the things to do (plain data)
import { ST } from './himalayantrailstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { HIMALAYANTRAIL_NAME, HIMALAYANTRAIL_BOUNDS, HIMALAYANTRAIL_SPAWN } from './himalayantrailplan.js';


const FLOOR = 0x85705c; // the gorge floor: darker and cooler than the trail, so the trail stands up out of it

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('himalayantrail-build', () => {
    b.applySky(scene, P.LOOK.top, P.LOOK.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 80; scene.fog.far = 260; } // thin clear air: the far ridges stay sharp
    const floor = b.ground(360, FLOOR, { surface: 'sand', segs: 60 }); // the gorge floor, far below the trail (PIT): nobody stands on it (60 cells a side, not 64: 6 m cells nobody sees, 992 triangles for the washing, the hearth and the rim)
    floor.position.y = P.PIT;
    scene.add(floor);
    ST.b?.draw?.(scene, floor);
    const area = {
      name: P.HIMALAYANTRAIL_NAME,
      bounds: { ...P.HIMALAYANTRAIL_BOUNDS },
      spawn: { ...P.HIMALAYANTRAIL_SPAWN },
      colliders: [...P.himalayantrailColliders(), ...(ST.b?.colliders?.() ?? []), { ...F.FIREWOOD_COLLIDER }],
      ground: P.HIMALAYANTRAIL_GROUND, // the trail's legs, landings, bridge and village: every edge a rim, nothing she can fall from
      keepOut: { rects: [], capsules: [], margin: 0.4, onlyOn: P.STRAY_STAND_ON }, // strays stay on the shelf and in the village, out of the basin below the climb
      waters: [],
      waterFx: [],
      perches: F.himalayantrailPerches(),
      pois: P.HIMALAYANTRAIL_POIS.map((p) => ({ ...p })),
      collectibles: F.FINDS.map((c) => ({ ...c })),
      scenics: F.SCENICS.map((c) => ({ ...c })),
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: F.himalayantrailCritters(),
      hides: F.HIDES.map((h) => ({ ...h })),
      moments: F.MOMENTS.map((m) => ({ ...m, from: { ...m.from } })),
      puddles: [],
      groundBounce: FLOOR,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
