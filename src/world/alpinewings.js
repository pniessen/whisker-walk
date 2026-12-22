// =============================================================================
// ALPINE VILLAGE, beauty pass: birds and insects. Two village songbirds and two honeybees, all from the shared nature kit (naturebirds.js, natureinsects.js; docs/nature-kit/birds.md).
// A black redstart (sooty back, a rust-orange tail, the bird of every alpine roof and wall) hops about the village grass beside the fountain; a house sparrow (brown back, pale belly, grey cap) feeds near the
// fountain's lane. Two honeybees work the wild flowers beside the arrival lane, the same blooms the butterflies visit. They are scenery that moves: nothing is touched, chased or frightened;
// the birds look up at her, hop off at 3 m and come back (the kit's own manners). Two draw calls, about 2,300 triangles on HIGH, half on LOW, none on LITE; one pose held under reduced motion.
// Part of the lazy stage (alpinelife.js, alpinestageb.js): nothing here runs at start-up. Seeded, no Math.random, no clock of its own.
// =============================================================================
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { slopeY, flowers, slopeTrees, slopeRocks, alpineVillageColliders, pathGap, ALPINEVILLAGE_BOUNDS as BOUNDS } from './alpinevillageplan.js';

/** The two songbirds' homes: x, z, and which look (see below). Both beside the village, on grass, a few metres off the lanes. */
export const SONGBIRDS = Object.freeze([Object.freeze({ x: 5.2, z: 21.2, look: 'redstart' }), Object.freeze({ x: 4.2, z: 33.4, look: 'sparrow' })]);
/** The bees: the wild flowers beside the arrival lane (x, z of two blooms in the plan's flowers()); each bee works the bloom nearest its home. */
export const BEE_HOMES = Object.freeze([Object.freeze({ x: 7.5, z: 34.3 }), Object.freeze({ x: 3.8, z: 10.7 })]);

const LOOKS = {
  redstart: { size: 2.4, colours: [0x3a3c44, 0x55524f, 0x23242a, 0xc9582a], beak: { len: 0.02, depth: 0.007 }, tail: { len: 0.08, width: 0.045 }, beakColour: 0x1b1b1d, legColour: 0x2b2420 },
  sparrow: { size: 2.4, colours: [0x8a6a46, 0xd2c6b0, 0x7d7f84, 0x5a4430], beakColour: 0x4a4038, legColour: 0xb89878, tail: { len: 0.07, width: 0.04 } },
};

/** Where a ground bird may stand: inside the walk, clear of every collider, every tree and rock, and off the lanes. */
function standable() {
  const solid = [...alpineVillageColliders().map((c) => [c.x, c.z, c.r + 0.6]), ...slopeTrees().map((t) => [t.x, t.z, 0.5 * t.s + 0.6]), ...slopeRocks().map((r) => [r.x, r.z, r.r + 0.5])];
  return (/** @type {number} */ x, /** @type {number} */ z) => x > BOUNDS.minX + 3 && x < BOUNDS.maxX - 3 && z > BOUNDS.minZ + 6 && z < BOUNDS.maxZ - 3 && pathGap(x, z) > 1.3 && !solid.some((s) => Math.hypot(x - s[0], z - s[1]) < s[2]);
}

/**
 * Build the group. `quality` is the kit's tier word; `still` holds one pose.
 * @param {{ tier?: { bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} ctx
 */
export function createAlpineWings(ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), reducedMotion = !!ctx.reducedMotion;
  const songbirds = makeBirds({
    birds: SONGBIRDS.map((b, i) => ({ kind: 'songbird', x: b.x, z: b.z, y: slopeY(b.x, b.z), yaw: 0.9 + i * 2.1, look: LOOKS[/** @type {'redstart' | 'sparrow'} */ (b.look)] })),
    seed: 31, quality, reducedMotion, ground: slopeY, ok: standable(), name: 'alpine:songbirds',
  });
  const blooms = flowers().map((f) => [f.x, slopeY(f.x, f.z) + 0.3, f.z]);
  const bees = makeInsects({ insects: BEE_HOMES.map((b) => ({ kind: 'bee', x: b.x, z: b.z, y: slopeY(b.x, b.z) + 0.3, scale: 2.8 })), sites: blooms, seed: 9, quality, reducedMotion, name: 'alpine:bees' });
  return {
    songbirds, bees,
    objects: [songbirds.object, bees.object],
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { songbirds.update(t, cat); bees.update(t, cat); },
    dispose() { songbirds.dispose(); bees.dispose(); },
  };
}
