// Canal Lock, beauty pass "light and color", the meadow's part: the lawn's own tint gets broad warm sunlit patches and cooler, deeper hollows. No triangles, no light; seeded (smoothField is hash01), no clock.
// Kept apart from canallocklight.js (the lazy stage's part) so the landing chunk, which paints the lawn, does not pull the stage's code in.
import { smoothField } from './dressing.js';

const WARM = Object.freeze([1.15, 1.07, 0.88]), COOL = Object.freeze([0.9, 0.96, 1.03]); // the lit side and the shaded side (multiplied into the colours)
const clamp01 = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;

/** The meadow's light at (x, z): sunlit warm patches and cooler hollows. `c` is the tint so far (written into `out`). */
export function lawnLight(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ c, /** @type {number[]} */ out) {
  const big = smoothField(x, z, 311, 19), small = smoothField(x, z, 317, 7);
  const sun = clamp01(0.5 + 1.7 * big + 0.4 * small), v = 0.95 + 0.1 * small;
  for (let k = 0; k < 3; k++) out[k] = c[k] * lerp(COOL[k], WARM[k], sun) * v;
  return out;
}
