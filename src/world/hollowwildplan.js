// =============================================================================
// HARVEST HOLLOW, BEAUTY PASS: WILD ANIMALS (the plan). Three small animals that really live in an old autumn orchard and its pumpkin field: two wild rabbits grazing under the apple trees
// (they feed at dusk and dawn on the short grass between the rows), three wood mice on the pumpkin patch's soil (they gnaw seed and fallen fruit at the foot of the pumpkins) and three
// common toads in the damp shade of the leaf heaps (they hide there by day and eat slugs). Where each one is, and what it does at time T, as pure functions: no THREE, no clock, no Math.random.
// Every spot comes from the plan's own seeded streams, is clear of every path, collider and story spot, and inside its zone. Calm, never chasing and never fleeing: the rabbit sits up and looks,
// the mouse freezes and looks, the toad squats low. North is -z; an animal faces +z at yaw 0.
// =============================================================================

import { mulberry32 } from '../rng.js';
import * as P from './hollowplan.js';

/** How many of each species a tier draws: [high, low]; LITE (bare, rung 7 or more) draws none. */
export const WILD_COUNTS = Object.freeze({ rabbit: Object.freeze([2, 1]), mouse: Object.freeze([3, 1]), toad: Object.freeze([3, 1]) });
/** The clock a still frame (reduced motion) holds at. */
export const WILD_STILL_T = 17.2;
/** A species' name, its zone (centre, radius) and how close to a collider it may stand (rabbits hop a little, so they need room). */
export const WILD_ZONES = Object.freeze({
  rabbit: Object.freeze({ x: -14, z: 0, r: 12, room: 0.75 }),
  mouse: Object.freeze({ x: 17, z: 0, r: 11, room: 0.1 }),
  toad: Object.freeze({ x: 0, z: 0, r: 22, room: 0.4 }),
});
/** How near the cat has to be before each reacts (metres). */
export const WILD_NEAR = Object.freeze({ rabbit: 7, mouse: 4.5, toad: 3.5 });
/** Spots the story keeps (the cart, Burdock's stands, the tree the apples fall from, the shelf), kept clear by this much. */
const KEEP = Object.freeze([[-9, -1.9], [-7.8, -3.4], [-11.3, -1.5], [-10.7, -3.6], [-12.9, -1.3], [5.6, -18.9], [3.3, -20.3], [-3.4, -21.6], [-12, 3]].map(([x, z]) => Object.freeze({ x, z })));

const colliders = P.hollowColliders();
const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ room, /** @type {number} */ pathMin) => {
  if (P.pathGap(x, z) < pathMin) return false;
  if (Math.hypot(x - P.GREEN.x, z - P.GREEN.z) < P.GREEN.r - 1) return false;
  if (Math.hypot(x - P.HOLLOW_SPAWN.x, z - P.HOLLOW_SPAWN.z) < 4) return false;
  for (const k of KEEP) if (Math.hypot(x - k.x, z - k.z) < 1.6) return false;
  for (const c of colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + room) return false;
  return true;
};
/** A storybook size for each: a child sees them from the path (a real wood mouse is a hand's breadth, a toad a palm). */
const SIZE = Object.freeze({ rabbit: 1.35, mouse: 1.6, toad: 1.7 });
/** The way to the nearest path (a yaw): the mice and toads sit facing it, so a child on the path sees their faces. */
const towardPath = (/** @type {number} */ x, /** @type {number} */ z) => Math.atan2(P.pathGap(x - 0.05, z) - P.pathGap(x + 0.05, z), P.pathGap(x, z - 0.05) - P.pathGap(x, z + 0.05));
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** @typedef {{ kind: 'rabbit' | 'mouse' | 'toad', i: number, x: number, z: number, yaw: number, scale: number, phase: number, tone: number }} Wild */

/** Every animal of every species, at its spot (the first `WILD_COUNTS[kind][0]` of each): the same every walk. */
export function wildPlan() {
  /** @type {Wild[]} */ const out = [];
  const add = (/** @type {Wild['kind']} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {() => number} */ rnd) => {
    const i = out.filter((w) => w.kind === kind).length;
    out.push(Object.freeze({ kind, i, x: r2(x), z: r2(z), yaw: r2(kind === 'rabbit' ? rnd() * Math.PI * 2 - Math.PI : towardPath(x, z) + (rnd() - 0.5) * 1.1), scale: r2((0.92 + rnd() * 0.16) * SIZE[kind]), phase: r2(rnd() * 20), tone: r2(rnd()) }));
  };
  // rabbits: out on the short grass between the orchard rows, a few metres off the west path, where the cat passes and can see them
  { const rnd = mulberry32(0x7ab1), Z = WILD_ZONES.rabbit;
    for (const [bx, bz] of [[-6.4, 3.8], [-15.2, -4.4]]) {
      for (let k = 0; k < 40; k++) {
        const x = bx + (k ? (rnd() - 0.5) * 2.4 : 0), z = bz + (k ? (rnd() - 0.5) * 2.4 : 0);
        if (Math.hypot(x - Z.x, z - Z.z) <= Z.r && clear(x, z, Z.room, 1.8)) { add('rabbit', x, z, rnd); break; }
      }
    } }
  // mice: on the patch's soil, at the foot of a pumpkin beside the middle row (the nearest rows are seen from the path)
  { const rnd = mulberry32(0x30ce), Z = WILD_ZONES.mouse, pk = P.pumpkins().filter((p) => Math.abs(p.z) > 2.3 && Math.abs(p.z) < 5.2).sort((a, b) => a.x - b.x || a.z - b.z);
    const wants = [0.06, 0.3, 0.58];
    for (const w of wants) {
      const p = pk[Math.floor(w * pk.length)];
      for (let k = 0; k < 24; k++) {
        const a = (p.z < 0 ? Math.PI / 2 : -Math.PI / 2) + (rnd() - 0.5) * 1.8, d = p.r + 0.17 + k * 0.01, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
        if (Math.hypot(x - Z.x, z - Z.z) <= Z.r && clear(x, z, Z.room, 0.5) && P.pumpkins().every((q) => Math.hypot(x - q.x, z - q.z) > q.r + 0.1)) { add('mouse', x, z, rnd); break; }
      }
    } }
  // toads: a step from a leaf heap, on the shaded side
  { const rnd = mulberry32(0x70ad), Z = WILD_ZONES.toad, piles = [P.LEAF_PILES[0], P.LEAF_PILES[3], P.LEAF_PILES[6]];
    for (const p of piles) {
      for (let k = 0; k < 40; k++) {
        const a = rnd() * Math.PI * 2, d = p.r + 0.45 + rnd() * 0.5, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
        if (Math.hypot(x - Z.x, z - Z.z) <= Z.r && clear(x, z, Z.room, 1.0)) { add('toad', x, z, rnd); break; }
      }
    } }
  return out;
}

/** The animals a tier draws: all (no tier), half (LOW: name low, no shadows, rung 3 or more) or none (LITE: bare, rung 7 or more). */
export function wildFor(/** @type {readonly Wild[]} */ plan, /** @type {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} */ tier) {
  if (tier && (tier.bare || (tier.rung ?? 0) >= 7)) return [];
  const low = !!tier && (tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3);
  return plan.filter((w) => w.i < WILD_COUNTS[w.kind][low ? 1 : 0]);
}

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const fract = (/** @type {number} */ v) => v - Math.floor(v);
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

/** @typedef {{ x: number, y: number, z: number, yaw: number, pitch: number, sx: number, sy: number, sz: number, alert: number }} WildPose */
/**
 * One animal at time T with the cat at `cat` (or nobody): where it stands, how it faces and leans, how its body breathes. `alert` is 0 (going about its day) to 1 (watching the cat).
 * The rabbit grazes (head down, a quick chew), now and then lifts its head and takes one small hop; within 7 m it sits up and looks at her. The mouse sniffs and nibbles in short bursts and
 * freezes, looking at her, within 4.5 m. The toad breathes, throat swelling, and squats a little lower and flatter when she comes within 3.5 m. None of them flees or goes near her.
 */
export function wildPose(/** @type {Wild} */ w, /** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {WildPose} */ out) {
  const d = cat ? Math.hypot(cat.x - w.x, cat.z - w.z) : Infinity;
  const near = WILD_NEAR[w.kind], alert = 1 - ease(near - 1, near + 1, d), t = T + w.phase;
  const toCat = cat ? Math.atan2(cat.x - w.x, cat.z - w.z) : w.yaw;
  out.alert = alert;
  out.x = w.x; out.y = 0; out.z = w.z; out.sx = out.sy = out.sz = w.scale; out.pitch = 0;
  if (w.kind === 'rabbit') {
    const k = fract(t / 13), graze = 1 - ease(0.62, 0.7, k) + ease(0.9, 0.96, k), chew = graze * (0.5 + 0.5 * Math.sin(t * 9)) * ease(0.02, 0.08, k);
    const hop = k > 0.7 && k < 0.82 ? Math.sin(((k - 0.7) / 0.12) * Math.PI) : 0; // the one small hop of a round
    const away = 1 - alert;
    out.yaw = turn(w.yaw + (k > 0.62 && k < 0.9 ? 0.5 * Math.sin(((k - 0.62) / 0.28) * Math.PI) : 0), toCat, alert);
    out.pitch = away * (0.2 * graze + 0.07 * chew - 0.14 * (1 - graze)) - alert * 0.42;
    const step = away * hop * 0.14; // the hop is only a hand's breadth: the spots keep a margin
    out.x += Math.sin(out.yaw) * step; out.z += Math.cos(out.yaw) * step;
    out.y = away * hop * 0.07 + alert * 0.05;
    out.sy *= 1 + 0.018 * Math.sin(t * 3.1) + alert * 0.1; // breathing; taller when sitting up
    out.sz *= 1 - alert * 0.06;
  } else if (w.kind === 'mouse') {
    const k = fract(t / 6.5), burst = ease(0.05, 0.1, k) * (1 - ease(0.5, 0.56, k)), sniff = ease(0.6, 0.66, k) * (1 - ease(0.8, 0.86, k));
    const away = 1 - alert;
    out.yaw = turn(w.yaw + 0.7 * Math.sin(k * 6.28 * 1.0) * sniff + 0.18 * Math.sin(t * 2.3), toCat, alert);
    out.pitch = away * (0.34 * burst * (0.5 + 0.5 * Math.sin(t * 14)) + 0.08 * Math.sin(t * 5) * sniff) - alert * 0.22; // gnaws, bobbing; sits up to look
    out.sy *= 1 + 0.03 * Math.sin(t * 6.4) * away + alert * 0.12;
  } else {
    const k = fract(t / 17), shift = ease(0.4, 0.46, k) * (1 - ease(0.52, 0.58, k)); // one slow turn of the head now and then
    out.yaw = turn(w.yaw + 0.5 * shift, toCat, alert * 0.8);
    const breath = 0.045 * Math.sin(t * 2.4) + 0.012 * Math.sin(t * 7.1);
    out.sy *= 1 + breath - alert * 0.1; // the throat swells; she squats lower when the cat is near
    out.sx *= 1 + 0.02 * breath + alert * 0.07;
    out.sz *= 1 + 0.03 * breath + alert * 0.05;
    out.pitch = -0.04 * alert;
  }
  return out;
}
