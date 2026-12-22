// =============================================================================
// CENOTE PUEBLO beauty pass: WILD ANIMALS (lazy, part of the life's chunk: cenotestageb.js; nothing here runs at start-up). Built from the shared nature kit (docs/nature-kit/animals.md), bodies unchanged:
// two kinds that truly live in a Yucatan village garden: the spiny-tailed iguana (young ones are bright green and sun on warm stone and bare earth; kit `lizard`, drawn larger so a child sees it from
// the lane) and the Gulf Coast toad (a warty, rusty-brown toad that sits by damp garden walls; kit `toad`). Two lizards and two toads on the ground a metre or two from the lane, one group, one draw
// call, no light, no collider, no shadow. Seeded (hash01 only), clear of the lane, the paths, the solids, the water and the points of interest; never close to one another (nothing hides behind another).
// They look up at the cat, then walk a little way off, calmly (the kit does the motion). LOW draws about half, LITE none; reduced motion holds one still frame. No people (care rules C1, C7).
// =============================================================================

import { ST } from './cenotestages.js'; // ST.c: the nature kit's ground animals, their own stage (cenotestagec.js)
import { hash01 } from './hashmath.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';

/** The young spiny-tailed iguana: rusty orange (a sunning male), pale belly, so it shows against the green lawn and the ochre earth. */
export const IGUANA_LOOK = Object.freeze({ size: 4.2, colours: [0xc4782c, 0xf0e2b0] });
/** The Gulf Coast toad: rusty brown with a pale belly and an orange-ringed eye. */
export const TOAD_LOOK = Object.freeze({ size: 4.4, colours: [0x8c4a24, 0xe8d8b0] });
/** The most this layer ever draws (a test reads it): the budget is 2,500 triangles and three draw calls for animals. */
export const ANIMALS = Object.freeze({ maxTriangles: 2500, drawCalls: 1, lizards: 2, toads: 2 });

const solids = P.cenoteColliders();
/** Clear ground: off every path and solid by `pad` metres, out of the water and its apron, and off every point of interest. */
export function clear(/** @type {number} */ x, /** @type {number} */ z, pad = 1.2) {
  if (Q.pathGap(x, z) < pad * 0.5) return false;
  if (Math.hypot(x - Q.CENOTE.x, z - Q.CENOTE.z) < Q.CENOTE.r + 4) return false;
  if (Math.hypot(x - Q.IGUANA_WALL.x, z - Q.IGUANA_WALL.z) < 7 || Math.hypot(x - P.DOORWAY.x, z - P.DOORWAY.z) < 4) return false;
  for (const c of solids) if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return false;
  for (const p of P.CENOTE_POIS) if (Math.hypot(x - p.x, z - p.z) < 3) return false;
  return true;
}
/** Where each animal sits: one seeded spot in each stretch of the lane, 1.4 to 3.2 m off the track, a good way from the others. */
const STRETCHES = /** @type {[string, number, number, number, number, number][]} */ ([
  ['lizard', 12, 24, 0, 4.0, -1], ['toad', 6, 14, 1, 3.4, 1], ['lizard', -2, 8, 2, 4.0, 1], ['toad', -12, -2, 3, 3.4, -1]
]);
export function animalHomes() {
  const out = /** @type {{ kind: string, x: number, z: number, yaw: number }[]} */ ([]);
  for (const [kind, z0, z1, i, gapMax, side] of STRETCHES) {
    let best = /** @type {{ kind: string, x: number, z: number, yaw: number } | null} */ (null);
    for (let k = 0; k < 400 && !best; k++) {
      const x = (hash01(k, i, 21) * 2 - 1) * 12, z = z0 + hash01(k, i, 22) * (z1 - z0);
      const g = Q.pathGap(x, z);
      if (g < 1.4 || g > Math.min(gapMax, 2.6) || x * side < 0 || !clear(x, z, 1.1)) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 4)) continue;
      best = { kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: Math.round((hash01(k, i, 23) * 6.28) * 100) / 100 };
    }
    if (best) out.push(best);
  }
  return out;
}

/** The layer itself. `ctx` is the life's own: { scene, reducedMotion, tier }. */
export function createCenoteAnimals(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const still = !!ctx.reducedMotion, bare = !!ctx.tier && ctx.tier.bare === true;
  const kit = /** @type {NonNullable<typeof ST.c>} */ (ST.c); // the stage loads with the place; a missing one is a bug the test below catches
  const quality = bare ? 'lite' : kit.animalTier(ctx.tier?.rung ?? 0);
  const B = Q.CENOTEPUEBLO_BOUNDS;
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX + 3 && x < B.maxX - 3 && z > B.minZ + 4 && z < B.maxZ - 4 && clear(x, z, 0.8);
  const wild = kit.makeAnimals({
    animals: animalHomes().map((h) => ({ kind: h.kind, x: h.x, z: h.z, y: P.hillY(h.z), yaw: h.yaw, look: h.kind === 'lizard' ? { ...IGUANA_LOOK } : { ...TOAD_LOOK } })),
    seed: 23, quality, reducedMotion: still, ground: (/** @type {number} */ _x, /** @type {number} */ z) => P.hillY(z), ok, name: 'cenote:wild',
  });
  ctx.scene.add(wild.object);
  let S = 0, disposed = false;
  return {
    wild,
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (disposed) return;
      if (!still) S += Math.min(dt, 0.1);
      wild.update(S, cat ?? null);
    },
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(wild.object); wild.dispose(); },
  };
}

/** Joins the layer to the village's own life: one update, one dispose, the same group and state. */
export function withAnimals(/** @type {typeof import('./cenotelife.js').createCenoteLife} */ createLife) {
  return (/** @type {Parameters<typeof import('./cenotelife.js').createCenoteLife>[0]} */ ctx) => {
    const life = createLife(ctx), animals = createCenoteAnimals(ctx);
    return { ...life, animals, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); animals.update(dt, t, cat); }, dispose() { animals.dispose(); life.dispose(); } };
  };
}
