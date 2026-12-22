// THE SEASIDE'S WILD ANIMALS (beside seasidelife.js; a lazy file: the life fetches it, so start-up and the Seaside's own chunk do not grow). Built with the shared nature kit (natureanimals.js): two shore crabs on the
// wet sand east of the boardwalk (orange-red on dark wet sand, claws up, walking sideways) and one rabbit by the marram on the dune side (rabbits live in dunes). Each is a joined body standing on the sand; they look up
// at the cat, and go a little way off, calmly, when she comes close. One mesh for all three (one draw call). No collider, no light, nothing see-through, no Math.random (the kit is seeded).
// LOW keeps every other one (two), LITE none; reduced motion holds one still frame and nobody moves.
import { makeAnimals, animalTier } from './natureanimals.js';
import { footY, seasideSpots, BOARDWALK, SEA_EDGE_X } from './seasideplan.js';

/** The animals' homes: the crabs 1.5 to 2 m east of the boardwalk's edge (x 22), the rabbit 3 m west of its kerb (x 18). */
export const WILD = Object.freeze([
  Object.freeze({ kind: 'crab', x: 23.5, z: 31.5, yaw: 1.2, scale: 2 }),
  Object.freeze({ kind: 'rabbit', x: 14.9, z: 19.2, yaw: 1.9, scale: 1 }),
  Object.freeze({ kind: 'crab', x: 23.3, z: 8, yaw: -0.4, scale: 2 }),
]);

/** Where an animal may step: on the wet strip (x 22.6 to 24.4) or the marram patch (x 13 to 16.5), well off the boardwalk, the sea, and every figure, towel, castle, stand and gull spot. */
const ZONES = Object.freeze([[22.6, 24.4, 27, 36], [22.6, 24.4, 4, 12], [13, 16.5, 16.5, 22.5]]);
const EXTRA_SPOTS = Object.freeze([{ x: 24, z: 0, r: 1.2 }, { x: 23, z: -6, r: 1 }, { x: 23.4, z: 22, r: 0.6 }, { x: 12, z: 20, r: 1 }]);
export function wildFree(/** @type {number} */ x, /** @type {number} */ z) {
  if (x > SEA_EDGE_X - 0.6 || (x > BOARDWALK.minX - 0.5 && x < BOARDWALK.maxX + 0.6)) return false;
  if (!ZONES.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)) return false;
  return ![...seasideSpots(), ...EXTRA_SPOTS].some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 0.5);
}

const NONE = Object.freeze({ object: null, update() {}, dispose() {}, info: Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }), animals: Object.freeze([]) });

/** @param {{ reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} ctx */
export function createSeasideWild(ctx = {}) {
  const rung = ctx.tier?.bare ? 7 : Number.isFinite(ctx.tier?.rung) ? /** @type {number} */ (ctx.tier?.rung) : 0;
  const quality = animalTier(rung);
  if (quality === 'lite') return NONE;
  const wild = makeAnimals({ animals: WILD.map((a) => ({ ...a })), seed: 41, quality, reducedMotion: !!ctx.reducedMotion, ground: footY, ok: wildFree, name: 'seaside:wild' });
  let T = 0;
  return {
    object: wild.object,
    info: wild.info,
    animals: wild.animals,
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (!ctx.reducedMotion) T += Math.min(dt, 0.1);
      wild.update(T, cat ?? null);
    },
    dispose() { wild.dispose(); },
  };
}
