// MOSS SEES THE KOI (Temple Garden's story, design section 6; pure data and functions: no THREE, no clock, no saved field, the story lives for one walk). Nobody chases anyone, nothing is lost, Moss waits where she was
// left and every beat waits for ever (the nudge sees to it that none can stall). The spec's four beats, on the ground:
//   1 LEAD     go to Moss in the moss garden; she falls in behind, and she is led along the paths to the pond's south bank      2 KOI      sit still by the water until the koi come (the heron steps back to its rock)
//   3 LEAF     carry a fallen bamboo leaf from the grove path to the water, and Moss rides it for a swim among the koi            4 VERANDA  lead her to the tea house veranda, where she falls asleep on a cushion in the late light
import { MOSS_SPOT, JOB_KOI_SPOT } from '../../world/templegardenlifeplan.js';

export const BEAT = Object.freeze({ LEAD: 1, KOI: 2, LEAF: 3, VERANDA: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const MOSS_SPEED = 1.8; // m/s: a small turtle on a happy day; a walking cat (3.5 m/s) outpaces her and she catches up when the cat waits
export const TURN_RATE = 4; // rad/s
export const FOLLOW_RANGE = 14; // m: past this she waits where she is, and follows again when the cat comes near
export const HEEL = 1.5; // m: she stops this far behind the cat
export const CRUMB = 0.6; // m between the crumbs of the cat's trail that Moss walks
export const CRUMB_CAP = 200;
export const MEET_R = 2.6;
export const STILL_MOVE = 0.35; // m she may shift and still be sitting
export const SIT_MAX_S = 14; // seconds of sitting after which the koi have come, gathered or not (reduced motion keeps the school still)
export const SWIM_S = 12; // seconds of the swim
export const SWIM_RADIUS = 1.3;
export const GATHERED = 0.9; // the life's gather (0..1) that counts as "the koi have come"
export const LEAF_Y = 0.05; // m: the leaf rides just over the pond's surface

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const MOSS_AT = pt(MOSS_SPOT.x, MOSS_SPOT.z); // where she waits at the start
export const BANK = pt(JOB_KOI_SPOT.x, JOB_KOI_SPOT.z); // the south bank, where the stones begin
export const BANK_R = 3.2;
export const LEAF = pt(-13.2, 10.5); // a bamboo leaf on the gravel, where the grove path leaves the court
export const FLOAT = pt(-5.2, 5.4); // where the leaf is set on the water
export const SWIM = pt(-5.2, 4.2); // the middle of her swim
export const EXIT = pt(-5.4, 8.9); // where she climbs out again, dry ground by the bank
export const CUSHION = pt(15.2, -10.9); // on the tea house veranda
export const CUSHION_R = 3.2;
export const CUSHION_TOP = 0.14; // m above the veranda boards
export const SPOTS = Object.freeze({ MOSS_AT, BANK, LEAF, FLOAT, SWIM, EXIT, CUSHION });

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ arrived: boolean, koi: boolean, swum: boolean, bed: boolean }} */ d) {
  if (beat === BEAT.LEAD && d.arrived) return BEAT.KOI;
  if (beat === BEAT.KOI && d.koi) return BEAT.LEAF;
  if (beat === BEAT.LEAF && d.swum) return BEAT.VERANDA;
  if (beat === BEAT.VERANDA && d.bed) return BEAT.TOLD;
  return beat;
}

/** The stillness meter: grows while she sits, holds while she is away, never falls to a failure. @param {number} s seconds so far @param {boolean} still @param {number} dt */
export const settleStep = (s, still, dt) => (still ? Math.min(SIT_MAX_S, s + dt) : s);

/** `yaw` turned toward `to` by at most TURN_RATE * dt. */
export function turn(/** @type {number} */ yaw, /** @type {number} */ to, /** @type {number} */ dt) {
  let d = to - yaw;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const m = TURN_RATE * dt;
  return yaw + Math.max(-m, Math.min(m, d));
}

/** Lays one crumb of the cat's trail (every CRUMB metres). The trail is Moss's way: she only ever steps where the cat has stepped. */
export function dropCrumb(/** @type {{ x: number, z: number }[]} */ trail, /** @type {{ x: number, z: number }} */ cat) {
  const last = trail[trail.length - 1];
  if (last && dist(last, cat) < CRUMB) return;
  trail.push({ x: cat.x, z: cat.z });
  if (trail.length > CRUMB_CAP) trail.shift();
}

/**
 * One step of Moss behind the cat: she waits when the cat is far, stops at her heels, and otherwise walks to the next crumb of the trail at her own pace. Pure but for the trail (crumbs she reaches are taken off it).
 * @param {{ x: number, z: number, yaw: number }} moss @param {{ x: number, z: number }[]} trail @param {{ x: number, z: number }} cat @param {number} dt
 * @returns {{ x: number, z: number, yaw: number, walking: boolean }}
 */
export function mossStep(moss, trail, cat, dt) {
  const d = dist(moss, cat);
  if (d > FOLLOW_RANGE) { trail.length = 0; return { ...moss, walking: false }; }
  if (d <= HEEL) { trail.length = 0; return { x: moss.x, z: moss.z, yaw: turn(moss.yaw, Math.atan2(cat.x - moss.x, cat.z - moss.z), dt), walking: false }; }
  let x = moss.x, z = moss.z, budget = MOSS_SPEED * dt, aim = moss.yaw;
  while (budget > 1e-9) { // (a crumb reached costs no time: she walks on to the next with what is left of the step)
    const to = trail[0] ?? cat, left = Math.hypot(to.x - x, to.z - z);
    if (left > 1e-9) aim = Math.atan2(to.x - x, to.z - z);
    const run = Math.min(budget, left);
    if (left > 1e-9) { x += ((to.x - x) * run) / left; z += ((to.z - z) * run) / left; }
    budget -= run;
    if (run < left || !trail.length) break;
    trail.shift();
  }
  return { x, z, yaw: turn(moss.yaw, aim, dt), walking: true };
}

/** One step of Moss straight to a place (into the water, out again, onto the cushion): she walks there at her pace. `arrived` is true once she is there. */
export function mossGo(/** @type {{ x: number, z: number, yaw: number }} */ moss, /** @type {{ x: number, z: number }} */ to, /** @type {number} */ dt) {
  const left = dist(moss, to);
  if (left <= 0.08) return { x: to.x, z: to.z, yaw: moss.yaw, walking: false, arrived: true };
  const k = Math.min(1, (MOSS_SPEED * dt) / left);
  return { x: moss.x + (to.x - moss.x) * k, z: moss.z + (to.z - moss.z) * k, yaw: turn(moss.yaw, Math.atan2(to.x - moss.x, to.z - moss.z), dt), walking: true, arrived: false };
}

/** Moss on the leaf, `t` seconds into the swim: a slow loop round the middle of her swim (held still under reduced motion). */
export function swimAt(/** @type {number} */ t, /** @type {boolean} */ still) {
  if (still) return { x: SWIM.x, z: SWIM.z, yaw: 0 };
  const a = t * 0.5;
  return { x: SWIM.x + Math.cos(a) * SWIM_RADIUS, z: SWIM.z + Math.sin(a) * SWIM_RADIUS, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) };
}
