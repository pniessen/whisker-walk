// The Zinc Quays' iron tower and its lawn, as data (no three.js): the owner, 2026-12-22, "she must be able to walk to it and
// explore it" (spec section 4). The tower stands on a long lawn west of the carousel garden, at the end of a gravel walk
// that leaves the garden path's west end through a gap in the lime wall. Everything here is in the world's metres; the
// tower's own shapes are written in its local frame (u east, v south, from its middle) and moved by TOWER.x / TOWER.z.
// The old town (parisplan.js PARIS_BOUNDS) is untouched: the walk's bounds grow west and north, and the old edges that
// are not opened become lines of circles (the walk knows circles only).
//
// The floors: the lawn is the plain ground (terrain); under the tower a floor at 0 lets her walk beneath the platforms;
// a railed zigzag stair of six flights in the south-west leg climbs to the first platform (14 m), a ring she can walk
// all round; five iron girders, cat-only, wind up through the middle to the second platform (28 m). Every edge is a drop
// the walk refuses (src/ground.js canStep), so the rails are drawn and also real: she cannot fall. A lift basket (E)
// carries her between the lawn and both platforms. No light of any kind is on the tower (spec 4: unlit at night).

const freeze = Object.freeze;
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the tower ---------------------------------------------------------------------------------------------------------
export const TOWER = freeze({
  x: -82, z: -30, // its middle: about 80 m of walk from the footbridge (25 s at a cat's pace), in view all the way
  half: 13.5, // the floor under it (and the stone feet's outer corners)
  foot: 11, footSize: 4, footR: 2.2, // the four stone feet at (±11, ±11), 4 m square; each a circle of 2.2 m to the walk
  p1: freeze({ y: 14, outer: 12.5, inner: 6 }), // the first platform: a ring 6.5 m wide round an open middle
  p2: freeze({ y: 28, outer: 6.2, well: 2.6 }), // the second platform: a square ring round a small well the girders come up through
  top: 60, // the spire's tip
  rail: 1.1, // the rails' height on the stair and both platforms
});
/** The legs' offset from the middle (each leg at (±o, ±o)) at height y: they lean in as they rise, curving. */
export const LEG_CURVE = freeze(/** @type {[number, number][]} */ ([[0, 11], [7, 10.1], [14, 9], [21, 7.6], [28, 6], [36, 4.3], [45, 2.7], [53, 1.5], [60, 0.4]]));
/** A leg's half width at height y (its square of four iron corners): 2 m at the foot, narrowing to 0.3 at the top. */
export const legHalf = (/** @type {number} */ y) => r2(y < 28 ? 2 - y * 0.03 : Math.max(0.3, 1.16 - (y - 28) * 0.027));
export function legAt(/** @type {number} */ y) {
  const C = LEG_CURVE;
  if (y <= C[0][0]) return C[0][1];
  for (let i = 1; i < C.length; i++) if (y <= C[i][0]) return C[i - 1][1] + ((y - C[i - 1][0]) / (C[i][0] - C[i - 1][0])) * (C[i][1] - C[i - 1][1]);
  return C[C.length - 1][1];
}
/** Local (u, v) to the world's (x, z). */
export const towerXZ = (/** @type {number} */ u, /** @type {number} */ v) => freeze({ x: r2(TOWER.x + u), z: r2(TOWER.z + v) });

// ---- the stair: six flights of 8 m in the south-west, two lanes, 2.4 m landings at each end -----------------------------
export const STAIR = freeze({
  u0: -4, u1: 4, // a flight's two ends
  laneA: freeze({ v0: 6, v1: 8.2 }), laneB: freeze({ v0: 8.2, v1: 10.4 }), // the even flights in lane A, the odd ones in lane B
  landW: freeze({ u0: -6.4, u1: -4 }), landE: freeze({ u0: 4, u1: 6.4 }),
  flights: 6,
});
export const STAIR_RISE = TOWER.p1.y / STAIR.flights; // 2.33 m over 8 m: 1 in 3.4
/** The stairwell's hole in the floor under the tower and in the first platform: the flights and the east landings. */
export const STAIRWELL = freeze({ u0: STAIR.u0, u1: STAIR.landE.u1, v0: STAIR.laneA.v0, v1: STAIR.laneB.v1 });

// ---- the girders: the cat-only way, five beams winding up through the open middle ---------------------------------------
// Each [u0, v0, u1, v1]; the rise is shared out so every beam has the same grade: a cat-only scramble (about 0.4), capped by GIRDER_GRADE; every other floor keeps 1 in 3.
const GIRDER_RUNS = /** @type {[number, number, number, number][]} */ ([[-4.6, -6.8, -4.6, 4.6], [-4.6, 4.6, 4.6, 4.6], [4.6, 4.6, 4.6, -4.6], [4.6, -4.6, -2.0, -4.6], [-2.0, -4.6, -2.0, 2.6]]);
export const GIRDER_W = 1.4; // wide for a cat
export const GIRDER_LANDING = 2.2; // a square to turn on at each bend
export const GIRDER_GRADE = 0.42; // the beams' cap (the Gorge's scramble allows 1 in 2); the walk itself takes up to MAX_GRADE 0.5
// Each beam slopes only between the level landings at its bends (a landing over a slope would be a step), so it is trimmed by half a landing at each bend.
export const GIRDERS = (() => {
  const d = GIRDER_LANDING / 2, last = GIRDER_RUNS.length - 1;
  const cut = GIRDER_RUNS.map(([a, b, c, e], i) => { const l = Math.hypot(c - a, e - b), ux = (c - a) / l, uz = (e - b) / l, s = i > 0 ? d : 0, t = i < last ? d : 0; return [a + ux * s, b + uz * s, c - ux * t, e - uz * t, l - s - t]; });
  const grade = (TOWER.p2.y - TOWER.p1.y) / cut.reduce((s, c) => s + c[4], 0);
  let y = TOWER.p1.y;
  return freeze(cut.map(([u0, v0, u1, v1, l], i) => { const y0 = y; y += l * grade; return freeze({ u0: r2(u0), v0: r2(v0), u1: r2(u1), v1: r2(v1), y0: r2(y0), y1: i === last ? TOWER.p2.y : r2(y), bu: GIRDER_RUNS[i][2], bv: GIRDER_RUNS[i][3] }); }));
})();

// ---- the floors, as ground strips (src/ground.js) in the world's frame --------------------------------------------------
/** @typedef {{ x0: number, z0: number, x1: number, z1: number, width: number, y?: number, y0?: number, y1?: number, terrain?: boolean, scramble?: boolean }} Strip */
/** A level rectangle in the tower's frame. */
function rect(/** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ y) {
  const a = towerXZ(u0, (v0 + v1) / 2), b = towerXZ(u1, (v0 + v1) / 2);
  return /** @type {Strip} */ ({ x0: a.x, z0: a.z, x1: b.x, z1: b.z, width: r2(v1 - v0), y });
}
/** A sloping run in the tower's frame, from (u0, v0) at y0 to (u1, v1) at y1. */
function run(/** @type {number} */ u0, /** @type {number} */ v0, /** @type {number} */ u1, /** @type {number} */ v1, /** @type {number} */ width, /** @type {number} */ y0, /** @type {number} */ y1) {
  const a = towerXZ(u0, v0), b = towerXZ(u1, v1);
  return /** @type {Strip} */ ({ x0: a.x, z0: a.z, x1: b.x, z1: b.z, width, y0: r2(y0), y1: r2(y1) });
}
/** A square ring (outer half o, inner half i), level at y, with the four legs' squares cut out where they pass through
 *  it (so she walks round a leg, never through its iron) and an optional `hole` (the stairwell): cut into a grid of cells,
 *  each row's run of floor cells made one rectangle. */
function ring(/** @type {number} */ o, /** @type {number} */ i, /** @type {number} */ y, /** @type {{ u0: number, u1: number, v0: number, v1: number } | null} */ hole) {
  const lo = r2(legAt(y) - legHalf(y) - 0.15), hi = r2(legAt(y) + legHalf(y) + 0.15), sym = [o, hi, lo, i].flatMap((a) => [-a, a]);
  const us = [...new Set([...sym, ...(hole ? [hole.u0, hole.u1] : [])])].sort((a, b) => a - b), vs = [...new Set([...sym, ...(hole ? [hole.v0, hole.v1] : [])])].sort((a, b) => a - b);
  const floor = (/** @type {number} */ u, /** @type {number} */ v) => !(Math.abs(u) < i && Math.abs(v) < i) && !(Math.abs(u) > lo && Math.abs(u) < hi && Math.abs(v) > lo && Math.abs(v) < hi) && !(hole && u > hole.u0 && u < hole.u1 && v > hole.v0 && v < hole.v1);
  const out = /** @type {Strip[]} */ ([]);
  for (let j = 0; j < vs.length - 1; j++) {
    const vm = (vs[j] + vs[j + 1]) / 2; let start = /** @type {number | null} */ (null);
    for (let k = 0; k <= us.length - 1; k++) {
      const on = k < us.length - 1 && floor((us[k] + us[k + 1]) / 2, vm);
      if (on && start === null) start = us[k];
      if (!on && start !== null) { out.push(rect(start, us[k], vs[j], vs[j + 1], y)); start = null; }
    }
  }
  return out;
}

/** Every floor of the tower: the floor under it, the stair, the first platform, the girders and the second platform. */
export function towerFloors() {
  const T = TOWER, S = STAIR, W = STAIRWELL, h = T.half;
  /** @type {Strip[]} */
  const out = [
    // the floor under the tower, round the stairwell (beyond the first flight's foot the well is a wall from below)
    rect(-h, h, -h, W.v0, 0), rect(-h, W.u0, W.v0, W.v1, 0), rect(W.u1, h, W.v0, W.v1, 0), rect(-h, h, W.v1, h, 0),
  ];
  for (let f = 0; f < S.flights; f++) {
    const lane = f % 2 === 0 ? S.laneB : S.laneA, east = f % 2 === 0, y0 = f * STAIR_RISE, y1 = (f + 1) * STAIR_RISE;
    const vm = (lane.v0 + lane.v1) / 2, w = r2(lane.v1 - lane.v0);
    out.push(east ? run(S.u0, vm, S.u1, vm, w, y0, y1) : run(S.u1, vm, S.u0, vm, w, y0, y1));
    if (f < S.flights - 1) { const L = east ? S.landE : S.landW; out.push(rect(L.u0, L.u1, S.laneA.v0, S.laneB.v1, r2(y1))); } // the top landing is the platform itself
  }
  out.push(...ring(T.p1.outer, T.p1.inner, T.p1.y, W));
  GIRDERS.forEach((g, i) => {
    out.push({ ...run(g.u0, g.v0, g.u1, g.v1, GIRDER_W, g.y0, g.y1), scramble: true });
    if (i < GIRDERS.length - 1) { const d = GIRDER_LANDING / 2; out.push(rect(g.bu - d, g.bu + d, g.bv - d, g.bv + d, g.y1)); } // the landing round the bend
  });
  out.push(...ring(T.p2.outer, T.p2.well, T.p2.y, null));
  return out;
}

// ---- the lawn and the walk's new edges -----------------------------------------------------------------------------------
/** The walk's bounds: the old town (PARIS_BOUNDS, -42..42 by -36..36) and the tower's lawn west and north of the garden. */
export const PARIS_WALK_BOUNDS = freeze({ minX: -112, maxX: 42, minZ: -50, maxZ: 36 });
export const LAWN = freeze({ minX: -112, maxX: -42, minZ: -50, maxZ: -12 }); // north of the river's wall, which runs on west
/** The gravel walk from the garden path's west end, through the lime wall's gap, along the lawn and through the tower. */
export const LAWN_WALK = freeze([freeze([-36, -22, -48, -24.2]), freeze([-48, -24.2, -58, -30]), freeze([-58, -30, -108, -30])]);
export const LAWN_SIDE_WALKS = freeze([freeze([-82, -16.5, -82, -12.8]), freeze([-82, -43.5, -82, -48])]); // short walks off the tower's floor to the river wall and the north hedge
/** The lawn's two benches facing the walk, each 1.8 m long (parislawn.js): solid, two circles each (lawnColliders). */
export const LAWN_BENCHES = freeze([freeze([-70, -27.6]), freeze([-94, -32.4])]);
/** The clipped trees: two rows along the walk to the tower, and a ring of them round the lawn's far end; each { x, z, s }. */
export function clippedTrees() {
  const out = /** @type {{ x: number, z: number, s: number }[]} */ ([]);
  for (let x = -60; x >= -66; x -= 6) for (const z of [-36, -24]) out.push({ x, z, s: 1 });
  for (let x = -50; x >= -66; x -= 8) for (const z of [-44, -16]) out.push({ x, z, s: 1.1 });
  for (let x = -100; x >= -106; x -= 6) for (const z of [-36, -24]) out.push({ x, z, s: 1 });
  for (const z of [-46, -14]) for (const x of [-98, -106]) out.push({ x, z, s: 1.15 });
  return out.map((t) => freeze(t));
}
/** The lime wall's trees that now stand inside the walk (parisplants.js limeWall: x -45.2, every 6.5 m from z -34). */
const LIME_IN_LAWN = freeze([-34, -27.5, -21, -14.5].map((z) => freeze({ x: -45.2, z, r: 0.68 })));
/** A straight line of circles from (x0, z0) to (x1, z1), about 1 m apart. */
function line(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ r) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0)));
  return Array.from({ length: n + 1 }, (_, i) => ({ x: r2(x0 + ((x1 - x0) * i) / n), z: r2(z0 + ((z1 - z0) * i) / n), r }));
}
/** Everything solid that the tower and its lawn add: the old edges kept shut, the river wall run on west, the lime
 *  trees now inside, the clipped trees and the tower's four stone feet. Nothing on the platforms (a circle blocks every level). */
export function lawnColliders() {
  const T = TOWER;
  return [
    ...line(-42.9, -11.6, -42.9, 36, 0.55), // the old west wall, south of the river wall: the river and the quays stay shut
    ...line(-46, -36.9, 42, -36.9, 0.55), // the garden's north hedge
    ...line(-46.8, -50, -46.8, -37.4, 0.55), // the hedge from the lawn's north edge to the garden's: nobody slips behind the garden
    ...line(-112, -12, -43, -12, 0.4), // the river's north wall, run on west
    ...LIME_IN_LAWN,
    ...clippedTrees().map((t) => ({ x: t.x, z: t.z, r: r2(0.55 * t.s) })),
    ...LAWN_BENCHES.flatMap(([x, z]) => [-0.5, 0.5].map((dx) => ({ x: x + dx, z, r: 0.5 }))), // the benches: she sits by them, never inside
    ...[-1, 1].flatMap((su) => [-1, 1].map((sv) => ({ ...towerXZ(su * (T.foot - 0.2), sv * (T.foot - 0.2)), r: T.footR }))),
  ];
}

// ---- the lift basket, the things that answer E, the sit-and-look ---------------------------------------------------------
/** The lift basket's three stops on the north side, in the world's frame, with the floor's height at each. */
export const LIFT = freeze({
  stops: freeze([freeze({ ...towerXZ(0, -15), y: 0, name: 'lawn' }), freeze({ ...towerXZ(0, -11.6), y: TOWER.p1.y, name: 'first' }), freeze({ ...towerXZ(0, -5.5), y: TOWER.p2.y, name: 'second' })]),
  speed: 4, // m a second, so the whole ride is about ten seconds
  reach: 1.8,
});
/** The E spots: `y` is the floor she must be on (within a metre), `reach` generous. Each answers with something seen. */
export const TOWER_SPOTS = freeze([
  freeze({ id: 'telescope', ...towerXZ(11.4, -2), y: TOWER.p1.y, reach: 1.8 }), // swings round to the town
  freeze({ id: 'pigeons', ...towerXZ(-11.2, 1.5), y: TOWER.p1.y, reach: 1.8 }), // two sleeping pigeons: one hops aside
  freeze({ id: 'paint', ...towerXZ(3, -11.6), y: TOWER.p1.y, reach: 1.8 }), // a painter's pot and brush on a plank: a dab of brown
  freeze({ id: 'rivet', ...towerXZ(8.2, -8.4), y: 0, reach: 1.9 }), // a loose rivet low on a foot: it rings and wobbles
  freeze({ id: 'bird', ...towerXZ(-3.4, 5.2), y: TOWER.p2.y, reach: 1.8 }), // a folded paper bird: it glides down over the lawn
  freeze({ id: 'look', ...towerXZ(5.4, 1.5), y: TOWER.p2.y, reach: 1.8 }), // the best sit-and-look: she sits, the camera takes in the town
]);
/** Props on the first platform that do nothing but are there to see: the planted corner, the bench, the cafe cat's saucer. */
export const P1_PROPS = freeze({
  planter: towerXZ(-11.4, -6.5), bench: towerXZ(11.6, 4), saucer: towerXZ(-10.2, 3.4),
});
/** The garden spot past which the tower is fetched (parisstages.js): anywhere west of the carousel. */
export const TOWER_FETCH_X = -16;
