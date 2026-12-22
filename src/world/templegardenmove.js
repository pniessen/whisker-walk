// =============================================================================
// STILLWATER GARDEN (slice 2: life). THE MOVES: where Moss the turtle, the heron, the koi and the dragonfly are at any moment, as pure functions of ONE clock T (and the cat's spot). No THREE,
// no clock, no Math.random (the koi's loops are one seeded stream). templegardenlife.js draws from these; test/templegarden.contract.test.js reads them. Everything here is gentle: nothing
// chases, hunts, startles or can be caught, and the heron only steps aside. Every number is templegardenlifeplan.js's or the slice 1 plan's. North is -z; a creature faces +z at yaw 0.
// =============================================================================

import { mulberry32 } from '../rng.js';
import { POND, POND_ISLANDS, HERON_ROCK } from './templegardenplan.js';
import { MOSS_ROUTE, HERON_SPOTS, LIFE_COUNTS } from './templegardenlifeplan.js';

/** The clock the life holds at under reduced motion (a seeded still frame: Moss mid-route, the heron on its rock, the school spread). */
export const STILL_T = 13.7;
/** How near the cat has to be before a creature looks round at her, and the heron steps aside (m). */
export const NEAR = Object.freeze({ moss: 6, heron: 8, heronAside: 3.4, koiBank: 3, sit: 1 });
/** Moss's pace (m/s) and rest at each corner of her route (s); the heron's rock top (m). */
export const MOSS_PACE = Object.freeze({ speed: 0.16, rest: 4 });
export const HERON_STAND_Y = 0.3;

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
const yawTo = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z);
const wrap = (/** @type {number} */ d) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

/** @typedef {{ x: number, z: number, yaw: number, head: number, walking: boolean, y: number }} Pose */
/** @returns {Pose} */
export const newPose = () => ({ x: 0, z: 0, yaw: 0, head: 0, walking: false, y: 0 });

/** The head's turn toward the cat, relative to the body (radians, never past about 50 degrees), 0 when she is not within `near`. */
function lookAt(/** @type {Pose} */ out, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {number} */ near) {
  if (!cat) { out.head = 0; return; }
  const d = Math.hypot(cat.x - out.x, cat.z - out.z), k = 1 - ease(near - 1.5, near, d);
  out.head = Math.max(-0.9, Math.min(0.9, wrap(yawTo(out, cat) - out.yaw))) * k;
}

const LEGS = MOSS_ROUTE.map((a, i) => { const b = MOSS_ROUTE[(i + 1) % MOSS_ROUTE.length], len = Math.hypot(b.x - a.x, b.z - a.z); return { a, b, len, go: len / MOSS_PACE.speed }; });
/** How long one round of Moss's route takes (s). */
export const MOSS_PERIOD = LEGS.reduce((s, l) => s + l.go + MOSS_PACE.rest, 0);

/** Moss at T: a slow round of the moss mounds, a rest at each corner (facing the next one). She looks round at the cat within 6 m but her place never depends on the cat. */
export function mossPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {Pose} */ out) {
  let t = ((T % MOSS_PERIOD) + MOSS_PERIOD) % MOSS_PERIOD;
  for (const l of LEGS) {
    if (t < l.go) { const k = t / l.go; out.x = lerp(l.a.x, l.b.x, k); out.z = lerp(l.a.z, l.b.z, k); out.yaw = yawTo(l.a, l.b); out.walking = true; break; }
    t -= l.go;
    if (t < MOSS_PACE.rest) { out.x = l.b.x; out.z = l.b.z; out.yaw = yawTo(l.b, LEGS[(LEGS.indexOf(l) + 1) % LEGS.length].b); out.walking = false; break; }
    t -= MOSS_PACE.rest;
  }
  out.y = 0;
  lookAt(out, cat, NEAR.moss);
  return out;
}

// the heron's day: stands on its rock, wades to the first spot, stands, the second, stands, and back (seconds per step)
const H_STEPS = Object.freeze([
  { from: 0, to: 0, s: 14 }, { from: 0, to: 1, s: 3 }, { from: 1, to: 1, s: 6 }, { from: 1, to: 2, s: 3 }, { from: 2, to: 2, s: 5 }, { from: 2, to: 0, s: 6 },
]);
const H_PTS = Object.freeze([{ x: HERON_ROCK.x, z: HERON_ROCK.z }, HERON_SPOTS[0], HERON_SPOTS[1]]);
/** One round of the heron's day (s). */
export const HERON_PERIOD = H_STEPS.reduce((s, h) => s + h.s, 0);

/** The heron at T: on its rock, a few steps into the shallows and back. Within 3.4 m of the cat it steps (never flies, never flees far) to the far wading spot, and comes back when she moves off; it turns its head toward her within 8 m. */
export function heronPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {Pose} */ out) {
  let t = ((T % HERON_PERIOD) + HERON_PERIOD) % HERON_PERIOD, a = H_PTS[0], b = H_PTS[0], k = 0;
  for (const h of H_STEPS) { if (t < h.s) { a = H_PTS[h.from]; b = H_PTS[h.to]; k = h.from === h.to ? 0 : t / h.s; break; } t -= h.s; }
  k = k * k * (3 - 2 * k);
  let x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k);
  const walking = a !== b && k > 0 && k < 1;
  const d = cat ? Math.hypot(cat.x - x, cat.z - z) : Infinity, aside = 1 - ease(NEAR.heronAside - 0.9, NEAR.heronAside, d);
  x = lerp(x, H_PTS[2].x, aside); z = lerp(z, H_PTS[2].z, aside);
  const away = Math.hypot(x - H_PTS[0].x, z - H_PTS[0].z);
  out.x = x; out.z = z; out.walking = walking || (aside > 0.02 && aside < 0.98);
  out.y = HERON_STAND_Y * (1 - ease(0.1, 0.9, away)); // up on the rock, or wading with its legs in the shallows
  out.yaw = walking ? yawTo(a, b) : yawTo(H_PTS[0], { x: H_PTS[0].x + 1, z: H_PTS[0].z + 2.2 }); // looks out over the pond when still
  lookAt(out, cat, NEAR.heron);
  if (!cat || Math.hypot(cat.x - x, cat.z - z) > NEAR.heron) out.head = Math.sin(T * 0.35) * Math.sin(T * 0.11 + 1) * 0.7; // idle: a slow turn of the head
  return out;
}

// ---- the koi: seeded slow loops; a low, still cat near the bank draws a loose ring of them --------------------------------------------------
const KOI_RND = mulberry32(0x4b01);
/** Every fish's own numbers: colour (0 orange, 1 white, 2 gold), the loop's centre and half-axes, its speed (rad/s) and phase, and its place in the gathering ring. */
export const KOI_PLAN = Object.freeze(Array.from({ length: LIFE_COUNTS.koi }, (_, i) => Object.freeze({
  colour: i % 3,
  cx: Math.round(lerp(POND.minX + 4.5, POND.maxX - 4.5, KOI_RND()) * 100) / 100, cz: Math.round(lerp(POND.minZ + 3, POND.maxZ - 3, KOI_RND()) * 100) / 100,
  rx: 2 + KOI_RND() * 2.2, rz: 1.2 + KOI_RND() * 1.4,
  w: (0.12 + KOI_RND() * 0.1) * (KOI_RND() < 0.5 ? -1 : 1), ph: KOI_RND() * Math.PI * 2,
  ring: (i / LIFE_COUNTS.koi) * Math.PI * 2, ringR: 0.5 + (i % 3) * 0.35,
})));

/** Pushes (x, z) to the nearest spot that is inside the pond rect (0.6 m from its edge) and outside each corner island (plus 0.6 m). Writes into `out`. */
export function keepInPond(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ out) {
  x = Math.max(POND.minX + 0.6, Math.min(POND.maxX - 0.6, x)); z = Math.max(POND.minZ + 0.6, Math.min(POND.maxZ - 0.6, z));
  for (const o of POND_ISLANDS) { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), r = o.r + 0.6; if (d < r) { const s = d < 1e-6 ? 1 : r / d; x = o.x + (d < 1e-6 ? 1 : dx) * s; z = o.z + (d < 1e-6 ? 0 : dz) * s; } }
  out.x = x; out.z = z;
  return out;
}

/** Where the school gathers, or null: when the cat is low (creeping) or has been still, and within 3 m of the water, the point on the water nearest her. A standing, walking cat releases them. */
export function koiTarget(/** @type {{ x: number, z: number } | undefined} */ cat, /** @type {boolean} */ low, /** @type {{ x: number, z: number }} */ out) {
  if (!cat || !low) return null;
  const dx = Math.max(POND.minX - cat.x, 0, cat.x - POND.maxX), dz = Math.max(POND.minZ - cat.z, 0, cat.z - POND.maxZ);
  if (Math.hypot(dx, dz) > NEAR.koiBank) return null;
  return keepInPond(cat.x, cat.z, out);
}

/** Fish i at T, `g` (0 swimming its own loop .. 1 in the ring) toward `target`. Writes x, z and the heading into `out`. */
export function koiPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {number} */ g, /** @type {{ x: number, z: number } | null} */ target, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  const f = KOI_PLAN[i], th = f.ph + f.w * T;
  let x = f.cx + Math.cos(th) * f.rx, z = f.cz + Math.sin(th) * f.rz;
  const dx = -Math.sin(th) * f.rx * f.w, dz = Math.cos(th) * f.rz * f.w;
  out.yaw = Math.atan2(dx, dz);
  if (target && g > 0) {
    const ra = f.ring + T * 0.1;
    x = lerp(x, target.x + Math.cos(ra) * f.ringR, g); z = lerp(z, target.z + Math.sin(ra) * f.ringR, g);
    out.yaw = lerp(out.yaw, wrap(ra + Math.PI / 2 * Math.sign(f.w)), g) ;
  }
  const p = { x: 0, z: 0 };
  keepInPond(x, z, p);
  out.x = p.x; out.z = p.z;
  return out;
}

/** The dragonfly at T: a wide slow loop over the middle of the pond with a hover now and then (a bob), never near the cat. */
export function dragonflyPose(/** @type {number} */ T, /** @type {{ x: number, y: number, z: number }} */ out) {
  out.x = 2 + 7 * Math.sin(T * 0.21); out.z = 1 + 3.4 * Math.sin(T * 0.37 + 1);
  out.y = 0.5 + 0.12 * Math.sin(T * 2.3) + 0.15 * Math.sin(T * 0.5);
  return out;
}
