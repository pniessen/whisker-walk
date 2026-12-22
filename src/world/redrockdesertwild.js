// =============================================================================
// RED ROCK DESERT, THE WILD ANIMALS (a beauty pass): one collared lizard and two desert cottontails, drawn by the shared nature kit (natureanimals.js, read from stage c: redrockdesertstagec.js).
// Both kinds really live on red desert flats: collared lizards bask on warm stone and bob; cottontails sit by the sage and watch. The kit gives one joined body each, calm movement and feet on the
// ground; the cat only makes them look up and move a little way off. The lizard and rabbits are sized with look.size (3.2 and 3), not placement scale, so the kit bodies stay as they are.Spots are fixed (no random number), 1.5 to 4 m off the nearest path, clear of every collider and the pool, and 4 m from the older life's spots (a contract row holds that). Reduced motion holds the kit's one pleasant frame, LOW draws every other one, LITE none. No coyote, no fox, no people, nothing sacred. One draw call, no light, no collider.
// =============================================================================

import { Group } from 'three';
import { ST } from './redrockdesertstages.js';
import * as P from './redrockdesertplan.js';

/** Where each one sits and what it is (the lizard is turquoise and yellow, the cottontails dark grey-brown, so both stand out from the red sand). */
export const WILD = Object.freeze([
  { kind: 'lizard', x: -2.7, z: 22.5, yaw: 1.5, look: { size: 3.2, colours: [0x1f9c8a, 0xe9dc9a], marks: [{ on: 'head', hex: 0xe0b83a, soft: 0.08 }, { on: 'neck', a: [0, 0.8], hex: 0x17130f, soft: 0.04 }, { on: 'trunk', u: [0.3, 0.7], a: [0, 0.4], hex: 0x6fc7a8, soft: 0.1 }] } },
  { kind: 'rabbit', x: 4.6, z: 17, yaw: -2.2, look: { size: 3, earLen: 0.07, colours: [0x8a7b6c, 0xeee6d8] } },
  { kind: 'rabbit', x: 9.5, z: -60.6, yaw: 2.4, look: { size: 3, earLen: 0.07, colours: [0x8a7b6c, 0xeee6d8] } },
]);

const CLEAR = 0.6; // metres a wandering animal keeps from any collider
const COLLIDERS = P.redrockdesertColliders();
/** Where a wild animal may step: inside the place, off every path and collider, out of the pool. */
export const wildFree = (/** @type {number} */ x, /** @type {number} */ z) => {
  const B = P.REDROCKDESERT_BOUNDS;
  return x > B.minX + 2 && x < B.maxX - 2 && z > B.minZ + 2 && z < B.maxZ - 2 && P.pathGap(x, z) > 0.5 && !P.inWater(x, z) && !COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CLEAR);
};

const none = () => ({ object: new Group(), update() {}, dispose() {}, info: Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }) });

/** The wild group: its `object` goes into the scene beside the life's group; update(t, cat) every frame; dispose() when the world goes. */
export function createRedrockdesertWild(/** @type {{ reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const W = ST.c; // stage c not in (never so in the game): no wild animals
  if (!W) return none();
  const rung = ctx.tier?.rung ?? 0, high = W.animalTier(rung) === 'high';
  const quality = ctx.tier?.bare ? 'lite' : ctx.tier?.name === 'low' && high ? 'low' : W.animalTier(rung);
  return W.makeAnimals({ animals: WILD.map((a) => ({ ...a })), seed: 41, quality, reducedMotion: !!ctx.reducedMotion, ground: () => 0, ok: wildFree, name: 'redrockdesert:wild' });
}
