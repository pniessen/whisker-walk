// =============================================================================
// SUNREED, the wild ground animals (a beauty pass), built with the shared nature kit (natureanimals.js, one draw call). What really lives where a desert meets a river valley: the Cape hare
// (tawny, long-eared, at the edge of the bean fields and the market's lawn) and the long-eared desert hedgehog (dark spines on the pale sand by the path). Two kinds, three animals, each
// 2.5 to 4 m from a path, on dry ground, never in water, a wall, a jetty, a field's mounds, a store or a stall. The kit does the motion (calm: they look up, sit up, move a few steps aside,
// the hedgehogs tuck in); under reduced motion one still frame. LOW halves, LITE none. Part of the lazy stage (sunreedlife.js builds it, with the builders of stage c); nothing random, no clock here.
// =============================================================================

import * as P from './pyramidsplan.js';

/** Where they stand: seeded by hand (a plan, not a scatter), checked by `wildOk`. */
export const HARES = Object.freeze([
  Object.freeze({ kind: 'hare', x: 16.5, z: 21.6, yaw: 1.9, scale: 1.5 }), // on the lawn between the bank path and the grain yard, in view from The Landing
  Object.freeze({ kind: 'hare', x: 17.8, z: 6.5, yaw: 0.4, scale: 1.5 }), // on the bank lawn, a few steps from the bank path
]);
export const HEDGEHOGS = Object.freeze([
  Object.freeze({ kind: 'hedgehog', x: -12.5, z: 1.3, yaw: 0.6, scale: 2.6 }), // on the pale sand by the path, short of the well
]);
/** The hare's tawny coat (the Cape hare is sandy-brown, paler under) and the hedgehog's dark-tipped spines on its pale belly. */
const HARE_LOOK = Object.freeze({ coat: 0xb8895a });
const HEDGE_LOOK = Object.freeze({ coat: 0x4a3626 });

const SOLIDS = P.pyramidsColliders();
/** True where a wild animal may stand or step: inside the bounds, 0.6 m or more off every path, dry, clear of each solid circle (with a body's room) and of the bean fields. */
export function wildOk(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.PYRAMIDS_BOUNDS;
  return x > B.minX + 3 && x < B.maxX - 3 && z > B.minZ + 3 && z < B.maxZ - 3 && P.pathGap(x, z) > 0.6 && !P.inWater(x, z) && x < 20
    && !SOLIDS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6)
    && !P.BEAN_FIELDS.some((f) => x > f.minX - 0.3 && x < f.maxX + 0.3 && z > f.minZ - 0.3 && z < f.maxZ + 0.3);
}

/** @typedef {{ makeAnimals: typeof import('./natureanimals.js').makeAnimals, animalTier: typeof import('./natureanimals.js').animalTier }} Kit */

/** The animals, in the group. `kit` is stage c's builders (null: none); `tier.rung` is the game's quality rung. */
export function createSunreedWild(/** @type {{ kit: Kit | null | undefined, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const kit = ctx.kit;
  const quality = !kit || ctx.tier?.bare ? 'lite' : kit.animalTier(ctx.tier?.rung ?? 0);
  const still = !!ctx.reducedMotion;
  const make = (/** @type {readonly { kind: string, x: number, z: number, yaw: number, scale: number }[]} */ list, /** @type {object} */ look, /** @type {number} */ seed, /** @type {string} */ name) => kit
    ? kit.makeAnimals({ animals: list.map((a) => ({ ...a, look })), seed, quality, reducedMotion: still, ground: P.sandY, ok: wildOk, name })
    : null;
  const hares = make(HARES, HARE_LOOK, 31, 'sunreed:hares'), hedgehogs = make(HEDGEHOGS, HEDGE_LOOK, 32, 'sunreed:hedgehogs');
  const all = [hares, hedgehogs].filter((g) => g !== null);
  return {
    objects: all.map((g) => g.object),
    animals: all.flatMap((g) => g.animals),
    stats: { count: all.reduce((n, g) => n + g.info.count, 0), triangles: all.reduce((n, g) => n + g.info.triangles, 0), draws: all.reduce((n, g) => n + g.info.drawCalls, 0) },
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const g of all) g.update(t, cat ?? null); },
    dispose() { for (const g of all) g.dispose(); },
  };
}
