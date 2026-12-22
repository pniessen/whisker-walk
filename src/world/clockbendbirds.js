// =============================================================================
// CLOCKBEND, BIRDS (beauty pass): the pond's two swans and three of the keep lawn's ravens, drawn with the shared nature kit (naturebirds.js, docs/nature-kit/birds.md) in place of the plain
// ball-and-cone figures clockbendlife.js still draws for the rest of the cast. A mute swan on the water is a big white bird with a long neck, an orange bill and black legs under it; a raven
// is a heavy black bird with a thick bill and a wedge tail, glossy blue-black. One merged mesh, one draw call: five birds in the kit's lean body (about 2,290 triangles in full; LOW draws a swan and a raven,
// LITE none). The lean body is how five birds fit an iPad's budget: the kit offers it only as the LOW tier (which keeps every other bird of a list), so each list has a stand-in between the birds (`everyOther`).
// Seeded and clock-driven (the walk's seconds); under reduced motion the kit holds one pleasant frame. Nothing is solid and nothing is hurt: a bird looks up when she comes near and shifts away
// a little from three metres. The swans never leave the pond water and a raven never lands on a path, in a tree or on the keep's drum. Lazy: only clockbendlife.js (stage b) imports it.
// =============================================================================
import { makeBirds, birdTier } from './naturebirds.js';
import * as P from './clockbendplan.js';

/** The pond's water level (clockbend.js draws it at y 0.03). */
export const POND_Y = 0.03;

/** A mute swan: the kit's duck, a long way bigger, white, an orange bill, black legs, a long neck. */
export const SWAN = Object.freeze({ size: 2.5, neck: 0.34, neckFwd: 0.05, beak: { len: 0.055, depth: 0.017, wide: 1.2, curve: -0.02 }, tail: { len: 0.07, width: 0.05 }, colours: [0xf3f1ea, 0xe9e6dc, 0xf6f4ee, 0xd8d4c8], beakColour: 0xe8742a, legColour: 0x2b2a2a, roam: 0.9 }); // roam (scaled by size): about 2 m round its spot, so it never leaves the water
/** A raven: the kit's crow, bigger, a thick bill, blue-black. */
export const RAVEN = Object.freeze({ size: 1.4, beak: { len: 0.08, depth: 0.03, curve: 0.3, wide: 0.9 }, tail: { len: 0.19, width: 0.07 }, colours: [0x1a1d27, 0x252936, 0x1a1d27, 0x0e1016], beakColour: 0x121317, legColour: 0x18181b, roam: 0.7 }); // about 1 m round its spot: it stays on the grass between the lawn path and the trees

/** Where each starts. `name` is the plain figure of clockbendlife.js it replaces. The order is the kit's: LOW keeps the first and the third, so a swan and a raven. */
export const HOMES = Object.freeze([
  Object.freeze({ name: 'swan0', kind: 'duck', x: -32.5, z: -23.6, y: POND_Y, yaw: 1.9, look: SWAN }),
  Object.freeze({ name: 'swan1', kind: 'duck', x: -28, z: -24.6, y: POND_Y, yaw: -2.4, look: SWAN }),
  Object.freeze({ name: 'raven4', kind: 'crow', x: 5.8, z: -21.8, y: 0, yaw: -1.2, look: RAVEN }),
  Object.freeze({ name: 'raven3', kind: 'crow', x: 5.8, z: -26, y: 0, yaw: 2.4, look: RAVEN }),
  Object.freeze({ name: 'raven2', kind: 'crow', x: 5.6, z: -19, y: 0, yaw: -2.6, look: RAVEN }),
]);
/** What LOW draws: a swan and a raven (the lean bodies are the same; it is the count that halves). */
export const LOW_HOMES = Object.freeze([HOMES[0], HOMES[2]]);

const POND = Object.freeze({ minX: -37.2, maxX: -24.8, minZ: -27.2, maxZ: -20.8 }); // the water, a bird's length in from the kerb
const LAWN = P.LAWNS[1];
const BLOCKS = Object.freeze([...P.parkTrees().map((t) => [t.x, t.z, 0.4 * t.s + 0.7]), [P.KEEP.x, P.KEEP.z, P.KEEP.r + 0.8]]);
/** Where a bird may stand: the swans on the pond's water, the ravens on the keep lawn's grass (off the paths, the trees and the keep). */
export function birdOk(/** @type {number} */ x, /** @type {number} */ z) {
  if (x > POND.minX && x < POND.maxX && z > POND.minZ && z < POND.maxZ) return true;
  if (x < LAWN.minX + 1 || x > LAWN.maxX - 1 || z < LAWN.minZ + 1 || z > LAWN.maxZ - 1 || P.pathGap(x, z) < 0.6) return false;
  return !BLOCKS.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2]);
}

/** The kit's LOW tier keeps every other bird of a list, in its lean body: a stand-in after each real bird (never built, never drawn) gives all of them the lean body. */
export const everyOther = (/** @type {readonly import('./naturebirds.js').BirdPlace[]} */ list) => list.flatMap((b) => [{ ...b }, { x: 0, z: 0 }]).slice(0, -1);

/** The five birds as one group (one draw call). `tier` is the game's `{ bare, rung }`; `reducedMotion` holds the still frame. */
export function createClockbendBirds(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0);
  const homes = quality === 'high' ? HOMES : quality === 'low' ? LOW_HOMES : [];
  const birds = homes.map(({ name: _n, ...b }) => ({ ...b }));
  const flock = makeBirds({ birds: everyOther(birds), seed: 12, quality: quality === 'lite' ? 'lite' : 'low', reducedMotion: !!ctx.reducedMotion, ground: () => 0, water: POND_Y, ok: birdOk, name: 'clockbend:birds' });
  ctx.scene.add(flock.object);
  /** The plain figures these stand in for. */
  const replaces = new Set(/** @type {string[]} */ (homes.map((h) => h.name)));
  return {
    replaces,
    info: flock.info,
    birds: flock.birds,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { flock.update(t, cat ?? null); },
    dispose() { ctx.scene.remove(flock.object); flock.dispose(); },
  };
}
