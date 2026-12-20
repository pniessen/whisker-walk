// =============================================================================
// ROCK CANYON: THE PLAN, as the walkable place sees it. The numbers are rockcanyonplan.js (the plan Codex wrote); this file adds what the world needs
// to stand on them: the heights (a gentle rolling floor, the carved stair with 0.2 m risers, the raised terrace, solid rock everywhere else) and the outline
// of the walkable ground that the drawn walls follow. Pure data and pure functions (no THREE, no clock, no Math.random). North is -z, east is +x.
// =============================================================================

import * as R from './rockcanyonplan.js';

export const CANYON_NAME = R.ROCKCANYON_NAME;
export const CANYON_BOUNDS = R.ROCKCANYON_BOUNDS;
export const CANYON_SPAWN = R.ROCKCANYON_SPAWN;
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const CANYON_POIS = R.ROCKCANYON_POIS;
export const { FLOOR, STAIR, TERRACE, SPRING, CISTERN, HALL, CHANNEL, FACADES, PATHS, ECHO_STONES, LAMP_WALL, LOOK, onFloor, pathGap, canyonRocks, oleanders } = R;
export const canyonColliders = R.canyonColliders;

export const RISER = 0.2; // each carved step of the stair
export const WALL_Y = 6; // solid rock beside the walk: far above a step, so it is a wall both ways (src/ground.js)
export const WALL_TOP = 12; // where the drawn walls end
export const WALL_LEAN = 4; // metres the wall's top stands back from its foot: the V of the section drawing
export const RELIEF_MAX = 0.6; // the most the floor rolls (the design's limit)

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const inRect = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;

/** The stair as a rectangle (from its foot on the floor to its head, which the terrace swallows). */
export const STAIR_RECT = Object.freeze({
  minX: STAIR.x - STAIR.w / 2, maxX: STAIR.x + STAIR.w / 2,
  minZ: Math.min(STAIR.fromZ, STAIR.toZ), maxZ: Math.max(STAIR.fromZ, STAIR.toZ),
});
/**
 * The stair runs from its foot to the terrace's near edge in STEPS risers of RISER each. A cat's step is only legal over STEP_MAX plus half the move in grade (src/ground.js), and a frame
 * moves her 0.05 m, so a bare 0.2 m riser would stop her: each riser is a short slope (RAMP long, grade 0.4, under MAX_GRADE) at the front of its tread, drawn the same way (a worn, carved nose).
 */
export const STEPS = 9;
export const RAMP = 0.5;
export const STAIR_LEN = STAIR_RECT.maxZ - TERRACE.maxZ;
export const STEP_PITCH = (STAIR_LEN - RAMP) / (STEPS - 1);
export const TERRACE_Y = RISER * STEPS;
/** Everything she may walk on, as rectangles: the floor chain, the stair and the terrace. */
export const WALK_RECTS = Object.freeze([...FLOOR, STAIR_RECT, TERRACE]);
export const canWalk = (/** @type {number} */ x, /** @type {number} */ z) => WALK_RECTS.some((r) => inRect(r, x, z));

/** The floor's slow roll, easing to flat in the spring's and the stair's foot (so the first step is a whole riser). */
export function relief(/** @type {number} */ x, /** @type {number} */ z) {
  const roll = 0.2 * Math.sin(x * 0.19 + 0.8) * Math.cos(z * 0.27) + 0.1 * Math.sin(x * 0.43 + z * 0.31) - 0.1; // from 0.4 m below level to 0.2 m above: 0.6 m from trough to crest, low crests so the painted water on them stays a flat thing
  return roll * smooth(3, 7, Math.hypot(x - STAIR.x, z - STAIR.fromZ));
}

/** The stair's height s metres up it (0 at its foot, STAIR_LEN at the terrace): a slope up a riser, then level to the next. */
export function stairHeight(/** @type {number} */ s) {
  const k = Math.min(STEPS - 1, Math.floor(s / STEP_PITCH));
  return RISER * (k + clamp01((s - k * STEP_PITCH) / RAMP));
}
/** True on the stair proper: between its foot and the terrace's near edge. */
export const onStair = (/** @type {number} */ x, /** @type {number} */ z) => x >= STAIR_RECT.minX && x <= STAIR_RECT.maxX && z < STAIR.fromZ && z > TERRACE.maxZ;

/** The ground's height at (x, z): the terrace, the carved stair, the rolling floor, else solid rock. */
export function canyonY(/** @type {number} */ x, /** @type {number} */ z) {
  if (inRect(TERRACE, x, z)) return TERRACE_Y;
  if (onStair(x, z)) return stairHeight(STAIR.fromZ - z);
  if (onFloor(x, z)) return relief(x, z);
  return WALL_Y;
}

// ---- the outline of the walkable ground: the loop the drawn walls stand on ------------------------------------------------------------
/** @typedef {{ x: number, z: number, nx: number, nz: number }} OutlinePoint */
/**
 * The boundary of the union of WALK_RECTS as one closed loop of corner points, each with the outward normal of the edge that leaves it (the walls lean along it).
 * Walks the grid the rectangles' own edges make: a cell is ground if its middle is inside a rectangle, and each ground side with rock beyond it is a boundary edge.
 */
export function outline() {
  const xs = [...new Set(WALK_RECTS.flatMap((r) => [r.minX, r.maxX]))].sort((a, b) => a - b);
  const zs = [...new Set(WALK_RECTS.flatMap((r) => [r.minZ, r.maxZ]))].sort((a, b) => a - b);
  const ground = (/** @type {number} */ i, /** @type {number} */ j) => i >= 0 && j >= 0 && i < xs.length - 1 && j < zs.length - 1 && canWalk((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
  /** @type {Map<string, { x: number, z: number, tx: number, tz: number, nx: number, nz: number }>} */
  const edges = new Map();
  const add = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz, /** @type {number} */ nx, /** @type {number} */ nz) => edges.set(`${ax},${az}`, { x: ax, z: az, tx: bx, tz: bz, nx, nz });
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      if (!ground(i, j)) continue;
      const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
      if (!ground(i, j - 1)) add(x0, z0, x1, z0, 0, -1);
      if (!ground(i + 1, j)) add(x1, z0, x1, z1, 1, 0);
      if (!ground(i, j + 1)) add(x1, z1, x0, z1, 0, 1);
      if (!ground(i - 1, j)) add(x0, z1, x0, z0, -1, 0);
    }
  }
  // chain the edges head to tail, then keep only the corners (a straight run is one edge)
  const first = [...edges.values()][0];
  /** @type {NonNullable<typeof first>[]} */
  const chain = [];
  /** @type {typeof first | undefined} */ let e = first;
  for (; e && !chain.includes(e); e = edges.get(`${e.tx},${e.tz}`)) chain.push(e);
  return chain.filter((e, k) => { const p = chain[(k + chain.length - 1) % chain.length]; return p.nx !== e.nx || p.nz !== e.nz; })
    .map((e) => ({ x: e.x, z: e.z, nx: e.nx, nz: e.nz }));
}

/** The wall's face for the facade modules: how far a facade stands from the floor edge it was placed on (its foot), and which way it faces. */
export const facadeFacing = (/** @type {{ row: string }} */ f) => (f.row === 'A' ? 1 : -1); // row A is on the north wall and faces south (+z), row B the reverse
