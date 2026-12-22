// =============================================================================
// DUNE OASIS, SLICE 2: THE BOARD AND THE DIG, THE PLAN. Pure data and pure functions (no THREE, no clock, no random number). A flat sand board waits at the top of the big dune (the crest).
// Three runs fan out from it, WEST BANK, MIDDLE and EAST BANK, and which one she takes is which side of the sign she boards from (design section 1: the fork; the sled has none).
// Each run is an open line by world/pathride.js (SPECS.board: 3 to 9 m/s, 2.6 m either side of the line) and ends at a DIG MOUND on the flat sand at the dune's foot: the ride leads into the
// second verb. There the action button is "Dig": about two seconds of pawing, then a buried thing (a piece of an old clay jar) comes up. A dig cannot fail, needs no tool, has no timer.
// The slowest speed still finishes each run in under 14 s; the action button anywhere on a run is "Hop off" onto the nearest of the precomputed free spots (a test floods each).
// Numbers marked "start" are tuned from pictures. North is -z. Saves nothing: a walk's digs are the walk's own.
// =============================================================================
import { SPECS, pathLength, posAt } from './pathride.js';
import { CREST, DUNES_BOUNDS, duneY, dunesColliders } from './dunesplan.js';

const f = Object.freeze;
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** Chaikin's corner cutting: each round replaces every corner with two points a quarter in. @param {number[][]} pts @param {number} rounds */
export function chaikin(pts, rounds) {
  let p = pts;
  for (let k = 0; k < rounds; k++) {
    const q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i]; const b = p[i + 1];
      q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

// The board's spec on an open run: no loop, no bumpers (the end stops it). A frozen copy of SPECS.board so a test can compare the two.
export const BOARD_SPEC = f({ ...SPECS.board, loop: false, bumpers: false });

export const START = f({ x: CREST.x, z: -22 }); // where the board waits, on the crest's southern lip, facing down the middle run
const S1 = [CREST.x - 0.5, -19]; // every run leaves the top together, then fans out
/** @type {Readonly<Record<string, number[][]>>} */
const CORNERS = f({
  west: [[START.x, START.z], S1, [-31, -17], [-35, -13], [-33, -9], [-30, -6], [-29.5, -1], [-31, 2.5]],
  mid: [[START.x, START.z], S1, [-24, -15.5], [-29, -11.5], [-22, -8], [-27, -3.5], [-24, 0], [-23.5, 3.5]],
  east: [[START.x, START.z], S1, [-21, -17.5], [-13.5, -14.5], [-19.5, -10], [-12.5, -7], [-18.5, -3], [-16.5, 1]],
});
export const RUN_IDS = f(['west', 'mid', 'east']);
/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ readonly id: string, readonly path: readonly XZ[], readonly len: number, readonly end: XZ, readonly line: string }} Run */
/** @type {readonly Run[]} */
export const RUNS = f(RUN_IDS.map((id) => {
  const path = f(chaikin(CORNERS[id], 2).map(([x, z]) => f({ x: r2(x), z: r2(z) })));
  return f({ id, path, len: r2(pathLength(path, false)), end: f({ x: path[path.length - 1].x, z: path[path.length - 1].z }), line: `dunes.board.${id}` });
}));
/** The run by its id. @param {string} id */
export const runById = (id) => /** @type {Run} */ (RUNS.find((r) => r.id === id));
export const MAX_LEN = Math.max(...RUNS.map((r) => r.len));

export const BOARD = f({ seatY: 0.3, lift: 0.08, len: 1.5, half: 0.34 });
export const REACH = 3.4; // she may take the board this near it (the sign stands behind it)
export const FORK_SIDE = 1.2; // standing more than this far to one side of the board picks that side's run; between, the middle
export const FINISH = 0.05; // the run is over within this many metres of its end
export const RETURN_SPEED = 9; // the board slides itself back up at this many m/s
export const SPRAY = f({ high: 44, low: 20 }); // grains of sand in the fan behind the board
export const SIGN = f({ x: START.x, z: START.z - 2.6 }); // the fork sign, behind the board on the very top

/** Which run does a cat at (x, z) take? The side of the board she stands on (facing down the middle run, her right is west). @param {number} x @param {number} z */
export function pickRun(x, z) {
  const h = posAt(runById('mid').path, 0).heading;
  const side = (x - START.x) * -Math.cos(h) + (z - START.z) * Math.sin(h); // positive: to the right of the way the board faces (west)
  return side > FORK_SIDE ? 'west' : side < -FORK_SIDE ? 'east' : 'mid';
}
/** The point `s` metres along a run and `lat` to its right, with the way it faces. @param {string} id @param {number} s */
export const runPos = (id, s, lat = 0) => posAt(runById(id).path, s, lat, false);

// ---- the dig mounds ----------------------------------------------------------------------------------------------------------
/** @typedef {{ readonly id: string, readonly x: number, readonly z: number, readonly find: string }} Mound */
export const DIG = f({ reach: 3.4, secs: 2, leave: 1.6, moundR: 0.9 }); // she digs within `reach` of a mound's middle; walking `leave` further off ends the dig; `moundR` is its collider
/** Each run's mound holds a piece of the cracked jar (design section 3; the story that carries them is slice 4). @type {readonly Mound[]} */
export const MOUNDS = f(RUNS.map((r, i) => f({ id: r.id, x: r.end.x, z: r.end.z, find: `dunes.dig.find.${['a', 'b', 'c'][i]}` })));

// ---- every hop-off spot --------------------------------------------------------------------------------------------------------
// Beside each run every 2.4 m, 3.0 m either side of the line (outside the lane), round the start and round each mound; only the free ones: no solid of the place within a metre and a bit.
/** @param {string} [rung] the walk's tier name ('high' when none): the nature corners' two colliders follow what is drawn (LOW: the slab alone; LITE: neither). */
export const boardColliders = (rung = 'high') => [
  ...MOUNDS.map((m) => f({ x: m.x, z: m.z, r: DIG.moundR })),
  f({ x: SIGN.x, z: SIGN.z, r: 0.35 }),
  ...(rung === 'lite' ? [] : [f({ x: 1.9, z: 27.3, r: 0.7 })]), // the nature corners' sandstone slab (CORNER_PLAN.slab in dunescorners.js)
  ...(rung === 'high' ? [f({ x: 9.0, z: 27.6, r: 0.45 })] : []), // and the dead tamarisk stump (CORNER_PLAN.stump)
];
const solids = () => [...dunesColliders(), ...boardColliders()];
const clear = (/** @type {number} */ x, /** @type {number} */ z) => solids().every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + 1.2);
const inBounds = (/** @type {number} */ x, /** @type {number} */ z) => x > DUNES_BOUNDS.minX + 2 && x < DUNES_BOUNDS.maxX - 2 && z > DUNES_BOUNDS.minZ + 2 && z < DUNES_BOUNDS.maxZ - 2;
const CANDIDATES = (() => {
  /** @type {number[][]} */ const out = [];
  for (const r of RUNS) {
    for (let s = 0; s <= r.len + 1e-6; s += 2.4) for (const side of [-1, 1]) { const p = runPos(r.id, s, side * 3); out.push([p.x, p.z]); }
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.4; out.push([r.end.x + Math.cos(a) * 2.4, r.end.z + Math.sin(a) * 2.4]); }
  }
  for (const [dx, dz] of [[-2.4, -0.6], [2.4, -0.6], [-2.4, 1.6], [2.4, 1.6], [0, 2.6]]) out.push([START.x + dx, START.z + dz]);
  return out;
})();
export const HOP_SPOTS = f(CANDIDATES.filter(([x, z]) => clear(x, z) && inBounds(x, z)).map(([x, z]) => f({ x: r2(x), z: r2(z), y: r2(duneY(x, z)) })));

// ---- the track: a smoothed band of packed sand baked into the ground's colour (dunesground.js), so the runs cost no triangle -----------------
/** How far (x, z) is from the nearest run's line, and no further than `cap`. @param {number} x @param {number} z */
export function runDist(x, z, cap = 12) {
  let best = cap;
  for (const r of RUNS) {
    const p = r.path;
    for (let i = 0; i < p.length - 1; i++) {
      const ax = p[i].x; const az = p[i].z; const bx = p[i + 1].x; const bz = p[i + 1].z;
      const l2 = (bx - ax) ** 2 + (bz - az) ** 2;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2)) : 0;
      const d = Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
      if (d < best) best = d;
    }
  }
  return best;
}
