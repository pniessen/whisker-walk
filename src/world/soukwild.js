// =============================================================================
// MARRAKECH SOUK, BEAUTY PASS: WILD ANIMALS. Two kinds that really live in a Moroccan courtyard, built from the shared nature kit (natureanimals.js; docs/nature-kit/animals.md), bodies unchanged:
//   - the SPUR-THIGHED TORTOISE (the kit's turtle: a plated dome, a yellow-ringed head; it is the tortoise of Moroccan gardens and courtyards), one of them, walking the sunny paving at its own slow pace and tucking in when the cat comes close,
//   - the ALGERIAN HEDGEHOG (the kit's hedgehog: spines, a pale snout; it is the hedgehog of North African gardens and old walls), one, in a darker brown so it stands out from the sand-coloured paving.
// They stay in the courtyard's open middle, 1 to 4 m from the paving ring the cat walks, clear of every pot, jar and the fountain. Seeded placement only (no random number, no clock here: the clock is the life's own, handed to update()).
// The kit gives ONE mesh (one draw call) for the group; LOW keeps every other one on leaner bodies, LITE none. Nothing is solid, nothing chases, nothing is hurt. Part of the lazy stage (souklife.js, soukstageb.js).
// =============================================================================
import * as P from './soukplan.js';
import { makeAnimals, animalTier } from './natureanimals.js';

/** Where the animals live: the courtyard's open middle (the paving between the ring walk and the fountain). */
export const WILD_ZONE = Object.freeze({ x0: -6.4, x1: 6.4, z0: -24.6, z1: -13.0 });
/** The placements: x, z, size (every animal a little larger than life so a child sees it from the walk: a tortoise 0.52 m, a hedgehog 0.41 m, both well below the cat's back). */
export const WILD_PLACES = Object.freeze([
  { kind: 'turtle', x: 1.6, z: -15.0, yaw: 0.6, scale: 2.6, look: { coat: 0x6a6330 } },
  { kind: 'hedgehog', x: 5.5, z: -13.7, yaw: 3.9, scale: 2.4, look: { coat: 0x6d5238, belly: 0xc9b08a } },
]);

/** The solid things on the courtyard floor (pots, jars, the fountain's ring): [x, z, radius]. */
const solids = P.marrakechSoukColliders().filter((c) => c.z < -9 && c.z > -29 && Math.abs(c.x) < 10 && c.r < 3).map((c) => /** @type {[number, number, number]} */ ([c.x, c.z, c.r]));
/** May an animal stand at (x, z)? In the zone, off every path (a metre clear), out of the fountain and clear of every pot and jar. */
export function wildOk(/** @type {number} */ x, /** @type {number} */ z) {
  return x > WILD_ZONE.x0 && x < WILD_ZONE.x1 && z > WILD_ZONE.z0 && z < WILD_ZONE.z1 && P.pathGap(x, z) > 0.8
    && Math.hypot(x - P.FOUNTAIN.x, z - P.FOUNTAIN.z) > P.FOUNTAIN.r + 1.1 && !solids.some((c) => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.55);
}
const groundY = (/** @type {number} */ x, /** @type {number} */ z) => P.MARRAKECHSOUK_GROUND.y(x, z);

/**
 * The Souk's wild animals. `tier` is the walk's quality tier (`{ bare, rung }`, or none = HIGH); LOW draws about half, LITE none.
 * Returns the kit's own group (`{ object, update(t, cat), dispose(), info, animals }`).
 */
export function createSoukWild(/** @type {{ tier?: { bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} */ ctx = {}) {
  const quality = ctx.tier?.bare ? 'lite' : animalTier(ctx.tier?.rung ?? 0);
  return makeAnimals({ animals: WILD_PLACES.map((p) => ({ ...p, look: p.look ? { ...p.look } : undefined })), seed: 7, quality, reducedMotion: !!ctx.reducedMotion, ground: groundY, ok: wildOk, name: 'souk:wild' });
}
