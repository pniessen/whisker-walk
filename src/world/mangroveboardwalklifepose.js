// Mangrove Boardwalk (slice 2: life), WHERE each creature is, as pure functions of the life's one clock T (no THREE, no DOM, no random number, no clock). Every spot comes from
// mangroveboardwalklifeplan.js; this file adds only how they move: the heron stands, steps to its second mark when the cat comes near (about 2 m, the spec s 4.2) and steps back; the crabs are
// scenery that scuttles a little way sideways, away from the cat, and never toward it; the mudskippers hop between a burrow and a spot beside it. Under reduced motion T stays at STILL_T and
// everything holds still. Nothing here chases, hunts, catches or frightens; no prey is registered. The sound spots map to EXISTING sounds only.
import * as L from './mangroveboardwalklifeplan.js';
import { DECK_Y, MUD_FLAT } from './mangroveboardwalkplan.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before each kind takes notice. */
export const NOTICE = Object.freeze({ heron: 3.2, crab: 2.6, mudskipper: 2.2 });
export const SOUND_REACH = 9;
export const SOUND_PERIOD = 14; // seconds between one spot's sounds while the cat is near it
export const HERON_Y = DECK_Y, FLAT_Y = MUD_FLAT.y;
/** The existing sound each of the plan's SOUND_SPOTS rings, by index: [audio name, volume, pitch]. All soft; none can startle (care rule 2). */
export const SOUND_OF = Object.freeze(/** @type {readonly (readonly [string, number, number?])[]} */ ([['creak', 0.2], ['trill', 0.22, 1.3], ['creak', 0.28], ['tick', 0.3]]));

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much a creature at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };

/** The heron s idle on its own: 0 at the post mark, 1 at the second mark; it rests 30 s at the post, steps over in 6 s, rests 14 s, and steps back (a short wander, never a chase). */
export function heronSteps(/** @type {number} */ T) {
  const c = 30 + 6 + 14 + 6, t = ((T % c) + c) % c;
  if (t < 30) return 0;
  if (t < 36) return smooth((t - 30) / 6);
  if (t < 50) return 1;
  return 1 - smooth((t - 50) / 6);
}
/** Where the heron is: its own idle step, plus the step to the second mark when the cat comes near (`w`, 0..1). Fills { x, z, yaw }. */
export function heronPose(/** @type {number} */ T, /** @type {number} */ w, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  const a = L.HERON_ROUTE[0], b = L.HERON_ROUTE[1], k = Math.max(heronSteps(T), w);
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z) + (w > 0 ? 0 : -0.6); // facing out over the water; a walk to the second mark faces along the step
  return out;
}
/** A crab: it sits at its burrow; the cat near it scuttles it sideways (east-west along the flat, away from the cat) by at most 0.6 m. Fills { x, z, yaw }. */
export function crabPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  const s = L.BURROW_ROWS[i], w = notice(s.x, s.z, cat, NOTICE.crab), away = cat && cat.x > s.x ? -1 : 1;
  const idle = Math.sin(T * 0.7 + i * 2.3) > 0.85 ? Math.sin(T * 6 + i) * 0.06 : 0; // an idle little sidestep now and then
  out.x = s.x + idle + away * 0.6 * w; out.z = s.z;
  out.yaw = Math.PI / 2 * (away > 0 ? 1 : -1);
  return out;
}
/** A mudskipper: hops between its spot and 0.9 m beside it, a hop every few seconds, out of step with the others. Fills { x, y, z, yaw }. */
export function mudskipperPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number }} */ out) {
  const s = L.BURROW_ROWS[i % L.BURROW_ROWS.length], c = 9, t = (((T + i * 2.7) % c) + c) % c, hop = t < 0.8 ? t / 0.8 : 0, leg = Math.floor((T + i * 2.7) / c) % 2;
  const from = leg ? 0.9 : 0, to = leg ? 0 : 0.9, k = hop > 0 ? smooth(hop) : 0, side = i % 2 ? -1 : 1;
  out.x = s.x + 0.7; out.z = s.z + side * (from + (to - from) * (t < 0.8 ? k : 1));
  out.y = hop > 0 ? Math.sin(hop * Math.PI) * 0.12 : 0;
  out.yaw = side * (leg ? Math.PI : 0) + Math.PI / 2;
  return out;
}
/** The sound spots within SOUND_REACH of the cat (indexes into the plan s SOUND_SPOTS). */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s, i) => (Math.hypot(cat.x - s.x, cat.z - s.z) < SOUND_REACH ? i : -1)).filter((i) => i >= 0);
}
