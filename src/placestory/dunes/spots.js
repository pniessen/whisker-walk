// SAHAR AND THE CRACKED JAR: where things stand (world/dunesplan.js: north is -z, the camp south-west, the pool south-east, the big dune north-west). Numbers only.
// Sahar stands by the camp's fire with her cracked jar; three springs lie hidden in the west hollow, behind the north dune and in the far south-east corner; a tall stone on a dune
// throws its long shadow towards the second; the guide star hangs over the third. The caravan leaves by the camp's north gap, the way the paw prints come.
import { FIRE, DUNES_BOUNDS } from '../../world/dunesplan.js';
import { MOUNDS } from '../../world/dunesboardplan.js';

const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const SAHAR = P(-21.4, 15.2); // beside the fire, facing the cat as she comes
export const JAR = P(-22.7, 14.3); // the cracked jar on its mat
export const SAHAR_R = 0.5; // her collider
export const JAR_R = 0.35;
export const SPRINGS = Object.freeze([P(-43.5, 3.5), P(-6, -37.5), P(40, 34)]); // west hollow, behind the north dune, far south-east
export const SPRING_R = 2.4; // the shimmer's radius
export const STONE = P(-6, -9); // the tall stone, on the top of the small dune north of the camp: its shadow points at the second spring
export const STONE_R = 0.55;
export const SHADOW_LEN = 15;
/** The paw prints from the camp to the first spring: waypoints (a print every PRINT_GAP metres along them, left and right). */
export const TRAIL = Object.freeze([P(-23.6, 13.4), P(-24.4, 9.4), P(-30, 6.4), P(-36, 5.6), SPRINGS[0]]);
export const PRINT_GAP = 1.3;
/** Where the caravan goes at dawn: Sahar's way, and the camel's way to join it (from the trough). */
export const EXIT = Object.freeze([P(-24.5, 12.5), P(-24, 9.5), P(-30, 6.5), P(-38, 3), P(-48, -1), P(-62, -5)]);
export const CAMEL_JOIN = Object.freeze([P(-12.4, 11), P(-14, 6.5), P(-24, 6.5)]); // (north round the tents, then along Sahar's way)
export const STAR = Object.freeze({ elev: 0.42, dist: 120, near: 14 }); // radians over the horizon, metres away, and how near the spring lifts it overhead

/** Where a scratch-here patch may lie, and what keeps it off the rest of the place. */
export const PATCHES = Object.freeze({ count: 5, margin: 4, fromMound: 5, fromEachOther: 7, fromSolid: 2, maxSlope: 0.3, reach: 2.6, secs: 2, r: 0.85 });
export const BOUNDS = DUNES_BOUNDS;
export const MOUND_AT = Object.freeze(MOUNDS.map((m) => P(m.x, m.z)));
export const FIRE_AT = P(FIRE.x, FIRE.z);
