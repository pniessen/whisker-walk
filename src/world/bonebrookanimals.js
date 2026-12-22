// =============================================================================
// BONEBROOK VALLEY, beauty pass: WILD ANIMALS (the shared nature kit, natureanimals.js, placed for this valley). What really lives on the damp bank of a shallow stream in a warm valley: green frogs
// at the edge of the mud and a pond turtle (both are older than the long-necks the valley dreams of). Three small animals on the brook's two banks beside the lakeside trail, where she walks in: a frog on the
// near bank, a turtle sunning on the mud, a frog on the far bank by the stepping stones. Bodies are the kit's, unchanged; only the scale (a storybook size a child can see from the path, still below the cat) and
// the colours (a bright green frog and a dark shell, so each stands out from the pale mud) are this valley's. One group: one draw call, about 2,000 triangles. The homes are fixed numbers (pure data, no random),
// kept off the paths, out of the water and clear of every collider (test/bonebrook.contract.test.js). The kit does the motion (clock-driven, calm, a look up and a few steps away when she comes close); under
// reduced motion each holds one pleasant frame; LOW draws two of the three, LITE none. Part of the lazy stage (bonebrookstageb.js loads it); nothing here runs at start-up.
// =============================================================================

import { Group } from 'three';
import { ST } from './bonebrookstages.js'; // ST.c: the nature kit's animals, their own stage (bonebrookstagec.js)
import { BONEBROOK_BOUNDS as B, onPath, brookGap, bonebrookColliders } from './bonebrookplan.js';

/** A frog of bright leaf green with a pale belly and gold-ringed eyes: it stands out from the mud it sits on. */
export const FROG = Object.freeze({ coat: 0xa2d03c, belly: 0xefeac0 });
/** A pond turtle: a dark olive-brown shell, a yellow-edged belly. */
export const TURTLE = Object.freeze({ coat: 0x5a4a28, belly: 0xd8c070 });

/** Where each one sits (x, z, the way it faces, a scale). The order matters: LOW keeps every other one, so the two frogs (the lean ones) stay. */
export const ANIMALS = Object.freeze([
  { kind: 'frog', x: 2.7, z: 13.9, yaw: 0.7, scale: 4, look: FROG },
  { kind: 'turtle', x: -2.9, z: 13.0, yaw: -0.5, scale: 2.2, look: TURTLE },
  { kind: 'frog', x: -2.7, z: 5.6, yaw: 2.6, scale: 4, look: FROG },
]);

const NONE = () => ({ object: new Group(), update() {}, dispose() {}, info: { count: 0, triangles: 0, drawCalls: 0 } });
const BLOCKS = bonebrookColliders();
/** Where an animal may sit or step: inside the walls, off every path, out of the water (and its soft edge) and out of every solid thing. */
export const animalFree = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX + 4 && x < B.maxX - 4 && z > B.minZ + 6 && z < B.maxZ - 4 && !onPath(x, z) && brookGap(x, z) > 0.4 && !BLOCKS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.4);

/** The group: { update(t, cat), dispose(), info }. `tier` is the game's ({ rung, bare }); the seed is fixed, so every walk is the same valley. */
export function createBonebrookAnimals(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const kit = ST.c; // (stage c not in, never so in the game: no animals)
  const quality = ctx.tier?.bare || !kit ? 'lite' : kit.animalTier(ctx.tier?.rung ?? 0);
  const wild = (kit?.makeAnimals ?? NONE)({ animals: [...ANIMALS], seed: 47, quality, reducedMotion: !!ctx.reducedMotion, ground: () => 0, ok: animalFree, name: 'bonebrook:animals' });
  ctx.scene.add(wild.object);
  return {
    wild,
    info: () => ({ triangles: wild.info.triangles, drawCalls: wild.info.drawCalls }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { wild.update(t, cat ? { x: cat.x, z: cat.z } : null); },
    dispose() { ctx.scene.remove(wild.object); wild.dispose(); },
  };
}
