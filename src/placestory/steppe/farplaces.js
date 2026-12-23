// The Steppe's far places (spec section 4): a short list of places a long way apart, the circle that counts as arriving, the one dry way over the river, and whether the camp can be seen from a spot.
// Pure: no three.js, no clock, no random. Nothing here is collected or timed; walking in only "wakes" a place.
import { FORD, RIVER, TENTS, FLAT_STONE, RISE, STEPPE_BOUNDS } from '../../world/steppeplan.js';

/** @typedef {{ x: number, z: number }} Pt */

/** The arrival circle in metres. */
export const ARRIVE = 6;
/** Felt's tent (the first of the camp) and the spot at its door where Felt sits. */
export const HOME_TENT = TENTS[0];
export const FELT_AT = Object.freeze({ x: 65.8, z: 185.2 });

/** `r` is the arrival circle; the herd is spread over the whole bend, so its circle is wider. */
export const FAR = Object.freeze({
  camp: Object.freeze({ x: FELT_AT.x, z: FELT_AT.z, r: ARRIVE, beacon: 'smoke' }),
  herd: Object.freeze({ x: 184, z: 118, r: 14, beacon: 'dust' }),
  spring: Object.freeze({ x: FLAT_STONE.x, z: FLAT_STONE.z, r: ARRIVE, beacon: 'cranes' }),
  rise: Object.freeze({ x: RISE.x, z: RISE.z + 3, r: ARRIVE + 1, beacon: 'strip' }),
});

export const arrived = (/** @type {keyof typeof FAR} */ id, /** @type {Pt} */ p) => Math.hypot(p.x - FAR[id].x, p.z - FAR[id].z) <= FAR[id].r;

/** Where the river's middle line is at this `z` (the river only ever runs on toward larger z). */
export function riverX(/** @type {number} */ z) {
  const pts = RIVER.pts;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    if (z <= bz) return ax + (bx - ax) * Math.max(0, (z - az) / (bz - az));
  }
  return pts[pts.length - 1][0];
}
export const eastOfRiver = (/** @type {Pt} */ p) => p.x > riverX(p.z);

/** The two dry ends of the ford's stepping stones. */
export const WEST_BANK = Object.freeze({ x: FORD.x - 7, z: FORD.z + 3.5 });
export const EAST_BANK = Object.freeze({ x: FORD.x + 7, z: FORD.z - 3.5 });

/** Where to head from `p` to reach `to`: straight there, or first over the ford when the river lies between. */
export function wayTo(/** @type {Pt} */ p, /** @type {Pt} */ to) {
  const east = eastOfRiver(p);
  if (east === eastOfRiver(to)) return { x: to.x, z: to.z, ford: false };
  const near = east ? EAST_BANK : WEST_BANK, far = east ? WEST_BANK : EAST_BANK;
  const at = Math.hypot(p.x - near.x, p.z - near.z) <= 5 || Math.hypot(p.x - FORD.x, p.z - FORD.z) <= 8;
  const goal = at ? far : near;
  return { x: goal.x, z: goal.z, ford: true };
}

/** How far the camp's smoke column can be made out (it is drawn clear of the fog). */
export const SMOKE_SEEN_M = 420;
export const campInSight = (/** @type {Pt} */ p) => Math.hypot(p.x - HOME_TENT.x, p.z - HOME_TENT.z) <= SMOKE_SEEN_M
  && p.x >= STEPPE_BOUNDS.minX && p.x <= STEPPE_BOUNDS.maxX && p.z >= STEPPE_BOUNDS.minZ && p.z <= STEPPE_BOUNDS.maxZ;
