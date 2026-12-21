// Arches (slice 2: life), WHERE each creature is, as pure functions of the life's one clock T (no THREE, no DOM, no random number, no clock). Every spot comes from archeslifeplan.js; this file
// adds only how they move: a slow there-and-back walk along a short route with a rest at each end (Rusk, the fox), standing about (the herd, the lizard), riding the wind in a slow circle (the ravens),
// and hopping between two singing spots (the wren). Under reduced motion T stays at STILL_T, so everything holds still. Animals only: nothing here chases, hunts, frightens or is hurt, and
// nothing stands on crust, on an arch or on rock art (there is none). The sound spots map to EXISTING sounds only.
import * as L from './archeslifeplan.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before each kind takes notice, and how fast the walkers go (m/s). The plan gives the spots, not the radii; these are this slice's. */
export const NOTICE = Object.freeze({ rusk: 7, bighorn: 9, lizard: 4, fox: 14, wren: 6 });
export const SPEED = Object.freeze({ rusk: 0.9, fox: 0.35 });
export const SOUND_REACH = 9;
export const SOUND_PERIOD = 12; // seconds between one spot's sounds while the cat is near it
/** The existing sound each of the plan's SOUND_SPOTS rings, by index: [audio name, volume, pitch]. The two winds and the Long Span's wind are the area's ambience (null: no ring); the wren trills, the dish ticks softly. */
export const SOUND_OF = Object.freeze(/** @type {readonly (readonly [string, number, number?] | null)[]} */ ([null, null, ['trill', 0.3, 1.5], null, ['tick', 0.6]]));

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much a creature at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);

/** @typedef {{ x: number, z: number, yaw: number, go: boolean }} Pose */
/** There-and-back along `pts` at `speed`, standing 4 s at each end; `which` offsets the start so a group is not in step. Fills `out`. */
export function routePose(/** @type {readonly { x: number, z: number }[]} */ pts, /** @type {number} */ speed, /** @type {number} */ T, /** @type {number} */ which, /** @type {Pose} */ out) {
  const segs = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); segs.push(d); len += d; }
  const hold = 4, walk = len / speed, cycle = 2 * (walk + hold);
  const t = (((T + which * 5.3) % cycle) + cycle) % cycle;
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
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };

/** Rusk's route: her waiting spot, then the plan's short lead route along the slickrock line. */
export const RUSK_ROUTE = Object.freeze([L.RUSK.spot, ...L.RUSK.route]);
/** The kit fox's route: her shy spot, then the short route farther up the west slope. */
export const FOX_ROUTE = Object.freeze([L.FOX.spot, ...L.FOX.route]);
/** Where a raven rides the wind: a slow circle round its spot, high over the slickrock by the north wall. Fills { x, y, z, yaw }. */
export function ravenPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number }} */ out) {
  const s = L.RAVENS[i], R = 1.8 + i * 0.6, w = 0.45 - i * 0.08, a = T * w + i * 2.1;
  out.x = s.x + Math.cos(a) * R; out.z = s.z + Math.sin(a) * R * 0.7; out.y = 3.4 + i * 0.5 + Math.sin(T * 0.7 + i) * 0.35;
  out.yaw = Math.atan2(-Math.sin(a) * R * w, Math.cos(a) * R * 0.7 * w);
  return out;
}
/** Which of the wren's two singing spots she is on at T (she changes every 40 s). */
export const wrenSpot = (/** @type {number} */ T) => L.WREN_SPOTS[Math.floor(Math.max(0, T) / 40) % L.WREN_SPOTS.length];
/** The sound spots within SOUND_REACH of the cat (indexes into the plan's SOUND_SPOTS that ring a sound). */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s, i) => (SOUND_OF[i] && Math.hypot(cat.x - s.x, cat.z - s.z) < SOUND_REACH ? i : -1)).filter((i) => i >= 0);
}
