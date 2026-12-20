// =============================================================================
// ANDEAN TERRACES (slice 2: life): THE NUMBERS OF THE LIFE. Pure data and pure functions (no THREE, no clock, no random number): the llama family and its pen, the way down to the pool, the vizcacha's
// wall, the condors' circle, the sun-stone's walk-local sun, the maize trough. terraceslife.js draws them, src/jobs/places/terracesdata.js reads them, test/terraces.contract.test.js pins them.
// North is -z, east is +x, heights are metres. Design: docs/superpowers/specs/2026-12-09-andean-terraces-design.md (sections 3, 4, 5).
// =============================================================================
import * as P from './terracesplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// ---- the llama family: five, the young one leads (the others follow it in a chain: terracesherd.js) --------------------------------------------------------------
/** @typedef {{ id: string, name: string, scale: number, tint: number, home: { x: number, z: number }, yaw: number }} Llama */
/** Each stands at its own spot in the pen (inside the ring of stones, the pen's gate facing south) and looks a little different (scale and wool). */
export const LLAMAS = Object.freeze(/** @type {readonly Llama[]} */ ([
  { id: 'young', name: 'the young llama', scale: 0.78, tint: 0xf1e6d2, home: pt(P.PEN.x + 1.0, P.PEN.z + 1.4), yaw: Math.PI },
  { id: 'mother', name: 'the mother llama', scale: 1.0, tint: 0xd9c3a0, home: pt(P.PEN.x - 1.1, P.PEN.z - 0.6), yaw: 2.6 },
  { id: 'brown', name: 'the brown llama', scale: 0.95, tint: 0xb48d62, home: pt(P.PEN.x + 1.4, P.PEN.z - 1.0), yaw: -2.2 },
  { id: 'pale', name: 'the pale llama', scale: 0.92, tint: 0xfaf4e8, home: pt(P.PEN.x - 1.4, P.PEN.z + 0.9), yaw: 1.2 },
  { id: 'spotted', name: 'the spotted llama', scale: 0.7, tint: 0xc9b08a, home: pt(P.PEN.x + 0.1, P.PEN.z - 1.9), yaw: 3.0 },
]));
export const LLAMA_NAMES = Object.freeze(LLAMAS.map((l) => l.name));

/** The pen's gate, the way down and the pool's bank: the herd's route is what the cat walks (the footprints), so these are only where it starts and where it is led to. */
export const PEN_GATE = pt(P.PEN.x, P.PEN.z + 3.2);
export const POOL_BANK = pt(P.POOL.x, P.POOL.z - P.POOL.r - 1.2); // the north bank of the water terrace's pool
/** The way down, stair by stair (the plan's own flights): the pen's gate, the third flight, the bridge, the second flight, the first flight, the pool. A test walks it. */
export const ROUTE_DOWN = Object.freeze([
  PEN_GATE,
  pt(12, -9 - 1), pt(12, -4.5 + 0.5), // T4 to T3 (east half), down the third flight
  pt(3.5, -4), pt(-3.5, -4), pt(-6, -4), // across the bridge to T3's west half
  pt(-12, 1 - 0.5), pt(-12, 1 + 4.5 + 0.5), // down the second flight to T2
  pt(-16, 11.5 - 0.5), pt(-16, 12 + 4.5 + 0.5), // T2's west end, down the first flight to T1
  POOL_BANK,
]);

// ---- the herd's rules ----------------------------------------------------------------------------------------------------------------------------------------------
export const HERD = Object.freeze({
  gap: 1.7, // metres each follower keeps behind the one ahead (centre to centre)
  crumb: 0.45, // the ahead's footprint spacing: a follower walks the way the one in front walked, so a stair is a stair and a wall is never cut
  vMax: 6, // m/s a follower may hurry to catch up
  idleWalk: 0.35, // m/s of the pen's grazing shuffle
  graze: 0.5, // radians a llama dips its head when it grazes
  leadSpeed: 1.5, // m/s the young llama walks when the job asks for no more
});

// ---- the maize trough in the pen (the carry job's end) and the store's bundle (its start) -------------------------------------------------------------------
export const TROUGH = Object.freeze({ x: P.PEN.x, z: P.PEN.z - 2.15, y: P.TERRACE_LEVELS[3], w: 1.5, d: 0.55 });
export const MAIZE_BUNDLE = pt(P.STORE.x - 3.2, P.STORE.z + 0.4);

// ---- the vizcacha: a rabbit-like Andean rodent on a stone of T2's foot-wall; it peeps out when the cat is about, and ducks in when she comes close -------------------------------------------------
export const VIZCACHA = Object.freeze({ x: 6.5, z: 2.1, y: P.TERRACE_LEVELS[1], yaw: 0.0, seeRange: 11, hideRange: 2.2, hideSpeed: 3.5 });
/** How far out of its hole the vizcacha sits (0 hidden, 1 out) when the cat is `d` metres off, easing from where it was. Pure, so a test can ask. */
export function vizcachaOut(/** @type {number} */ d, /** @type {number} */ was, /** @type {number} */ dt, reduced = false) {
  const want = reduced ? 1 : d < VIZCACHA.hideRange ? 0 : d < VIZCACHA.seeRange ? 1 : 0.45; // out when she is about; ducked in when near; half out when she is far (a peep)
  const step = VIZCACHA.hideSpeed * Math.min(dt, 0.1);
  return Math.max(0, Math.min(1, was + Math.max(-step, Math.min(step, want - was))));
}

// ---- the condors: two flat birds on slow circles far over the high terrace (never near, never a swoop, never a shadow) ----------------------------------------------------------------
export const CONDORS = Object.freeze([
  Object.freeze({ cx: -4, cz: -34, r: 30, y: 24, period: 160, phase: 0.0, size: 11 }),
  Object.freeze({ cx: 14, cz: -30, r: 40, y: 31, period: 210, phase: 2.4, size: 9 }),
]);
/** A condor's place at walk time `t` seconds (reduced motion passes a fixed t). */
export function condorAt(/** @type {number} */ i, /** @type {number} */ t) {
  const c = CONDORS[i], a = c.phase + (t / c.period) * Math.PI * 2;
  return { x: c.cx + Math.cos(a) * c.r, y: c.y + Math.sin(a * 2) * 1.2, z: c.cz + Math.sin(a) * c.r * 0.55 };
}
export const CONDOR_STILL_T = 40; // the seeded still frame under reduced motion

// ---- the sun-stone: the walk-local sun (design 5.3). A loop of 90 s that starts when the walk does: rising, high for 30 s, setting low again. The stone's shadow swings from the west to lie along its groove ----------------
export const SUN = Object.freeze({
  loop: 90,
  rise: 40, // seconds from low sun to high
  linger: 30, // seconds the sun stays high, the shadow lying along the groove
  restartAt: 10, // the job's watching step starts the loop here: the shadow then reaches the groove after RISE - restartAt seconds
  stillT: 55, // reduced motion holds the sun here: high noon
});
export const SUN_WAIT = SUN.rise - SUN.restartAt; // 30 s
/** The sun's height 0 (low) .. 1 (high) at walk-local time `t`: rises over RISE, lingers over LINGER, then sets over the rest of the loop. A smooth, closed loop (no jump at the seam). */
export function sunHeight(/** @type {number} */ t) {
  const s = ((t % SUN.loop) + SUN.loop) % SUN.loop;
  const ease = (/** @type {number} */ u) => u * u * (3 - 2 * u);
  if (s < SUN.rise) return ease(s / SUN.rise);
  if (s < SUN.rise + SUN.linger) return 1;
  return ease(1 - (s - SUN.rise - SUN.linger) / (SUN.loop - SUN.rise - SUN.linger));
}
/** True for exactly the LINGER seconds the sun stays high (the shadow lies along the groove). */
export const sunHigh = (/** @type {number} */ t) => { const s = ((t % SUN.loop) + SUN.loop) % SUN.loop; return s >= SUN.rise && s < SUN.rise + SUN.linger; };
export const GROOVE = Object.freeze({ x: P.STANDING_STONE.x, z: P.STANDING_STONE.z + 0.7, len: 2.4, w: 0.5, y: P.TERRACE_LEVELS[2] }); // from the stone's foot, running south across T3's west half
/** The stone's shadow at time `t`: it points from the stone's base along (dx, dz) for `len` metres. At high sun it lies along the groove (south, `GROOVE.len`); at low sun it is long and points west. */
export function shadowAt(/** @type {number} */ t) {
  const u = sunHeight(t), a = (1 - u) * (Math.PI / 2);
  return { dx: -Math.sin(a), dz: Math.cos(a), len: 4.2 + (GROOVE.len - 4.2) * u, aligned: sunHigh(t) };
}
/** Where the groove's far end is (where the little chime glows when the shadow lies along it). */
export const GROOVE_END = pt(GROOVE.x, GROOVE.z + GROOVE.len);
export const STONE_SPOT = pt(P.STANDING_STONE.x + 2.2, P.STANDING_STONE.z - 0.4); // where the cat stands to watch

// ---- the pool's wisps: soft puffs rising off the water terrace's pool (ambient mist life) --------------------------------------------------------------------------
export const WISPS = Object.freeze({ count: 14, rise: 1.6, height: 2.4, spread: 0.9, size: 3.2, opacity: 0.26 });
