// =============================================================================
// BAMBOO MIST (slice 2: life). WHERE EACH CREATURE IS and what it does, as pure functions of one clock T (and the cat's spot). The spots are bamboomistlifeplan.js's; the numbers here are only
// the behaviour (radii, hop length, schedules). No THREE, no DOM, no Math.random, no clock. Nothing chases, startles or blocks the cat: the heron turns its head, the frogs hop to a pad, the tabby sleeps on.
// North is -z; a creature faces +z at yaw 0. Under reduced motion the life holds at STILL_T.
// =============================================================================

import { hash01 } from './hashmath.js';
import * as L from './bamboomistlifeplan.js';
import { lilyPads } from './bamboomistplan.js';

/** The clock the life holds at under reduced motion. */
export const STILL_T = 17.3;
/** How the creatures answer the cat (metres) and how their sounds are spaced (seconds). */
export const LIVE = Object.freeze({ heronLook: 12, heronStretch: 5, frogNear: 2.6, frogHome: 7, hopSeconds: 0.7, hopHeight: 0.35, tabbyNear: 4, mist: 36, croakEvery: 55, croakFirst: 14, croakQuiet: 6, peepEvery: 7, peepNear: 14 });

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number } | undefined} */ b) => (b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity);

// ---- the wind: one gust per 20-30 s, seeded (spec 4.1); `windPush` is 0..1, a slow swell that peaks mid-gust ----
const GUSTS = Object.freeze((() => { let at = 0; return Array.from({ length: 48 }, (_, k) => { const len = L.WIND_TIMING.gustMinSeconds + hash01(k, 7, 91) * (L.WIND_TIMING.gustMaxSeconds - L.WIND_TIMING.gustMinSeconds); const g = Object.freeze({ at, len }); at += len; return g; }); })());
const GUST_LOOP = GUSTS[GUSTS.length - 1].at + GUSTS[GUSTS.length - 1].len;
/** The gust swell at T (0 between gusts, up to 1 at the middle of one). */
export function windPush(/** @type {number} */ T) {
  const t = ((T % GUST_LOOP) + GUST_LOOP) % GUST_LOOP;
  const g = GUSTS.find((q) => t >= q.at && t < q.at + q.len) ?? GUSTS[0];
  return Math.sin(((t - g.at) / g.len) * Math.PI) ** 2;
}

// ---- the heron: stands on its post; turns its head to the cat within 12 m, stretches its neck up a little within 5 m; never leaves, never flees ----
/** @param {number} T @param {{ x: number, z: number } | undefined} cat @param {{ x: number, y: number, z: number, yaw: number, neck: number, head: number, near: boolean }} out */
export function heronPose(T, cat, out) {
  const d = dist(L.HERON, cat), rest = Math.PI * 0.5; // it faces up the stream
  out.x = L.HERON.x; out.z = L.HERON.z; out.y = 0;
  const look = 1 - ease(LIVE.heronLook - 3, LIVE.heronLook, d);
  out.yaw = cat ? turn(rest, Math.atan2(cat.x - L.HERON.x, cat.z - L.HERON.z), look * 0.85) : rest;
  out.neck = 0.55 + 0.35 * (1 - ease(LIVE.heronStretch, LIVE.heronStretch + 3, d)) + Math.sin(T * 0.7) * 0.03; // 0 folded .. 1 stretched tall
  out.head = Math.sin(T * 0.45) * 0.08 * (1 - look); // an idle small turn of the head when alone
  out.near = d <= LIVE.heronLook;
  return out;
}

// ---- the frogs: each sits at its spot on the dry bank; when the cat comes within 2.6 m it hops to the pad nearest it (a pad is lily-pad ground, never open water); it hops home once she is well away ----
/** The pad each frog hops to: the pad of the pond nearest its bank spot. */
export const FROG_PADS = Object.freeze(L.FROGS.map((f) => { const p = lilyPads().reduce((a, b) => (dist(f, b) < dist(f, a) ? b : a)); return Object.freeze({ x: p.x, z: p.z }); }));
/** A hop from `a` to `b` after `u` of its length (0..1): a low arc. Writes into `out`. */
export function hopPose(/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b, /** @type {number} */ u, /** @type {{ x: number, y: number, z: number, yaw: number }} */ out) {
  const k = clamp01(u);
  out.x = a.x + (b.x - a.x) * k; out.z = a.z + (b.z - a.z) * k;
  out.y = Math.sin(k * Math.PI) * LIVE.hopHeight;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z);
  return out;
}
/** Whether a frog sitting at `at` takes the cat for near / far (so it hops out / home); a gap keeps it from dithering. */
export const frogWants = (/** @type {boolean} */ onPad, /** @type {{ x: number, z: number }} */ home, /** @type {{ x: number, z: number } | undefined} */ cat) => (onPad ? dist(home, cat) < LIVE.frogHome : dist(home, cat) < LIVE.frogNear);

// ---- the tabby: curled in her basket, asleep; her side rises and falls, an ear turns when the cat is near (she sleeps on) ----
/** @param {number} T @param {{ x: number, z: number } | undefined} cat @param {{ breathe: number, ear: number, tail: number, near: boolean }} out */
export function tabbyPose(T, cat, out) {
  const d = dist(L.TABBY, cat);
  out.near = d <= LIVE.tabbyNear;
  out.breathe = Math.sin(T * 1.6) * 0.035;
  const k = (T / 6.1) % 1, flick = k < 0.12 ? Math.sin((k / 0.12) * Math.PI) : 0;
  out.ear = out.near ? 0.5 + flick * 0.3 : flick * 0.3; // an ear swivels toward the cat, or twitches now and then
  out.tail = out.near ? Math.sin(T * 2.2) * 0.12 : 0; // the tail tip twitches in her sleep when someone is near
  return out;
}

// ---- the mist wisps: a few slow points drifting across the boards, pushed by each gust ----
/** One wisp's place at T. */
export function wispPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number }} */ out) {
  const f = (T / (60 + hash01(i, 1, 93) * 40) + hash01(i, 2, 94)) % 1;
  out.x = -LIVE.mist + hash01(i, 3, 95) * LIVE.mist * 2 * 1.2 + (f - 0.5) * 14 + windPush(T) * 1.6;
  out.z = -LIVE.mist + hash01(i, 4, 96) * LIVE.mist * 2 + Math.sin(T * 0.1 + i) * 1.5;
  out.y = 0.5 + hash01(i, 5, 97) * 1.8 + Math.sin(T * 0.2 + i * 2) * 0.15;
  return out;
}

// ---- the sound spots (only the game's own sounds): the heron's rare dry croak, never when she is close; the frogs' quiet peep near the pond ----
/** The index of the croak due at T (it changes once per ~55 s); a caller plays it once per new index. */
export const croakIndex = (/** @type {number} */ T) => (T < LIVE.croakFirst ? -1 : Math.floor((T - LIVE.croakFirst) / LIVE.croakEvery));
/** The index of the frogs' peep due at T. */
export const peepIndex = (/** @type {number} */ T) => Math.floor(T / LIVE.peepEvery);
/** Whether the croak may sound with the cat here: not close (6 m) and not far out of earshot (30 m). */
export const croakOk = (/** @type {{ x: number, z: number } | undefined} */ cat) => { const d = dist(L.HERON, cat); return d > LIVE.croakQuiet && d < 30; };
/** Whether the frogs sing with the cat here: within 14 m of the first frog. */
export const peepOk = (/** @type {{ x: number, z: number } | undefined} */ cat) => dist(L.FROGS[0], cat) < LIVE.peepNear;
