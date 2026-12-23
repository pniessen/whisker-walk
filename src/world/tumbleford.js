// =============================================================================
// TUMBLEFORD (slice 1: the place). A made-up frontier town on a dry plain, about 90 x 78 m: one street of false-front timber boxes, the Depot and its tall water tank, the Corral, the Long Trail out over the
// flats past the cactus garden to the Windmill Lookout, and a dry creek bed (the arroyo) walkable at the south. Behind ?tumbleford=1 only: no catalog row, no map place, no gate, no walk count. Slice 2 adds the animals (tumblefordlife.js, lazy).
// Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are tumblefordplan.js; the ground and trails are tumblefordground.js; the drawn pieces come from the lazy stage (tumblefordstages.js).
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { tintGround } from './dressing.js';
import * as P from './tumblefordplan.js';
import { tumblefordGroundTint, drawTrails } from './tumblefordground.js';
import { ST } from './tumblefordstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { TUMBLEFORD_NAME, TUMBLEFORD_BOUNDS, TUMBLEFORD_SPAWN } from './tumblefordplan.js';

const SKY = Object.freeze({ top: 0x86acd0, horizon: 0xeed6ae }); // the look pass: a deeper desert blue over a warm dusty horizon (the plan's P.LOOK sky was a pale wash)

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('tumbleford-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const plain = b.ground(120, P.LOOK.sand, { surface: 'sand' });
    plain.updateMatrix();
    tintGround(plain, tumblefordGroundTint);
    scene.add(plain);
    drawTrails(scene);
    ST.b?.draw?.(scene);
    const area = {
      name: P.TUMBLEFORD_NAME,
      bounds: { ...P.TUMBLEFORD_BOUNDS },
      spawn: { ...P.TUMBLEFORD_SPAWN },
      colliders: [...P.tumblefordColliders(), ...(ST.b?.colliders?.() ?? [])],
      waters: [],
      waterFx: [],
      perches: [],
      pois: P.TUMBLEFORD_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.sand,
      skyDusk: { top: 0x3b4a6c, horizon: 0xe0a070 }, // the golden hour's sky, for the day's own dusk (no later slice's sundown yet)
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier, visits: ctx?.visits }) ?? { update() {}, dispose() {} }, // slice 2: the animals (lazy)
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
