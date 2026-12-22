// =============================================================================
// GRANITE VALLEY, BEAUTY PASS: BIRDS AND INSECTS. Built from the shared nature kit (naturebirds.js, natureinsects.js; docs/nature-kit/birds.md), coloured and placed for a granite valley of the high Sierra kind:
//   a golden eagle that circles the meadow below the great wall, and a Clark's nutcracker (pale grey, black wings and tail, a long black bill) that walks and pecks the stony ground by the camp path;
//   two butterflies (a western tiger swallowtail and a California tortoiseshell) and a bumblebee that work the meadow's real flowers beside the main path and the east path.
// Two groups, so two draw calls, 2,456 triangles together (birds 2 x 776, insects 256 + 256 + 392). LOW: the same two birds leaner and one butterfly (1,160); LITE: nothing. Nothing is solid, nothing is caught or fed:
// the nutcracker flutters off if she comes near, the rest go about their day. Seeded by the kit (no Math.random), driven by the life's own clock; reduced motion holds the kit's still frame.
// Part of the life stage (granitelive.js builds it); nothing here runs at start-up.
// =============================================================================
import * as P from './graniteplan.js';
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { BUTTERFLY_COLOURS } from './natureinsectshape.js';

/** The golden eagle: the kit's soarer, a little bigger, dark gold-brown with a paler head and pale wing patches. It circles at `y` metres over the meadow; the circle (its roam times 1.25) stays inside the valley. */
export const EAGLE = Object.freeze({ kind: 'soarer', x: -6, z: 2, y: 11, scale: 3.4, yaw: 0.6, look: Object.freeze({ size: 1, colours: [0x4a3a28, 0x6e5a40, 0xb08a4e, 0x2a231c], beakColour: 0x2a2620, legColour: 0xd8b03a }) });
/** The Clark's nutcracker: the kit's crow in grey, black wings and tail, a long straight black bill; on the stony ground beside the camp path. */
export const NUTCRACKER = Object.freeze({ kind: 'crow', x: -26.5, z: 5.5, yaw: 1.0, scale: 1.9, look: Object.freeze({ size: 1, beak: Object.freeze({ len: 0.082, depth: 0.017, curve: 0.04, wide: 0.8 }), tail: Object.freeze({ len: 0.15, width: 0.06 }), colours: [0x9c9b96, 0xb7b4ac, 0xaaa9a3, 0x151517], beakColour: 0x141416, legColour: 0x1c1c1f }) });
/** The meadow flowers they visit (real heads from the plan's meadowFlora, 0.34 m up): the first is the bumblebee's, four lie beside the main path below the camp and two by the east path. */
export const WING_SITES = Object.freeze([[-19.55, 2.77], [-17.79, 1.88], [-16.64, 4.41], [-17.6, 9.19], [4.36, 16.96], [0.47, 21.03]].map(([x, z]) => Object.freeze({ x, z })));
export const BUTTERFLIES = Object.freeze([{ x: -17.6, z: 5, colours: BUTTERFLY_COLOURS[1] }, { x: 4.4, z: 17, colours: BUTTERFLY_COLOURS[0] }].map((b) => Object.freeze(b)));
export const BEE = Object.freeze({ x: -19, z: 3.2 });
const FLOWER_Y = 0.34;
const B = P.GRANITE_BOUNDS;

let solids = /** @type {{ x: number, z: number, r: number }[] | null} */ (null);
/** Where a bird may land: inside the valley, off the paths, the river, the pool and every collider (with a body's width to spare). */
export function wingsOk(/** @type {number} */ x, /** @type {number} */ z) {
  solids ??= P.graniteColliders();
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < 0.9 || P.riverGap(x, z) < 0.9 || Math.hypot(x - P.POOL.x, z - P.POOL.z) < P.POOL.r + 0.9) return false;
  return !solids.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6);
}

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null, ground: (x: number, z: number) => number }} ctx */
export function createGraniteWings(ctx) {
  const rung = ctx.tier?.bare ? 7 : (ctx.tier?.rung ?? (ctx.tier && (ctx.tier.name === 'low' || ctx.tier.shadows === false) ? 3 : 0));
  const quality = birdTier(rung), still = !!ctx.reducedMotion;
  const birds = makeBirds({
    birds: [EAGLE, NUTCRACKER].map((b) => ({ ...b, y: b.kind === 'soarer' ? b.y : ctx.ground(b.x, b.z) })),
    seed: 31, quality, reducedMotion: still, ground: ctx.ground, ok: wingsOk, name: 'granite:birds',
  });
  const lowInsects = quality === 'low';
  const insects = makeInsects({
    insects: [
      ...BUTTERFLIES.slice(0, lowInsects ? 1 : 2).map((b) => ({ kind: /** @type {'butterfly'} */ ('butterfly'), x: b.x, z: b.z, y: ctx.ground(b.x, b.z) + 0.5, scale: 2.6, colours: [...b.colours] })),
      ...(lowInsects ? [] : [{ kind: /** @type {'bee'} */ ('bee'), x: BEE.x, z: BEE.z, y: ctx.ground(BEE.x, BEE.z) + 0.4, scale: 2.4 }]),
    ],
    sites: WING_SITES.map((s) => [s.x, ctx.ground(s.x, s.z) + FLOWER_Y, s.z]),
    seed: 32, quality, reducedMotion: still, name: 'granite:insects',
  });
  ctx.scene.add(birds.object, insects.object);
  const objects = [birds.object, insects.object];
  return {
    birds, insects, objects,
    info: Object.freeze({ triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) { birds.update(t, cat); insects.update(t, cat); },
    dispose() { birds.dispose(); insects.dispose(); },
  };
}
