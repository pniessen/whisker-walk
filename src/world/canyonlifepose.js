// =============================================================================
// ROCK CANYON (slice 2: life). WHERE EACH ANIMAL IS, as pure functions of the life's one clock T and the cat's spot (no THREE, no clock, no random number). The places and routes are the plan's
// (rockcanyonlifeplan.js); this file only walks them: the fox kit trots its channel route there and back with a rest at each end, the calf and the two far camels take their short ambles slowly
// with long rests. Reactions are gentle and never a chase: within LOOK_R of an animal it turns its head toward her (the kit also wags), and a camel steps aside so it keeps CAMEL_CARE.keepDistance
// from her (it never blocks her, she never pushes it). Reduced motion holds T at STILL_T, so the plan's own spots show and nothing moves.
// =============================================================================

import { FOX_KIT, CAMEL_CALF, CAMEL_CARE, SOUND_SPOTS } from './rockcanyonlifeplan.js';

export const STILL_T = 0;
export const LOOK_R = 6; // within this many metres an animal turns its head toward her
export const KIT_SPEED = 1.1; // metres a second along the channel
export const KIT_REST = 4; // seconds the kit rests at each end of its route
export const CAMEL_SPEED = 0.18; // a camel's amble, metres a second
export const CAMEL_REST = 14; // seconds a camel rests at each end of its amble
/** The sound spots that have an existing sound to wire to (the cat voice, high and soft for the paws, low and soft for the breath): the trickle and the flame have none, so they stay silent. */
export const SOUND_WIRING = Object.freeze({ paws: { pitch: 1.6 }, breath: { pitch: 0.7 } });
export const SOUND_LEVEL = 0.2; // the plan's cap
export const SOUND_NEAR = 4; // she hears a spot from this close
export const SOUND_GAP = 20; // seconds between one spot's sounds

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ x: number, z: number, yaw: number, look: number, moving: boolean, wag: number }} Pose */

/** The route's points (the plan's first, and only, leg) and its length. */
function legOf(/** @type {readonly (readonly Pt[])[]} */ route) {
  const pts = route[0];
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  return { pts, len };
}
const KIT_LEG = legOf(FOX_KIT.route);

/** The point a distance s along the polyline, and the heading there (clamped to its ends). */
export function along(/** @type {readonly Pt[]} */ pts, /** @type {number} */ s, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  let rest = Math.max(0, s);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.z - a.z);
    if (rest <= d || i === pts.length - 1) {
      const u = d > 0 ? Math.min(1, rest / d) : 0;
      out.x = a.x + (b.x - a.x) * u; out.z = a.z + (b.z - a.z) * u; out.yaw = Math.atan2(b.x - a.x, b.z - a.z);
      return out;
    }
    rest -= d;
  }
  return out;
}

/** There-and-back progress along a route of length len at a speed, resting `rest` seconds at each end: { s (distance), back (walking toward the start), moving }. */
export function shuttle(/** @type {number} */ T, /** @type {number} */ len, /** @type {number} */ speed, /** @type {number} */ rest, /** @type {number} */ phase = 0) {
  const run = len / speed, cycle = 2 * (run + rest), t = (((T + phase) % cycle) + cycle) % cycle;
  if (t < run) return { s: t * speed, back: false, moving: true };
  if (t < run + rest) return { s: len, back: false, moving: false };
  if (t < 2 * run + rest) return { s: len - (t - run - rest) * speed, back: true, moving: true };
  return { s: 0, back: true, moving: false };
}

const wrapPi = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));

/** The head's turn toward her (radians relative to the body, at most 1), 0 when she is far or there is no cat. */
function lookAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {Pt | undefined} */ cat) {
  if (!cat || Math.hypot(cat.x - x, cat.z - z) > LOOK_R) return 0;
  return Math.max(-1, Math.min(1, wrapPi(Math.atan2(cat.x - x, cat.z - z) - yaw)));
}

/** The fox kit at time T: trots to the cistern and back; near her its head turns to her and its tail wags. Fills and returns out. */
export function kitPose(/** @type {number} */ T, /** @type {Pt | undefined} */ cat, /** @type {Pose} */ out) {
  const p = shuttle(T, KIT_LEG.len, KIT_SPEED, KIT_REST), h = { x: 0, z: 0, yaw: 0 };
  along(KIT_LEG.pts, p.s, h);
  out.x = h.x; out.z = h.z; out.yaw = p.back ? wrapPi(h.yaw + Math.PI) : h.yaw; out.moving = p.moving;
  out.look = lookAt(out.x, out.z, out.yaw, cat);
  out.wag = out.look !== 0 ? 1 : 0;
  return out;
}

/** A camel (the calf or a far one) at time T on its short amble; it keeps CAMEL_CARE.keepDistance from her by stepping directly away, and turns its head to her within LOOK_R. */
export function camelPose(/** @type {{ route: readonly (readonly Pt[])[] }} */ who, /** @type {number} */ T, /** @type {Pt | undefined} */ cat, /** @type {Pose} */ out, /** @type {number} */ phase = 0) {
  const leg = legOf(who.route), p = shuttle(T, leg.len, CAMEL_SPEED, CAMEL_REST, phase), h = { x: 0, z: 0, yaw: 0 };
  along(leg.pts, p.s, h);
  out.x = h.x; out.z = h.z; out.yaw = p.back ? wrapPi(h.yaw + Math.PI) : h.yaw; out.moving = p.moving; out.wag = 0;
  if (cat) { // keep clear of her: a step back along the line from her to it
    const d = Math.hypot(out.x - cat.x, out.z - cat.z);
    if (d < CAMEL_CARE.keepDistance && d > 0.001) { const k = CAMEL_CARE.keepDistance / d; out.x = cat.x + (out.x - cat.x) * k; out.z = cat.z + (out.z - cat.z) * k; }
  }
  out.look = lookAt(out.x, out.z, out.yaw, cat);
  return out;
}

/** The sound spots that are wired to an existing sound. */
export const WIRED_SPOTS = Object.freeze(SOUND_SPOTS.filter((s) => s.kind in SOUND_WIRING));
export const CALF = CAMEL_CALF;
