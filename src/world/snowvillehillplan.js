// =============================================================================
// SNOWVILLE'S SKI HILL: THE PLAN (cat ski area, slice 1; behind ?skihill=1, src/skihillflag.js). The hill is not a world of its own: it grows out of the village's north edge. Every
// number of the place (the 80 x 60 m strip, the lodge, the board, the hut, the firs) is catskiareaplan.js's; this file only joins it to Snowville: the walk's bounds with the hill on, the
// one ground (today's snow down to z -36, then the flat base, an 11 m rise and the summit flat), the colliders, the far ridge built further north, and the sight line. Pure (no THREE,
// no clock, no Math.random). North is -z, metres. With the switch off nothing here is read.
// =============================================================================

import { snowY, SNOWVILLE_BOUNDS, SNOWVILLE_POIS, createSnowvilleGround, snowvilleColliders } from './snowvilleplan.js';
import * as C from './catskiareaplan.js';
import { liftColliders } from './snowvilleliftplan.js';
import { mulberry32 } from '../rng.js';

/** The walk's bounds with the hill on: today's village (to z 36) and the whole strip to the summit's back edge. */
export const HILL_BOUNDS = Object.freeze({ minX: C.CATSKIAREA_BOUNDS.minX, maxX: C.CATSKIAREA_BOUNDS.maxX, minZ: C.CATSKIAREA_BOUNDS.minZ, maxZ: SNOWVILLE_BOUNDS.maxZ });
/** The strip itself: where the hill starts (the village's old north edge) and ends. */
export const HILL_STRIP = Object.freeze({ ...C.CATSKIAREA_BOUNDS });
export const HILL_RISE = 11; // metres from the flat base to the summit flat (the spec's: 11 m, steepest grade 0.34)
const BASE_END = -44; // the flat base ends here (z) and the slope begins
const TOP_START = -92; // the summit flat begins here
/** The ground reaches this far north, level with the summit, so the new ridge's feet are buried in it and the haze closes the rest. */
export const HILL_GROUND_MINZ = -150;

/** @param {number} t */
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** @param {number} v @param {number} lo @param {number} hi */
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** The height of the snow with the hill on: today's snow where it was, then the flat base, a smooth 11 m rise (smoothstep: steepest grade 1.5 x 11 / 48 = 0.34) and the summit flat. Past the strip it carries on level with the nearest edge. */
export function hillY(/** @type {number} */ x, /** @type {number} */ z) {
  const px = clamp(x, HILL_BOUNDS.minX, HILL_BOUNDS.maxX);
  const pz = clamp(z, HILL_STRIP.minZ, HILL_BOUNDS.maxZ);
  if (pz >= HILL_STRIP.maxZ) return snowY(px, pz);
  const north = HILL_STRIP.maxZ - pz; // metres north of the village's old edge
  const seam = snowY(px, HILL_STRIP.maxZ) * (1 - smooth(north / 8)); // the village's soft drifts fade out over the first eight metres
  const rise = HILL_RISE * smooth((BASE_END - pz) / (BASE_END - TOP_START));
  const drift = (0.1 * Math.sin(px * 0.17 + pz * 0.21) + 0.05 * Math.cos(px * 0.31 - pz * 0.13 + 1)) * smooth(north / 6) * (1 - smooth((-pz + TOP_START) / 3)); // soft wind drifts, calm on the summit flat
  return seam + rise + drift;
}

/** The walk's ground with the hill on (the same shape as today's: src/ground.js). */
export const createHillGround = () => createSnowvilleGround(hillY, HILL_BOUNDS);

/** Everything solid on the hill: the plan's firs, the lodge, the board and the summit hut. */
export const hillColliders = () => [...C.catskiareacolliders(), ...liftColliders()].map((c) => ({ ...c })); // (and the lift's hubs, towers and station cabins)
/** Everything solid in Snowville with the hill on, in the order the walk reads it. */
export const hillAreaColliders = () => [...snowvilleColliders(), ...hillColliders()];

/** The places a wanderer may head for on the hill: the plan's points of interest, each 1.5 m clear of everything solid. */
export const hillPois = () => C.CATSKIAREA_POIS.filter((p) => hillColliders().every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 1.5)).map((p) => ({ x: p.x, z: p.z }));
/** All of Snowville's points of interest with the hill on. */
export const hillAreaPois = () => [...SNOWVILLE_POIS.map((p) => ({ ...p })), ...hillPois()];

/** Whether one of the village's far ridge peaks would stand on (or against) the hill: those are not built with the hill on, the new ridge stands behind it. */
export function hidesHill(/** @type {{ x: number, z: number, r: number }} */ k) {
  const dx = Math.max(HILL_STRIP.minX - k.x, 0, k.x - HILL_STRIP.maxX);
  const dz = Math.max(HILL_STRIP.minZ - 4 - k.z, 0, k.z - (HILL_STRIP.maxZ + 8));
  return Math.hypot(dx, dz) < k.r + 6;
}

/** The ridge behind the summit: wide, tall peaks far enough north that the summit hut reads against them. { x, z, r (foot radius), h, seg, yaw, y0 (the foot's height: buried in the level ground) }. */
export const HILL_RIDGE_COUNT = 11;
export function hillRidge() {
  const rng = mulberry32(0x68696c6c);
  return Array.from({ length: HILL_RIDGE_COUNT }, (_, i) => {
    const x = -105 + (i + 0.2 + rng() * 0.6) * (210 / HILL_RIDGE_COUNT);
    return { x, z: -122 - rng() * 22, r: 17 + rng() * 7, h: 24 + rng() * 14 - Math.abs(x) * 0.06, seg: 6 + (i % 3), yaw: rng() * 6, y0: HILL_RISE - 5 };
  });
}

/** The far firs round the hill (not solid, outside the walk's bounds): along both sides and across the back. { x, z, s }. A seeded stream of its own. */
export function hillRim() {
  const rng = mulberry32(0x72696d68);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  for (let z = HILL_STRIP.maxZ - 2; z > HILL_STRIP.minZ - 12; z -= 5.5) for (const sx of [-1, 1]) out.push({ x: sx * (HILL_BOUNDS.maxX + 2 + rng() * 6), z: z - rng() * 3, s: 1.1 + rng() * 0.9 });
  for (let x = HILL_BOUNDS.minX; x <= HILL_BOUNDS.maxX; x += 6.5) out.push({ x: x + rng() * 3, z: HILL_STRIP.minZ - 3 - rng() * 6, s: 1.2 + rng() * 0.9 });
  return out;
}

/** The haze with the hill on: the village's far distance (120 m) goes to 170 so the summit reads from the square. */
export const HILL_FOG_FAR = 170;
