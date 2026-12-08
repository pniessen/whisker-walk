// A leaf, so a place that only wants the mottle (the Fair, the Farm, the neighbourhood) does not download the Park with it.
import { smoothField, smoothstep, lerp3 } from './dressing.js';

// A slow mottle over a mown lawn: broad sunny patches a little warmer and
// drier, broad shaded ones cooler and deeper, about 20 m across with a finer
// 9 m wobble, so the lawn isn't one flat sheet. A multiplier on the ground's
// vertex colour (tintGround) that grass.js's tufts follow too (GRASS_HOOKS.tint).
// Pure function of (x, z); hash-seeded fields, no draws. Shared with the
// neighbourhood's lawn (its own salt).
const LAWN_WARM = [1.07, 1.04, 0.86];
const LAWN_COOL = [0.86, 0.95, 0.97];
export function lawnMottle(/** @type {number} */ salt) {
  return (/** @type {number} */ x, /** @type {number} */ z) => {
    const f = 0.65 * smoothField(x, z, salt, 20) + 0.35 * smoothField(x, z, salt + 20, 9);
    const warm = smoothstep(0.05, 0.55, f);
    const cool = smoothstep(-0.05, -0.55, f);
    return lerp3(lerp3([1, 1, 1], LAWN_WARM, warm), LAWN_COOL, cool);
  };
}
