// =============================================================================
// CHIMNEY VALLEY (slice 2: life). WHERE EACH CREATURE AND PERSON IS, as pure functions of the life's one clock T (seconds) and the cat's spot. No THREE, no DOM, no Math.random, no clock read.
// The places come from chimneyvalelifeplan.js (the plan's spots and routes); this file adds only the speeds, the pauses and the radii in which they notice the cat (the plan gives none).
// Every figure walks its own small loop (spot, then its route's points, then back), pausing at each end; the doves hop to their route's first point and settle again when the cat is near.
// Nobody chases, blocks or flees: the cat nearby makes a figure turn to look, wave, or a dove hop a pace. Under reduced motion the life passes STILL_T and everything holds still.
// =============================================================================
import * as L from './chimneyvalelifeplan.js';

/** The life's clock when it holds still (reduced motion): a seeded still frame. */
export const STILL_T = 12;
/** How near the cat must be (metres) for each kind to notice her. */
export const NOTICE = Object.freeze({ person: 7, stray: 3.5, dove: 3.2, wave: 8 });
export const SPEED = Object.freeze({ person: 0.45, stray: 0.5 });
export const PAUSE = Object.freeze({ person: 7, stray: 5 });
/** The ambient sound spots' reach (metres) and how often (seconds) one small sound plays while she stands near. */
export const SOUND_NEAR = 8;
export const SOUND_PERIOD = 9;
/** What each sound spot plays: a method of the walk's existing audio (src/audiosounds.js), or null for the still field. */
export const SOUND_CALLS = Object.freeze([
  Object.freeze({ call: 'tick', volume: 0.3 }), // the oven's soft crackle
  Object.freeze({ call: 'tick', volume: 0.22 }), // the kiln's low glow-hiss
  Object.freeze({ call: 'creak', volume: 0.3 }), // the well's bucket rope
  Object.freeze({ call: 'peep', volume: 0.28 }), // the doves' coos
  Object.freeze({ call: null, volume: 0 }), // the field's stillness
]);
/** The five balloons that hover along the ridge (the sixth waits, slice 3's job): x along the ridge, z north of the field, height in the sky (never near the ground or the child). */
export const HOVER = Object.freeze([
  Object.freeze({ x: -14, z: -52, y: 26 }), Object.freeze({ x: 2, z: -58, y: 31 }), Object.freeze({ x: 18, z: -54, y: 27 }),
  Object.freeze({ x: 34, z: -60, y: 33 }), Object.freeze({ x: 48, z: -52, y: 25 }),
]);

const smooth = (/** @type {number} */ u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
/** 0 (far) to 1 (right here): how strongly something at (x, z) notices the cat within `radius`. */
export function notice(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | undefined | null} */ cat, /** @type {number} */ radius) {
  return cat ? smooth((radius - Math.hypot(cat.x - x, cat.z - z)) / (radius * 0.4)) : 0;
}

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ x: number, z: number, yaw: number, moving: boolean, walked: number }} Walk */

/** The loop a figure walks: its spot, then its route's points, then back through the middle ones (a closed loop). */
export function loopOf(/** @type {{ spot: Pt, route: readonly Pt[] }} */ e) {
  const pts = [e.spot, ...e.route];
  for (let i = pts.length - 2; i >= 1; i--) pts.push(pts[i]);
  return pts;
}

/** Where a figure on `loop` is at time T: it walks each leg at `speed`, then pauses `pause` seconds; `phase` (seconds) keeps neighbours out of step. Writes into `out`. */
export function walkAt(/** @type {readonly Pt[]} */ loop, /** @type {number} */ T, /** @type {number} */ speed, /** @type {number} */ pause, /** @type {number} */ phase, /** @type {Walk} */ out) {
  const n = loop.length;
  let total = 0;
  for (let i = 0; i < n; i++) total += Math.hypot(loop[(i + 1) % n].x - loop[i].x, loop[(i + 1) % n].z - loop[i].z) / speed + pause;
  let u = (((T + phase) % total) + total) % total, walked = 0;
  for (let i = 0; i < n; i++) {
    const a = loop[i], b = loop[(i + 1) % n], len = Math.hypot(b.x - a.x, b.z - a.z), dur = len / speed;
    if (u < dur) {
      const f = u / dur;
      out.x = a.x + (b.x - a.x) * f; out.z = a.z + (b.z - a.z) * f; out.yaw = Math.atan2(b.x - a.x, b.z - a.z); out.moving = true; out.walked = walked + u * speed;
      return out;
    }
    u -= dur; walked += len;
    if (u < pause) {
      const c = loop[(i + 2) % n], turn = Math.hypot(c.x - b.x, c.z - b.z) > 1e-6 ? Math.atan2(c.x - b.x, c.z - b.z) : out.yaw;
      out.x = b.x; out.z = b.z; out.yaw = turn; out.moving = false; out.walked = walked;
      return out;
    }
    u -= pause;
  }
  out.x = loop[0].x; out.z = loop[0].z; out.moving = false; out.walked = walked;
  return out;
}

/** Turns `yaw` toward the cat by how strongly she is noticed (a standing figure looks at her; a walking one keeps her way). */
export function lookToward(/** @type {number} */ yaw, /** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | undefined | null} */ cat, /** @type {number} */ w) {
  if (!cat || w <= 0) return yaw;
  let d = Math.atan2(cat.x - x, cat.z - z) - yaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return yaw + d * w;
}

export const PEOPLE = Object.freeze([
  Object.freeze({ id: 'keeper', ...L.KEEPER, phase: 0 }),
  Object.freeze({ id: 'baker', ...L.BAKER, phase: 9 }),
  Object.freeze({ id: 'potter', ...L.POTTER, phase: 17 }),
]);

/** A person's place and pose now: { x, z, yaw, moving, walked, mode } where mode is 'walk', 'stand' or, when the cat is near the keeper (or the baker's loaf moment comes), 'wave'. */
export function personAt(/** @type {number} */ i, /** @type {number} */ T, /** @type {Pt | undefined | null} */ cat, /** @type {boolean} */ still, /** @type {Walk & { mode: string, near: number }} */ out) {
  const p = PEOPLE[i];
  walkAt(loopOf(p), still ? STILL_T : T, SPEED.person, PAUSE.person, p.phase, out);
  const near = notice(out.x, out.z, cat, NOTICE.person);
  if (still) out.moving = false;
  out.near = near;
  out.yaw = out.moving ? out.yaw : lookToward(out.yaw, out.x, out.z, cat, near);
  const loaf = p.id === 'baker' && !still && (T + 3) % 24 < 3.5; // every so often the baker holds a hand up (a warm loaf's moment)
  const hello = p.id === 'keeper' && notice(out.x, out.z, cat, NOTICE.wave) > 0.5;
  out.mode = out.moving ? 'walk' : (loaf || (hello && !still)) ? 'wave' : 'stand';
  return out;
}

/** The strays: five walkers and the one dozing by the kiln. */
export const STRAYS = Object.freeze([
  ...L.STRAYS.map((s, i) => Object.freeze({ loop: loopOf(s), phase: i * 11 + 3, doze: false })),
  Object.freeze({ loop: [L.DOZING_STRAY], phase: 0, doze: true }),
]);
/** A stray's place now: { x, z, yaw, moving, walked, look } (look 0..1: she has noticed the cat; a walker stops to sit and look when it is near). */
export function strayAt(/** @type {number} */ i, /** @type {number} */ T, /** @type {Pt | undefined | null} */ cat, /** @type {boolean} */ still, /** @type {Walk & { look: number }} */ out) {
  const s = STRAYS[i];
  if (s.doze) { out.x = s.loop[0].x; out.z = s.loop[0].z; out.yaw = 0.8; out.moving = false; out.walked = 0; out.look = 0; return out; }
  walkAt(s.loop, still ? STILL_T : T, SPEED.stray, PAUSE.stray, s.phase, out);
  if (still) out.moving = false;
  out.look = notice(out.x, out.z, cat, NOTICE.stray);
  out.yaw = out.moving ? out.yaw : lookToward(out.yaw, out.x, out.z, cat, out.look);
  return out;
}

/** The height a dove perches at above the ground: low on the wall's face, a stake's top at the field. */
export const dovePerchY = (/** @type {number} */ i) => (L.DOVES[i].spot.x < -30 ? 1.3 + (i % 3) * 0.45 : 1.05);
/** A dove now: on its perch; when the cat comes within NOTICE.dove it hops to its route's first point and settles, hopping back when she leaves. { x, y, z, yaw, flap } (flap 0..1 while in the air). */
export function doveAt(/** @type {number} */ i, /** @type {number} */ T, /** @type {Pt | undefined | null} */ cat, /** @type {boolean} */ still, /** @type {{ x: number, y: number, z: number, yaw: number, flap: number }} */ out) {
  const d = L.DOVES[i], a = d.spot, b = d.route[0], w = notice(a.x, a.z, cat, NOTICE.dove), base = dovePerchY(i);
  const bob = still ? 0 : Math.max(0, Math.sin(T * 1.7 + i * 2.3)) * 0.015; // a tiny head-bob of the whole bird
  out.x = a.x + (b.x - a.x) * w; out.z = a.z + (b.z - a.z) * w;
  out.y = base + 4 * w * (1 - w) * 0.35 + bob; // never above 0.35 m over its perch: they never rise out of sight
  out.flap = still ? 0 : Math.min(1, 4 * w * (1 - w) * 1.4);
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z) * (0.5 + 0.5 * w) + (i % 2 ? 0.4 : -0.4);
  return out;
}

/** The hovering balloon `i` (0..4): its place in the sky now, a slow bob; the same every frame under reduced motion. */
export function balloonAt(/** @type {number} */ i, /** @type {number} */ T, /** @type {boolean} */ still, /** @type {{ x: number, y: number, z: number }} */ out) {
  const h = HOVER[i], t = still ? 0 : T;
  out.x = h.x + Math.sin(t * 0.05 + i) * 1.2; out.y = h.y + Math.sin(t * 0.21 + i * 1.7) * 0.5; out.z = h.z + Math.cos(t * 0.04 + i * 2) * 0.8;
  return out;
}

/** Which beat of a sound spot's period it is at clock S (a spot's own offset keeps them out of step). */
export const soundBeat = (/** @type {number} */ S, /** @type {number} */ i) => Math.floor(S / SOUND_PERIOD + i * 0.37);
