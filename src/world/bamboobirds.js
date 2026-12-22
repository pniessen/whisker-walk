// =============================================================================
// BAMBOO MIST (beauty pass: birds and insects). Two kit groups, nothing of our own shape: a GREAT EGRET (the kit's wader: white, a yellow bill, black legs) that stalks the shallow stream
// east of the bridge, a LITTLE GREBE (the kit's duck: dark, a chestnut cheek, a short bill) that paddles and dips among the lily pads, and two DRAGONFLIES that hover, dart and settle on
// the reed tips by the stream and the pond. They are the birds and insects a damp bamboo grove with a slow stream and a pond really has (egrets and herons fish the shallows beside the
// heron's post; grebes keep to still ponds with lily pads; dragonflies hunt over reeds and open water). There are no flowers in this place, so no bees and no butterflies.
// The placement is plain data (seeded, clear of the boards, the posts, the hut and the boulders); the motion is the kit's (docs/nature-kit/birds.md): clock-driven, the cat makes them look up and
// lift away (nothing is chased or hurt), reduced motion holds one pleasant frame, LOW draws about half, LITE none. Two meshes, two draws, no light, no collider, no shadow.
// Part of the lazy stage: bamboomistlife.js builds it and puts it in the scene beside the life's group. Draws no random number and reads no clock.
// =============================================================================

import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { POND, pathGap, streamGap, reeds, bambooMistColliders } from './bamboomistplan.js';
import { stoneColliders } from './bamboorockbark.js';

export const BIRDS = Object.freeze({ egrets: 1, grebes: 1, dragonflies: 2, water: 0.045, reedTip: 1.2, seed: 7, insectSeed: 11 });

/** The great egret: white all over, the kit's wader with a yellow bill and black legs, a little under a heron's height. */
export const EGRET = Object.freeze({ size: 1.3, colours: [0xf1f2ee, 0xf8f9f5, 0xf6f7f3, 0xe6e8e2], beakColour: 0xe2b934, legColour: 0x2a2a28 });
/** The little grebe: dark brown, a pale belly, a chestnut cheek, a short dark bill with a pale tip's worth of gape (the bill is one colour). */
export const GREBE = Object.freeze({ size: 1.6, beak: { len: 0.034, depth: 0.0125, curve: 0, wide: 1 }, tail: { len: 0.03, width: 0.035 }, colours: [0x4b3d33, 0xb8a58c, 0x7a3f2a, 0x2f2823], beakColour: 0x2c2b27, legColour: 0x55584a });

/** Where the egret stalks: the stream between the bridge's east end and the reach before chime post B. */
export const EGRET_HOME = Object.freeze({ x: -9.8, z: 3.8 });
/** Where the grebe paddles: the pond's open middle-west, clear of the east and south banks where the frogs sit. */
export const GREBE_HOME = Object.freeze({ x: POND.x + 2.4, z: POND.z - 2.6 });
/** Where the dragonflies live (over reeds, at the height the kit flies them). */
export const DRAGONFLY_HOMES = Object.freeze([Object.freeze({ x: -8, z: 3.2, y: 0.95 }), Object.freeze({ x: POND.x + 3.8, z: POND.z - 4.6, y: 0.95 })]);

const solid = () => [...bambooMistColliders(), ...stoneColliders()];
/** May a bird be at (x, z)? The egret: in the stream, east of the bridge and west of the third reach, off every boulder and post. The grebe: on the pond's open water. */
export function egretOk(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < -12 || x > 4.5 || streamGap(x, z) > -0.5 || pathGap(x, z) < 0.8) return false;
  return !solid().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7);
}
export function grebeOk(/** @type {number} */ x, /** @type {number} */ z) {
  return Math.hypot(x - POND.x, z - POND.z) < POND.r - 1.4 && pathGap(x, z) > 1;
}

/** The reed tips the dragonflies settle on: the reeds within 6 m of either dragonfly's home, [x, y, z]. */
export function reedTips() {
  return reeds().filter((r) => DRAGONFLY_HOMES.some((h) => Math.hypot(r.x - h.x, r.z - h.z) < 6)).map((r) => [r.x, BIRDS.reedTip, r.z]);
}
/** Every spot anything here may stand or hover at, for the tests: { x, z, r } (r: how far it may stray). */
export function zones() {
  return [{ x: EGRET_HOME.x, z: EGRET_HOME.z, r: 6.5, id: 'egret' }, { x: GREBE_HOME.x, z: GREBE_HOME.z, r: 4.6, id: 'grebe' }, ...DRAGONFLY_HOMES.map((h, i) => ({ x: h.x, z: h.z, r: 7, id: `dragonfly${i}` }))];
}

export function createBambooBirds(/** @type {{ reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const still = !!ctx.reducedMotion;
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0);
  const birds = makeBirds({
    birds: [
      { kind: 'wader', x: EGRET_HOME.x, z: EGRET_HOME.z, y: BIRDS.water, yaw: 1.1, look: EGRET },
      { kind: 'duck', x: GREBE_HOME.x, z: GREBE_HOME.z, y: BIRDS.water, yaw: 4, look: GREBE },
    ],
    seed: BIRDS.seed, quality, reducedMotion: still, ground: () => BIRDS.water, water: BIRDS.water, ok: (x, z) => egretOk(x, z) || grebeOk(x, z), name: 'bamboo-birds:birds',
  });
  const insects = makeInsects({
    insects: DRAGONFLY_HOMES.map((h) => ({ kind: /** @type {'dragonfly'} */ ('dragonfly'), x: h.x, z: h.z, y: h.y, scale: 2.4 })),
    sites: reedTips(), seed: BIRDS.insectSeed, quality, reducedMotion: still, name: 'bamboo-birds:insects',
  });
  return { birds, insects, info: { triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls } };
}
