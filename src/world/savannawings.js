// =============================================================================
// SUNSET SAVANNA, beauty pass: birds and insects (lazy stage: created by savannalife.js, never at start-up). Built from the shared nature kit (docs/nature-kit/birds.md), coloured and placed for this plain:
//   - a great egret (the kit's wader, white, yellow beak, black legs) stalking the mud ring of the watering hole, as egrets do at every African pool;
//   - a helmeted guineafowl (the kit's crow body, slate with a blue head and an ivory casque-beak) walking and pecking on the dry grass east of the hole;
//   - a bee working the dusty-rose flower patch on the south shore, and a butterfly visiting the flower heads of the hole's patches (the heads the decoration really draws).
// Two draws in all (one merged mesh of birds, one of insects), 2,280 triangles at most, no collider, no light. Same seed, same flock. Everything moves on the life's own clock; under reduced motion each bird
// stands looking and the insects hold one frame; LOW draws about half, LITE none. Nothing is caught, chased or hurt: the birds step or flutter off when she comes close, and come back.
// =============================================================================
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import { SAVANNA_DECOR } from './savannadecor2plan.js';
import { HOLE, savannaColliders, trailDistance, SAVANNA_BOUNDS } from './savannaplan.js';

/** The great egret: tall, white, a long yellow beak, black legs. */
const EGRET = Object.freeze({ size: 1.6, colours: [0xf3f1ea, 0xf7f5ee, 0xf7f5ee, 0xe9e6dc], beakColour: 0xe3b83a, legColour: 0x25221f });
/** The helmeted guineafowl: slate body, a blue bare head, a pale beak, a short round tail, dark legs. */
const GUINEA = Object.freeze({ size: 2.2, beak: { len: 0.045, depth: 0.017, curve: 0.1, wide: 0.9 }, tail: { len: 0.05, width: 0.07 }, neck: 0.025, legLen: 0.09, colours: [0x4d5666, 0x3f4756, 0x5f8fc2, 0x8d96a6], beakColour: 0xd9cfae, legColour: 0x2c2a2a });

/** Where the egret and the guineafowl start: the egret on the mud ring's south side, the guineafowl on the open grass east of the hole (both off the trail and every collider). */
export const BIRD_HOMES = Object.freeze([
  Object.freeze({ kind: 'wader', x: 10.5, z: 0.3, yaw: 1.9, look: EGRET }),
  Object.freeze({ kind: 'crow', x: 7, z: 14.5, yaw: 3.6, look: GUINEA }),
]);

/** The heads of the flower patches round the hole, as savannadecor.js draws them (same hash, same radius, the bloom at 0.22 of the patch's size); the south shore's patch first, for the bee. */
export function flowerHeads() {
  const patches = SAVANNA_DECOR.filter((d) => d.kind === 'flower-patch' && Math.hypot(d.x - HOLE.cx, d.z - HOLE.cz) < 16).sort((a, b) => (a.x === 5.74 ? -1 : 0) - (b.x === 5.74 ? -1 : 0));
  /** @type {number[][]} */ const out = [];
  for (const d of patches) {
    for (let i = 0; i < 2; i++) {
      const a = hash01(d.x, d.z, 60 + i) * 6.28, r = (0.15 + hash01(d.x, d.z, 65 + i) * 0.35) * d.size;
      out.push([d.x + Math.cos(a) * r, 0.22 * d.size + 0.06, d.z + Math.sin(a) * r]);
    }
  }
  return out;
}

/** Insects: one bee on the south patch, one butterfly (orange, the plain's own colour) to start on another patch. */
export function insectPlaces() {
  const s = flowerHeads();
  return [
    { kind: /** @type {'bee'} */ ('bee'), x: s[0][0], z: s[0][2], y: s[0][1], scale: 4 },
    { kind: /** @type {'butterfly'} */ ('butterfly'), x: s[4][0], z: s[4][2], y: s[4][1], scale: 2.6, colours: [0xf0a23a, 0x3a2414, 0xf6efdc] },
  ];
}

/** Where a bird may land: inside the walkable box, off the water, off the trail and clear of every solid thing. */
export function birdOk() {
  const solids = savannaColliders();
  return (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(x) < SAVANNA_BOUNDS.maxX - 4 && Math.abs(z) < SAVANNA_BOUNDS.maxZ - 4 && Math.hypot(x - HOLE.cx, z - HOLE.cz) > HOLE.r + 0.6 && trailDistance(x, z) > 2.2 && !solids.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8);
}

/** @param {{ scene: import('three').Scene,reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} ctx */
export function createSavannaWings(ctx) {
  const still = !!ctx.reducedMotion, rung = ctx.tier?.bare ? 7 : (ctx.tier?.rung ?? 0), quality = birdTier(rung);
  const birds = makeBirds({ birds: BIRD_HOMES.map((b) => ({ ...b })), seed: 17, quality, reducedMotion: still, ground: () => 0, ok: birdOk(), name: 'savanna:birds' });
  const insects = makeInsects({ insects: insectPlaces(), sites: flowerHeads(), seed: 9, quality, reducedMotion: still, near: 30, name: 'savanna:insects' });
  ctx.scene.add(birds.object, insects.object);
  return {
    birds, insects,
    triangles: () => birds.info.triangles + insects.info.triangles,
    drawCalls: () => birds.info.drawCalls + insects.info.drawCalls,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat ?? null); insects.update(t, cat ?? null); },
    dispose() { birds.dispose(); insects.dispose(); },
  };
}
