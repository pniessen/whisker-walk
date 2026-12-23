// The Highland Loch's life, where everything IS (slice 2). Pure functions of one clock: no THREE, no random number, no wall clock.
// Spec: docs/superpowers/specs/2026-12-10-scottish-highlands-design.md, sections 5 (mist), 6 (cast) and 7 (binding care rules).
import { LAMB_ROUTE, EWE_SPOT, SOUND_SPOTS, MIST } from './scottishhighlandslifeplan.js';
import { HERON_SPOT, BOTHY } from './scottishhighlandsplan.js';

const freeze = Object.freeze;

/** The one still moment reduced motion holds. */
export const STILL_T = 3;
/** How near the cat is noticed (m), and how near she may press E. */
export const NOTICE = freeze({ lamb: 4, ewe: 5, heron: 7, deer: 8, porch: 3.5 });
export const REACH = freeze({ lamb: 2.6, ewe: 3, heron: 7, deer: 7.5, porch: 2.2 });
/** Come nearer than this and the heron goes off for a little while (never a chase). */
export const HERON_SHY_M = 3.5;
/** Where it waits, standing in the shallows of the loch, and how long it takes to get there. */
export const HERON_AWAY = freeze({ x: -12, z: -10 });
export const HERON_FLIGHT_S = 2.4;
export const HERON_AWAY_S = 5;
/** The lantern's clear circle (R1): no mist inside the first figure, all of it past the second. */
export const LANTERN_CLEAR = freeze({ inM: 6, outM: 10 });

/** The quiet sounds, all existing: `call` is an audio method, `arg` its one argument (a volume when null), heard within `hear` m. */
export const SOUND_OF = freeze(/** @type {Record<string, { call: string, arg: string | null, period: number, hear: number }>} */ ({
  'burn-water': freeze({ call: 'waterSplash', arg: 'wade', period: 3.7, hear: 8 }),
  'loch-water': freeze({ call: 'waterSplash', arg: 'paddle', period: 5.3, hear: 9 }),
  'ewe-call': freeze({ call: 'bleat', arg: null, period: 19, hear: 34 }),
  'peat-fire': freeze({ call: 'tick', arg: null, period: 0.9, hear: 4 }),
}));

/** Every sound spot: the plan's three, and the peat fire at the bothy's door. */
export const SPOTS = freeze([...SOUND_SPOTS, freeze({ id: 'peat-fire', x: BOTHY.porch.x, z: BOTHY.porch.z })]);

const clamp01 = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));
export const ease = (/** @type {number} */ v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };

/** The mist's density at walk clock `t`: 0.15..0.85, mostly clear at first, then a slow cycle. One fixed thin mist under reduced motion. */
export function mistAt(/** @type {number} */ t, /** @type {{ reducedMotion?: boolean }} */ { reducedMotion = false } = {}) {
  if (reducedMotion) return MIST.reducedD;
  if (!(t > MIST.firstClearS)) return MIST.floorD;
  const p = (t - MIST.firstClearS) % MIST.cycleS, span = MIST.ceilD - MIST.floorD;
  if (p < MIST.riseS) return MIST.floorD + span * ease(p / MIST.riseS);
  if (p < MIST.riseS + MIST.holdS) return MIST.ceilD;
  if (p < MIST.riseS + MIST.holdS + MIST.liftS) return MIST.ceilD - span * ease((p - MIST.riseS - MIST.holdS) / MIST.liftS);
  return MIST.floorD;
}

/** The light far fog for a density, from the world's own fog figures: nearer as the mist thickens, the far distance never under the floor. */
export function fogFor(/** @type {number} */ density, /** @type {{ near: number, far: number }} */ base, /** @type {{ near: number, far: number }} */ out) {
  const k = clamp01(density);
  out.near = base.near * (1 - 0.45 * k);
  out.far = Math.max(MIST.fogFarMinM, base.far - k * (base.far - Math.min(base.far, 62)));
  return out;
}

/** How much of a mist card shows at (x, z) with a lit lantern at `lantern` (null: none lit). */
export function lanternFade(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null} */ lantern) {
  if (!lantern) return 1;
  return ease((Math.hypot(x - lantern.x, z - lantern.z) - LANTERN_CLEAR.inM) / (LANTERN_CLEAR.outM - LANTERN_CLEAR.inM));
}

const LEGS = LAMB_ROUTE.slice(1).map((b, i) => Math.hypot(b.x - LAMB_ROUTE[i].x, b.z - LAMB_ROUTE[i].z));
const LENGTH = LEGS.reduce((a, b) => a + b, 0);
const WALK_S = LENGTH / 0.7, REST_S = 7;

/** The lamb: rests at its spot, ambles to the far end of the shore route, nibbles, and ambles back. */
export function lambAt(/** @type {number} */ t, /** @type {{ x: number, z: number, yaw: number, walking: boolean }} */ out) {
  const p = t % (2 * (WALK_S + REST_S));
  const back = p >= WALK_S + REST_S, q = back ? p - (WALK_S + REST_S) : p;
  out.walking = q >= REST_S;
  let s = out.walking ? (q - REST_S) / WALK_S * LENGTH : 0;
  if (back) s = LENGTH - s;
  let i = 0;
  while (i < LEGS.length - 1 && s > LEGS[i]) { s -= LEGS[i]; i++; }
  const a = LAMB_ROUTE[i], b = LAMB_ROUTE[i + 1], k = clamp01(s / LEGS[i]);
  out.x = a.x + (b.x - a.x) * k;
  out.z = a.z + (b.z - a.z) * k;
  out.yaw = Math.atan2(b.x - a.x, b.z - a.z) + (back ? Math.PI : 0);
  return out;
}

/** The ewe grazes where it is, lifting its head now and then: 0 head down, 1 head up. */
export function eweLiftAt(/** @type {number} */ t) {
  const p = t % 13;
  return ease((p - 8) / 1.2) * (1 - ease((p - 11.5) / 1.2));
}

/** The ewe's spot and the way it faces (toward the loch). */
export const EWE = freeze({ x: EWE_SPOT.x, z: EWE_SPOT.z, yaw: -2.2 });

/** The heron `f` of the way (0 at its spot, 1 in the shallows): up clear of the reeds, then a long glide down. */
export function heronAt(/** @type {number} */ f, /** @type {{ x: number, y: number, z: number }} */ out) {
  const k = ease(f);
  out.x = HERON_SPOT.x + (HERON_AWAY.x - HERON_SPOT.x) * k;
  out.z = HERON_SPOT.z + (HERON_AWAY.z - HERON_SPOT.z) * k;
  out.y = HERON_LIFT_M * Math.sin(Math.PI * clamp01(f));
  return out;
}

/** Deer number `i`'s head: 0 grazing, 1 lifted. Slow, and each in its own time. */
/** How far the heron's legs are tucked back (0 standing, 1 trailing behind in flight): up within the first steps off the ground. */
export const heronTuckAt = (/** @type {number} */ f) => ease(Math.sin(Math.PI * clamp01(f)) / 0.35);
/** How high the heron's flight goes, metres. */
export const HERON_LIFT_M = 2.6;

export function deerLiftAt(/** @type {number} */ i, /** @type {number} */ t) {
  const p = (t + i * 5.3) % 17;
  return ease((p - 7) / 3) * (1 - ease((p - 13) / 3));
}
