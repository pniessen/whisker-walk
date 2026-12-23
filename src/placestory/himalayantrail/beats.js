// TUFTY AT THE BRIDGE (the Himalayan Trail's story, docs/superpowers/specs/2026-12-12-himalayan-trail-design.md sections 5, 6 and 11; a lazy chunk on the place story host; behind ?himalayantrail=1 with the world).
// Animals only, nobody talks, nothing is a rite, no flags of any kind. One errand at a time, always ending well (no danger, no chase, no loss, no timer; a missed day costs nothing):
//   1 FLASK  pick up the flask of tea by the gateway   2 HELLO  follow the trail up and say hello to Tufty, who is shy of the swaying bridge   3 CROSS  cross first, then call him from the far side
//   4 STOVE  set the flask on the stove by the tea house (Tufty comes over)   5 WOOL  a gust blows three wool hanks off the line: bring each one back   6 TOLD
// As data and pure functions (no THREE, no clock, no saved field).
import { BRIDGE, TEA_HOUSE } from '../../world/himalayantrailplan.js';
import { JOB_TEA_END } from '../../world/himalayantraillifeplan.js';

export const BEAT = Object.freeze({ FLASK: 1, HELLO: 2, CROSS: 3, STOVE: 4, WOOL: 5, TOLD: 6 });
export const NUDGE_S = 90; // seconds without a step forward (or a step nearer), and the story takes the next step itself
export const NEARER_M = 3; // metres closer to the goal than ever before that also counts as getting on
export const CALL_S = 15; // Tufty's low call, this often, while he waits
export const FOLLOW_MPS = 1.6; // his walk over the bridge
export const GUST_S = 1.6; // how long the wool is in the air

/** @typedef {{ x: number, z: number }} Pt */
const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const FLASK_AT = pt(-32.2, 25.3); // on the first leg, a few steps from where she arrives
export const TUFTY_WAIT = pt(-4, -6.8); // on the west rim, beside the bridge's start
/** The trail's turns in walking order, gateway to tea house (the plan's PATHS): the cue marks lead from turn to turn, never across the drops. */
export const TRAIL = Object.freeze([pt(-34, 28), pt(-30, 22), pt(-30, 20), pt(-8, 16), pt(-8, 12), pt(-28, 8), pt(-28, 6), pt(-26, 2), pt(-10, 2), pt(-10, -2), pt(-8, -8), pt(0, -8), pt(14, -8), pt(20, -8), pt(20, -15.1)]);
const SEG = TRAIL.slice(1).map((b, i) => Math.hypot(b.x - TRAIL[i].x, b.z - TRAIL[i].z)), AT = SEG.reduce((a, l) => [...a, a[a.length - 1] + l], [0]);
/** How far along the trail the spot nearest to (x, z) is. */
export function alongTrail(/** @type {Pt} */ p) {
  let best = Infinity, s = 0;
  SEG.forEach((len, i) => { const a = TRAIL[i], b = TRAIL[i + 1], t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / (len * len))), d = Math.hypot(p.x - a.x - (b.x - a.x) * t, p.z - a.z - (b.z - a.z) * t); if (d < best - 1e-9) { best = d; s = AT[i] + t * len; } });
  return s;
}
/** The trail's turns between `from` and `to`, in the order she meets them (play-test 2026-12-23: a pin straight at the goal pointed her over the drops, and back the wrong way). */
export function trailVia(/** @type {Pt} */ from, /** @type {Pt} */ to) {
  const a = alongTrail(from), b = alongTrail(to), out = TRAIL.filter((_, i) => (a < b ? AT[i] > a + 0.5 && AT[i] < b - 0.5 : AT[i] < a - 0.5 && AT[i] > b + 0.5));
  return Object.freeze(a < b ? out : out.reverse());
}
/** Way-points up the winding trail from the flask to Tufty: every turn of it (the first draft's points stood off the trail's edge at the first bend). */
export const HELLO_VIA = trailVia(FLASK_AT, TUFTY_WAIT);
export const FAR_END = pt(BRIDGE.toX + 1.4, BRIDGE.z); // where she stands to call him
/** His way: from the rim, over the deck, past the village trunk and up to the tea house. */
export const TUFTY_WAY = Object.freeze([TUFTY_WAIT, pt(-1, BRIDGE.z), pt(BRIDGE.toX, BRIDGE.z), pt(18, BRIDGE.z), pt(19.6, -11), pt(21.4, -13.8)]);
export const STOVE = pt(JOB_TEA_END.x, JOB_TEA_END.z);
export const WOOL_LINE = pt(TEA_HOUSE.x + 4, TEA_HOUSE.z - 1); // a short line of its own, in front of the cloth line
export const HANKS = Object.freeze([
  Object.freeze({ id: 'hank0', colour: 'red', hex: 0xd0413a, x: -9, z: -5 }), // on the way down the west rim
  Object.freeze({ id: 'hank1', colour: 'gold', hex: 0xe8b032, x: 7, z: BRIDGE.z }), // in the middle of the bridge
  Object.freeze({ id: 'hank2', colour: 'blue', hex: 0x3f6fc0, x: 26.5, z: -6 }), // by the pen
]);
export const PICK_REACH = 2.4;
export const HELLO_REACH = 3.8;
export const STOVE_REACH = 2.9;
export const LINE_REACH = 2.9;
export const ACROSS_X = BRIDGE.toX - 0.5; // east of this she is across

const legs = TUFTY_WAY.slice(1).map((b, i) => Math.hypot(b.x - TUFTY_WAY[i].x, b.z - TUFTY_WAY[i].z));
export const WAY_LEN = legs.reduce((a, b) => a + b, 0);
/** The point `d` metres along his way, and the yaw he faces there. */
export function alongWay(/** @type {number} */ d) {
  let left = Math.max(0, Math.min(WAY_LEN, d)), i = 0;
  while (i < legs.length - 1 && left > legs[i]) left -= legs[i++];
  const a = TUFTY_WAY[i], b = TUFTY_WAY[i + 1], f = Math.min(1, left / legs[i]);
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ taken: boolean, met: boolean, called: boolean, served: boolean, arrived: boolean, hung: number }} */ d) {
  if (beat === BEAT.FLASK && d.taken) return BEAT.HELLO;
  if (beat === BEAT.HELLO && d.met) return BEAT.CROSS;
  if (beat === BEAT.CROSS && d.called) return BEAT.STOVE;
  if (beat === BEAT.STOVE && d.served && d.arrived) return BEAT.WOOL;
  if (beat === BEAT.WOOL && d.hung >= HANKS.length) return BEAT.TOLD;
  return beat;
}
