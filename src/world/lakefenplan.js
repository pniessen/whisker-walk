// =============================================================================
// LAKE AND FEN AT DUSK: THE PLAN (slice 1: the place). Every coordinate of the walkable lake: the ground, the lake with its grassy capes and Reed Island, the jetty and the
// canoe, the camp (fire, tents, blanket line, lantern posts), the fen's shallow pools and the lantern boardwalk, the paths, the trees and the cat's arrival: pure data and
// pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams). lakefen.js and lakefenstageb.js draw from these; test/lakefen.contract.test.js
// reads them. North is -z, east is +x, metres. Where things are (76 x 76 m):
//                              THE FEN     the dark lantern (Glim's, a later slice)
//                        pools     |  boardwalk     pools
//          west shore path ---- NORTH SHORE PATH ---- east shore path
//                 |          the lake, Reed Island           |
//                 |              jetty + canoe               |
//          ------ camp path ---- THE CAMP (fire, tents) -----
//                              ARRIVAL (south, on the camp trail, looking north over the camp to the lake)
// Numbers marked "start" are tuned from pictures. One place (the review's shape, docs/research/2026-12-08-great-outdoors-adversarial-review.md section 10): the Fen is the
// Lake's far shore at dusk. The life, the story and the jobs come in later slices (docs/research/2026-12-08-great-outdoors-stories-jobs.md sections 4 and 5).
// =============================================================================

import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';

export const LAKEFEN_NAME = 'Lantern Lake and Fen'; // not the working title: its last word is on the everyday set's banned list (test/alltext.test.js)
export const LAKEFEN_BOUNDS = Object.freeze({ minX: -38, maxX: 38, minZ: -38, maxZ: 38 });
export const LAKEFEN_SPAWN = Object.freeze({ x: 4, z: 33 }); // on the camp trail, looking north up it

const spot = (/** @type {number[]} */ [x, z]) => Object.freeze({ x, z });
const disc = (/** @type {number[]} */ [x, z, r]) => Object.freeze({ x, z, r });

// ---- the water --------------------------------------------------------------------------------------------------------------------------
// The lake is a rectangle with round holes of land: discs that cross its rim make the capes and bays of the shore (they must not touch one another), the one inside is Reed Island.
export const REED_ISLAND = disc([-9, -3, 3.8]);
export const CAPES = Object.freeze([
  [-27, 10, 6], [-27, -15, 6], [21, -15, 6], [21, 10, 5], // the four corners
  [-14, 11.5, 4.5], [12, 10.8, 3], // the camp shore
  [-11, -16, 5], [6, -16.5, 5.5], // the far shore
  [-28, -3, 5], [22, -2, 5], // west and east
].map(disc));
export const JETTY = Object.freeze({ minX: 2.7, maxX: 5.3, minZ: -0.5, maxZ: 11.5 }); // the dry boards out into the lake (a water deck)
export const CANOE = Object.freeze({ x: 6.7, z: 1.2, yaw: 0.12 }); // moored by the jetty's end, the paddle across it (the ride is a later slice)
export const LAKE = Object.freeze({
  id: 'lake', kind: /** @type {'rect'} */ ('rect'), minX: -27, maxX: 21, minZ: -15, maxZ: 10,
  islands: Object.freeze([REED_ISLAND, ...CAPES]), decks: Object.freeze([JETTY]),
});
// The fen's pools: shallow all through (shallow = r: a cat wades in), so nothing there is a wall.
export const POOLS = Object.freeze([[-16, -28, 6], [14, -28, 5.5], [-6, -34, 2.8], [8, -35, 2.4], [26, -32, 4], [-27, -31, 3.2], [-8, -23, 1.8]]
  .map(([x, z, r], i) => Object.freeze({ id: `fen-pool-${i + 1}`, kind: /** @type {'circle'} */ ('circle'), x, z, r, shallow: r })));
export const lakefenWaters = () => [LAKE, ...POOLS];

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => Object.freeze({ w, segs: Object.freeze(segs.map((s) => Object.freeze(s))) });
export const PATHS = Object.freeze([
  group(3, [[4, 38, 4, 19]]), // the camp trail: in from the south edge to the camp
  group(2.4, [[4, 19, 4, 11]]), // down to the jetty
  group(2, [[4, 19, 29, 19], [29, 19, 29, -19], [29, -19, 0, -19.5]]), // the east way round: along the camp shore, up the east side, back along the far shore
  group(2, [[4, 19, -22, 19], [-22, 19, -33, 10], [-33, 10, -33, -12], [-33, -12, -23, -20], [-23, -20, 0, -19.5]]), // the west way round
]);
export const BOARDWALK = Object.freeze({ x: 0, minZ: -32, maxZ: -19.5, w: 2 }); // planks into the fen, from the far shore path to the dark lantern

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const segGap = (/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly number[]} */ [ax, az, bx, bz]) => {
  const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
};
const JETTY_X = (JETTY.minX + JETTY.maxX) / 2;
/** How far (x, z) is past the nearest path's edge, the boardwalk and the jetty counted: negative means on one. */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = segGap(x, z, [BOARDWALK.x, BOARDWALK.minZ, BOARDWALK.x, BOARDWALK.maxZ]) - BOARDWALK.w / 2;
  best = Math.min(best, segGap(x, z, [JETTY_X, JETTY.minZ, JETTY_X, JETTY.maxZ]) - (JETTY.maxX - JETTY.minX) / 2);
  for (const g of PATHS) for (const s of g.segs) best = Math.min(best, segGap(x, z, s) - g.w / 2);
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the camp (the first landmark) -------------------------------------------------------------------------------------------------
export const FIRE = disc([11, 25, 1.1]);
export const LOGS = Object.freeze([[11, 28, 0], [14, 25, Math.PI / 2], [11.4, 22, 0.1]].map(([x, z, yaw]) => Object.freeze({ x, z, yaw }))); // seats round the fire; the west side is open to the trail
export const TENTS = Object.freeze([
  { x: 18, z: 25, yaw: -Math.PI / 2, colour: 0xc8693c }, // facing the fire
  { x: 15, z: 31.5, yaw: -2.45, colour: 0x3f7f86 },
  { x: -10, z: 29, yaw: 2.6, colour: 0xd0a23c },
].map((t) => Object.freeze(t)));
export const BLANKET_LINE = Object.freeze({ x: -6, z: 22.4, half: 2.4 }); // Marn's blanket, pegged on a line (a plain patchwork until the story)
export const CAMP_LANTERNS = Object.freeze([[2, 29], [6.2, 22.4], [1.8, 13], [14, 21.4], [-2.5, 22]].map(spot)); // lit, on posts
export const JETTY_LANTERNS = Object.freeze([[3, 0], [5, 5.5]].map(spot)); // lit, on the jetty's edge

// ---- the fen (the second landmark) ------------------------------------------------------------------------------------------------
export const DARK_LANTERN = spot([0, -33.2]); // Glim's big paper lantern, unlit: the boardwalk ends at it
export const FEN_LANTERNS = Object.freeze([[-1.5, -22], [1.5, -26], [-1.5, -30]].map(spot)); // small ones on posts beside the planks, unlit
export const SNAGS = Object.freeze([[-11, -34.5, 1.1], [19, -23.5, 0.9], [-23, -25, 0.8], [5, -29, 0.7]].map(([x, z, s]) => Object.freeze({ x, z, s }))); // bare dead trees

// ---- the trees: a ring of dark pines and willows near the edge, and a thin wood behind the camp -----------------------------------
const nearLake = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ pad) => x > LAKE.minX - pad && x < LAKE.maxX + pad && z > LAKE.minZ - pad && z < LAKE.maxZ + pad;
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = LAKEFEN_BOUNDS;
  if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) return false;
  if (pathGap(x, z) < 1.6 + r || nearLake(x, z, 1.5)) return false;
  if (POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 1 + r)) return false;
  if (Math.abs(x - LAKEFEN_SPAWN.x) < 16 && z > 14 && z < 36) return false; // the camp lawn: the arrival looks over it to the lake
  if (Math.hypot(x - FIRE.x, z - FIRE.z) < 7 || Math.hypot(x - DARK_LANTERN.x, z - DARK_LANTERN.z) < 5) return false;
  return !TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < 3.5);
}
export function ringTrees() {
  const rnd = mulberry32(0x1a4e);
  /** @type {{ x: number, z: number, s: number, kind: 'pine' | 'willow', hue: number }[]} */ const out = [];
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => {
    const kind = rnd() < 0.62 ? 'pine' : 'willow', hue = Math.round(rnd() * 100) / 100;
    if (!room(x, z, 0.5 * s) || out.some((t) => Math.hypot(t.x - x, t.z - z) < 2.4)) return;
    out.push(Object.freeze({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: Math.round(s * 100) / 100, kind, hue }));
  };
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 + (rnd() - 0.5) * 0.08;
    const c = Math.cos(a), s = Math.sin(a), k = Math.max(Math.abs(c), Math.abs(s));
    const d = 35.5 + (rnd() - 0.5) * 2.6;
    add((c / k) * d, (s / k) * d, 1 + rnd() * 0.7);
  }
  for (let i = 0; i < 40; i++) add((rnd() - 0.5) * 70, 14 + rnd() * 22, 0.8 + rnd() * 0.5);
  // Every spruce is the nature kit's crown (willows stay the plain ones: the kit's willow is being redrawn). The ones nearest the places the cat stands (arrival, camp, shores, jetty, fen) get the
  // kit's full shape (hero 1 is the nearest), the rest further back its LOW shape: one drawing style all round, never old cones beside new crowns.
  const seen = [[4, 33], [11, 26], [-4, 26], [29, 5], [-33, 0], [0, -20], [4, 8], [-18, -20], [29, -12], [-30, 22], [30, 24], [-8, -24], [14, -21], [36, -12], [-36, 12], [-12, 27], [20, 29], [-20, -30]];
  const dist = (/** @type {{ x: number, z: number }} */ t) => Math.min(...seen.map(([x, z]) => Math.hypot(t.x - x, t.z - z)));
  const rank = out.map((t, i) => ({ i, d: t.kind === 'pine' ? dist(t) : 1e9 })).filter((r) => r.d < 1e9).sort((p, q) => p.d - q.d || p.i - q.i).slice(0, HEROES);
  const hero = new Map(rank.map((r, k) => [r.i, k + 1]));
  return out.map((t, i) => Object.freeze({ ...t, hero: hero.get(i) ?? 0 }));
}
const HEROES = 13;
/** The quality as the kit's tier name. */
export function kitTier(/** @type {string | { bare?: boolean, rung?: number, name?: string } | null | undefined} */ q) {
  const lite = typeof q === 'string' ? q === 'lite' : !!q && (!!q.bare || (q.rung ?? 0) >= 5), low = typeof q === 'string' ? q === 'low' : !!q && (q.name === 'low' || (q.rung ?? 0) >= 3);
  return lite ? 'lite' : low ? 'low' : 'high';
}
export const KIT_SEED = Object.freeze({ near: 5, far: 6 });
/**
 * The spruces the nature kit draws at this quality, each with the set it is in. The kit's LOW keeps about half (hash01 of the place, seed + 91): on LOW those are the ones drawn and the others keep their
 * plain cone crown (the caller skips only what is listed). On HIGH the far set uses the kit's LOW shape for every tree (a hair of a centimetre's nudge picks the place that passes its test).
 * @returns {{ t: ReturnType<typeof ringTrees>[number], set: 'near' | 'far', x: number, z: number }[]}
 */
export function kitSpruces(/** @type {Parameters<typeof kitTier>[0]} */ q) {
  const tier = kitTier(q);
  if (tier === 'lite') return [];
  const kept = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ seed) => hash01(x, z, seed + 91) < 0.5;
  /** @type {{ t: ReturnType<typeof ringTrees>[number], set: 'near' | 'far', x: number, z: number }[]} */ const out = [];
  for (const t of ringTrees()) {
    if (t.kind !== 'pine') continue;
    const set = t.hero > 0 ? 'near' : 'far', seed = KIT_SEED[set];
    if (tier === 'low') { if (kept(t.x, t.z, seed)) out.push({ t, set, x: t.x, z: t.z }); continue; }
    if (set === 'near') { out.push({ t, set, x: t.x, z: t.z }); continue; }
    let x = t.x;
    for (let k = 0; k < 200 && !kept(x, t.z, seed); k++) x = t.x + 0.0004 * (k + 1);
    out.push({ t, set, x, z: t.z });
  }
  return out;
}

// ---- reeds and lily pads ------------------------------------------------------------------------------------------------------------------
/** Reed clumps: round the rims of the capes, the island and the pools, and the fen's own tussocks; never on a path, the jetty, by the canoe or at the dark lantern. */
export function reedClumps() {
  const rnd = mulberry32(0x2eed);
  /** @type {{ x: number, z: number, s: number }[]} */ const out = [];
  const B = LAKEFEN_BOUNDS;
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => {
    if (pathGap(x, z) < 0.5 || Math.hypot(x - CANOE.x, z - CANOE.z) < 3 || Math.hypot(x - DARK_LANTERN.x, z - DARK_LANTERN.z) < 2.2) return;
    if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ) return;
    out.push(Object.freeze({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: Math.round(s * 100) / 100 }));
  };
  for (const d of [REED_ISLAND, ...CAPES]) {
    for (let a = 0; a < Math.PI * 2; a += 1.5 / d.r) {
      const x = d.x + Math.cos(a) * (d.r - 0.15), z = d.z + Math.sin(a) * (d.r - 0.15), keep = rnd(), s = 0.7 + rnd() * 0.6;
      if (keep < 0.6 && x >= LAKE.minX && x <= LAKE.maxX && z >= LAKE.minZ && z <= LAKE.maxZ) add(x, z, s);
    }
  }
  for (const p of POOLS) {
    for (let a = 0; a < Math.PI * 2; a += 1.1 / p.r) {
      const keep = rnd(), s = 0.7 + rnd() * 0.8;
      if (keep < 0.55) add(p.x + Math.cos(a) * p.r, p.z + Math.sin(a) * p.r, s);
    }
  }
  for (let i = 0; i < 70; i++) add((rnd() - 0.5) * 66, -21 - rnd() * 16, 0.5 + rnd() * 0.5);
  return out;
}
export function lilyPads() {
  const rnd = mulberry32(0x111e);
  /** @type {{ x: number, z: number, r: number, flower: boolean }[]} */ const out = [];
  const add = (/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ spread, /** @type {number} */ n) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * spread, r = 0.22 + rnd() * 0.2, flower = rnd() < 0.18;
      out.push(Object.freeze({ x: Math.round((cx + Math.cos(a) * d) * 100) / 100, z: Math.round((cz + Math.sin(a) * d) * 100) / 100, r: Math.round(r * 100) / 100, flower }));
    }
  };
  for (const p of POOLS) add(p.x, p.z, p.r - 0.5, Math.round(p.r * 1.6));
  for (const [x, z] of [[-20, -8], [-1, -9], [14, -7], [14, 4], [-18, 3]]) add(x, z, 2.2, 7); // rafts of them on the lake
  return out;
}

// ---- everything solid -----------------------------------------------------------------------------------------------------------------
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** Trunks, snags, tents, the fire, the log seats and the posts, as { x, z, r } circles (the walk's colliders). Reeds and lily pads are not solid. */
export function lakefenColliders() {
  return [
    ...ringTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.35 * t.s) })),
    ...SNAGS.map((t) => ({ x: t.x, z: t.z, r: round2(0.3 * t.s) })),
    ...TENTS.map((t) => ({ x: t.x, z: t.z, r: 1.5 })),
    { x: FIRE.x, z: FIRE.z, r: FIRE.r },
    ...LOGS.map((l) => ({ x: l.x, z: l.z, r: 0.5 })),
    ...[-1, 1].map((k) => ({ x: BLANKET_LINE.x + k * BLANKET_LINE.half, z: BLANKET_LINE.z, r: 0.12 })),
    ...[...CAMP_LANTERNS, ...FEN_LANTERNS].map((l) => ({ x: l.x, z: l.z, r: 0.14 })),
    { x: DARK_LANTERN.x, z: DARK_LANTERN.z - 0.55, r: 0.2 },
  ];
}

// ---- the look (start: tuned from pictures): dusk, violet and never black (the review's section 5) ---------------------------------
export const LOOK = Object.freeze({
  top: 0x3a3f7a, horizon: 0xd8909a, // violet sky over a rose rim
  grass: 0x5f8a52, shore: 0x8a7a58, fen: 0x4f7a62, path: 0xb09874,
  water: 0x6a94cc, pool: 0x62a8a8,
  sunColor: 0xffb08a, sunIntensity: 0.85, hemiSky: 0xaab0ee, hemiIntensity: 0.9, groundDim: 0.8, envScale: 0.5, fogNear: 34, fogFar: 140,
});
// places of interest: never empty (every walk hides a gnome at one). Four, so there is no daily race: a race course through these would cross the lake.
export const LAKEFEN_POIS = Object.freeze([[9, 20], [4, 2], [0, -28], [-33, 0]].map(spot));
