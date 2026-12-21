// Lavender Valley (slice 2: life), WHERE each creature is, as pure functions of the life's one clock T (no THREE, no DOM, no random number, no clock). Every spot and route comes from
// lavendervalleylifeplan.js; this file adds only how they move: the apprentice's cut-and-carry round (tend, lift a bunch, carry it to the barn racks, put it down, walk back), the bee swarms
// drifting along the follow-the-bees route and settling on the marked row, the butterflies' loops, the lizard basking, the swallows' wide circles. Under reduced motion T stays at STILL_T, so
// everything holds still. Nothing chases, stings, flees or is hurt: the creatures only notice the cat (a look, a lowered hum), and the sound spots ring EXISTING sounds only (src/audiosounds.js).
import * as L from './lavendervalleylifeplan.js';
import { hash01 } from './hashmath.js';
import { LAVENDERVALLEY_BOUNDS as BND } from './lavendervalleyplan.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before each kind takes notice. The plan gives the spots, not the radii; these are this slice's (all gentle: a look, never a flight). */
export const NOTICE = Object.freeze({ apprentice: 7, lizard: 3.5, bees: 4.5, butterflies: 4 });
export const SPEED = 0.8; // the apprentice's walking pace (m/s)
export const PAUSE = 6; // seconds the apprentice stands at each stop of the round
export const SOUND_REACH = 9;
export const SOUND_PERIOD = 14; // seconds between one spot's sounds while the cat is near it
/** The existing sound each of SOUND_SPOTS rings: [audio name, volume, pitch]. The hum is the existing trill, very low and soft; the cicadas are soft ticks; the barn racks creak. */
export const SOUND_OF = Object.freeze(/** @type {Record<string, readonly [string, number, number?]>} */ ({ hum: ['trill', 0.12, 0.45], cicadas: ['tick', 0.18], barn: ['creak', 0.35] }));
export const SOUND_KEYS = Object.freeze(Object.keys(L.SOUND_SPOTS));

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
const TAU = Math.PI * 2;
/** 0..1: how much a creature at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`; 0 for no cat or no reach). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat && reach > 0 ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return own + d * w; };

/** @typedef {{ x: number, z: number, yaw: number, go: boolean, leg: number }} Pose */
/** The apprentice's round: the working spot, the basket of cut bunches, the barn racks, and back (a closed ring). */
export const ROUND = Object.freeze([L.APPRENTICE_SPOT, L.BUNCH_BASKET, L.BUNCH_RUN[1]]);
/** Along the ring of stops at SPEED, standing PAUSE seconds at each; fills `out` (leg 0 spot to basket, 1 basket to racks, 2 racks to spot). */
export function roundPose(/** @type {number} */ T, /** @type {Pose} */ out) {
  const path = [...ROUND, ROUND[0]], legs = [];
  for (let i = 1; i < path.length; i++) legs.push(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z) / SPEED);
  const cycle = legs.reduce((a, b) => a + b + PAUSE, 0);
  let t = ((T % cycle) + cycle) % cycle, i = 0;
  while (i < legs.length - 1 && t >= legs[i] + PAUSE) { t -= legs[i] + PAUSE; i++; }
  const a = path[i], b = path[i + 1], k = smooth((t - PAUSE) / legs[i]);
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z);
  out.go = t > PAUSE + 0.01 && t < PAUSE + legs[i] - 0.01;
  out.leg = i;
  return out;
}
/** True while the apprentice holds a cut bunch (from lifting it at the basket until she sets it down at the racks). */
export const carrying = (/** @type {Pose} */ p) => p.leg === 1;

// ---- the bees: three swarms (the follow-the-bees leaders, the marked row's settlers, the hum spot's hive-side cloud), 80 bees in all --------------------------------------------------
export const BEE_GROUPS = Object.freeze([{ n: 30, name: 'lead' }, { n: 20, name: 'row' }, { n: 30, name: 'hum' }]);
export const BEE_TOTAL = BEE_GROUPS.reduce((a, g) => a + g.n, 0); // equals LIFE_COUNTS.bees
export const BEE_LEAD_SPEED = 0.9; // m/s along the follow route
/** Where the lead swarm's heart is at T: along FOLLOW_BEE_ROUTE and back, waiting a few seconds at each stop. Fills { x, z }. */
export function leadHeart(/** @type {number} */ T, /** @type {{ x: number, z: number }} */ out) {
  const r = L.FOLLOW_BEE_ROUTE, path = [...r, ...r.slice(0, -1).reverse()], legs = [];
  for (let i = 1; i < path.length; i++) legs.push(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z) / BEE_LEAD_SPEED);
  const cycle = legs.reduce((a, b) => a + b + 4, 0);
  let t = ((T % cycle) + cycle) % cycle, i = 0;
  while (i < legs.length - 1 && t >= legs[i] + 4) { t -= legs[i] + 4; i++; }
  const k = smooth((t - 4) / legs[i]);
  out.x = path[i].x + (path[i + 1].x - path[i].x) * k; out.z = path[i].z + (path[i + 1].z - path[i].z) * k;
  return out;
}
const HEART = Object.freeze([null, L.MARKED_ROW, L.SOUND_SPOTS.hum]);
const _h = { x: 0, z: 0 };
/** Bee `i` (0..79) at T: a seeded loop round its swarm's heart. Bees stay above 0.45 m and only rise and hum round a near cat; they never come at her. Fills { x, y, z }. */
export function beePose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {{ x: number, y: number, z: number }} */ out) {
  let g = 0, j = i;
  while (g < BEE_GROUPS.length - 1 && j >= BEE_GROUPS[g].n) { j -= BEE_GROUPS[g].n; g++; }
  const c = HEART[g] ?? leadHeart(T, _h);
  const ph = hash01(i, 1, 8201) * TAU, rad = 0.8 + hash01(i, 2, 8201) * (g === 1 ? 1.6 : 2.4), sp = 0.5 + hash01(i, 3, 8201) * 0.7, bob = hash01(i, 4, 8201);
  const a = ph + T * sp * (hash01(i, 5, 8201) < 0.5 ? 1 : -1);
  const near = cat ? smooth((NOTICE.bees - Math.hypot(cat.x - c.x, cat.z - c.z)) / (NOTICE.bees * 0.5)) : 0;
  out.x = c.x + Math.cos(a) * rad; out.z = c.z + Math.sin(a * 1.3) * rad;
  out.y = 0.45 + (0.35 + bob * 0.7) * (g === 1 ? 0.5 : 1) + near * 0.4 + Math.sin(T * 1.7 + ph) * 0.12; // a swarm lifts a little when she comes close
  return out;
}
/** The hum's volume (0..1) at (x, z): loudest at the nearest swarm's heart, fading to nothing 12 m out (the "hum compass": follow the loud side). */
export function humAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ T) {
  let best = 1e9;
  for (const c of [leadHeart(T, _h), L.MARKED_ROW, L.SOUND_SPOTS.hum]) best = Math.min(best, Math.hypot(x - c.x, z - c.z));
  return smooth(1 - best / 12);
}

// ---- butterflies: 12 in all, six to a patch, each on its own seeded loop ---------------------------------------------------------------------------------------------------------------
/** Butterfly `i` at T: a lazy figure of eight over its patch. Fills { x, y, z, yaw }. */
export function butterflyPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number }} */ out) {
  const p = L.BUTTERFLY_PATCHES[i % L.BUTTERFLY_PATCHES.length], ph = hash01(i, 1, 8202) * TAU, sp = 0.18 + hash01(i, 2, 8202) * 0.16, r = 2 + hash01(i, 3, 8202) * 2.2;
  const a = ph + T * sp;
  out.x = p.x + Math.sin(a) * r; out.z = p.z + Math.sin(a * 2) * r * 0.5;
  out.y = 0.7 + hash01(i, 4, 8202) * 0.7 + Math.sin(T * 1.1 + ph) * 0.18;
  out.yaw = Math.atan2(Math.cos(a) * r * sp, Math.cos(a * 2) * r * sp);
  return out;
}

// ---- swallows: 4 in all, wide circles over the two rows' skies ------------------------------------------------------------------------------------------------
/** Swallow `i` at T: a circle of 11 to 14 m round its spot, 6 to 8 m up, rising and dipping in a slow swoop. Fills { x, y, z, yaw }. */
export function swallowPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number }} */ out) {
  const s = L.SWALLOW_SPOTS[i % L.SWALLOW_SPOTS.length], r = 11 + hash01(i, 1, 8203) * 3, ph = hash01(i, 2, 8203) * TAU, dir = i % 2 ? -1 : 1, w = (0.16 + hash01(i, 3, 8203) * 0.05) * dir;
  const a = ph + T * w;
  const cx = Math.min(BND.maxX - r, Math.max(BND.minX + r, s.x)), cz = Math.min(BND.maxZ - r, Math.max(BND.minZ + r, s.z)); // the circle keeps inside the world
  out.x = cx + Math.cos(a) * r; out.z = cz + Math.sin(a) * r;
  out.y = 7 + Math.sin(T * 0.23 + ph);
  out.yaw = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir);
  return out;
}

/** The sound spots within SOUND_REACH of the cat (keys of the plan's SOUND_SPOTS). */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat) {
  if (!cat) return [];
  return SOUND_KEYS.filter((k) => { const s = /** @type {Record<string, { x: number, z: number }>} */ (L.SOUND_SPOTS)[k]; return Math.hypot(cat.x - s.x, cat.z - s.z) < SOUND_REACH; });
}
