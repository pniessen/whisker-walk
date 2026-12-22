// Aurora Ice Bay beauty pass: wild animals. Made with the shared nature kit (natureanimals.js, one draw call): two Arctic foxes in their dark "blue" coat (a real colour of the
// species, and it stands out from pale snow where a white coat would vanish) and one Arctic hare in its grey-brown coat with black ear tips. They stand on open snow 1 to 4 m from the
// arrival and west trails, low enough to look over, never in a ledge, the ridge, the spruce stands or the lamps. Seeded and clock-driven (the walk's seconds); the kit looks up at the cat
// and moves a little way off, calmly. Reduced motion holds one frame; LOW draws half, LITE none. Nothing is solid, nothing chases. Part of the lazy stage (aurorastaged.js).
import { makeAnimals, animalTier } from './natureanimals.js';
import * as P from './auroraplan.js';

/** @typedef {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} Tier */

const BLUE_FOX = Object.freeze({ colours: [0x4f4a58, 0x8a8494], marks: [{ on: 'tail', u: [0.3, 0.78], a: [0, 0.4], hex: 0x454150, soft: 0.12 }] }); // (a slate coat; the rust patch under the tail goes slate too)
/** Where each animal is. The two foxes flank the arrival trail so both show from the cat's first view; the hare sits by the west trail to the colony. */
export const AURORA_WILD = Object.freeze([
  { kind: 'fox', x: 2.9, z: 24, yaw: 2.6, scale: 1.2, look: BLUE_FOX },
  { kind: 'hare', x: -3, z: 26.5, yaw: -2.3, scale: 1.15, look: { coat: 0x74655a } },
  { kind: 'fox', x: -5.2, z: 10.7, yaw: 0.9, scale: 1.2, look: BLUE_FOX },
]);

/** Animals only stand where the snow is open: inside the bounds, off every trail (1 m clear), clear of colliders. */
export function openSnow(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.AURORA_BOUNDS;
  if (x < B.minX + 5 || x > B.maxX - 5 || z < B.minZ + 5 || z > B.maxZ - 5) return false;
  if (P.pathGap(x, z) < 0.8) return false;
  return !P.auroraColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7);
}

/** The wild animals (null when the tier draws none). */
export function createAuroraWild(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const t = ctx.tier, quality = t?.bare ? 'lite' : t?.name === 'low' || t?.shadows === false ? 'low' : animalTier(t?.rung ?? 0);
  if (quality === 'lite') return null;
  const wild = makeAnimals({ animals: AURORA_WILD.map((a) => ({ ...a })), seed: 53, quality, reducedMotion: !!ctx.reducedMotion, ground: () => 0, ok: openSnow, name: 'aurora:wild' });
  ctx.scene.add(wild.object);
  return wild;
}
