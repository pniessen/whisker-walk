// ZURI AND THE DUST STORM: where things stand (world/savannaplan.js: north is -z, the kopje north-west, the watering hole at the middle). Numbers only.
// Zuri hides in the grass near the arrival track; the herd shelters at the kopje's foot; home is the herd's bank on the hole's south side.
import { KOPJE_TOP, savannaPerches } from '../../world/savannaplan.js';
import { CALF_HOME } from '../../world/savannaherd.js';

const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const ZURI_HIDES = Object.freeze([P(-33, 33), P(-29.5, 30), P(-36.5, 28.5)]); // she tumbles from one to the next
const PERCHES = savannaPerches(); // the three rock tops, one hop each (the first on its rim)
export const RAMP_FOOT = P(PERCHES[0].x, PERCHES[0].z); // the first rock's rim: the foot of the climb
export const ROCKS = Object.freeze(PERCHES.map((t) => P(t.x, t.z))); // her three hops up
export const ZURI_TOP = P(KOPJE_TOP.x + 1.1, KOPJE_TOP.z + 0.5); // beside the cat on the lookout
export const HOME = Object.freeze({ x: CALF_HOME.x, z: CALF_HOME.z + 1, r: 3 }); // the herd's bank
/** Six animals shelter in the lee of the rock (two of each species); each has its own place to stand at home. */
export const SHELTER = Object.freeze([P(-24.5, -19), P(-22, -21.5), P(-25.5, -16), P(-21, -18.5), P(-27.5, -15), P(-23, -14.5)]);
export const HOME_SPOTS = Object.freeze([P(HOME.x - 2.4, HOME.z), P(HOME.x + 2.4, HOME.z), P(HOME.x - 1.2, HOME.z + 1.8), P(HOME.x + 1.2, HOME.z + 1.8), P(HOME.x - 3.4, HOME.z + 1.2), P(HOME.x + 3.4, HOME.z + 1.2)]);
export const SPECIES_OF = Object.freeze(/** @type {const} */ (['wildebeest', 'zebra', 'gazelle', 'wildebeest', 'zebra', 'gazelle']));
