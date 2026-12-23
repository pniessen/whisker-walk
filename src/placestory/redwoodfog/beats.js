// REDWOOD FOG'S STORY, "The Ranger's Lantern" (design 2026-12-10 section 6, walk-scoped): the beats, where each thing stands and the numbers, as plain data and pure functions (no THREE, no clock, no saved field).
// Nobody speaks and no ranger is shown: a small jay leads, hops and points (a bubble: a trail, a slug, a lantern, a door). Five beats, any pace, always ending well, no fail, no timer:
//   1 JAY       the jay waits near the creek landing and flutters up the trail a stretch at a time, waiting whenever she falls behind (never faster than a walk)
//   2 SLUGS     three banana slugs have slid a little way from their hiding spots in the fern meadow: a glow shows the next one; coming near each is a find (nothing is dug)
//   3 LANTERN   the lantern lies in a hollow of the roots: pick it up (the walk's own pick-up)
//   4 CARRY     carry it east along the trail, on this side of the creek, to the empty hook by the cabin door; no spill, no timer
//   5 DOOR      the jay sings, the fog turns golden, and the jay waits by the one tree with a door: the little green door opens by itself when she comes near (a tiny lit room, not a place)
// The slug trail is the guide, so no goal arrow. The jay's trail, the meadow, the hook and the door tree are the plan's (redwoodfogplan.js, redwoodfoglifeplan.js).
import { CABIN, DOOR_TREE } from '../../world/redwoodfogplan.js';
import { SLUG_SPOTS, JOB_JAY_END } from '../../world/redwoodfoglifeplan.js';

export const BEAT = Object.freeze({ JAY: 1, SLUGS: 2, LANTERN: 3, CARRY: 4, DOOR: 5, TOLD: 6 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself (a walk can never stall)
export const JAY_SPEED = 2.5; // metres per second leading her: slower than her walk
export const JAY_FLY = 7; // metres per second when it flies on to wait somewhere new (she is not being led then)
export const JAY_WAIT_R = 10; // the jay goes on only while she is this near (play-fix 17: at 7 a careful newcomer stood still while it waited)
export const GLINT_S = 2.5; // seconds between glints on a waiting jay, or on the next slug when she is near
export const SLUG_GLINT_R = 16; // metres: a banana slug glints when she is this near (from the last find or the jay's end the next one always shows)
export const JAY_FAR = 18; // farther than this from every cat and the jay flies back to her (nearer, it only waits)
export const JAY_BACK = 3.5; // metres from her it lands when it comes back
export const GOLD_S = 60; // seconds the fog stays golden after the lantern is hung
export const REACH = Object.freeze({ slug: 3, hook: 4.4, door: 3.6 }); // generous from every side (play-fix 17)

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
/** The jay's waypoints: it starts by the creek landing and keeps to the plan's trail (its corners) up to the slug meadow. */
export const JAY_ROUTE = Object.freeze([pt(-40.5, 31.5), pt(-34, 30), pt(-24, 26), pt(-14, 20), pt(-6, 12), pt(-2, 2), pt(-2, -8), pt(JOB_JAY_END.x, JOB_JAY_END.z)]);
/** The slugs in the order the glow visits them (each 4.5 to 6 m from the last, the last by the lantern): three of the plan's five (play-fix 17: five took a newcomer 18 to 29 actions each). */
export const SLUG_ORDER = Object.freeze([0, 1, 3]);
export const SLUGS = Object.freeze(SLUG_ORDER.map((i) => pt(SLUG_SPOTS[i].x, SLUG_SPOTS[i].z)));
/** The lantern, lying in a hollow of the roots, a little way from the meadow. */
export const LANTERN_AT = pt(-3, -19);
/** The cabin's empty hook, where the lantern hangs (the drawing's), and the spot she stands at west of it (the porch wall is solid). */
export const HOOK_AT = pt(CABIN.x - CABIN.w / 2 - 0.38, CABIN.lanternHook.z); // (the drawn hook hangs 0.38 m out from the west wall)
export const HOOK_STAND = pt(33, -29.2);
/** The jay waits on the porch rail while she carries. */
export const JAY_PORCH = pt(CABIN.porch.x, CABIN.porch.z);
/** The door in the tree: its centre on the trunk's north-east side (the side path comes to it), where she stands at the path's end, and the way it faces. */
const FACE = Math.PI / 4;
export const DOOR_AT = pt(DOOR_TREE.x + Math.sin(FACE) * (DOOR_TREE.s + 0.1), DOOR_TREE.z + Math.cos(FACE) * (DOOR_TREE.s + 0.1));
export const DOOR_FACE = FACE;
export const DOOR_STAND = pt(-13.4, -17.4);
/** The jay waits by the door tree. */
export const JAY_DOOR = pt(DOOR_AT.x + 0.9, DOOR_AT.z - 0.4);
/** Every spot she walks to that the story names (a contract row floods the walk and checks each is free and reached). */
export const SPOTS = Object.freeze({ LANTERN_AT, HOOK_STAND, DOOR_STAND, ...Object.fromEntries(SLUGS.map((s, i) => [`SLUG_${i}`, s])) });

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ jayDone: boolean, slugs: number, taken: boolean, hung: boolean, opened: boolean }} */ d) {
  if (beat === BEAT.JAY && d.jayDone) return BEAT.SLUGS;
  if (beat === BEAT.SLUGS && d.slugs >= SLUGS.length) return BEAT.LANTERN;
  if (beat === BEAT.LANTERN && d.taken) return BEAT.CARRY;
  if (beat === BEAT.CARRY && d.hung) return BEAT.DOOR;
  if (beat === BEAT.DOOR && d.opened) return BEAT.TOLD;
  return beat;
}
