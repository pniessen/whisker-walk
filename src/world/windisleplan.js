// =============================================================================
// GULL CRATER ISLE: THE PLAN. The numbers are easterislandplan.js's (the plan Codex wrote, read here, never copied); this file gives them the world's names and
// derives the raised ground from them: the windy hill as stepped rings (a cone with a flat top for the pole) and the crater's rim as a ring of chords
// that is open at the spur's gap and wherever the loop path crosses it. Pure data and pure functions (no THREE, no clock, no Math.random).
// windisle.js and the stage draw from these; test/windisle.contract.test.js reads them. North is -z, east is +x.
// =============================================================================

import { createGround } from '../ground.js';
import * as E from './easterislandplan.js';

export * from './easterislandplan.js';
export const WINDISLE_NAME = E.EASTERISLAND_NAME;
export const WINDISLE_BOUNDS = E.EASTERISLAND_BOUNDS;
export const WINDISLE_SPAWN = E.EASTERISLAND_SPAWN;
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const WINDISLE_POIS = E.EASTERISLAND_POIS;

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the hill: rings 0.1 m apart (a legal step, ground.js STEP_MAX), a cone down from a flat top 1.2 m wide round the pole ---------------------------------------------------
export const HILL_STEP = 0.1;
export const HILL_TOP_R = 1.2;
/** The hill's smooth height at distance d from its centre (0 at and past its radius). */
export const hillHeight = (/** @type {number} */ d) => (d >= E.HILL.r ? 0 : d <= HILL_TOP_R ? E.HILL.h : E.HILL.h * (1 - (d - HILL_TOP_R) / (E.HILL.r - HILL_TOP_R)));
/** The ground's discs for the hill: one per step of height, each as wide as the cone is at that height. */
export function hillDiscs() {
  const n = Math.round(E.HILL.h / HILL_STEP);
  return Array.from({ length: n }, (_, i) => {
    const y = round2((i + 1) * HILL_STEP);
    return freeze({ x: E.HILL.x, z: E.HILL.z, r: round2(HILL_TOP_R + (E.HILL.r - HILL_TOP_R) * (1 - y / E.HILL.h)), y });
  });
}

// ---- the crater's rim: chords round the crest (radius LAKE.rimR), 3 m high, a wall she cannot climb; open where a path comes through -------------------------------------------
export const RIM_CHORDS = 48;
export const RIM_WIDTH = 2.2;
/** The rim's chords { x0, z0, x1, z1, a0, a1 } that stand: a chord is left out where a path (the spur through the gap, the loop's west leg) passes within its width. */
export function rimChords() {
  const L = E.LAKE;
  /** @type {{ x0: number, z0: number, x1: number, z1: number, a0: number, a1: number }[]} */
  const out = [];
  for (let i = 0; i < RIM_CHORDS; i++) {
    const a0 = (i / RIM_CHORDS) * Math.PI * 2, a1 = ((i + 1) / RIM_CHORDS) * Math.PI * 2;
    const c = freeze({ x0: round2(L.x + Math.cos(a0) * L.rimR), z0: round2(L.z + Math.sin(a0) * L.rimR), x1: round2(L.x + Math.cos(a1) * L.rimR), z1: round2(L.z + Math.sin(a1) * L.rimR), a0, a1 });
    let open = false;
    for (let k = 0; k <= 4; k++) open ||= E.pathGap(c.x0 + ((c.x1 - c.x0) * k) / 4, c.z0 + ((c.z1 - c.z0) * k) / 4) < RIM_WIDTH / 2 + 0.2;
    if (!open) out.push(c);
  }
  return out;
}

export function windisleGroundSpec() {
  const strips = rimChords().map((c) => ({ x0: c.x0, z0: c.z0, x1: c.x1, z1: c.z1, width: RIM_WIDTH, y: E.LAKE.rimH }));
  return { base: 0, strips, discs: hillDiscs(), ceilings: [] };
}
export const WINDISLE_GROUND = createGround(windisleGroundSpec());
