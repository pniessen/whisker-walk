// A walk to a place, for the Board's tap-to-walk (and a tap on a critter). A route is a list of points to walk through;
// the follower turns the cat's place and the route into the stick vector each frame (src/board/screenmath.js stickFor).
// Safety first: a route is only ever planned over the game's own walkable test and its path finder (src/pathfind.js,
// with the ground's canStep, so a ledge or a wall is never a step), and a place that cannot be reached gives null: the
// cat does nothing. The cat's own collision pass still has the last word every frame.
import { findPath } from '../pathfind.js';
import { isWalkableAt } from '../player.js';
import { stickFor } from './screenmath.js';

export const SNAP_MAX_M = 4; // a tapped place this far from anywhere a cat can stand is not reachable: do nothing
export const ARRIVE_M = 0.45; // a waypoint is reached this close
export const END_M = 0.6; // the walk is over this close to its end
const MAX_CELLS = 30000;

/**
 * The route from the cat to a tapped ground point, or null when there is none worth walking.
 * @param {{ areaData: { bounds?: { minX: number, maxX: number, minZ: number, maxZ: number }, colliders?: unknown[], waters?: unknown[] }, ground?: { flat?: boolean, canStep?: (ax: number, az: number, bx: number, bz: number) => boolean } }} session
 * @param {{ x: number, z: number }} from
 * @param {{ x: number, z: number }} to
 * @param {{ memo?: object }} [opts]
 * @returns {{ x: number, z: number }[] | null}
 */
export function planRoute(session, from, to, { memo = {} } = {}) {
  const area = session?.areaData;
  const b = area?.bounds;
  if (!b || !Number.isFinite(to.x) || !Number.isFinite(to.z)) return null;
  const g = session.ground;
  const canStep = g && g.flat === false && typeof g.canStep === 'function' ? (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => /** @type {NonNullable<typeof g.canStep>} */ (g.canStep)(ax, az, bx, bz) : null;
  const walkable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z);
  // A bigger map gets a coarser grid, so the search stays small.
  const cell = Math.max(1, Math.ceil(Math.sqrt(((b.maxX - b.minX) * (b.maxZ - b.minZ)) / MAX_CELLS)));
  const way = findPath(walkable, b, from, to, { cell, canStep, memo, maxCells: MAX_CELLS * 2 });
  if (!way || !way.length) return null;
  const end = way[way.length - 1];
  if (Math.hypot(end.x - to.x, end.z - to.z) > SNAP_MAX_M) return null;
  if (!walkable(end.x, end.z)) return null;
  return way;
}

/**
 * Follows a route. step(pos, yaw) gives the stick for this frame, or null once the walk is over.
 * @param {{ x: number, z: number }[]} path
 * @param {{ mag?: number, endM?: number, slowM?: number, slowMag?: number }} [opts]  mag: the stick's length; slowM / slowMag: a stalk for the last metres
 */
export function createFollower(path, { mag = 1, endM = END_M, slowM = 0, slowMag = 0.4 } = {}) {
  let i = 0;
  const last = path[path.length - 1];
  return {
    get index() { return i; },
    get last() { return last; },
    /** @param {{ x: number, z: number }} pos  @param {number} yaw */
    step(pos, yaw) {
      if (!last) return null;
      const toEnd = Math.hypot(last.x - pos.x, last.z - pos.z);
      if (toEnd <= endM) return null;
      while (i < path.length - 1 && Math.hypot(path[i].x - pos.x, path[i].z - pos.z) <= ARRIVE_M) i++;
      const p = path[i];
      return stickFor(p.x - pos.x, p.z - pos.z, yaw, slowM > 0 && toEnd <= slowM ? slowMag : mag);
    },
  };
}
