// THE LANTERN FOR THE BOTHY (the Scottish Highlands' story, design section 5; a lazy chunk on the place story host, docs/story-host.md; behind ?scottishhighlands=1).
// A lamb, Bramble, is calling from the far shore in the mist. Walk-scoped: every beat happens in one walk, nothing is saved, nothing can be lost.
//   1 TAKE  take the bothy's lantern from its hook     2 LIGHT  stand still in the peat fire's glow     3 CROSS  carry the lit lantern over the stones to Bramble
//   4 LEAD  Bramble trots behind her to the bothy      5 HANG   hang the lantern on its hook            6 TOLD   the window lights, the ewe comes
// As data and pure functions (no THREE, no clock).
import * as P from '../../world/scottishhighlandsplan.js';
/** @typedef {{ x: number, z: number }} Pt */

export const BEAT = Object.freeze({ TAKE: 1, LIGHT: 2, CROSS: 3, LEAD: 4, HANG: 5, TOLD: 6 });
export const NUDGE_S = 90; // seconds without a step forward, and the story helps (takes the step, or says the hint again)
export const BLEAT_S = 9; // seconds between Bramble's calls while she is still to be found

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const HOOK = pt(P.BOTHY.hut.minX - 0.36, P.BOTHY.lanternHook.z); // where the lantern hangs (the life hangs its own there)
export const HOOK_Y = 1.55;
export const HOOK_REACH = 2.2;
export const PORCH = pt(P.BOTHY.porch.x, P.BOTHY.porch.z);
export const GLOW = pt(P.BOTHY.porch.x + 0.2, P.BOTHY.porch.z); // the middle of the peat fire's glow
export const GLOW_R = 1.6;
export const HOLD_S = 2; // seconds of standing still in the glow
export const LAMB_AT = pt(P.LAMB_SPOT.x, P.LAMB_SPOT.z);
export const FIND_REACH = 2.6; // metres: E shows Bramble the light
export const FOUND_ALONE = 1.4; // and this close she is found without a press
export const GAP = 1.5; // metres Bramble keeps behind the cat
export const LAMB_SPEED = 3.6; // metres a second, catching up
export const HOME_R = 4; // the cat this near the porch, and Bramble this near too: the walk home is over
export const LAMB_HOME_R = 7;
export const WINDOW = pt(P.BOTHY.hut.minX - 0.04, P.BOTHY.porch.z - 0.95); // the warm window beside the door
export const EWE_FROM = pt(26, 4); // the ewe's spot
export const EWE_TO = pt(23.2, -9.5); // where she comes to, by the bothy
export const EWE_SPEED = 1.7;

/** The next place to walk to on the way out to Bramble: over the stepping stones, never through the water. */
export function outward(/** @type {Pt} */ cat) {
  if (cat.x > 8 && cat.z < -2) return cat.z < -18 ? pt(22, -14) : pt(22, -1); // up the east shore (from past the bothy: first back to the path beside it, play-test)
  if (cat.x > 6) return pt(4.6, 6); // to the stones
  if (cat.x > -3.8) return pt(-4.6, 6); // over them
  return null; // she is on the west shore: the goal is Bramble herself
}

/** The next place on the way home, to the bothy's porch. */
export function homeward(/** @type {Pt} */ cat) {
  if (cat.x < -4.2) return pt(-4.4, 6);
  if (cat.x < 4.4 && cat.z > -20) return pt(4.8, 6); // (the stones)
  if (cat.z > -3 && cat.x < 19) return pt(21.5, -2); // round the loch's corner
  return PORCH;
}

/**
 * One step of a follower along the trail of where the cat has been: it walks the trail's points in turn and stops GAP short of the cat,
 * so it crosses the water where she crossed it and is never left behind for good.
 * @param {{ x: number, z: number, yaw: number, walking: boolean }} who moved in place
 * @param {Pt[]} trail where the cat has been, oldest first; eaten in place
 * @param {Pt} cat
 */
export function follow(who, trail, cat, /** @type {number} */ dt) {
  const last = trail[trail.length - 1];
  if (!last || Math.hypot(cat.x - last.x, cat.z - last.z) > 0.5) trail.push({ x: cat.x, z: cat.z });
  who.walking = false;
  let left = LAMB_SPEED * dt;
  while (left > 0 && trail.length && Math.hypot(cat.x - who.x, cat.z - who.z) > GAP) {
    const next = trail[0], d = Math.hypot(next.x - who.x, next.z - who.z);
    if (d < 1e-6) { trail.shift(); continue; }
    const go = Math.min(left, d);
    who.yaw = Math.atan2(next.x - who.x, next.z - who.z);
    who.x += ((next.x - who.x) / d) * go;
    who.z += ((next.z - who.z) / d) * go;
    who.walking = true;
    left -= go;
    if (go >= d) trail.shift();
  }
  return who;
}

/** One step of the ewe or the lamb straight toward a spot; true once there. */
export function stepTo(/** @type {{ x: number, z: number, yaw: number, walking: boolean }} */ who, /** @type {Pt} */ to, /** @type {number} */ speed, /** @type {number} */ dt) {
  const d = Math.hypot(to.x - who.x, to.z - who.z), go = Math.min(d, speed * dt);
  who.walking = d > 0.05;
  if (who.walking) { who.yaw = Math.atan2(to.x - who.x, to.z - who.z); who.x += ((to.x - who.x) / d) * go; who.z += ((to.z - who.z) / d) * go; }
  return d - go <= 0.05;
}
