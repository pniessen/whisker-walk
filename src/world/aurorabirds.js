// Aurora Ice Bay beauty pass: the birds. Three birds that really share a polar shore with a penguin colony, made with the nature kit (naturebirds.js, one draw call): a snow petrel (pure white,
// dark eye and bill) circling over the frozen bay, a snowy sheathbill (white, stout pale bill, pink feet) walking and pecking by the colony's trail, and a brown skua standing off the arrival
// trail on the snow. No insects: none live on polar snow, so there are none to draw. Seeded and clock-driven (the walk's seconds); reduced motion holds one frame; LOW draws half, LITE none.
// Nothing is solid, nothing chases and nothing is hurt. Part of the lazy stage (aurorastageb.js); the cave's drips (auroradrips.js) are chained with it.
import { makeBirds, birdTier } from './naturebirds.js';
import { createDrips } from './auroradrips.js';
import * as P from './auroraplan.js';

/** @typedef {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} Tier */

/** Where each bird is and how it looks. y is the ground (0), a petrel: how high it flies. */
export const AURORA_BIRDS = Object.freeze([
  // the snow petrel: all white, dark eye and bill, grey feet; it circles over the bay, well clear of the cat
  { kind: 'soarer', x: 2, z: -9, y: 5.5, yaw: 0.6, scale: 4, look: { size: 0.4, beak: { len: 0.05, depth: 0.02, curve: 0.2, wide: 0.8 }, tail: { len: 0.2, width: 0.1 }, colours: [0xf6f9ff, 0xffffff, 0xf6f9ff, 0xd9e3f0], beakColour: 0x1c1c22, legColour: 0x8a8f9c } },
  // the snowy sheathbill: white all over, a stout pale bill, pink legs; it walks the snow beside the colony's trail
  { kind: 'crow', x: -6, z: 12.5, y: 0, yaw: 2.4, scale: 2.6, look: { beak: { len: 0.05, depth: 0.026, curve: 0.1, wide: 1.2 }, tail: { len: 0.12, width: 0.06 }, legLen: 0.06, colours: [0xf7f9fc, 0xffffff, 0xf7f9fc, 0xe2e9f2], beakColour: 0xe9dcc2, legColour: 0xd98a86 } },
  // the south polar skua: dark brown, a hooked black bill, big and stocky; it stands off the arrival trail
  { kind: 'crow', x: 4.2, z: 19, y: 0, yaw: -0.9, scale: 3.2, look: { beak: { len: 0.06, depth: 0.024, curve: 0.4, wide: 0.9 }, tail: { len: 0.13, width: 0.07 }, colours: [0x6b5440, 0x8c7458, 0x5a4636, 0x2c241e], beakColour: 0x1b1a1c, legColour: 0x2a2a2e } },
]);

/** Birds only land where the snow is open: off the trails, off the slide, inside the bounds, clear of the ledges and the ridge. */
export function openSnow(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.AURORA_BOUNDS;
  if (x < B.minX + 5 || x > B.maxX - 5 || z < B.minZ + 5 || z > B.maxZ - 5) return false;
  if (P.pathGap(x, z) < 1) return false;
  return !P.auroraColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8);
}

/** The birds on their own (null when the tier draws none). */
export function createAuroraBirds(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const t = ctx.tier, quality = t?.bare ? 'lite' : t?.name === 'low' || t?.shadows === false ? 'low' : birdTier(t?.rung ?? 0);
  if (quality === 'lite') return null;
  const flock = makeBirds({ birds: AURORA_BIRDS.map((b) => ({ ...b })), seed: 31, quality, reducedMotion: !!ctx.reducedMotion, ground: () => 0, ok: openSnow, name: 'aurora:birds' });
  ctx.scene.add(flock.object);
  return flock;
}

/** The place's one extra life: the cave's drips and the birds, one update and one dispose. */
export function createAuroraExtras(/** @type {Parameters<typeof createDrips>[0]} */ ctx) {
  const drips = createDrips(ctx), birds = createAuroraBirds(ctx);
  if (!drips && !birds) return null;
  return {
    mesh: drips?.mesh,
    birds,
    update(/** @type {number} */ dt, /** @type {number} */ clock = 0, /** @type {{ x: number, z: number } | null | undefined} */ cat = null) { drips?.update(dt); birds?.update(clock, cat); },
    dispose() { drips?.dispose(); birds?.dispose(); },
  };
}
