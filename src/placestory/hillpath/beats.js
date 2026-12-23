// THE TEA TRAY (The Long Hill's story, spec sections 5 and 10 slice 3; a lazy chunk on the place story host, docs/story-host.md; behind ?hillpath=1 with the world). Nobody talks: the tea-house cat, the fox kit and
// the old cat point, hum and nod, with a little icon bubble. Animals only (spec R5); nothing here is a rite (R1): she walks, finds, carries and sits. The beats in order, any pace, always ending well (no danger, no
// chase, no loss, no timer; a missed day costs nothing):
//   1 HELLO  say hello to the tea-house cat at the veranda   2 FOX  sit a while beside the fox kit, who is shy of the long path   3 GROVE  follow three fallen leaves down the side track to the hidden bamboo grove
//   4 TRAY  carry the tea tray from the stand to the old cat at the lookout, never rushing   5 TOLD
// The work bell (two cats at once) and the postcard are NOT here: the bell is the co-op slice's, and the postcard's facts wait for a reader (spec D2). As data and pure functions (no THREE, no clock, no saved field).
import { TEAHOUSE, WORKBELL, SIDE_TRACK, HIDDEN_GROVE, LOOKOUT } from '../../world/hillpathplan.js';
import { TEAHOUSE_CAT, OLD_CAT, FOX } from '../../world/hillpathlifeplan.js';

export const BEAT = Object.freeze({ HELLO: 1, FOX: 2, GROVE: 3, TRAY: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const TEA_CAT = pt(TEAHOUSE_CAT.spot.x, TEAHOUSE_CAT.spot.z); // where the tea-house cat starts (the life's cat strolls a few steps in the yard; the story asks it where it is)
export const OLD = pt(OLD_CAT.spot.x, OLD_CAT.spot.z);
export const KIT = pt(FOX.spot.x, FOX.spot.z);
export const GREET_REACH = 3.2;
export const SIT_REACH = 3.2; // she sits within this of the fox kit (the kit watches from where it is and never comes nearer)
export const TRAY_AT = pt(TEAHOUSE.x + TEAHOUSE.w / 2 + 1.4, TEAHOUSE.z + 3.4); // the tray stand in the yard, between the veranda and the work bell
export const TRAY_REACH = 2;
const k = (/** @type {number} */ t) => pt(SIDE_TRACK.from[0] + (SIDE_TRACK.to[0] - SIDE_TRACK.from[0]) * t, SIDE_TRACK.from[1] + (SIDE_TRACK.to[1] - SIDE_TRACK.from[1]) * t);
export const LEAF_SPOTS = Object.freeze([k(0.28), k(0.52), k(0.76)]); // fallen leaves along the side track, each in sight of the next
export const LEAF_REACH = 3.2; // generous: the prompt comes well before she is on the leaf
export const TRACK_FOOT = k(0.05); // where the side track begins, off the path's bend: the glint (a small drift of leaves) is seen from here
export const GLINT_EVERY = 2.5; // seconds between glints on the next leaf
export const GLINT_NEAR = 14; // metres: nearer than this the glint is on the leaf itself, farther it is at the foot of the track
export const GROVE_AT = pt(HIDDEN_GROVE.x, HIDDEN_GROVE.z);
export const GROVE_R = 3.4;
export const DELIVER_REACH = 3.2; // from the old cat, wherever the life has it wander
export const TRAY_SET = pt(LOOKOUT.x - 1.2, LOOKOUT.z + 1.4); // where the tray stands once delivered: the lookout's flat, a step from the old cat
export const SPOTS = Object.freeze({ TEA_CAT, KIT, TRAY: TRAY_AT, GROVE: GROVE_AT, OLD, WORKBELL: pt(WORKBELL.x, WORKBELL.z) });

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ met: boolean, sat: boolean, leaves: number, grove: boolean, served: boolean }} */ d) {
  if (beat === BEAT.HELLO && d.met) return BEAT.FOX;
  if (beat === BEAT.FOX && d.sat) return BEAT.GROVE;
  if (beat === BEAT.GROVE && d.leaves >= LEAF_SPOTS.length && d.grove) return BEAT.TRAY;
  if (beat === BEAT.TRAY && d.served) return BEAT.TOLD;
  return beat;
}
