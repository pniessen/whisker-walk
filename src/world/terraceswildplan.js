// =============================================================================
// ANDEAN TERRACES (beauty pass: wild animals): THE NUMBERS. Pure data and pure functions (no THREE, no clock, no random number: hash01 of a zone and a try). Where the small wild animals live and how they behave.
//   * Three more vizcachas sit out on the feet of the terrace walls (a vizcacha lives in the cracks of dry-stone and rock, and sits upright in the low sun), one on each of T2, T3 (east) and T4.
//   * Five lizards (Liolaemus, the stout lizards of high stony ground) bask on the sunny ground: three on the water terrace by the first path, two on the second terrace.
//   * Three frogs sit on the pool's bank, toward the spawn (a high-Andean pool frog lives where there is still water).
// Each is on its own terrace's ground, clear of every collider, path, flight and story point. North is -z, east is +x. Design: docs/superpowers/specs/2026-12-09-andean-terraces-design.md.
// =============================================================================
import * as P from './terracesplan.js';
import { hash01 } from './hashmath.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
/** @typedef {{ x: number, z: number, y: number, yaw: number, kind: 'viscacha' | 'lizard' | 'frog', phase: number, tint: number }} Creature */

/** The worn paths the plan draws (terracesparts.js), as segments: the spawn to the first flight, flight to flight, the bridge to its east flight. */
export const PATHS = Object.freeze(((/** @type {typeof P.STAIRS} */ [f1, f2, f3, f4]) => [
  [P.TERRACES_SPAWN, pt(f1.x0, f1.z0)], [pt(f1.x1, f1.z1), pt(f2.x0, f2.z0)], [pt(f2.x1, f2.z1), pt(P.BRIDGE.x0, P.BRIDGE.z)], [pt(P.BRIDGE.x1, P.BRIDGE.z), pt(f3.x0, f3.z0)], [pt(f3.x1, f3.z1), pt(f4.x0, f4.z0)],
])(P.STAIRS));
const segDist = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - (a.x + t * dx), z - (a.z + t * dz));
};
const COLS = P.terracesColliders();
const GROUND = P.createTerracesGround();
/** Story points the animals keep off (the places the cat is asked to go): the plan's points of interest and anchors, the llamas' pool bank and the door. */
const KEEP = Object.freeze([...P.TERRACES_POIS, ...Object.values(P.ANCHORS), pt(-1, -17.7), pt(-1, -14.8), pt(P.STORE.x - 3.2, P.STORE.z + 0.4), pt(6.5, 2.1)]);

/** True where (x, z) is clear: on `level`'s ground, 0.8 m off every collider, 1.6 m off a path, 1.5 m off a flight's strip, 2 m off a point of interest. */
export function clearAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ level) {
  if (Math.abs(GROUND.y(x, z) - level) > 0.05 || Math.abs(GROUND.y(x + 0.5, z) - level) > 0.05 || Math.abs(GROUND.y(x - 0.5, z) - level) > 0.05) return false;
  if (COLS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8)) return false;
  if (PATHS.some(([a, b]) => segDist(x, z, a, b) < 1.6)) return false;
  if (P.STAIRS.some((k) => Math.abs(x - k.x0) < k.w / 2 + 1.5 && z > Math.min(k.z0, k.z1) - 1.5 && z < Math.max(k.z0, k.z1) + 1.5)) return false;
  if (KEEP.some((k) => Math.hypot(x - k.x, z - k.z) < 2)) return false;
  return Math.hypot(x - P.TERRACES_SPAWN.x, z - P.TERRACES_SPAWN.z) > 2.5 && Math.hypot(x - P.POOL.x, z - P.POOL.z) > P.POOL.r * 1.3;
}

/** The zones: a rectangle on one terrace (its `level`), how many live there, and the creature. A viscacha faces out from its wall (south), the rest face where the seed turns them. */
const ZONES = Object.freeze([
  { kind: 'viscacha', n: 1, level: 1.2, x0: -9.5, x1: -5, z0: 1.6, z1: 2.8, face: 0 },
  { kind: 'viscacha', n: 1, level: 2.4, x0: 4.5, x1: 9.5, z0: -8.3, z1: -7.4, face: 0 },
  { kind: 'viscacha', n: 1, level: 3.6, x0: 0, x1: 6, z0: -17.4, z1: -16.6, face: 0 },
  { kind: 'lizard', n: 3, level: 0, x0: -7, x1: 7, z0: 18.5, z1: 24, face: -1 },
  { kind: 'lizard', n: 2, level: 1.2, x0: 2, x1: 12, z0: 5.5, z1: 10, face: -1 },
]);
const TINTS = Object.freeze({ viscacha: [0xffffff, 0xf0e2cf, 0xe4d6c4], lizard: [0xffffff, 0xf2e6c6, 0xe0e0c4], frog: [0xffffff, 0xe8efd4, 0xf4f0cc] });

/** Every creature, the same every walk: tries of hash01(zone, try) until one is clear and 1.6 m from the others. */
function make() {
  /** @type {Creature[]} */
  const out = [];
  ZONES.forEach((z, zi) => {
    let got = 0;
    for (let i = 0; i < 80 && got < z.n; i++) {
      const x = z.x0 + (z.x1 - z.x0) * hash01(zi, i, 11), zz = z.z0 + (z.z1 - z.z0) * hash01(zi, i, 12);
      if (!clearAt(x, zz, z.level) || out.some((c) => Math.hypot(c.x - x, c.z - zz) < 1.6)) continue;
      const yaw = z.face < 0 ? (hash01(zi, i, 13) - 0.5) * Math.PI * 2 : z.face + (hash01(zi, i, 13) - 0.5) * 0.8;
      out.push({ x: Math.round(x * 100) / 100, z: Math.round(zz * 100) / 100, y: z.level, yaw, kind: /** @type {'viscacha' | 'lizard'} */ (z.kind), phase: hash01(zi, i, 14) * 20, tint: TINTS[/** @type {'viscacha' | 'lizard'} */ (z.kind)][got % 3] });
      got++;
    }
  });
  // the frogs: on the bank of the pool toward the spawn, facing the water
  for (let i = 0; i < 3; i++) {
    const a = 0.1 + i * 0.55 + hash01(i, 5, 15) * 0.25, rr = 0.9 + hash01(i, 6, 16) * 0.05;
    const x = P.POOL.x + Math.cos(a) * P.POOL.r * 1.25 * rr, z = P.POOL.z + Math.sin(a) * P.POOL.r * rr;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: 0.05, yaw: Math.atan2(P.POOL.x - x, P.POOL.z - z) + (hash01(i, 7, 17) - 0.5) * 0.6, kind: 'frog', phase: hash01(i, 8, 18) * 20, tint: TINTS.frog[i % 3] });
  }
  return Object.freeze(out.map((c) => Object.freeze(c)));
}
export const CREATURES = make();
export const COUNTS = Object.freeze({ viscacha: CREATURES.filter((c) => c.kind === 'viscacha').length, lizard: CREATURES.filter((c) => c.kind === 'lizard').length, frog: CREATURES.filter((c) => c.kind === 'frog').length });

// ---- how they behave (clock-driven, pure) ------------------------------------------------------------------------------------------------------------------------------------------------------
const ease = (/** @type {number} */ u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
export const WILD = Object.freeze({ alertRange: 9, calmRange: 2.2, hopEvery: 13, size: Object.freeze({ viscacha: 1.25, lizard: 1.5, frog: 1.5 }) }); // (size: how much bigger than life each is drawn, so a child sees it from the path)
/** The viscacha's pose at walk time `t` with the cat `d` metres off: it rises tall when she is about (alert), sinks low and calm when she is close (it does not run), breathes, and now and then turns its head a little. */
export function viscachaPose(/** @type {number} */ t, /** @type {number} */ phase, /** @type {number} */ d) {
  const rise = d < WILD.calmRange ? 0.82 : d < WILD.alertRange ? 1.1 : 1;
  const breath = 1 + 0.018 * Math.sin(t * 1.9 + phase);
  const u = ((t + phase * 3) % 11) / 11, glance = u < 0.12 ? Math.sin((u / 0.12) * Math.PI) * 0.45 : 0; // a quick look aside every 11 s
  return { sy: rise * breath, sxz: 1 / Math.sqrt(rise), turn: glance };
}
/** The lizard's push-ups: three quick bobs of the front every 7 s (every 3 s when she is near); `lift` is the radians the front rises, `still` freezes it low. */
export function lizardPose(/** @type {number} */ t, /** @type {number} */ phase, /** @type {number} */ d) {
  const period = d < 3.5 ? 3 : 7, u = ((t + phase) % period) / period;
  const lift = u < 0.3 ? Math.max(0, Math.sin((u / 0.3) * Math.PI * 3)) * 0.38 : 0;
  return { lift, sway: 0.03 * Math.sin(t * 0.8 + phase) };
}
/** The frog's hop: every HOP_EVERY s it hops 0.3 m toward the water and, at the next one, back; when she is within 2.5 m it hops to the water's edge and stays. `k` is 0 at the bank, 1 at the water (it eases from `was` in a quick hop of about 0.6 s); `arc` is the height of the hop right now. */
export function frogPose(/** @type {number} */ t, /** @type {number} */ phase, /** @type {number} */ d, /** @type {number} */ was, /** @type {number} */ dt) {
  const n = Math.floor((t + phase) / WILD.hopEvery);
  const want = d < 2.5 ? 1 : d > 6 ? n % 2 : Math.round(was);
  const k = Math.max(0, Math.min(1, was + Math.max(-1, Math.min(1, want - was)) * Math.min(1, dt / 0.6)));
  return { k, arc: k > 0.001 && k < 0.999 ? Math.sin(k * Math.PI) * 0.1 : 0, breathe: 1 + 0.06 * Math.sin(t * 2.6 + phase) };
}
