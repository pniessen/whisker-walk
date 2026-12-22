// =============================================================================
// WATTLE CREEK, BEAUTY PASS: WILD ANIMALS. Built from the shared nature kit (natureanimals.js; docs/nature-kit/animals.md), bodies unchanged: two dark-brown dragon lizards basking on the red earth beside the worn
// track (a dark body stands out from the red ground; dragons really sun themselves on open bush earth) and two bright green tree frogs on the bank
// near the billabong's edge (green tree frogs sit on damp banks and reeds in the Australian bush). The kit owns the bodies and the movement (one merged mesh for the lot: one draw call,
// at most 2,452 triangles on HIGH, about half on LOW, none on LITE); this file only says WHICH animals, WHERE and in WHAT colours (a look's colours and a larger scale, nothing else).
// Placement is seeded (hash01): 1 to 4 m from a path, off every collider, out of the water, clear of the birds' feeding boxes and the places of interest. The kit has them look up, then
// move a little way off and watch when the cat comes near; nothing is chased. Reduced motion holds the kit's one pleasant frame. Part of the lazy stage (wattlelife.js creates it).
// No random number, no clock.
// =============================================================================

import { makeAnimals, animalTier } from './natureanimals.js';
import { hash01 } from './hashmath.js';
import * as P from './wattleplan.js';

const SEED = 0x51e3;
/** The dragon lizard: the kit's lizard in a pale sand coat with a cream belly and rust flecks (it stands out from the red earth); a metre-scale animal would be wrong, so ~30 cm long with the tail. */
const DRAGON = Object.freeze({ colours: [0x5a3a22, 0xe8d6a0] });
/** The green tree frog: the kit's frog in a bright leaf green with a cream belly. */
const TREE_FROG = Object.freeze({ colours: [0x74b640, 0xeef0c8] });

/** Where each animal lives: a box, the kind, its look and its scale (the kit's bodies are a few centimetres: scaled up so they read from the path). The order matters: LOW keeps every other one (a lizard and a frog). */
const HOMES = Object.freeze([
  { kind: 'lizard', look: DRAGON, scale: 5, x0: -27, x1: -23, z0: 0.9, z1: 1.45 },
  { kind: 'frog', look: TREE_FROG, scale: 4.5, x0: -20.6, x1: -19.4, z0: 17, z1: 18.2 },
  { kind: 'frog', look: TREE_FROG, scale: 4.2, x0: -19.2, x1: -18.2, z0: 18.8, z1: 19.6 },
  { kind: 'lizard', look: DRAGON, scale: 5, x0: -13, x1: -9, z0: 0.9, z1: 1.45 },
]);

const colliders = () => P.wattleColliders();
/** May an animal stand at (x, z)? Inside the place, 1 m or more off a path (and under 4), out of the water, clear of anything solid, clear of the birds' feeding boxes. */
const clearOf = (/** @type {{ x: number, z: number, r: number }[]} */ solid, /** @type {number} */ m) => (/** @type {number} */ x, /** @type {number} */ z) => {
  const B = P.WATTLE_BOUNDS, gap = P.pathGap(x, z);
  return x > B.minX + 3 && x < B.maxX - 3 && z > B.minZ + 3 && z < B.maxZ - 3 && gap > m && gap < 4 && !P.inWater(x, z) && P.pathGap(x, z) > m && !solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + m) && !(x > -35 && x < -17.5 && z > 6 && z < 9);
};

/** The seeded places of the animals (a pure function: the contract test reads it). */
export function animalPlaces() {
  const free = clearOf(colliders(), 1);
  return HOMES.map((h, i) => {
    let x = (h.x0 + h.x1) / 2, z = (h.z0 + h.z1) / 2;
    for (let k = 0; k < 40; k++) {
      const cx = h.x0 + hash01(k, i, SEED) * (h.x1 - h.x0), cz = h.z0 + hash01(i, k, SEED + 1) * (h.z1 - h.z0);
      if (free(cx, cz)) { x = cx; z = cz; break; }
    }
    return { kind: h.kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: 0, yaw: hash01(i, 7, SEED) * Math.PI * 2, look: h.look, scale: h.scale };
  });
}

export function createWattleAnimals(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, reducedMotion = !!ctx.reducedMotion;
  const quality = ctx.tier?.bare ? 'lite' : animalTier(ctx.tier?.rung ?? 0);
  const ok = clearOf(colliders().filter((c) => c.r > 0.5), 0.8);
  const wild = makeAnimals({ animals: animalPlaces(), seed: SEED, quality, reducedMotion, ground: () => 0, ok, name: 'wattle:animals' });
  scene.add(wild.object);
  let disposed = false;
  return {
    /** @param {number} T the life's one clock (seconds); @param {{ x: number, z: number } | undefined} cat */
    update(T, cat) { if (!disposed) wild.update(T, cat ?? null); },
    /** Where the animals stand now (a test and the picture page read it). */
    positions: () => wild.animals.map((/** @type {{ x: number, z: number }} */ a) => ({ x: a.x, z: a.z })),
    info: () => wild.info,
    dispose() { if (disposed) return; disposed = true; scene.remove(wild.object); wild.dispose(); },
  };
}
