// =============================================================================
// HARVEST HOLLOW (slice 1: the place). Behind ?hollow=1 only: no catalog row, no map place, no gate, no walk count. Draws no random number and reads no clock; builds in
// withLocalUuids. The plan's numbers are hollowplan.js; the drawn pieces come from the lazy stage (hollowstages.js).
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './hollowplan.js';
import { ST } from './hollowstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { HOLLOW_NAME, HOLLOW_BOUNDS, HOLLOW_SPAWN } from './hollowplan.js';

const GRASS = 0x62a24e;

export function build(scene) {
  return withLocalUuids('hollow-build', () => {
    b.applySky(scene, 0x9ad0ee, 0xdcefe4);
    scene.add(b.ground(120, GRASS, { surface: 'grass' }));
    ST.b?.draw?.(scene);
    return {
      name: P.HOLLOW_NAME,
      bounds: { ...P.HOLLOW_BOUNDS },
      spawn: { ...P.HOLLOW_SPAWN },
      colliders: [...(ST.b?.colliders?.() ?? [])],
      waters: [],
      waterFx: [],
      perches: [],
      pois: [],
      collectibles: [],
      scenics: [],
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: GRASS,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: () => ({ update() {}, dispose() {} }),
    };
  });
}
