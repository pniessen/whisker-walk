// =============================================================================
// BONEBROOK VALLEY, beauty pass: BIRDS AND INSECTS (the shared nature kit, naturebirds.js and natureinsects.js, coloured and placed for this valley). What a dry, pale-rock river valley
// really has today: a raven walking the ground by the crossroads (ravens work every badland and dig site), a big dark vulture-like soarer circling on the warm air above the dig cliff, and
// two dragonflies hunting low over the brook (dragonflies are older than the long-necks themselves). Three small groups: two draw calls (one bird mesh, one insect mesh), 2,272 triangles in all.
// Seeded and clock-driven; the homes below are fixed numbers (pure data, no random), kept off the paths and every collider (test/bonebrook.contract.test.js). Under reduced motion each holds
// one pleasant frame; LOW draws about half, LITE none. Part of the lazy stage (bonebrooklife.js creates it); nothing here runs at start-up. No sound of its own.
// =============================================================================

import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { BONEBROOK_BOUNDS as B, onPath, bonebrookColliders } from './bonebrookplan.js';

/** The raven: the kit's crow, a little larger, glossy blue-black. */
export const RAVEN = Object.freeze({ colours: [0x1b1d27, 0x2a2c3a, 0x1b1d27, 0x101118], beak: { len: 0.075, depth: 0.026, curve: 0.25, wide: 0.9 } });
/** The soarer: a dark, broad-winged bird of the thermals, a pale grey head and pale wing tips. */
export const VULTURE = Object.freeze({ size: 0.55, colours: [0x3a2f2a, 0x544638, 0xb9a99a, 0x241f1c], beakColour: 0xd8c9b0, legColour: 0xc9b9a6 });

/** Where each one lives (x, z; y: the height of its flight). */
export const RAVENS = Object.freeze([{ kind: 'crow', x: 4.5, z: 1, scale: 2.3, yaw: 2.2, look: RAVEN }]);
export const SOARERS = Object.freeze([{ kind: 'soarer', x: 0, z: -9, y: 3.5, scale: 6.5, look: VULTURE }]);
export const DRAGONFLIES = Object.freeze([{ kind: 'dragonfly', x: -2.2, z: 8.9, y: 1.0, scale: 3.2 }, { kind: 'dragonfly', x: 2.4, z: 8.2, y: 1.2, scale: 3.2 }]);

const BLOCKS = bonebrookColliders();
/** Where the raven may stand: inside the walls, off every path and out of every solid thing. */
export const birdFree = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX + 4 && x < B.maxX - 4 && z > B.minZ + 6 && z < B.maxZ - 4 && !onPath(x, z) && !BLOCKS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.4);

/** The group: { update(t, cat), dispose(), info }. `quality` is the kit's tier ('high', 'low', 'lite'); the seed is fixed, so every walk is the same valley. */
export function createBonebrookBirds(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), reducedMotion = !!ctx.reducedMotion;
  const birds = makeBirds({ birds: [...RAVENS, ...SOARERS], seed: 41, quality, reducedMotion, ground: () => 0, ok: birdFree, name: 'bonebrook:birds' });
  const insects = makeInsects({ insects: /** @type {import('./natureinsects.js').InsectPlace[]} */ ([...DRAGONFLIES]), seed: 43, quality, reducedMotion, name: 'bonebrook:insects' });
  ctx.scene.add(birds.object, insects.object);
  return {
    birds, insects,
    info: () => ({ triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { birds.update(t, cat ? { x: cat.x, z: cat.z } : null); insects.update(t, cat); },
    dispose() { birds.dispose(); insects.dispose(); },
  };
}
