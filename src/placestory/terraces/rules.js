// QUILLA AND THE HIDING CLOUD: the beats and the cloud's lifting, as pure functions (no THREE, no clock, no saved field: the arc lives for one walk). Nobody chases anyone, nothing hurts, and every beat waits for ever.
//   0 CALL    a baby llama bleats from up in the mist; standing on the plank bridge lifts the first cloud
//   1 CLIMB   the cloud lifts one terrace at a time as she climbs; at the ledge Quilla is found
//   2 FOLLOW  Quilla trots after her down to the llama pen
//   3 HOME    she is with her family; the clouds are gone
import { BRIDGE } from '../../world/terracesplan.js';
import { VEILS, LEDGE } from './spots.js';

export const BEAT = Object.freeze({ CALL: 0, CLIMB: 1, FOLLOW: 2, HOME: 3 });
export const BRIDGE_HOLD_S = 1.2; // this long on the bridge lifts the first cloud (a walk across takes longer)
export const FADE_S = 3; // a lifting cloud takes this long to thin away
export const FIND_R = 2.6; // within this of Quilla, once her cloud is lifted, finds her
export const BLEAT_S = 7; // Quilla calls this often until she is found
export const NUDGE_S = 75; // this long with no progress and the story helps
export const POSTCARD_AFTER_S = 5; // the postcard's lines come this long after she is home
const TOP_Y = 4.5, FOURTH_Y = 3.3;

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** @typedef {{ x: number, y?: number, z: number }} At */

/** She is on the plank bridge (its strip, at the height of its deck). */
export const onBridge = (/** @type {At} */ p) => p.x >= BRIDGE.x0 && p.x <= BRIDGE.x1 && Math.abs(p.z - BRIDGE.z) <= BRIDGE.w / 2 && (p.y ?? 0) >= BRIDGE.y - 0.3;

/**
 * One step of the lifting. `s` is { lifted: [bool, bool, bool], hold: seconds on the bridge }; `cat` is { x, y, z }.
 * The first cloud lifts while she is on the bridge; the second when she is on the fourth terrace and near; the third when she is on the high terrace and near it.
 * A cloud she has already climbed past lifts too (nobody is ever stuck behind one).
 * @param {{ lifted: boolean[], hold: number }} s @param {At} cat @param {number} dt
 */
export function liftStep(s, cat, dt) {
  const y = cat.y ?? 0, lifted = [...s.lifted];
  let hold = onBridge(cat) ? s.hold + dt : 0;
  if (hold >= BRIDGE_HOLD_S || y >= FOURTH_Y) lifted[0] = true;
  if (lifted[0] && !lifted[1] && ((y >= FOURTH_Y && dist(cat, VEILS[1]) <= VEILS[1].reach) || y >= TOP_Y)) lifted[1] = true;
  if (lifted[1] && !lifted[2] && y >= TOP_Y && dist(cat, VEILS[2]) <= VEILS[2].reach) lifted[2] = true;
  if (lifted[0]) hold = Math.min(hold, BRIDGE_HOLD_S);
  return { lifted, hold };
}

/** Quilla is found: her own cloud is lifted and the cat is near her. */
export const foundBy = (/** @type {boolean[]} */ lifted, /** @type {At} */ cat) => lifted[2] === true && dist(cat, LEDGE) <= FIND_R;

/** How far into a change (0 none .. 1 whole) after `t` seconds; `reduced` is at once. */
export const ramp = (/** @type {number} */ t, /** @type {number} */ over, reduced = false) => (reduced ? (t > 0 ? 1 : 0) : Math.max(0, Math.min(1, t / over)));

/** Which beat comes next, given the facts: pure, so a test can step the whole story. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ lifted: boolean[], found: boolean, home: boolean }} */ f) {
  if (beat === BEAT.CALL && f.lifted[0]) return BEAT.CLIMB;
  if (beat === BEAT.CLIMB && f.found) return BEAT.FOLLOW;
  if (beat === BEAT.FOLLOW && f.home) return BEAT.HOME;
  return beat;
}
export const nudgeDue = (/** @type {number} */ idle) => idle >= NUDGE_S;
