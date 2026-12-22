// The CONTROL player's walkthroughs (and the scripted pilot's): the way up to a goal on a higher level, which the game's flat route-finder
// (src/pathfind.js) cannot see. Optional, one entry per world, keyed by the story's cue key (or a job's id and step); each is the waypoints
// in order, from the world's own plan (src/world/<id>plan.js). A newcomer is never told any of this. A world without stairs needs none.
const pt = (/** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ what) => Object.freeze({ x, z, what });

// Castle Hill (src/world/castlehillplan.js): the wall walk (y 9) is reached by the wall stairs inside the south wall, each climbing from its
// foot in the courtyard (x -13 or 13, z 0) toward the gate; the Gate nook is one step up at the walk's west end, the Lookout nook at its east
// end; the east wall runs north from the Lookout nook to the broken corner's stump, the west wall from the Gate nook to the Bell Tower's flights.
const CH_WEST = [pt(-13, 0, 'the foot of the west wall stair, in the courtyard'), pt(-4.5, 0, 'the top of the west wall stair'), pt(-4.5, 3, 'the wall walk above the gate'), pt(-16, 3, 'the wall walk, west')];
const CH_EAST = [pt(13, 0, 'the foot of the east wall stair, in the courtyard'), pt(4.5, 0, 'the top of the east wall stair'), pt(4.5, 3, 'the wall walk above the gate'), pt(16, 3, 'the wall walk, east')];
const CASTLEHILL = Object.freeze({
  '1.gate': [...CH_WEST, pt(-20, 2, 'the Gate nook')],
  '2.lookout': [...CH_EAST, pt(20, 2, 'the Lookout nook')],
  '2.swap': [...CH_EAST, pt(20, 2, 'the Lookout nook'), pt(20, -4, 'the east wall'), pt(20, -22, 'the east wall, north end'), pt(20, -27, 'the stump at the broken corner')],
  '3.rope': [...CH_EAST, pt(20, 2, 'the Lookout nook'), pt(20, -4, 'the east wall'), pt(20, -22, 'the east wall, north end'), pt(20, -27, 'the stump at the broken corner')],
  '3.bell': [...CH_WEST, pt(-20, 2, 'the Gate nook'), pt(-20, -4, 'the west wall'), pt(-20, -14, 'the foot of the Bell Tower\'s first flight'), pt(-20, -22, 'the landing'), pt(-20, -27, 'the Bell Tower\'s top')],
});

export const WALKTHROUGHS = Object.freeze({ castlehill: CASTLEHILL });

/** The waypoints for the step now, or null. */
export const waypointsFor = (/** @type {string} */ world, /** @type {string | null | undefined} */ key) => (key ? /** @type {Record<string, Record<string, readonly { x: number, z: number, what: string }[]>>} */ (WALKTHROUGHS)[world]?.[key] ?? null : null);

/**
 * The next waypoint not yet reached on this step. `memo` keeps, per step key, how many are passed (one counts when she is within 1.8 m of it).
 * @param {readonly { x: number, z: number, what: string }[]} via @param {{ x: number, z: number }} cat @param {Map<string, number>} memo @param {string} key
 */
export function nextWaypoint(via, cat, memo, key) {
  let i = memo.get(key) ?? 0;
  // in order only: a stair's top lies over the courtyard, so passing under it must not count
  while (i < via.length && Math.hypot(via[i].x - cat.x, via[i].z - cat.z) < 1.8) i++;
  memo.set(key, i);
  return i < via.length ? { ...via[i], n: i + 1, of: via.length } : null;
}
