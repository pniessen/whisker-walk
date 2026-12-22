// Venice's small wild animals (stage c, part of the place's life): two green wall lizards sunning on the warm paving in the lane's two clear strips, and a shore crab
// on the pale kerb of the grand canal (both really live in a lagoon town: the wall lizard on sunny paving and house feet, the green shore crab on the quay and its steps).
// They are the shared nature kit's (natureanimals.js: one merged mesh, one draw call), with the kit's bodies unchanged, only larger by placement (a phone must see them) and recoloured
// so they stand out from the stone. Nothing is hurt or chased: they look up at the cat and go off a little way, calmly. Same seed, same animals; clock-driven (the life's own
// seconds); reduced motion holds one still frame; LOW draws two, LITE none. No collider, no light. Budget: three animals, about 2,100 triangles and one draw call (the contract test).
import * as P from './veniceplan.js';
import { ST } from './venicestages.js';

/** Where they live: the kind, the spot (off the paths, clear of the water), the way it faces, and its size on the kit's body. The order matters: LOW draws every other one (the two lizards). */
export const WILD = Object.freeze([
  { kind: 'lizard', x: 2.5, z: 21.5, yaw: 2.4, scale: 3.2 }, // the lane's east strip, by the first house front
  { kind: 'crab', x: 6.6, z: 10.1, yaw: 0, scale: 4 }, // on the south bank's kerb, out in the open east of the hump bridge (at the bridge's foot the parapet hid half of it)
  { kind: 'lizard', x: -2.5, z: 14.8, yaw: -0.8, scale: 3.2 }, // the lane's west strip, below the washing
].map((w) => Object.freeze(w)));
/** A wall lizard (bright green, pale belly) stands out of the grey-gold stone; the shore crab is a dark reddish brown against the pale kerb. */
export const LIZARD_LOOK = Object.freeze({ coat: 0x5f8f3a, belly: 0xe2dca0 });
export const CRAB_LOOK = Object.freeze({ coat: 0x8a3f26, belly: 0xe8d4a8 });
const KERB_Y = 0.12; // the kerb's top (venicestageb.js drawWaterside)
/** On a kerb (within 0.2 m of a quay edge line)? */
const onKerb = (/** @type {number} */ x, /** @type {number} */ z) => P.QUAY_EDGES.some(([x1, z1, x2, z2]) => x >= Math.min(x1, x2) - 0.1 && x <= Math.max(x1, x2) + 0.1 && z >= Math.min(z1, z2) - 0.2 && z <= Math.max(z1, z2) + 0.2);
/** The paving's height under the animals: the kerb's top, the square's stone (2 cm over the rest), or the flat quay. */
export const wildGround = (/** @type {number} */ x, /** @type {number} */ z) => (onKerb(x, z) ? KERB_Y : x > P.SQUARE.minX && x < P.SQUARE.maxX && z > P.SQUARE.minZ && z < P.SQUARE.maxZ ? P.SQUARE_Y : 0);
/** Where they may step: a lizard a short way round its home, off every path; the crab along its length of kerb, never off its edge. */
export const wildOk = (/** @type {number} */ x, /** @type {number} */ z) => P.pathGap(x, z) > 0.4 && WILD.some((w) => (w.kind === 'crab' ? Math.abs(x - w.x) < 0.9 && Math.abs(z - w.z) < 0.06 : Math.hypot(x - w.x, z - w.z) < 0.7));

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} ctx */
export function createVeniceWild(ctx) {
  const still = !!ctx.reducedMotion, W = ST.c; // stage c not in (never so in the game): no wild animals
  const rung = ctx.tier?.rung ?? 0, tier = !W || ctx.tier?.bare ? 'lite' : W.animalTier(rung);
  const quality = tier === 'high' && ctx.tier?.name === 'low' ? 'low' : tier;
  const none = { object: null, update() {}, dispose() {}, info: Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }), animals: /** @type {import('./natureanimalmove.js').Animal[]} */ ([]) };
  const wild = W ? W.makeAnimals({
    animals: WILD.map((w) => ({ ...w, look: w.kind === 'crab' ? CRAB_LOOK : LIZARD_LOOK })), seed: 13, quality, reducedMotion: still, ground: wildGround, ok: wildOk, name: 'venice:wild',
  }) : none;
  if (wild.object) ctx.scene.add(wild.object);
  let T = 0, gone = false;
  return {
    wild,
    info: wild.info,
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (gone) return;
      if (!still) T += Math.min(dt || 0, 0.1);
      wild.update(T, cat ?? null);
    },
    dispose() {
      if (gone) return;
      gone = true;
      if (wild.object) ctx.scene.remove(wild.object);
      wild.dispose();
    },
  };
}
