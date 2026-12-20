// =============================================================================
// GREECE: THE HILL. One heightfield (the plan's GROUND: heightfield, rise 7 m) in the shape the walk reads (src/ground.js): the quay at 0.5 m, a hill that rises 7 m to the Temple Court, the
// Overlook's 2 m rise at the Thread Garden's north edge, the Amphitheatre's bowl (nine tiers of 0.35 m cut into the hill, opening south), the cove's and the boat slip's shallows. Pure functions
// (no THREE, no clock, no random). The plan's numbers are greeceplan.js; the sea, the ridge and the rock face past the bounds are drawn data (surfaceY), never ground a cat can reach.
// =============================================================================

import { STEP_MAX, MAX_GRADE, SUBSTEP, LEVEL_TOL, groundTilt } from '../ground.js';
import * as P from './greeceplan.js';

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

export const QUAY_Y = 0.8; // the quay stone stands 0.8 m over the sea
export const BOWL = Object.freeze({ x: (P.AMPH.x0 + P.AMPH.x1) / 2, z: -7, r0: P.AMPH.stage / 2, tier: P.AMPH.tierD, rise: P.AMPH.tierH, n: P.AMPH.tiers }); // the bowl's centre is the plan's stage mark (28, -7)
export const BOWL_R1 = BOWL.r0 + BOWL.tier * BOWL.n; // the top row's radius
export const BOWL_BLEND = 6; // metres from the top row to the open hill
const COURT_Y = QUAY_Y + P.GROUND.rise; // the temple terrace

/** The hill's height from the quay: 0 at z 30, the full rise at z -20 (a gentle S: no slope over 10 degrees on the ordinary hill). */
export function hillY(/** @type {number} */ z) {
  const t = clamp01((30 - z) / 50);
  return QUAY_Y + P.GROUND.rise * (0.6 * t + 0.4 * smooth(t));
}
/** The Overlook's 2 m: a rise over the hill from the Thread Garden's north edge (z -21) to a plateau, faded off to the east and back down in the Tumble Yard. */
function overlookRise(/** @type {number} */ x, /** @type {number} */ z) {
  return P.OVERLOOK.up * smooth((-21 - z) / 8) * (1 - smooth((-31 - z) / 7)) * (1 - smooth((x + 24) / 6));
}
/** How far down the stage floor lies under the hill's own height, and the tiers' rise at radius r (a sloped stair: the risers take the last 70% of each 0.9 m, so a cat feels steps and never meets a wall). */
function tierRise(/** @type {number} */ r) {
  const u = (r - BOWL.r0) / BOWL.tier;
  if (u <= 0) return 0;
  if (u >= BOWL.n) return BOWL.n * BOWL.rise;
  const k = Math.floor(u);
  return BOWL.rise * (k + smooth((u - k - 0.3) / 0.7));
}
const STAGE_Y = COURT_Y - BOWL.n * BOWL.rise; // the floor: the top row meets the hill's terrace
/** The bowl's weight at (x, z): 1 in the north half (the tiers), 0 on its east-west line and to the south (the open side). */
function bowlAngle(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  return smooth((-(z - BOWL.z) / Math.max(r, 1e-6)) / 0.5);
}
/** The bowl's own height at (x, z), before it is blended into the hill. */
function bowlY(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  return STAGE_Y + bowlAngle(x, z, r) * tierRise(r);
}
/** 1 inside the bowl, falling to 0 over BOWL_BLEND metres: the bowl reaches the top row in the north half and only the stage's own edge on the open south side. */
export const bowlCut = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => 1 - smooth((r - (BOWL.r0 + bowlAngle(x, z, r) * (BOWL_R1 - BOWL.r0))) / BOWL_BLEND);

/** The ground's height at (x, z), over the walk (the plan's bounds): the hill, the Overlook, the bowl and the shallows. */
export function greeceY(/** @type {number} */ x, /** @type {number} */ z) {
  let y = hillY(z) + overlookRise(x, z);
  const r = Math.hypot(x - BOWL.x, z - BOWL.z);
  const wc = bowlCut(x, z, r);
  if (wc > 0) y += wc * (bowlY(x, z, r) - y);
  y -= 0.3 * (1 - smooth((Math.hypot(x - P.COVE.x, z - P.COVE.z) - 4.5) / 1.5)); // the cove's shallows, 0.3 m down
  y -= 0.3 * (1 - smooth((Math.hypot((x - P.BOAT.x) / 1.0, (z - P.BOAT.z) / 1.3) - 1.4) / 0.9)); // the boat's slip, the same 0.3 m
  return y;
}
/** What is drawn: the ground over the walk, and past the bounds the sea's quay face, the north ridge, the east rock face and the west wall's bank (drawn data, no cat there). */
export function surfaceY(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.GREECE_BOUNDS;
  let y = greeceY(Math.min(Math.max(x, B.minX), B.maxX), Math.min(Math.max(z, B.minZ), B.maxZ));
  if (z < B.minZ) y += 9 * smooth((B.minZ - z) / 14); // the ridge
  if (x > B.maxX) y += 16 * smooth((x - B.maxX) / 7); // the rock face
  if (x < B.minX) y += 3 * smooth((B.minX - x) / 9); // the bank behind the west wall
  if (z > B.maxZ) y += (-2.5 - y) * smooth((z - B.maxZ) / 1.8); // the quay's face, then the sea floor (the sea is the south edge all the way across)
  return y;
}

const EPS = 0.25;
/** The ground in the shape the walk reads (src/ground.js's), made from the function above; a step is legal under the same rule as every raised ground. */
export function createGreeceGround() {
  const y = greeceY;
  /** @param {number} ax @param {number} az @param {number} bx @param {number} bz */
  function canStep(ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.sqrt(dx * dx + dz * dz);
    if (len === 0) return true;
    const n = Math.max(1, Math.ceil(len / SUBSTEP - 1e-9));
    const seg = len / n;
    const tol = STEP_MAX + MAX_GRADE * seg;
    let prev = y(ax, az);
    for (let i = 1; i <= n; i++) {
      const cur = y(ax + (dx * i) / n, az + (dz * i) / n);
      if (Math.abs(cur - prev) > tol) return false;
      prev = cur;
    }
    return true;
  }
  /** @param {number} px @param {number} pz @param {{ x: number, z: number }} pos */
  function slide(px, pz, pos) {
    if (canStep(px, pz, pos.x, pos.z)) return false;
    if (canStep(px, pz, pos.x, pz)) pos.z = pz;
    else if (canStep(px, pz, px, pos.z)) pos.x = px;
    else { pos.x = px; pos.z = pz; }
    return true;
  }
  const self = Object.freeze({
    flat: false,
    y,
    ceil: () => Infinity, // open sky
    canStep,
    slide,
    /** @param {number} ax @param {number} az @param {number} bx @param {number} bz */
    sameLevel: (ax, az, bx, bz) => Math.abs(y(ax, az) - y(bx, bz)) <= LEVEL_TOL,
    /** @param {number} x @param {number} z @param {{ x: number, z: number }} out */
    gradient(x, z, out) {
      out.x = (y(x + EPS, z) - y(x - EPS, z)) / (2 * EPS);
      out.z = (y(x, z + EPS) - y(x, z - EPS)) / (2 * EPS);
      return out;
    },
    /** @param {number} x @param {number} z @param {number} yaw @param {{ pitch: number, roll: number }} out */
    tilt: (x, z, yaw, out) => groundTilt(self, x, z, yaw, out),
  });
  return self;
}
export const GREECE_GROUND = createGreeceGround();
