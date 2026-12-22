import { makeAnimals, animalTier } from './natureanimals.js';
import { PINES_PATHS } from './pinespaths.js';
import { segDist } from '../segdist.js';

// The Pines' wild animals (beauty pass, wild animals), the nature kit's (docs/nature-kit/animals.md): red squirrels on the needle floor between the pines, and green frogs on the
// dry banks of the bogs, where the swamp half of this place begins. Both really live in a pine forest with a bog. Placed by hand, 2 to 4 m off the paths, clear of every find, hide,
// bog and trunk (test/pines.contract.test.js holds each against the real lists). The Pines' ground is flat. One mesh, one draw call; LOW draws every other one, LITE none, and reduced
// motion holds the kit's still frame. They go off a few steps when the cat comes close, and come back when she has gone. Not a start-up file: the Pines' own download carries it.

/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ kind: string, x: number, z: number, yaw: number, scale: number, look?: { colours: number[] } }} Wild */

/** Two squirrels on the pines' floor (by the spawn path and by the pine path) and a frog on the bank of the first bog (the budget is 2,500 triangles: three bodies). Yaw turns each toward the path. */
export const PINES_WILD = Object.freeze(/** @type {readonly Wild[]} */ ([
  { kind: 'squirrel', x: -22.6, z: 41, yaw: 3.14, scale: 3.0 },
  { kind: 'squirrel', x: -8.6, z: -4, yaw: 0.2, scale: 3.0 },
  { kind: 'frog', x: -36.4, z: 12, yaw: 1.6, scale: 3.6, look: { colours: [0x6fcf3a, 0xf0f0c0] } },
].map((w) => Object.freeze(w))));

/** How far a wild animal keeps from a path's centre line (a path is 3 m wide), a trunk's middle and a bog's or the mire's edge. */
export const WILD_CLEAR = Object.freeze({ path: 1.9, trunk: 0.9, water: 0.8 });

/**
 * Where an animal may step: off the paths, out of the water (the pines' keepOut lists) and clear of the trunks.
 * @param {{ rects: readonly { minX: number, maxX: number, minZ: number, maxZ: number }[], capsules: readonly { x1: number, z1: number, x2: number, z2: number, r: number }[] }} keepOut
 * @param {readonly { x: number, z: number, scale?: number }[]} trees
 */
export function wildOk(keepOut, trees) {
  return (/** @type {number} */ x, /** @type {number} */ z) => {
    if (PINES_PATHS.some((s) => segDist(x, z, s[0], s[1], s[2], s[3]) < WILD_CLEAR.path)) return false;
    if (keepOut.rects.some((r) => x > r.minX - WILD_CLEAR.water && x < r.maxX + WILD_CLEAR.water && z > r.minZ - WILD_CLEAR.water && z < r.maxZ + WILD_CLEAR.water)) return false;
    if (keepOut.capsules.some((c) => segDist(x, z, c.x1, c.z1, c.x2, c.z2) < c.r + WILD_CLEAR.water)) return false;
    return !trees.some((t) => Math.hypot(x - t.x, z - t.z) < WILD_CLEAR.trunk * (t.scale ?? 1));
  };
}

/**
 * The wild animals as a piece of the Pines' area life.
 * @param {{ scene: { add: (o: object) => void, remove: (o: object) => void }, keepOut: Parameters<typeof wildOk>[0], trees: Parameters<typeof wildOk>[1], ctx?: { tier?: { name?: string, rung?: number, bare?: boolean }, reducedMotion?: boolean } }} o
 */
export function pinesWild({ scene, keepOut, trees, ctx }) {
  const tier = ctx?.tier, still = !!ctx?.reducedMotion;
  const q = tier?.bare ? 'lite' : animalTier(tier?.rung ?? 0), quality = tier?.name === 'low' && q === 'high' ? 'low' : q;
  const kit = makeAnimals({ animals: PINES_WILD.map((w) => ({ ...w })), seed: 41, quality, reducedMotion: still, ground: () => 0, ok: wildOk(keepOut, trees), name: 'pines:wild' });
  if (kit.info.count) scene.add(kit.object);
  let T = 0;
  return {
    wild: { info: kit.info, object: kit.object },
    update(/** @type {number} */ dt, /** @type {unknown} */ _t, /** @type {Spot | undefined} */ cat) {
      if (!still) T += Math.min(dt || 0, 0.1);
      kit.update(T, cat ?? null);
    },
    dispose() { scene.remove(kit.object); kit.dispose(); },
  };
}
