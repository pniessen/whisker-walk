// =============================================================================
// THE STAR OBSERVATORY (slice 2: life). WHERE THE LIFE IS AT ANY MOMENT, as pure functions of one clock T and the cat's spot: Quill turns his head to the cat, the fireflies drift, the moths
// circle their stones, the hedgehog trots its loop (and tucks its head when she comes close), a shooting star streaks now and then, and one cloud crosses. Plain numbers: no THREE, no clock,
// no Math.random. starobservatorylife.js draws from these; test/starobservatory.contract.test.js reads them. Cultural care (the spec's section 8): animals only; nothing chases or frightens.
// =============================================================================

import { QUILL, FIREFLIES, MOTHS, mothCentres, HEDGEHOG, SHOOTING_STAR, CLOUD } from './starobservatorylifeplan.js';

/** The clock the life holds at under reduced motion (a seeded still frame: the shooting star is not showing). */
export const STILL_T = 37.7;
/** The sound spots' calls, parallel to SOUND_SPOTS: existing sounds only (src/audiosounds.js: peep, creak, tick, each takes a volume). */
export const SOUND_CALLS = Object.freeze([
  Object.freeze({ call: 'peep', volume: 0.3 }), // a small night bird by the pond
  Object.freeze({ call: 'creak', volume: 0.25 }), // the hut's old boards
  Object.freeze({ call: 'tick', volume: 0.6 }), // a clock's click by the chart table
]);
export const SOUND_NEAR = 8;
export const SOUND_PERIOD = 11;

const TAU = Math.PI * 2;
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A fixed pseudo-random 0..1 for (i, k): a sine hash, so the same everywhere (no random number). */
const hash = (/** @type {number} */ i, /** @type {number} */ k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };

/** Quill: how strongly he has noticed the cat (0..1) and the yaw his head faces (0 faces south, toward the gate; he rests looking out over the hill with a slow idle turn). */
export function quillPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, z: number, y: number, yaw: number, look: number }} */ out) {
  const d = cat ? Math.hypot(cat.x - QUILL.x, cat.z - QUILL.z) : Infinity;
  out.x = QUILL.x; out.z = QUILL.z; out.y = QUILL.y;
  out.look = 1 - smooth(QUILL.notice - 4, QUILL.notice, d);
  const idle = 0.2 + Math.sin(T * 0.4) * 0.45; // a slow turn of the head, side to side
  const toCat = cat ? Math.atan2(cat.x - QUILL.x, cat.z - QUILL.z) : idle;
  const diff = Math.atan2(Math.sin(toCat - idle), Math.cos(toCat - idle));
  out.yaw = idle + diff * out.look;
  return out;
}

/** Firefly i at T: a slow wander round its cloud's centre, inside the cloud's radius, between the two heights. */
export function fireflyPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, glow: number }} */ out) {
  let k = i, cloud = FIREFLIES.clouds[0];
  for (const c of FIREFLIES.clouds) { if (k < c.n) { cloud = c; break; } k -= c.n; }
  const a = hash(i, 1) * TAU + T * (0.05 + hash(i, 2) * 0.06), rr = cloud.r * (0.25 + 0.75 * hash(i, 3)) * (0.9 + 0.1 * Math.sin(T * 0.13 + i));
  out.x = cloud.x + Math.cos(a) * rr; out.z = cloud.z + Math.sin(a) * rr;
  out.y = FIREFLIES.y.lo + (FIREFLIES.y.hi - FIREFLIES.y.lo) * (0.5 + 0.5 * Math.sin(T * 0.3 + hash(i, 4) * TAU));
  out.glow = 0.04 + 0.96 * Math.max(0, Math.sin(T * (0.5 + hash(i, 5) * 0.5) + i * 1.7)) ** 2; // a slow soft glow that fades almost out between flashes
  return out;
}

/** Moth i at T: circling its lamp stone. */
export function mothPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, flap: number }} */ out) {
  const c = mothCentres()[i], a = T * (0.9 + 0.15 * (i % 3)) + i * 1.1;
  out.x = c.x + Math.cos(a) * MOTHS.r; out.z = c.z + Math.sin(a) * MOTHS.r;
  out.y = MOTHS.y + Math.sin(a * 1.7) * 0.25;
  out.flap = Math.sin(T * 14 + i * 2);
  return out;
}

const ROUTE = HEDGEHOG.route;
const LEGS = ROUTE.map((p, i) => Math.hypot(ROUTE[(i + 1) % ROUTE.length].x - p.x, ROUTE[(i + 1) % ROUTE.length].z - p.z));
/** The metres round the hedgehog's loop. */
export const LOOP_LENGTH = LEGS.reduce((a, b) => a + b, 0);
/** The hedgehog at T: its place on the loop, the way it faces, and `curl` (0..1: it tucks its head when the cat is within its notice; it never moves toward her or away from its route). */
export function hedgehogPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, z: number, yaw: number, curl: number }} */ out) {
  let s = (T * HEDGEHOG.speed) % LOOP_LENGTH, i = 0;
  while (s > LEGS[i]) { s -= LEGS[i]; i++; }
  const a = ROUTE[i], b = ROUTE[(i + 1) % ROUTE.length], u = LEGS[i] ? s / LEGS[i] : 0;
  out.x = a.x + (b.x - a.x) * u; out.z = a.z + (b.z - a.z) * u;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z);
  out.curl = cat ? 1 - smooth(HEDGEHOG.notice * 0.5, HEDGEHOG.notice, Math.hypot(cat.x - out.x, cat.z - out.z)) : 0;
  return out;
}

/** The shooting star at T: `on` while it streaks, `u` 0..1 along its streak and `x, y, z` its head; `fade` 0..1..0 for its brightness. */
export function shootingStar(/** @type {number} */ T, /** @type {{ on: boolean, u: number, x: number, y: number, z: number, fade: number }} */ out) {
  const ph = T % SHOOTING_STAR.every;
  out.on = ph < SHOOTING_STAR.secs;
  out.u = out.on ? ph / SHOOTING_STAR.secs : 0;
  const f = SHOOTING_STAR.from, t = SHOOTING_STAR.to;
  out.x = f.x + (t.x - f.x) * out.u; out.y = f.y + (t.y - f.y) * out.u; out.z = f.z + (t.z - f.z) * out.u;
  out.fade = out.on ? Math.sin(out.u * Math.PI) : 0;
  return out;
}

/** The cloud's x at T (it crosses once in CLOUD.secs, then comes round again from the west). */
export const cloudX = (/** @type {number} */ T) => CLOUD.fromX + (CLOUD.toX - CLOUD.fromX) * ((T % CLOUD.secs) / CLOUD.secs);
