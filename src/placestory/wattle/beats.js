// THE CREEK RUNS (Wattle Creek's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?wattle=1 with the world): the beats and where each thing stands, as plain data and pure functions
// (no THREE, no clock, no saved field: the story lives for one walk). Nobody talks: Dusty hums, points and nods, and the mob follows. No danger, no chase, no loss; every beat waits for ever (the nudge sees to it that none can stall).
//   1 EAR     a kookaburra laughs; Dusty, the young kangaroo on the creek bank, has her ears up. Listen with her.
//   2 FOLLOW  Dusty walks up the creek bed toward Leaning Rock and the mob comes after her; she waits when the cat falls behind.
//   3 SEEP    in the rock's shade everyone stops, and the pool gurgles. Listen at its foot.
//   4 RUN     a thin silver thread runs out of the pool and down the dry creek, always about three metres ahead of the cat, and waits when she stops (frontAt); Dusty and the mob go on beside it.
//   5 DRINK   the thread reaches the billabong and it fills; the mob steps in. Wade in beside Dusty.
//   6 TOLD    the creek runs again.
// The gait (the hop) is a later, gated step: here everyone walks.
import { ROCK_POOL, BILLABONG } from '../../world/australiaplan.js';

export const BEAT = Object.freeze({ EAR: 1, FOLLOW: 2, SEEP: 3, RUN: 4, DRINK: 5, TOLD: 6 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const AHEAD = 3; // metres the water's front keeps ahead of the cat
export const CREEP = 1; // metres a second the front creeps on its own once the nudge has come
export const POOL_S = 3; // seconds the rock pool takes to fill (reduced motion: at once)
export const FILL_S = 8; // seconds the billabong takes to fill (the spec's "about 8 s"; reduced motion: at once)
export const DUSTY_SPEED = 2.4; // metres a second Dusty walks on, when the cat is near enough
export const WAIT_R = 7; // metres: Dusty waits for the cat when she is further than this
export const LISTEN_REACH = 3; // metres from Dusty (or the pool) to take the press
export const DRINK_REACH = 3.4;

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const DUSTY_BANK = pt(-33, 6.8); // on the creek bank a few steps from the landing, off the worn track's edge
/** Dusty's way up the creek bed to the rock pool (beat 2). */
export const DUSTY_ROUTE = Object.freeze([DUSTY_BANK, pt(-30.5, 1), pt(-29.5, -6), pt(-28.6, -13.6)]);
/** The thread: from the rock pool's near bank down the dry creek bed (its centre line) and into the billabong's north end. */
export const THREAD_ROUTE = Object.freeze([pt(ROCK_POOL.x, ROCK_POOL.z + 1.4), pt(-24, -10), pt(-16, 0), pt(-17, 12), pt(-16, 18), pt(-19, 21.8)]);
/** Where each of the six roos stands beside Dusty while they walk up to the rock (an offset from her; all on her south and west, away from the pool). */
export const MOB_OFFSETS = Object.freeze([pt(-2.2, 1), pt(-2.8, 3.8), pt(-1, 3), pt(0.8, 2.2), pt(-4.4, 0.6), pt(1.8, 3.6)]);
/** Where the mob and Dusty stand to drink, inside the billabong's shallows. */
export const DRINK_SPOTS = Object.freeze([pt(-26, 24), pt(-24, 27), pt(-18, 24), pt(-20, 28), pt(-27, 27), pt(-16, 26.5)]);
export const DUSTY_DRINK = pt(-21, 23.4);
export const POOL_AT = pt(ROCK_POOL.x, ROCK_POOL.z);
export const POOL_REACH = 5; // metres from the pool's middle to hear it
export const BILLABONG_AT = pt(BILLABONG.x, BILLABONG.z);

/** Length of a polyline, and its cumulative lengths. */
export function measure(/** @type {readonly { x: number, z: number }[]} */ route) {
  const at = [0];
  for (let i = 1; i < route.length; i++) at.push(at[i - 1] + Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z));
  return { at, length: at[at.length - 1] };
}
/** The point `s` metres along a route (clamped to its ends), and the way it is heading there. */
export function along(/** @type {readonly { x: number, z: number }[]} */ route, /** @type {number} */ s) {
  const m = measure(route), c = Math.max(0, Math.min(m.length, s));
  let i = 1;
  while (i < route.length - 1 && m.at[i] < c) i++;
  const a = route[i - 1], b = route[i], k = (c - m.at[i - 1]) / Math.max(1e-6, m.at[i] - m.at[i - 1]);
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
/** How far along a route the point nearest `p` is, and how far `p` is from the route. */
export function project(/** @type {readonly { x: number, z: number }[]} */ route, /** @type {{ x: number, z: number }} */ p) {
  const m = measure(route);
  let best = { s: 0, d: Infinity };
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i], len2 = (b.x - a.x) ** 2 + (b.z - a.z) ** 2;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / len2));
    const d = Math.hypot(p.x - (a.x + (b.x - a.x) * t), p.z - (a.z + (b.z - a.z) * t));
    if (d < best.d) best = { s: m.at[i - 1] + t * Math.sqrt(len2), d };
  }
  return best;
}
/**
 * The water's front, in metres along THREAD_ROUTE: about AHEAD metres ahead of the cat, never going back, never past the end. A pure function of where she is and where the front was, so it waits for her
 * and cannot be lost. A cat far off the creek (more than 16 m) leaves it where it is.
 */
export function frontAt(/** @type {number} */ before, /** @type {{ x: number, z: number }} */ cat) {
  const { length } = measure(THREAD_ROUTE), at = project(THREAD_ROUTE, cat);
  if (at.d > 16) return before;
  return Math.max(before, Math.min(length, at.s + AHEAD));
}
export const THREAD_LENGTH = measure(THREAD_ROUTE).length;

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ heard: boolean, arrived: boolean, seeped: boolean, front: number, drank: boolean }} */ d) {
  if (beat === BEAT.EAR && d.heard) return BEAT.FOLLOW;
  if (beat === BEAT.FOLLOW && d.arrived) return BEAT.SEEP;
  if (beat === BEAT.SEEP && d.seeped) return BEAT.RUN;
  if (beat === BEAT.RUN && d.front >= THREAD_LENGTH) return BEAT.DRINK;
  if (beat === BEAT.DRINK && d.drank) return BEAT.TOLD;
  return beat;
}
