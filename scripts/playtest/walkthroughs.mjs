// The CONTROL player's walkthroughs (and the scripted pilot's): the way up to a goal on a higher level, which the game's flat route-finder
// (src/pathfind.js) cannot see. Optional, one entry per world, keyed by the story's cue key (or a job's id and step); each is the waypoints
// in order, from the world's own plan (src/world/<id>plan.js). A newcomer is never told any of this. A world without stairs needs none.
import { CLIMB, LOOKOUT as GR_LOOKOUT } from '../../src/world/graniteplan.js';
import { PATHS as CH_PATHS } from '../../src/world/castlehillplan.js';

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

// Granite Valley (src/world/graniteplan.js): the lookout is a ledge 7 m up the wall, reached only by the climb's ramps and rests, which zig-zag
// along the wall's foot. Read from the plan's own CLIMB, so a moved ramp moves the walkthrough. (The first control run met its barrier here.)
const GR_CLIMB = Object.freeze([...CLIMB.map((k, i) => pt(k.x0, k.z0, `the start of the climb's ${k.kind} ${i + 1}`)), pt(CLIMB.at(-1)?.x1 ?? GR_LOOKOUT.x, CLIMB.at(-1)?.z1 ?? GR_LOOKOUT.z, 'the gallery\'s east end'), pt(GR_LOOKOUT.x, GR_LOOKOUT.z, 'the lookout')]);
const GRANITE = Object.freeze({ '4.climb': GR_CLIMB });

// Pirate Cove: cross three is on the lookout stack, up the gull stack's boardwalk and over the rope bridge.
const PIRATE = Object.freeze({ '4.x3': Object.freeze([pt(14, 8, 'the foot of the boardwalk'), pt(14, -14, 'the end of the boardwalk'), pt(14, -20, 'the gull stack top'), pt(20.5, -22.5, 'the middle of the rope bridge'), pt(27, -25, 'the lookout stack top')]) });
export const WALKTHROUGHS = Object.freeze({ castlehill: CASTLEHILL, granite: GRANITE, piratecove: PIRATE });

// A world's one way up from where the walk begins, followed (a few metres along at a time) while the cat is below `under` metres: Castle Hill's
// winding path, from its plan's own PATHS. The route-finder's slope test let the second control run try a bank the cat cannot climb (2026-12-22).
const line = (/** @type {readonly (readonly number[])[]} */ segs) => [{ x: segs[0][0], z: segs[0][1] }, ...segs.map((s) => ({ x: s[2], z: s[3] }))];
export const APPROACHES = Object.freeze({
  castlehill: Object.freeze({ under: 5.5, what: 'the winding path up the hill, over the drawbridge', path: Object.freeze(line(CH_PATHS.slice(0, 3).flatMap((g) => g.segs))) }),
});
/** The approach that applies now (the world has one and she is still below it), or null. */
export const approachFor = (/** @type {string} */ world, /** @type {{ y?: number } | null} */ cat) => {
  const a = /** @type {Record<string, { under: number, what: string, path: { x: number, z: number }[] }>} */ (APPROACHES)[world];
  return a && cat && (cat.y ?? 0) < a.under ? a : null;
};

// A raised spot any item may aim at (a race hoop on Granite's lookout): its walkthrough, while she is below it. (The race's control met it, 2026-12-22.)
const RAISED = Object.freeze({ granite: [{ x: GR_LOOKOUT.x, z: GR_LOOKOUT.z, r: 4, below: GR_LOOKOUT.y - 1, via: GR_CLIMB }] });

/** The waypoints for the step now, or null: the step's own walkthrough, else a raised spot's when the goal is on it and she is below. */
export const waypointsFor = (/** @type {string} */ world, /** @type {string | null | undefined} */ key, /** @type {{ x: number, z: number } | null} */ goal = null, /** @type {{ y?: number } | null} */ cat = null) => {
  const own = key ? /** @type {Record<string, Record<string, readonly { x: number, z: number, what: string }[]>>} */ (WALKTHROUGHS)[world]?.[key] : null;
  if (own) return own;
  const spot = goal ? (/** @type {Record<string, { x: number, z: number, r: number, below: number, via: readonly { x: number, z: number, what: string }[] }[]>} */ (RAISED)[world] ?? []).find((s) => Math.hypot(s.x - goal.x, s.z - goal.z) <= s.r && (cat?.y ?? 0) < s.below) : null;
  return spot?.via ?? null;
};

/**
 * The next waypoint not yet reached on this step. `memo` keeps, per step key, how many are passed (one counts when she is within 1.2 m of it).
 * @param {readonly { x: number, z: number, what: string }[]} via @param {{ x: number, z: number }} cat @param {Map<string, number>} memo @param {string} key
 */
export function nextWaypoint(via, cat, memo, key) {
  let i = memo.get(key) ?? 0;
  // in order only: a stair's top lies over the courtyard, so passing under it must not count
  while (i < via.length && Math.hypot(via[i].x - cat.x, via[i].z - cat.z) < 1.2) i++; // (1.2 m: at 1.8 a 2.4 m ledge's corner was cut, Granite's climb, 2026-12-22)
  memo.set(key, i);
  return i < via.length ? { ...via[i], n: i + 1, of: via.length } : null;
}
