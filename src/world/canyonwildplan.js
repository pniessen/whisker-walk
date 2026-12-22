// =============================================================================
// ROCK CANYON: THE WILD ANIMALS' PLAN (pure: no THREE, no clock, no random number but a seeded stream). Two small animals that really live in a dry sandstone gorge: a small colony of rock hyraxes
// (the stout, tailless, rabbit-sized cousins of elephants that sit in the sun beside boulders in rocky wadis) and a few agama lizards basking on the warm ground (the males have the bright head).
// Each stands clear of the walk, the channel, the spring, every collider, the other animals and the story's spots, on the canyon floor, and near enough to the walk for a child to see it.
// =============================================================================

import { mulberry32 } from '../rng.js';
import * as P from './canyonplan.js';
import { FOX_KIT, CAMEL_CALF, FAR_CAMELS, JOB_FOLLOW_WATER, JOB_ECHO, JOB_CARRY_JAR, JOB_LIGHT_LAMP } from './rockcanyonlifeplan.js';

/** The counts and the sizes: a colony of three hyraxes (one a youngster), three agamas. */
export const WILD = Object.freeze({ hyrax: 3, agama: 3, hyraxLow: 1, agamaLow: 1, hyraxScale: 1.5, agamaScale: 1.8, seed: 0x5a11d, near: 6.5, sit: 2.6 });

const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** @typedef {{ x: number, z: number, yaw: number, s: number, phase: number }} Spot */

/** The spots other things already hold (the animals' own, the jobs', the story's): the wild animals keep this far from each. */
function held() {
  /** @type {{ x: number, z: number }[]} */
  const out = [FOX_KIT.spot, CAMEL_CALF.spot, CAMEL_CALF.trough, ...FAR_CAMELS.map((c) => c.spot), JOB_FOLLOW_WATER.start, JOB_FOLLOW_WATER.mid, JOB_FOLLOW_WATER.end, JOB_ECHO.start, JOB_ECHO.end, JOB_CARRY_JAR.start, JOB_CARRY_JAR.end, JOB_LIGHT_LAMP.start, JOB_LIGHT_LAMP.end, ...P.CANYON_POIS];
  return out;
}

/** True where a body of radius r may stand: walkable floor, off the walk by 1.3 m or more, clear of colliders, the channel and the spring, clear of what is held, and not in the taken list. */
export function wildRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {{ x: number, z: number }[]} */ taken, /** @type {number} */ gap = 1.3) {
  if (!P.onFloor(x, z) || P.pathGap(x, z) < gap) return false;
  for (const c of P.canyonColliders()) if (Math.hypot(x - c.x, z - c.z) < c.r + r + 0.25) return false;
  for (const [cx, cz] of P.CHANNEL.pts) if (Math.hypot(x - cx, z - cz) < 1 + r) return false;
  if (Math.hypot(x - P.SPRING.x, z - P.SPRING.z) < P.SPRING.r + 2) return false;
  for (const h of held()) if (Math.hypot(x - h.x, z - h.z) < 3 + r) return false;
  for (const t of taken) if (Math.hypot(x - t.x, z - t.z) < 1.0 + r) return false;
  return true;
}

/** The hyrax colony: one anchor beside a boulder in the middle of the canyon (where the first bends show it) and two more within a metre and a half, all facing roughly out of the rock into the sun. */
export function hyraxSpots() {
  const rnd = mulberry32(WILD.seed);
  const rocks = P.canyonRocks().filter((r) => r.x > -34 && r.x < 2);
  /** @type {Spot[]} */
  const out = [];
  for (let tries = 0; tries < 300 && out.length < WILD.hyrax; tries++) {
    const base = out[0] ?? rocks[Math.floor(rnd() * rocks.length)];
    const a = rnd() * Math.PI * 2, d = out.length === 0 ? 0.45 * (base.s ?? 0.6) + 0.55 + rnd() * 0.5 : 0.7 + rnd() * 0.8;
    const x = base.x + Math.cos(a) * d, z = base.z + Math.sin(a) * d;
    if (!wildRoom(x, z, 0.45, out, out.length === 0 ? 1.6 : 1.3)) continue;
    out.push({ x: round2(x), z: round2(z), yaw: round2(Math.atan2(P.CANYON_POIS[2].x - x, P.CANYON_POIS[2].z - z) + (rnd() - 0.5) * 1.6), s: round2(out.length === 2 ? 0.7 : 0.95 + rnd() * 0.1), phase: round2(rnd() * 20) });
  }
  return out;
}

/** The agamas: spread along the floor, each on open warm ground a few metres from the walk, a few metres from each other and from the colony. */
export function agamaSpots() {
  const rnd = mulberry32(WILD.seed ^ 0x9e3779);
  const hy = hyraxSpots();
  /** @type {Spot[]} */
  const out = [];
  for (let tries = 0; tries < 800 && out.length < WILD.agama; tries++) {
    const x = -50 + rnd() * 70, z = -7 + rnd() * 15;
    if (!wildRoom(x, z, 0.25, [...hy, ...out], 1.5) || P.pathGap(x, z) > 4.5) continue;
    if ([...hy, ...out].some((t) => Math.hypot(x - t.x, z - t.z) < 4)) continue;
    if (out.length > 0 && Math.abs(x - out[out.length - 1].x) < 14) continue; // one every stretch of the canyon, so one is always near
    out.push({ x: round2(x), z: round2(z), yaw: round2(rnd() * Math.PI * 2), s: round2(0.9 + rnd() * 0.2), phase: round2(rnd() * 20) });
  }
  return out;
}

/** How many of each the tier gets: all on a full tier, a third (one each) on LOW, none on LITE/bare. */
export function wildCounts(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return { hyrax: WILD.hyrax, agama: WILD.agama };
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return { hyrax: 0, agama: 0 };
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? { hyrax: WILD.hyraxLow, agama: WILD.agamaLow } : { hyrax: WILD.hyrax, agama: WILD.agama };
}

const wrapPi = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));
/** A small deterministic hash of a number to [0, 1). */
const hash = (/** @type {number} */ n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/**
 * One hyrax at clock T (a pure function of T and her spot): it breathes, sniffs the air with its head swinging a little, now and then chews, and when she is within `near` it turns its head to her and
 * sits taller (never a flight: it stays where it is). Returns the head's turn relative to the body, its lift, the body's breath and the chew.
 */
export function hyraxPose(/** @type {Spot} */ sp, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat) {
  const t = T + sp.phase, d = cat ? Math.hypot(cat.x - sp.x, cat.z - sp.z) : Infinity;
  const aware = d < WILD.near ? Math.min(1, (WILD.near - d) / 2.5) : 0;
  const toCat = cat ? Math.max(-1.1, Math.min(1.1, wrapPi(Math.atan2(cat.x - sp.x, cat.z - sp.z) - sp.yaw))) : 0;
  const sniff = Math.sin(t * 0.45) * 0.45 + Math.sin(t * 1.1) * 0.12;
  const chew = Math.max(0, Math.sin(t * 0.21)) > 0.85 ? Math.sin(t * 14) * 0.5 + 0.5 : 0;
  return { turn: sniff * (1 - aware) + toCat * aware, lift: 0.03 * Math.sin(t * 0.45 + 1) + 0.09 * aware, breath: 1 + 0.018 * Math.sin(t * 2.1), chew, aware };
}

/**
 * One agama at clock T: a still lizard that now and then does a few push-ups (front lifted on its straight arms, head nodding) and a slow sway of the tail; when she comes within `near` it does them faster
 * (a calm show, never a flight). Returns the body's pitch, the tail's swing, the head's nod and the up-lift.
 */
export function agamaPose(/** @type {Spot} */ sp, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat) {
  const t = T + sp.phase, d = cat ? Math.hypot(cat.x - sp.x, cat.z - sp.z) : Infinity;
  const aware = d < WILD.near ? Math.min(1, (WILD.near - d) / 2.5) : 0;
  const period = 9 - 5 * aware, u = (t / period) % 1;
  const burst = u < 0.3 ? Math.sin((u / 0.3) * Math.PI) : 0;
  const push = burst * (0.5 + 0.5 * Math.sin(u * 60)) * 0.32;
  const toCat = cat ? Math.max(-0.9, Math.min(0.9, wrapPi(Math.atan2(cat.x - sp.x, cat.z - sp.z) - sp.yaw))) : 0;
  return { pitch: -push, lift: push * 0.12, tail: Math.sin(t * 0.7) * 0.18 + hash(Math.floor(t / 4)) * 0.05, nod: push * 0.6, turn: toCat * aware * 0.7 };
}
