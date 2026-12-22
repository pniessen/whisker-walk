// Geyser Basin (slice 2: life), WHERE each creature is, as pure functions of the life's one clock T (no THREE, no DOM, no random number, no clock). Every spot comes from the life plan
// (geyserbasinlifeplan.js); this file adds only how they move: the two basin cats' short there-and-back stroll along the boards with a rest at each end, the small birds' hops along
// their rail, the ravens' lift-and-settle when the cat comes near (they stay on the rail), the ground birds' pecking, and the rangers standing at their work. Under reduced motion T stays
// at STILL_T, so everything holds still. Nothing chases, blocks or needs the cat. The sound spots map to EXISTING sounds only.
import * as L from './geyserbasinlifeplan.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before each kind takes notice. The plan gives the spots, not the radii; these are this slice's. */
export const NOTICE = Object.freeze({ cat: 6, ranger: 9, raven: 3.2, small: 3, ground: 6 });
export const SPEED = Object.freeze({ cat: 0.45 });
export const SOUND_REACH = 8;
export const SOUND_PERIOD = 14; // seconds between one spot's sounds while the cat is near it
/** The existing sound each of the plan's SOUND_SPOTS rings, by index: [audio name, volume, pitch]. The mud pots' plop is the soft tick; the geyser's set-off a low, soft trill. */
export const SOUND_OF = Object.freeze(/** @type {readonly (readonly [string, number, number?] | null)[]} */ ([['tick', 0.5], ['trill', 0.25, 0.6]]));
/** How high the deck rail's top is (the ravens' perch), metres. */
export const RAIL_Y = 1.0;

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much a creature at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };

/** @typedef {{ x: number, z: number, yaw: number, go: boolean }} Pose */
/** There-and-back along `pts` at `speed`, standing 6 s at each end; `which` offsets the start so a pair is not in step. Fills `out`. */
export function routePose(/** @type {readonly { x: number, z: number }[]} */ pts, /** @type {number} */ speed, /** @type {number} */ T, /** @type {number} */ which, /** @type {Pose} */ out) {
  /** @type {number[]} */ const segs = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); segs.push(d); len += d; }
  const hold = 6, walk = Math.max(0.01, len / speed), cycle = 2 * (walk + hold);
  const t = (((T + which * 9.7) % cycle) + cycle) % cycle;
  const back = t >= walk + hold, local = back ? t - walk - hold : t;
  const u = smooth(Math.min(1, local / walk)), d = (back ? 1 - u : u) * len;
  let run = d, i = 0;
  while (i < segs.length - 1 && run > segs[i]) { run -= segs[i]; i++; }
  const a = pts[i], b = pts[i + 1] ?? pts[i], f = segs[i] > 0 ? Math.min(1, run / segs[i]) : 0;
  out.x = a.x + (b.x - a.x) * f; out.z = a.z + (b.z - a.z) * f;
  const dx = (back ? -1 : 1) * (b.x - a.x), dz = (back ? -1 : 1) * (b.z - a.z);
  out.yaw = dx || dz ? Math.atan2(dx, dz) : 0;
  out.go = local > 0.01 && local < walk - 0.01;
  return out;
}

/** A basin cat's route: her loiter spot, then the plan's short wander. */
export const catRoute = (/** @type {number} */ i) => [L.BASIN_CATS[i].spot, ...L.BASIN_CATS[i].route];

/** A small bird hopping along its rail: it shuffles up to 1.1 m either side of its spot along the rail (east-west), in little hops. Fills { x, z, y, yaw }. */
export function smallBirdPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number }} */ out) {
  const s = L.SMALL_BIRDS[i], w = 0.35 + i * 0.07, ph = Math.sin(T * w + i * 2.3);
  const run = Math.cos(T * w + i * 2.3) * w; // the sign of the way it is going
  out.x = s.x + ph * 1.1; out.z = s.z;
  const moving = Math.abs(run) > 0.12;
  out.y = moving ? Math.abs(Math.sin(T * 9 + i)) * 0.07 : 0;
  out.yaw = run >= 0 ? Math.PI / 2 : -Math.PI / 2;
  return out;
}
/** A raven on its rail corner at T with the cat `w` (0..1) noticed: it faces the geyser (south, over the rail), preens, and when the cat comes close it lifts a little and settles again on the same spot. Fills { y, lift, yaw }. */
export function ravenPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {number} */ w, /** @type {{ y: number, lift: number, yaw: number }} */ out) {
  const hop = w > 0.2 ? Math.max(0, Math.sin(T * 2.2 + i * 1.3)) : 0; // lift-and-settle: a small hop up, never away
  out.lift = hop * w;
  out.y = RAIL_Y + 0.28 * hop * w;
  out.yaw = 0; // facing south (+z): the big geyser is south of the deck, across the rail
  return out;
}
/** The ground birds' head: down pecking in short bursts, up when the cat is noticed. 0 is level, positive is down. */
export const peck = (/** @type {number} */ i, /** @type {number} */ T, /** @type {number} */ w) => (1 - w) * (Math.sin(T * 1.7 + i * 2) > 0.2 ? Math.abs(Math.sin(T * 8 + i)) * 0.7 : 0.1);

/** The sound spots within SOUND_REACH of the cat (indexes into the plan's SOUND_SPOTS that ring a sound). */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s, i) => (SOUND_OF[i] && Math.hypot(cat.x - s.x, cat.z - s.z) < SOUND_REACH ? i : -1)).filter((i) => i >= 0);
}
