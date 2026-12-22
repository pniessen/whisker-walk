// Venice, beauty pass "undergrowth" (2026-12-22). The flagstones beside the arrival lane and along the lagoon kerb were bare. In a real lagoon town the weeds that win are the ones that live on salt,
// sun and old stone: grass seeding in the joints at the foot of a wall and along a kerb, with the lagoon's own lilac sea-lavender, pink thrift and white daisies coming up through it. So: ONE drift of
// the shared nature kit's meadow (natureplant.js makeMeadow, one draw call), grass tufts with lilac, pink and white heads, filling the open slabs beside the lane's mouth, the strip at the foot of
// the house fronts and the strip between the promenade and the kerb. Never on a walk, never in a collider, never on a place she is sent to. Seeded (the kit's own hash01 and streams; no clock, no
// random number); the wind is the kit's, from the walk's own time; reduced motion holds the kit's still frame; LOW draws about half, LITE a few (one tuft in seven). No collider, no light; about
// 2,400 triangles on HIGH. Part of the lazy stage (venicestageb.js).
import { makeMeadow } from './natureplantmeadow.js';
import { free } from './veniceground.js';
import * as P from './veniceplan.js';

/** The ground the drift may grow on: the arrival block, from the lagoon kerb to the grand canal's south quay, a little way west and east of the lane. */
export const AREA = Object.freeze({ minX: -9, maxX: 9, minZ: 13.4, maxZ: 26.8 });
export const UNDERGROWTH = Object.freeze({ maxTriangles: 2500, drawCalls: 1, tufts: 64, seed: 31 });
const Y = 0.012; // over the old stone (0.005) and the walk's bands (0.0175): the roots lie in the joints
const COLOURS = Object.freeze([0xa98fcf, 0xd88aab, 0xf4f1e6]); // sea-lavender lilac, thrift pink, daisy white

/** Open stone where a weed may stand: clear of every walk (and the brick's pale edge), every solid thing, the places she is sent to and the water. */
export function ok(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < AREA.minX || x > AREA.maxX || z < AREA.minZ || z > AREA.maxZ) return false;
  return P.pathGap(x, z) > 0.45 && free(x, z);
}

/** The kit's meadow, coloured and placed for this canal town (tier: the world's own tier object, or a name). */
export function buildUndergrowth(/** @type {unknown} */ tier, reducedMotion = false) {
  return makeMeadow({ area: AREA, ok, count: UNDERGROWTH.tufts, edge: 0.35, flowers: 0.5, colours: [...COLOURS], height: 1, y: () => Y, seed: UNDERGROWTH.seed, tier: /** @type {never} */ (tier), reducedMotion });
}

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} ctx */
export function createUndergrowth(ctx) {
  const meadow = buildUndergrowth(ctx.tier, !!ctx.reducedMotion);
  meadow.object.name = 'venice:undergrowth';
  ctx.scene.add(meadow.object);
  let gone = false;
  return {
    meadow,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (gone) return;
      meadow.update(t, cat ?? undefined);
    },
    dispose() {
      if (gone) return;
      gone = true;
      ctx.scene.remove(meadow.object);
      meadow.dispose();
    },
  };
}
