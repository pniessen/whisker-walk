// Redwood Fog (slice 2: life), WHERE and HOW each creature moves, as pure functions of the life's one clock T (no THREE, no DOM, no random number, no clock). Every spot is redwoodfoglifeplan.js's;
// this file adds only the motion: the jay's hops and its flights along the trail (never faster than a walk), the slugs' slow slide, the slow rise and fall of the fog, and which sound spots ring.
// Under reduced motion T stays at STILL_T, so everything holds still. Nothing chases, nothing is hurt, nothing is startled. The sound spots map to EXISTING sounds only (src/audiosounds.js).
import * as L from './redwoodfoglifeplan.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before a creature takes notice. The plan gives spots, not radii; these are this slice's. */
export const NOTICE = Object.freeze({ jay: 9, slug: 3.5 });
export const JAY_SPEED = 2.5; // metres per second in flight: slower than the cat's walk
export const JAY_REST = 14; // seconds it waits at each end of its flight
export const SOUND_PERIOD = Object.freeze({ creek: 9, drips: 7, jay: 12 }); // seconds between one spot's sounds while the cat is near it
export const SOUND_REACH = 8;
/** The existing sound each of the plan's SOUND_SPOTS rings, by id: [audio name, volume]. The jay's peep, a tick for each drip, a softer tick for the creek's trickle. */
export const SOUND_OF = Object.freeze(/** @type {Record<string, readonly [string, number]>} */ ({ creek: ['tick', 0.5], drips: ['tick', 0.9], jay: ['peep', 0.8] }));

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much a creature at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };

const FLIGHT = Math.hypot(L.JAY_TRAIL.x - L.JAY_PORCH.x, L.JAY_TRAIL.z - L.JAY_PORCH.z);
export const FLIGHT_S = FLIGHT / JAY_SPEED;
const CYCLE = 2 * (JAY_REST + FLIGHT_S);

/** @typedef {{ x: number, y: number, z: number, yaw: number, flying: boolean, hop: number }} JayPose */
/** The jay at T: rests on the porch rail (hopping a little), flies up the trail to the meadow at a walking pace, rests there, and flies back. Fills `out`. */
export function jayPose(/** @type {number} */ T, /** @type {JayPose} */ out) {
  /** @type {{ x: number, z: number }} */ const a = L.JAY_PORCH, b = L.JAY_TRAIL;
  const t = ((Math.max(0, T) % CYCLE) + CYCLE) % CYCLE;
  const legYaw = Math.atan2(b.x - a.x, b.z - a.z);
  /** @type {{ x: number, z: number }} */ let from = a;
  /** @type {{ x: number, z: number }} */ let to = b;
  let k = 0, yaw = legYaw + Math.PI, rest = true;
  /** @type {{ x: number, z: number }} */ let at = a;
  if (t < JAY_REST) { rest = true; at = a; yaw = legYaw + Math.PI; } // porch: looking back down the trail
  else if (t < JAY_REST + FLIGHT_S) { rest = false; k = (t - JAY_REST) / FLIGHT_S; yaw = legYaw; }
  else if (t < 2 * JAY_REST + FLIGHT_S) { rest = true; at = b; yaw = legYaw; }
  else { rest = false; from = b; to = a; k = (t - 2 * JAY_REST - FLIGHT_S) / FLIGHT_S; yaw = legYaw + Math.PI; }
  const e = k; // linear: a steady pace, never faster than JAY_SPEED
  const RAIL = 1.05, FROND = 0.5; // the porch rail, or a low fern frond at the meadow
  const fromY = from === a ? RAIL : FROND, toY = to === a ? RAIL : FROND, arc = Math.sin(Math.PI * e) * 1.6;
  out.x = rest ? at.x : from.x + (to.x - from.x) * e; out.z = rest ? at.z : from.z + (to.z - from.z) * e;
  out.yaw = yaw; out.flying = !rest;
  out.y = rest ? (at === a ? RAIL : FROND) : fromY + (toY - fromY) * e + arc;
  out.hop = rest ? Math.max(0, Math.sin(T * 5.5)) ** 6 * 0.07 : 0; // a small hop now and then
  return out;
}

/** The slug i's spot at T: it has slid a very little from its hiding spot, along its own seeded line, back and forth over about two minutes (a find, not a dig). Fills `out`. */
export function slugPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  const s = L.SLUG_SPOTS[i], dir = i * 2.4 + 0.7, reach = 0.45 + (i % 3) * 0.12, ph = (T / 120 + i * 0.21) * Math.PI * 2, w = Math.sin(ph);
  out.x = s.x + Math.cos(dir) * reach * w; out.z = s.z + Math.sin(dir) * reach * w;
  const sign = Math.cos(ph) >= 0 ? 1 : -1; // it faces the way it slides
  out.yaw = Math.atan2(Math.cos(dir) * sign, Math.sin(dir) * sign);
  return out;
}

/** The fog's near and far at T: a slow sine of the plan's FOG.cycleS between its low and high fog, never under its floors. `mid` (reduced motion) holds the half-way value. */
export function fogAt(/** @type {number} */ T, /** @type {{ near: number, far: number }} */ out, still = false) {
  const F = L.FOG, s = still ? 0.5 : 0.5 + 0.5 * Math.sin((T / F.cycleS) * Math.PI * 2); // 0 low fog .. 1 high fog
  out.near = Math.max(F.nearFloorM, F.lowNearM + (F.highNearM - F.lowNearM) * s);
  out.far = Math.max(F.farFloorM, F.lowFarM + (F.highFarM - F.lowFarM) * s);
  return out;
}

/** Which of the plan's SOUND_SPOTS (by index) the cat is near. */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat, reach = SOUND_REACH) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s, i) => (Math.hypot(cat.x - s.x, cat.z - s.z) < reach ? i : -1)).filter((i) => i >= 0);
}
