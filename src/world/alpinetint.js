// ALPINE VILLAGE: THE LAWN'S TINT. Where the grass is mown, golden or stony, as a multiplier on the lawn's green: alpine.js paints the lawn with it and alpineground.js blends its patches into it.
// Pure numbers (no scene, no clock, no random), so the lazy stage can read it without importing the world builder.
import { smoothstep, lerp3, lin } from './dressing.js';
import * as P from './alpineplan.js';

const MOWN = lin(0x8fb264).map((v, i) => v / lin(P.LOOK.grass)[i]); // the village's mown grass
const GOLD = lin(0xa3ae5c).map((v, i) => v / lin(P.LOOK.grass)[i]); // sunlit high meadow
const STONY = lin(0x8c8a76).map((v, i) => v / lin(P.LOOK.grass)[i]); // scree under the rock wall
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a soft mottle of green, mown in the village, golden up the slope's meadows, stony under the wall. */
export function alpineGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.92 + 0.08 * Math.sin(x * 0.23 + Math.sin(z * 0.19) * 2) * Math.cos(z * 0.21 - x * 0.11) + 0.04 * Math.sin(x * 0.7 + z * 0.6);
  let c = [m, m, m];
  const mown = 1 - smoothstep(0, 5, Math.hypot(Math.max(P.VILLAGE.minX - x, 0, x - P.VILLAGE.maxX), Math.max(P.VILLAGE.minZ - z, 0, z - P.VILLAGE.maxZ)));
  if (mown > 0) c = lerp3(c, [m * MOWN[0], m * MOWN[1], m * MOWN[2]], mown * 0.8);
  const gold = smoothstep(8, -30, z) * 0.55 * (1 - mown);
  if (gold > 0) c = lerp3(c, [m * GOLD[0], m * GOLD[1], m * GOLD[2]], gold);
  const stone = 1 - smoothstep(-40.5, -33, z);
  if (stone > 0) c = lerp3(c, [m * STONY[0], m * STONY[1], m * STONY[2]], stone * 0.8);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}
