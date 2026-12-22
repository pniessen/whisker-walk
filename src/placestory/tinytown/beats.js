// CLACK'S GRAND OPENING (Tiny Town's story, design section 6): where each thing stands and the beats, as pure functions (no THREE, no clock, no saved field: the story lives for one walk). Nobody speaks: Clack clacks and shows
// a picture (a key, a lump of coal, a flag, a lever, a lamp). Nothing chases, nothing is lost, every step waits for ever, and ninety seconds of nothing and the story takes the step itself.
//   0 HELLO  pat Clack, who has run down     1 KEY  carry the brass key back from the toy forest     2 WIND  wind him with it (he coughs: his boiler is cold)     3 COAL  three black nuggets to his bunker, any order
//   4 FLAG   the signal flag from the Town platform to the signal post     5 POINTS  pull the lever: the short way lights     6 RUN  Clack's lap: a lamp at each of four stations     7 TOLD  the table lights
import { POINTS, LOG, BRIDGE, MILL_HILL } from '../../world/tinytownplan.js';
import { CLACK_SPOT } from '../../world/tinytownlifeplan.js';

export const BEAT = Object.freeze({ HELLO: 0, KEY: 1, WIND: 2, COAL: 3, FLAG: 4, POINTS: 5, RUN: 6, TOLD: 7 });
export const NUGGETS = 3;
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const WIND_S = 3.2; // the key turns, tick tick tick
export const COUGH_S = 1.4; // he coughs and stops
export const SPEED = 2.6; // Clack's pace on his lap, m/s (slower than she walks)
export const DWELL_S = 8; // at each stop: the lamp lights itself after this, if she has not
export const WAIT_S = 14; // he waits this long for her to come near before the dwell starts
export const CLOSE = 7; // "near him": the dwell starts
export const GO_S = 1.6; // after the lamp, a bell and a pause, then off
export const TOLD_S = 6; // the table's lights, the cheer and the confetti
export const REACH = 2.6; // how near a thing she must be to press by it

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const CLACK_AT = pt(CLACK_SPOT.x, CLACK_SPOT.z);
export const KEY_AT = pt(LOG.x + 0.65, LOG.z + 1.13); // by the hollow log in the toy forest (the plan's own spot beside it)
export const BUNKER = pt(-26.4, 2.4); // Clack's coal bunker, west of the Depot platform
export const COAL_AT = Object.freeze([pt(4.6, -10.4), pt(BRIDGE.minX - 0.8, BRIDGE.minZ - 0.2), pt(MILL_HILL.x - 6.2, MILL_HILL.z + 1)]); // the tipper truck at Town, the pond bridge's foot, Mill Hill's tunnel mouth
export const COAL_ID = Object.freeze(['coal0', 'coal1', 'coal2']);
export const FLAG_AT = pt(-2, -14.2); // on the Town platform
export const POST = pt(POINTS.j1.x - 1, POINTS.j1.z); // the signal post at J1
export const LEVER = pt(POINTS.j1.x + 1, POINTS.j1.z);
/** The station lamps (one by each platform) and where Clack stops by each, in the order of his lap: the Depot, Town, the Forest Halt, Lakeside. */
export const LAMPS = Object.freeze([pt(-22.4, 4.4), pt(2.2, -12.9), pt(22, 4.4), pt(2.2, 12.7)]);
export const STOPS = Object.freeze([CLACK_AT, pt(-1.6, -11.2), pt(22.4, 6.4), pt(-1.6, 11.2)]);
/** The short way, lit gold-white (round dots) from J1 to J2, and Clack's legs (each a polyline of the open felt, checked clear of every collider by the contract test). */
export const SHORT_WAY = Object.freeze([pt(POINTS.j1.x, POINTS.j1.z), pt(-19.5, -8.4), pt(19.5, -8.4), pt(POINTS.j2.x, POINTS.j2.z)]);
export const LEGS = Object.freeze([
  [pt(-22, 6), pt(-20.8, 4), pt(-20.8, -7), pt(-19.5, -8.4), pt(0, -8.4), pt(0, -9.5), pt(-1.6, -11.2)], // the Depot to Town, by the short way
  [pt(-1.6, -11.2), pt(0, -9.5), pt(0, 6.6), pt(22.4, 6.6), pt(22.4, 6.4)], // Town to the Forest Halt, through the Hill's tunnel
  [pt(22.4, 6.4), pt(22.4, 6.6), pt(0, 6.6), pt(0, 9.5), pt(-1.6, 11.2)], // the Forest Halt to Lakeside
  [pt(-1.6, 11.2), pt(0, 9.5), pt(0, 6.6), pt(-20, 6.6), pt(-22, 6)], // Lakeside home to the Depot
]);

/** The length of a polyline, in metres. */
export const lengthOf = (/** @type {readonly { x: number, z: number }[]} */ pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);
/** Where `d` metres along a polyline is, and which way it points (the yaw Clack faces: +z is yaw 0). */
export function along(/** @type {readonly { x: number, z: number }[]} */ pts, /** @type {number} */ d) {
  let left = Math.max(0, d);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= len || i + 2 === pts.length) { const k = len ? Math.min(1, left / len) : 1; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z) }; }
    left -= len;
  }
  return { x: pts[0].x, z: pts[0].z, yaw: 0 };
}
/** 0..1 of a change that takes `over` seconds, `t` seconds in; reduced motion is at once. */
export const ramp = (/** @type {number} */ t, /** @type {number} */ over, reduced = false) => (reduced ? (t > 0 ? 1 : 0) : Math.max(0, Math.min(1, t / over)));
export const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The nearest of the nuggets still lying (their indices), to `p`; -1 when none. */
export function nearestNugget(/** @type {{ x: number, z: number }} */ p, /** @type {boolean[]} */ lying) {
  let best = -1;
  COAL_AT.forEach((q, i) => { if (lying[i] && (best < 0 || dist(p, q) < dist(p, COAL_AT[best]))) best = i; });
  return best;
}
