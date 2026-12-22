// CANAL LOCK: THE MEADOW'S TINT (moved out of canallock.js so the ground texture's lazy stage can read it without importing the landing chunk). Pure: no THREE, no clock, no random number.
import { smoothstep, lerp3, lin } from './dressing.js';
import { lawnLight } from './canallocklawn.js';
import * as P from './canallockplan.js';

const GRASS = 0x78985f; // the meadow's grey-green (canallock.js paints the lawn with the same hex)
const DAMP = lin(0x5f8658).map((v, i) => v / lin(GRASS)[i]); // the greener grass by the water
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a soft mottle with broad drifts of dry and lush turf, greener along the banks, browner where a path has worn the grass. */
export function canalLockGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.92 + 0.07 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.19 - x * 0.1) + 0.03 * Math.sin(x * 0.7 + z * 0.6) + 0.08 * Math.sin(x * 0.06 + 1) * Math.sin(z * 0.08 + 2), dry = Math.sin(x * 0.085 - z * 0.12 + 0.5) * Math.sin(z * 0.05 + x * 0.03), wear = 1 - smoothstep(0.2, 2.4, P.pathGap(x, z));
  const bank = 1 - smoothstep(0, 5, Math.abs(z + 3) - 5);
  const c = bank > 0 ? lerp3([m, m, m], [m * DAMP[0], m * DAMP[1], m * DAMP[2]], bank * 0.6) : [m, m, m];
  _g[0] = c[0] * (1 + 0.15 * dry + 0.14 * wear); _g[1] = c[1] * (1 - 0.02 * dry - 0.04 * wear); _g[2] = c[2] * (1 - 0.2 * dry - 0.22 * wear);
  return lawnLight(x, z, _g, _g); // the sunlit patches and the cooler hollows (canallocklight.js)
}
