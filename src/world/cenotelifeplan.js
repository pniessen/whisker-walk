// =============================================================================
// CENOTE PUEBLO (slice 2: life). THE LIFE'S PLAN: where the dog, the iguanas, the motmot, the swallows and the fish are at any moment, as pure functions of one clock T (and the cat's spot), and where the
// ambient sound spots are. Plain data and numbers: no THREE, no clock, no Math.random. cenotelife.js draws from these; test/cenote.contract.test.js reads them. North is -z; a creature faces +z at yaw 0.
// The spec's care rules bind (docs/superpowers/specs/2026-12-10-cenote-pueblo-design.md section 10): NO PEOPLE (C1: the village is quiet at noon), real animals only, doing real things (C7: the CAST below
// is the whole list), no sacred sound (C10: plain existing sounds, wind and water are the area's own). Nothing here chases, startles, hurts or blocks the cat: every animal is calm, never solid.
// =============================================================================

import * as P from './cenoteplan.js';

/** The clock the life holds at under reduced motion (a seeded still frame: the iguanas settled, the swallows spread round the pool, the fish half round their circle). */
export const STILL_T = 23.7;
/** The whole cast (care rule C7): real animals only. A test reads this list and the drawing's names against it. */
export const CAST = Object.freeze(['dog', 'iguana', 'motmot', 'swallow', 'fish']);

const freeze = Object.freeze;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const fract = (/** @type {number} */ v) => v - Math.floor(v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const yawTo = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z);
/** How strongly a creature at (x, z) has noticed the cat: 0 beyond `near` + 1.5 m, 1 inside `near` - 1.5 m, a smooth ramp between. */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {number} */ near) => (cat ? 1 - ease(near - 1.5, near + 1.5, Math.hypot(cat.x - x, cat.z - z)) : 0);
/** How close the cat must come before each kind looks up (metres). Gentle: they look, they never run. */
export const NOTICE = freeze({ dog: 6, iguana: 4, motmot: 6, fish: 4.5 });

// ---- the dog: asleep on the step of the blue door, in the sun (a dog asleep in a doorway is fine; care rule C6) -------------------------------------------------
const W = P.DOORWAY_WALL;
export const DOG = freeze({ x: W.x + 1.2, z: P.DOORWAY.z + 0.1, yaw: Math.PI / 2 + 0.25, step: 0.15, lie: 0.32 }); // on the step (x -22.4): her head toward the lane
/** The dog at T with the cat at `cat`: she breathes slowly; the cat within 6 m lifts her head, and her tail thumps (a little, three times in a breath) until the cat goes; she never gets up. */
export function dogPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, y: number, z: number, yaw: number, breath: number, head: number, tail: number }} */ out) {
  const w = notice(DOG.x, DOG.z, cat, NOTICE.dog);
  out.x = DOG.x; out.z = DOG.z; out.y = P.hillY(DOG.z) + DOG.step;
  out.breath = Math.sin(T * 1.3) * 0.5 + 0.5;
  out.head = w; // 0 asleep, head down; 1 head up
  out.yaw = cat && w > 0 ? turn(DOG.yaw, yawTo(DOG, cat), 0.5 * w) : DOG.yaw;
  out.tail = w > 0.3 ? Math.sin(T * 7) * 0.45 * w : 0;
  return out;
}

// ---- the iguanas: five spiny-tailed iguanas sunning on the garden wall's coping (care rule C7); now and then one shuffles a short way along it ------------------------
const I = P.IGUANA_WALL;
export const IGUANAS = freeze([ // x along the wall's top, a shuffle range (m), a shuffle period (s) and its phase
  freeze({ x: I.x - 3.6, range: 0.6, period: 47, phase: 0.1 }),
  freeze({ x: I.x - 1.8, range: 0.5, period: 61, phase: 0.55 }),
  freeze({ x: I.x + 0.2, range: 0.7, period: 53, phase: 0.8 }),
  freeze({ x: I.x + 2.0, range: 0.5, period: 71, phase: 0.3 }),
  freeze({ x: I.x + 3.7, range: 0.6, period: 43, phase: 0.95 }),
]);
export const IGUANA_TOP = freeze({ z: I.z, y: P.hillY(I.z) + I.h + 0.12 }); // the coping's top (cenotestageb.js draws it 0.12 m thick)
/** Iguana i at T: basking, head up, turned to the cat within 4 m (a look, not a flight). `lift` is the head's rise, `shuffle` is 1 while it walks. Writes into `out`. */
export function iguanaPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, y: number, z: number, yaw: number, lift: number, shuffle: number }} */ out) {
  const g = IGUANAS[i], f = fract(T / g.period + g.phase);
  const m = f < 0.08 ? ease(0, 0.08, f) : f < 0.5 ? 1 : f < 0.58 ? 1 - ease(0.5, 0.58, f) : 0; // out along the wall, a long rest, back, a long rest
  const dir = f < 0.08 || (f >= 0.5 && f < 0.58) ? (f < 0.5 ? 1 : -1) : 0;
  out.x = g.x + g.range * m; out.z = IGUANA_TOP.z; out.y = IGUANA_TOP.y;
  out.shuffle = dir === 0 ? 0 : 1;
  const w = notice(out.x, out.z, cat, NOTICE.iguana);
  const own = dir === 0 ? (i % 2 ? Math.PI / 2 : -Math.PI / 2) : dir * (Math.PI / 2);
  out.yaw = cat && w > 0 ? turn(own, yawTo(out, cat), 0.45 * w) : own;
  out.lift = 0.35 + 0.65 * w; // the head is a little up while it basks, higher when the cat is near
  return out;
}

// ---- the motmot: it sits on the plaza trees' sunny edges and swings its tail like a pendulum; every so often it flits across to the other tree ----------------------
export const MOTMOT = freeze({
  period: 32, // s: tree A, a flit, tree B, a flit back
  perches: freeze(P.PLAZA_TREES.map((t, i) => freeze({ x: t.x + (i ? -2.6 : 2.6), z: t.z + 0.5, y: P.hillY(t.z) + 3.6 }))),
  flit: 1.5, hop: 1.2, // s of the flight; m the flight arcs up
});
/** The motmot at T: still on a perch with a slow tail swing (quick when the cat is within 6 m, and it turns to look), then a short arc to the other perch. */
export function motmotPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, y: number, z: number, yaw: number, tail: number, flying: boolean }} */ out) {
  const [A, B] = MOTMOT.perches, f = fract(T / MOTMOT.period) * MOTMOT.period, h = MOTMOT.period / 2;
  const leg = f < h ? 0 : 1, u = f - leg * h, from = leg ? B : A, to = leg ? A : B;
  const k = clamp01((u - (h - MOTMOT.flit)) / MOTMOT.flit), at = ease(0, 1, k);
  out.flying = k > 0 && k < 1;
  out.x = from.x + (to.x - from.x) * at; out.z = from.z + (to.z - from.z) * at;
  out.y = from.y + (to.y - from.y) * at + Math.sin(k * Math.PI) * MOTMOT.hop;
  const w = out.flying ? 0 : notice(out.x, out.z, cat, NOTICE.motmot);
  const own = yawTo(from, to) + (out.flying ? 0 : Math.PI * 0.5);
  out.yaw = cat && w > 0 ? turn(own, yawTo(out, cat), 0.7 * w) : own;
  out.tail = out.flying ? 0 : Math.sin(T * (1.6 + 2.2 * w)) * (0.35 + 0.25 * w);
  return out;
}

// ---- the swallows: six, circling over the cenote and the lane's foot (the sky life: one instanced draw) ----------------------------------------------------------------
export const SWALLOWS = freeze([
  freeze({ cx: 0, cz: 37, rx: 10.5, rz: 8, h: 4.2, w: 0.62, ph: 0.0 }),
  freeze({ cx: 0, cz: 37, rx: 9, rz: 7, h: 5.4, w: -0.7, ph: 2.1 }),
  freeze({ cx: 0, cz: 37, rx: 11, rz: 9, h: 6.4, w: 0.55, ph: 4.0 }),
  freeze({ cx: 0, cz: 37, rx: 8, rz: 6.5, h: 3.4, w: 0.8, ph: 5.2 }),
  freeze({ cx: 0, cz: 22, rx: 6, rz: 9, h: 4.6, w: 0.5, ph: 1.0 }),
  freeze({ cx: 0, cz: 21, rx: 7, rz: 8, h: 5.8, w: -0.58, ph: 3.3 }),
]);
/** Swallow i at T: a smooth loop that dips and climbs, banking into each turn. Always inside the walkable box, always above the ground. */
export function swallowPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number, bank: number }} */ out) {
  const s = SWALLOWS[i], a = s.ph + s.w * T;
  out.x = s.cx + Math.cos(a) * s.rx; out.z = s.cz + Math.sin(a) * s.rz;
  out.y = P.hillY(out.z) + s.h + Math.sin(a * 2.3 + s.ph) * 0.9;
  out.yaw = Math.atan2(-Math.sin(a) * s.rx * Math.sign(s.w), Math.cos(a) * s.rz * Math.sign(s.w));
  out.bank = -Math.sign(s.w) * 0.5;
  return out;
}

// ---- the fish: eight small fish in the cenote's water, slowly round, their backs just at the surface (the water is not see-through); they ease away from the cat near them ----------------------------------------------------
const POOL = P.POOL; // the water's footprint: centre (0, 40), r 8, band r 5..8, deep centre r 0..5
export const FISH = freeze(Array.from({ length: 8 }, (_, i) => freeze({ r: 2 + (i % 4) * 1.35, wob: 0.4 + (i % 3) * 0.15, w: (i % 2 ? -1 : 1) * (0.1 + (i % 3) * 0.03), ph: i * 0.83, ph2: i * 1.7, depth: -0.06 + (i % 3) * 0.03 })));
export const FISH_LIMIT = 6.9; // no fish nearer the shore than this: r 8 less a metre and more
/** Fish i at T with the cat at `cat`: a slow circle, the radius drifting; the cat within 4.5 m moves it up to 1.4 m aside (never past FISH_LIMIT). */
export function fishPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, y: number, z: number, yaw: number }} */ out) {
  const f = FISH[i], a = f.ph + f.w * T, r = f.r + f.wob * Math.sin(T * 0.3 + f.ph2);
  let x = POOL.x + Math.cos(a) * r, z = POOL.z + Math.sin(a) * r;
  out.yaw = Math.atan2(-Math.sin(a) * Math.sign(f.w), Math.cos(a) * Math.sign(f.w));
  const w = notice(x, z, cat, NOTICE.fish);
  if (cat && w > 0) { // slide away from the cat, then pull back inside the water's safe ring
    const d = Math.hypot(x - cat.x, z - cat.z) || 1;
    x += ((x - cat.x) / d) * 1.4 * w; z += ((z - cat.z) / d) * 1.4 * w;
    const rr = Math.hypot(x - POOL.x, z - POOL.z);
    if (rr > FISH_LIMIT) { x = POOL.x + ((x - POOL.x) / rr) * FISH_LIMIT; z = POOL.z + ((z - POOL.z) / rr) * FISH_LIMIT; }
  }
  out.x = x; out.z = z; out.y = -f.depth;
  return out;
}

// ---- the ambient sound spots: existing sounds only (audio.peep, audio.tick); the wind and water are the area's own ambience ---------------------------------------------
/** While the cat stands within `near` of a spot, its small sound plays every `PERIOD` seconds. `call` is a method of the walk's audio (src/audiosounds.js). */
export const SOUND_SPOTS = freeze([
  freeze({ x: -12, z: 30, kind: 'swallows', call: 'peep', volume: 0.4 }), // the west terrace's foot: the swallows' twitter over the water
  freeze({ x: -5, z: -35, kind: 'motmot', call: 'peep', volume: 0.35 }), // the plaza under the trees, past the well
  freeze({ x: I.x, z: I.z + 2, kind: 'iguanas', call: 'tick', volume: 0.6 }), // the iguana wall's foot: the tick of small claws on the coping
]);
export const SOUND_NEAR = 10;
export const SOUND_PERIOD = 11;
