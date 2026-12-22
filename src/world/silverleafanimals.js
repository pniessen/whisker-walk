// =============================================================================
// SILVERLEAF, WILD ANIMALS: three small animals that really live on a dry Aegean hillside and its shore, built from the shared nature kit (natureanimals.js; docs/nature-kit/animals.md). Lazy stage only.
//   A SPUR-THIGHED TORTOISE (the kit's plated-dome body, a yellow-brown shell with dark blotches) walking the olive grove's floor; a WALL LIZARD (the kit's lizard, a grey-brown back, pale belly) basking
//   on the open hill by the steps; a SHORE CRAB (the kit's crab, a dull green-brown shell) at the cove's edge. They look round, nibble, bask and scurry; the cat makes them look up, and the tortoise tucks in.
// One mesh for the three (one draw call), no light, no collider, no shadow pass, nothing see-through, no glowing points. Seeded placement only (mulberry32), the walk's own clock, reduced motion holds the
// kit's one pleasant frame, LOW draws about half (the tortoise and the crab), LITE none. Nothing here is solid and nothing is caught or hurt.
// =============================================================================
import { mulberry32 } from '../rng.js';
import * as P from './silverleafplan.js';
import { greeceY } from './silverleafheight.js';
import { clearAt, LIFE_SEED } from './silverleafflowers.js';

export const ANIMAL_SPEC = Object.freeze({ animals: 3, draws: 1, triCap: 2500, name: 'silverleaf:animals' });

/** The tortoise: a yellow-brown shell, a pale underside; the lizard: grey-brown; the crab: a dull olive shell. */
const LOOKS = Object.freeze({
  // a land tortoise, not a pond turtle: a tall yellow-tan dome with dark seams, thick short legs, flat round feet
  tortoise: Object.freeze({ colours: [0x9a8248, 0xcdbd8a], girth: 0.07, wide: 1.1, legLen: 0.04, hindLen: 0.04, legR: 0.026, hindR: 0.028, foot: 0.03, hindFoot: 0.03, splay: 0.07, neckLen: 0.055, headLen: 0.05, extra: Object.freeze({ shell: [0xb39a52, 0x2c2616, 0x6a5630] }) }),
  lizard: Object.freeze({ colours: [0x7d7458, 0xdcd4aa] }),
  crab: Object.freeze({ colours: [0x6f6a44, 0xd6c9a0] }),
});

/** The places of the animals: seeded, every one cleared by clearAt (off paths, colliders, olive trunks, story spots), 1.5 to 4 m off a path so a child sees it, the crab on the beach beside the cove. Pure. */
export function animalPlaces() {
  const rnd = mulberry32(LIFE_SEED ^ 0xa11);
  const find = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {boolean} */ dry) => {
    for (let i = 0; i < 900; i++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), gap = P.pathGap(x, z);
      if (gap < lo || gap > hi || !clearAt(x, z, lo) || (dry && P.inWater(x, z)) || P.BENCHES.some((q) => Math.hypot(x - q[0], z - q[1]) < 2.2)) continue;
      return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
    }
    return { x: x0, z: z0 };
  };
  const tortoise = find(-9, -2, 4, 14, 0.9, 1.9, true), lizard = find(-8, -2, -16, -8, 0.9, 1.9, true), crab = find(-37, -31, 29, 36, 0.5, 99, true);
  return [
    { id: 'tortoise', kind: 'turtle', ...tortoise, yaw: 0.9, scale: 2.1, look: LOOKS.tortoise },
    { id: 'lizard', kind: 'lizard', ...lizard, yaw: -0.6, scale: 2.4, look: LOOKS.lizard },
    { id: 'crab', kind: 'crab', ...crab, yaw: 2.2, scale: 3.4, look: LOOKS.crab },
  ];
}

/** The wild animals: `kit` the builders of silverleafstagec.js (ST.c), `o.reducedMotion` reduced motion, `o.rung` the quality rung (or `bare`: none). Returns the kit's group, { object, update(t, cat), dispose(), info }. */
export function makeSilverleafAnimals(/** @type {import('./silverleafstagec.js').AnimalKit} */ kit, /** @type {{ reducedMotion?: boolean, rung?: number, bare?: boolean }} */ o = {}) {
  const quality = o.bare ? 'lite' : kit.animalTier(o.rung ?? 0);
  const okAt = (/** @type {number} */ x, /** @type {number} */ z) => clearAt(x, z, 0.4) && !P.inWater(x, z);
  const places = animalPlaces().map((p) => ({ kind: p.kind, x: p.x, z: p.z, yaw: p.yaw, scale: p.scale, look: p.look }));
  return kit.makeAnimals({ animals: places, seed: 41, quality, reducedMotion: !!o.reducedMotion, ground: greeceY, ok: okAt, name: ANIMAL_SPEC.name });
}
