// Rock Canyon: the birds and the insects. What a wadi in dry country really has: a glossy dark starling with rust-coloured wing patches (they walk the wall feet and rock ledges of
// sandstone gorges and are bold with people), a small grey-brown chat with a black tail (a wheatear, hopping from stone to stone), and, at the only flowers in the canyon (the
// oleanders by the spring), a bee and two butterflies. Built from the nature kit (naturebirds.js, natureinsects.js: one merged mesh each, so two draw calls), only coloured and placed
// here. Homes are seeded (a stream, never a random number) on the floor, off the paths, the water, the colliders and the story's spots; the birds roam only where that is still true.
// Moving things run on the life's clock; under reduced motion each holds the kit's one pleasant frame. LOW draws about half, a LITE tier none. Part of the lazy stage (canyonlife.js owns it).
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { mulberry32 } from '../rng.js';
import * as P from './canyonplan.js';
import { channelGap } from './canyonsoil.js';
import { GLINT_SPOTS, RIM, DOOR, SHELF, JAR_SPOT, JAR_DOWN, LAMP } from '../placestory/canyon/spots.js';

export const CANYON_BIRDS = Object.freeze({ maxTris: 2500, birds: 2, insects: 3, seed: 0x5b1d });
/** The starling: the kit's crow, small, blue-black and glossy, a rust patch at the wing tips and tail end (the accent zone), a slim dark beak. */
const STARLING = Object.freeze({ size: 0.95, beak: { len: 0.05, depth: 0.014, curve: 0.1, wide: 0.8 }, tail: { len: 0.2, width: 0.06 }, colours: [0x1d2233, 0x2b3045, 0x1d2233, 0xc8662a], beakColour: 0x1a1a1e, legColour: 0x2a2220 });
/** The chat: the kit's songbird, sandy grey above, pale below, a black tail. */
const CHAT = Object.freeze({ size: 1.45, colours: [0x9a8e7c, 0xe6dcc8, 0x7e7262, 0x1b1916], beakColour: 0x1e1c1a, legColour: 0x2a2420 });
const SPOTS = [...GLINT_SPOTS, RIM, DOOR, SHELF, JAR_SPOT, JAR_DOWN, LAMP];
const inRect = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z, pad = 0) => x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad;

/** @type {{ x: number, z: number, r: number }[] | null} */ let walls = null;
/** Whether a bird may stand at (x, z): on the floor (not the stair or terrace), off the paths, the spring, the channel, the colliders and the story's spots. */
export function birdRoom(/** @type {number} */ x, /** @type {number} */ z, r = 0.1) {
  if (!P.onFloor(x, z) || inRect(P.STAIR_RECT, x, z, 1) || inRect(P.TERRACE, x, z, 1)) return false;
  if (!P.onFloor(x + 0.6, z) || !P.onFloor(x - 0.6, z) || !P.onFloor(x, z + 0.6) || !P.onFloor(x, z - 0.6)) return false;
  if (P.pathGap(x, z) < 0.5 + r) return false;
  if (Math.hypot(x - P.SPRING.x, z - P.SPRING.z) < P.SPRING.r + 0.8 || channelGap(x, z) < 0.5) return false;
  walls ??= P.canyonColliders();
  for (const c of walls) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.35 + r) return false;
  for (const s of SPOTS) if (Math.hypot(x - s.x, z - s.z) < 1.4 + r) return false;
  return true;
}

/** Each bird's home: the first seeded point in its window of the floor where a bird may stand (the same list every time). */
export function birdPlan() {
  const rnd = mulberry32(CANYON_BIRDS.seed);
  const windows = [
    { kind: 'crow', look: STARLING, minX: -46, maxX: -34, minZ: -7.5, maxZ: -3.5, yaw: 1.2, scale: 1.7 },
    { kind: 'songbird', look: CHAT, minX: -32, maxX: -17, minZ: 3.5, maxZ: 7, yaw: -2, scale: 1.6 },
  ];
  return windows.map((w) => {
    for (let i = 0; i < 400; i++) {
      const x = w.minX + rnd() * (w.maxX - w.minX), z = w.minZ + rnd() * (w.maxZ - w.minZ);
      if (birdRoom(x, z, 0.4)) return { kind: w.kind, look: w.look, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: P.relief(x, z), yaw: w.yaw, scale: w.scale };
    }
    throw new Error('no room for a canyon bird');
  });
}

/** The flower heads the bee works and the butterflies visit: the oleanders' blossoms, [x, y, z] (on top of the bush's upper lobe, which canyonprops.js draws 1.05 of the bush's size up, 0.38 across, so a flower is never inside the leaves). */
export function blossomSites() {
  return P.oleanders().flatMap((o) => [0, 1].map((k) => [o.x + (0.1 + (k - 0.5) * 0.3) * o.s, P.relief(o.x, o.z) + 1.28 * o.s, o.z - 0.05 * o.s]));
}
/** The insects, placed at the first flowers: a bee and two butterflies (the plain orange-and-dark one and a white one with a dark tip, both common wherever oleander blooms). */
export function insectPlan() {
  const s = blossomSites();
  const at = (/** @type {number} */ i) => s[i % s.length];
  return [
    { kind: /** @type {const} */ ('bee'), x: at(0)[0], y: at(0)[1], z: at(0)[2], scale: 2.2 },
    { kind: /** @type {const} */ ('butterfly'), x: at(3)[0], y: at(3)[1], z: at(3)[2], scale: 2.4, colours: [0xe8742a, 0x2a1810, 0xf4efe0] },
    { kind: /** @type {const} */ ('butterfly'), x: at(5)[0], y: at(5)[1], z: at(5)[2], scale: 2.4, colours: [0xf5f3ea, 0x23201c, 0x23201c] },
  ];
}

/** The kit's tier for the life's tier (null: the full pass). */
export function canyonBirdTier(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (!tier) return 'high';
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite') return 'lite';
  return tier.name === 'low' ? 'low' : birdTier(rung);
}

/** The birds and the insects as two meshes in `scene` (null on a LITE tier). */
export function createCanyonBirds(/** @type {{ scene: import('three').Object3D, tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} */ ctx) {
  const quality = canyonBirdTier(ctx.tier);
  if (quality === 'lite') return null;
  const reducedMotion = !!ctx.reducedMotion;
  const flock = makeBirds({ birds: birdPlan(), seed: CANYON_BIRDS.seed, quality, reducedMotion, ground: P.relief, ok: (x, z) => birdRoom(x, z, 0.05), name: 'canyon:birds' });
  const flies = makeInsects({ insects: insectPlan(), sites: blossomSites(), seed: CANYON_BIRDS.seed, quality, reducedMotion, name: 'canyon:insects' });
  ctx.scene.add(flock.object, flies.object);
  return {
    flock, flies,
    triangles: flock.info.triangles + flies.info.triangles,
    drawCalls: flock.info.drawCalls + flies.info.drawCalls,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { flock.update(t, cat); flies.update(t, cat); },
    dispose() { flock.dispose(); flies.dispose(); },
  };
}
