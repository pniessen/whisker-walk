// =============================================================================
// WATTLE CREEK: THE PLAN (slice 1: the place). A red-earth bush place with a gum-tree creek and a billabong (about
// 92 x 80 m): the landing is on the bank of the dry creek at the west, a tilted craggy bluff (Leaning Rock) stands in
// the north-west, an 18 x 10 m billabong in a bend of the creek to the south-west, twelve blue gums in the north-east,
// and a small cattle-station corner in the south-east. The walk: from the Crossing east across the red plain to the
// Station corner, a north spur to the gum grove, and the dry creek bed as the second long line from the north-west
// corner down to the billabong. Pure data and pure functions (no THREE, no clock, no Math.random; the scatters use
// seeded streams). North is -z, east is +x, metres. "Wattle Creek" is our own made-up name; no real place, street,
// person or building is named. Cultural care (the spec's section 2 is binding): no rock that copies the famous red
// rock of central Australia (our own tilted craggy bluff, never climbed, no rock art, no dot or Dreaming painting
// styles, no ceremony, no didgeridoo or boomerang props), no Aboriginal-language words as names, no trademarked
// songs or characters, no brands, no flag symbols (the night sky is round white dots, a later slice), no snakes,
// spiders, crocodiles, dingoes or fire, no people. The water is shallow and wadeable, never a barrier.
//
//   N: tall dry grass along the north edge; far flat cards in fog (two ridges of hills and a single far windmill, 0 walkable)
//   ========================================================================= THE RED PLAIN =================================================================
//   LEANING ROCK (-25, -28)          the dry creek bed (6 m pale sand, NW corner -> billabong)      THE BLUE GUM GROVE (30, -28)
//   the tilted bluff, 14 m, cleft,   ~ the second long line ~                                        twelve tall blue gums, koalas asleep
//   rock pool at its foot, boulder ring      |                                                      in forks (1.8-2.4 m up), a fallen log
//   THE BILLABONG (-22, 26), 18 x 10 m      |                                   THE STATION CORNER (30, 24): tin-roofed homestead (no door),
//   an 18 x 10 m pool in a bend, wade only,  |                                   windmill, water tank, trough, 20 x 12 m yard, drum letter box
//   muddy ring level with the plain          |                                   ~ a worn track from the Crossing, east across the plain, on to the Station ~
//   THE CREEK CROSSING (-38, 4): the spawn, the balloon's landing on the bank        |
//   ~ low stone and wire fences on the south and east edges; the west edge is the creek bank ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const AUSTRALIA_NAME = 'Wattle Creek'; // our own made-up name: no real place, street, person or building is named anywhere a child sees
export const AUSTRALIA_BOUNDS = Object.freeze({ minX: -46, maxX: 46, minZ: -40, maxZ: 40 }); // about 92 x 80 m, the spec's size
export const AUSTRALIA_SPAWN = Object.freeze({ x: -38, z: 4 }); // the Creek Crossing, the west edge, on the bank of the dry creek bed, the plain in view, east

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the ground and the edges -------------------------------------------------------------------------------------------------------------------------------------------------------------
export const GROUND = freeze({ red: true, plain: true, heightfield: true, maxSwell: 2.5 }); // gently rolled red earth: one vertex-coloured heightfield (0 extra meshes); the highest ground is a 2.5 m swell
export const EDGES = freeze({ south: 'fence', east: 'fence', north: 'grass', west: 'creekbank', drop: false }); // low stone and wire fences on the south and east (the Market's edge-strip way), tall dry grass on the north, the creek bank on the west; no drop anywhere

// ---- the water (shallow and wadeable, never a barrier) ----------------------------------------------------------------------------------------------------------------------------------------------------
export const CREEK = freeze({ width: 6, points: freeze([[-41, -36], [-41, -20], [-38, -12], [-24, -10], [-16, 0], [-17, 12], [-16, 18]].map((p) => freeze(p))), slopeMax: 0.17 }); // the dry creek bed: a 6 m wide pale-sand channel from the north-west corner, running west of the bluff, bending east below its foot, down to the billabong, sloped under 10 degrees on both sides, always walkable
export const BILLABONG = freeze({ x: -22, z: 26, rx: 9, rz: 5, depth: 0.6, ring: true }); // an 18 x 10 m pool left in a bend of the creek, wade only (0.6 m deep at most), its muddy ring level with the plain (no dig, no drop); it fills in beat 3 (a later slice): a flat disc that grows radially, never rises over walking ground
export const ROCK_POOL = freeze({ x: -25, z: -16, // was z -22.5, inside the bluff's footprint (z -35 to -21) and so walled in; moved south of its wall by slice 1
 rx: 3, rz: 1.5, depth: 0.3, wade: true }); // the rock pool (6 x 3 m, 0.3 m deep, wade-only) in the shaded hollow at the foot of the bluff, inside the boulder ring: the seep point of beat 3 (a later slice)

// ---- the landmarks: positions only -----------------------------------------------------------------------------------------------------------------------------------------------------------
export const LEANING_ROCK = freeze({ x: -25, z: -28, h: 14, w: 22, d: 14, cleft: true, hollow: true, boulders: 5, lowBoulder: 1.2 }); // the tilted, cracked, craggy bluff: 14 m high, footprint about 22 x 14 m, a cleft you can see into, a shaded hollow at its foot, ringed by boulders and a ghost gum; NEVER climbed (a continuous collider), never a smooth dome, never the horizon
export const GROVE = freeze({ x: 30, z: -28, gums: 12, koalas: 4, log: true }); // the Blue Gum Grove, north-east: twelve tall blue gums with large crowns, four koalas asleep in forks at 1.8 to 2.4 m up (always in a tree, never reachable), leaf litter, dappled shade, a bench-like fallen log; the place to rest
export const STATION = freeze({ x: 30, z: 24, homestead: true, veranda: true, door: false, windmill: true, tank: true, trough: true, yardW: 20, yardD: 12, cows: 2, letterBox: true }); // the Station corner, south-east: a small tin-roofed homestead with a veranda (no door to enter), a windmill (our own simple four-vane shape), a round water tank, a trough, a 20 x 12 m rail yard with two cows (slice 2), an old drum on a post as a letter box (no brand); a stop on the way, not a goal
export const HORIZON = freeze({ ridges: 2, windmill: true, cards: true, fog: true, walkable: false }); // far flat cards in fog: two ridges of hills and a single far windmill; 0 walkable

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-38, 4, 20, 4]]), // the worn track from the Crossing, east across the red plain (wider at the start, so the spawn is at least 1 m inside its edge)
  group(2.4, [[20, 4, 30, 14], [30, 14, 30, 24]]), // on to the Station corner
  group(2.4, [[20, 4, 30, -12], [30, -12, 30, -28]]), // the short path north to the Blue Gum Grove
  group(2.4, [[-41, -36, -41, -20], [-41, -20, -38, -12]]), // the dry creek bed's west line, from the north-west corner down, west of the bluff (the second long line)
  group(2.4, [[-38, -12, -24, -10], [-24, -10, -16, 0], [-16, 0, -17, 12], [-17, 12, -16, 18]]), // the creek bed's bend, east below the bluff's foot, down to the billabong
]);

/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

/** Is (x, z) in the billabong, the rock pool or the dry creek bed? The pool and the billabong are wade-only (never a barrier); the creek bed is dry (a pale-sand channel, always walkable, so never "in water"); a point on a path is never "in water". */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (onPath(x, z)) return false; // the dry creek bed is walkable ground: a point on it is never "in water"
  const B = BILLABONG;
  if (((x - B.x) / B.rx) ** 2 + ((z - B.z) / B.rz) ** 2 <= 1) return true; // the billabong's ellipse
  const P = ROCK_POOL;
  if (((x - P.x) / P.rx) ** 2 + ((z - P.z) / P.rz) ** 2 <= 1) return true; // the rock pool at the bluff's foot
  return false;
}

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('crossing', -38, 4, 6, 'The Creek Crossing'),
  Z('rock', -25, -28, 13, 'Leaning Rock'),
  Z('billabong', -22, 26, 10, 'The Billabong'),
  Z('grove', 30, -28, 10, 'The Blue Gum Grove'),
  Z('station', 30, 24, 11, 'The Station Corner'),
  Z('plain', 4, 9, 10, 'The Red Plain'), // the mob grazes here (a later slice): the plain's centre, (4, 6) to (14, 12)
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded scatters: ghost gums, tussocks, termite mounds, dry shrubs, the boulder ring --------------------------------------------------------------------------------------------
const GUM = freeze([0xd8d4c8, 0xcfc9ba]); // the ghost gums' white trunks; the crowns are grey-green
const CROWN = freeze([0x7d8f6a, 0x8a9c76]); // the blue gums' grey-green crowns
const TUSSOCK = freeze([0x9aa87a, 0xa8b487]); // the grey-green tussocks
const MOUND = freeze([0xa86f4a, 0xb57a52]); // the termite mounds' red earth
const SHRUB = freeze([0x8a9c76, 0x9aa87a]); // the dry shrubs
/** Is (x, z) within a metre of the dry creek bed's channel? */
function nearCreek(/** @type {number} */ x, /** @type {number} */ z) {
  for (let i = 0; i < CREEK.points.length - 1; i++) {
    const [ax, az] = CREEK.points[i];
    const [bx, bz] = CREEK.points[i + 1];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    if (Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) <= CREEK.width / 2 + 1) return true;
  }
  return false;
}

/** Where a scatter may stand: inside the bounds, clear of the paths, the water, the channel, the bluff, the landmarks and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = AUSTRALIA_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false; // the rim
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the tracks and paths
  if (inWater(x, z)) return false; // nothing stands in the water
  if (nearCreek(x, z)) return false; // nothing stands in the channel: a scatter in it would trap her against the bank
  if (x > LEANING_ROCK.x - LEANING_ROCK.w / 2 - 1 && x < LEANING_ROCK.x + LEANING_ROCK.w / 2 + 1 && z > LEANING_ROCK.z - LEANING_ROCK.d / 2 - 1 && z < LEANING_ROCK.z + LEANING_ROCK.d / 2 + 1) return false; // the bluff and its boulder ring stay clear
  if (Math.hypot(x - STATION.x, z - STATION.z) < 12 + r) return false; // the Station corner's yard stays clear
  if (Math.hypot(x - GROVE.x, z - GROVE.z) < 3 + r) return false; // the grove's own trees are placed, not scattered into it
  if (Math.hypot(x - AUSTRALIA_SPAWN.x, z - AUSTRALIA_SPAWN.z) < 3) return false;
  return true;
}
export function ghostGums() {
  const rnd = mulberry32(0x4a11);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 800 && out.length < 4; i++) { // a few ghost gums on the plain: white trunks, the only pale things in the red earth
    const x = -44 + rnd() * 88, z = -38 + rnd() * 76;
    const s = 1.6 + rnd() * 0.8;
    if (!room(x, z, 1.2 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 1.2 * s + 1.2 * p.s + 4)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GUM[Math.floor(rnd() * GUM.length)] }));
  }
  return out;
}
export function groveGums() {
  const rnd = mulberry32(0x5b22);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 900 && out.length < GROVE.gums; i++) { // the twelve tall blue gums of the grove
    const a = rnd() * Math.PI * 2, rr = 3 + rnd() * 10; // a ring of 3 to 13 m: a 9 m disc with whole crowns kept clear was too tight for twelve (the plan placed only four)
    const x = GROVE.x + Math.cos(a) * rr, z = GROVE.z + Math.sin(a) * rr;
    const s = 2 + rnd() * 0.8;
    if (!room(x, z, 0.8 * s)) continue; // the trunk's room; the crown may overhang a path
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < s + p.s + 0.4)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: CROWN[Math.floor(rnd() * CROWN.length)] }));
  }
  return out;
}
export function tussocks() {
  const rnd = mulberry32(0x6c33);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 900 && out.length < 40; i++) { // the grey-green tussocks on the plain (instanced quads)
    const x = -44 + rnd() * 88, z = -38 + rnd() * 76;
    const s = 0.5 + rnd() * 0.5;
    if (!room(x, z, 0.5 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.5 * s + 0.5 * p.s + 0.8)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: TUSSOCK[Math.floor(rnd() * TUSSOCK.length)] }));
  }
  return out;
}
export function mounds() {
  const rnd = mulberry32(0x7d44);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 700 && out.length < 12; i++) { // the twelve termite mounds (instanced)
    const x = -44 + rnd() * 88, z = -38 + rnd() * 76;
    const s = 0.6 + rnd() * 0.6;
    if (!room(x, z, 0.7 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.7 * s + 0.7 * p.s + 1.5)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: MOUND[Math.floor(rnd() * MOUND.length)] }));
  }
  return out;
}
export function shrubs() {
  const rnd = mulberry32(0x8e55);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 700 && out.length < 14; i++) { // a few dry shrubs
    const x = -44 + rnd() * 88, z = -38 + rnd() * 76;
    const s = 0.5 + rnd() * 0.4;
    if (!room(x, z, 0.5 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.5 * s + 0.5 * p.s + 1)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: SHRUB[Math.floor(rnd() * SHRUB.length)] }));
  }
  return out;
}
export function boulderRing() {
  const rnd = mulberry32(0x9f66);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  const L = LEANING_ROCK;
  for (let i = 0; i < 300 && out.length < L.boulders; i++) { // the boulder ring around the bluff's foot: a few boulders on the south and east, never a closed wall (the north and west stay open)
    const a = rnd() * Math.PI * 2;
    if (Math.cos(a) < -0.2) continue; // the west stays open: the channel runs there
    const x = L.x + Math.cos(a) * (L.w / 2 + 1.5 + rnd() * 0.5), z = L.z + Math.sin(a) * (L.d / 2 + 1.5 + rnd() * 0.5);
    const s = 0.7 + rnd() * 0.7;
    if (!room(x, z, 0.8 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.8 * s + 0.8 * p.s + 1)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
  }
  return out;
}
export function leafLitter() {
  const rnd = mulberry32(0xa077);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  for (let i = 0; i < 400 && out.length < 10; i++) { // the grove's leaf litter and the Crossing's drift of dry leaves
    const x = -44 + rnd() * 88, z = -38 + rnd() * 76;
    const s = 0.4 + rnd() * 0.4;
    if (!room(x, z, 0.4 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.4 * s + 0.4 * p.s + 0.8)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
  }
  return out;
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The bluff (a rectangle she can never climb: a continuous wall), its boulder ring, the grove's gums, the Station's buildings and yard walls, the ghost gums, the termite mounds and the fallen log as { x, z, r } circles; the water (wade-only), the windmill (its post is thin, the blades are above her), the trough, the tank and the paths are not solid on the walking ground, so these are the only solid structures; nothing solid stands on a path. */
export function australiaColliders() {
  const out = [];
  const L = LEANING_ROCK; // the bluff: a wall all round its footprint (never climbed); the cleft and the hollow are drawn, and the foot is walkable ground around it
  const hw = L.w / 2 + 0.4, hd = L.d / 2 + 0.4;
  const along = (/** @type {number} */ a, /** @type {number} */ b) => { const n = Math.ceil((b - a) / 1.4); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); }; // evenly spaced from end to end, never over 1.4 m apart: two r 0.7 circles then always touch, so no gap a cat can slip through (the old stepping left a 0.8 m gap in both side walls)
  for (const x of along(-hw, hw)) { out.push({ x: round2(L.x + x), z: round2(L.z - hd), r: 0.7 }); out.push({ x: round2(L.x + x), z: round2(L.z + hd), r: 0.7 }); }
  for (const z of along(-hd, hd).slice(1, -1)) { out.push({ x: round2(L.x - hw), z: round2(L.z + z), r: 0.7 }); out.push({ x: round2(L.x + hw), z: round2(L.z + z), r: 0.7 }); }
  for (const b of boulderRing()) out.push({ x: b.x, z: b.z, r: round2(0.7 * b.s) }); // the boulder ring
  for (const g of groveGums()) out.push({ x: g.x, z: g.z, r: round2(0.8 * g.s) }); // the grove's gums: trunks she can walk around
  out.push({ x: GROVE.x + 3, z: GROVE.z + 3, r: 1.2 }); // the bench-like fallen log in the grove
  const S = STATION;
  out.push({ x: S.x + 4, z: S.z - 4, r: 2.5 }); // the homestead's shell (tin-roofed, veranda, no door to enter)
  out.push({ x: S.x - 6, z: S.z - 4, r: 0.8 }); // the windmill's post: in the yard's north-west, clear of everything (the four-vane blades are above her, a later slice)
  out.push({ x: S.x - 10, z: S.z + 2, r: 1.5 }); // the round water tank: the yard's west side, a wide gap from the windmill
  out.push({ x: S.x + 2, z: S.z + 8, r: 1.2 }); // the trough: in the yard's south, clear of the track that ends at the yard
  out.push({ x: S.x + 8, z: S.z + 6, r: 0.4 }); // the drum letter box on its post
  for (const g of ghostGums()) out.push({ x: g.x, z: g.z, r: round2(0.6 * g.s) }); // the ghost gums
  for (const m of mounds()) out.push({ x: m.x, z: m.z, r: round2(0.6 * m.s) }); // the termite mounds
  return out;
}

// ---- the look (a warm, low, dusty haze; red earth and white trunks; no shimmer pass, no distortion) --------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xd8c9a8, horizon: 0xe8dcc0, // a warm, low, dusty haze: the far cards dissolve into it
  earth: 0xb5623e, earthShade: 0x9a4f33, sand: 0xd9c9a0, // the red plain, the pale-sand creek bed
  gum: 0xd8d4c8, crown: 0x7d8f6a, // the ghost gums' white trunks, the blue gums' grey-green crowns
  water: 0x7fb0ae, // the billabong's and the rock pool's cool silver: shallow and wadeable
});
export const AUSTRALIA_POIS = freeze([
  [AUSTRALIA_SPAWN.x, AUSTRALIA_SPAWN.z], // the Creek Crossing: the spawn, the balloon's landing on the bank
  [LEANING_ROCK.x + 6, LEANING_ROCK.z + 9], // Leaning Rock's foot: the cleft you can see into, the shaded hollow
  [ROCK_POOL.x, ROCK_POOL.z + 2.4], // the rock pool's doorstep, in the hollow at the bluff's foot
  [BILLABONG.x, BILLABONG.z - BILLABONG.rz - 1], // the billabong's muddy ring, its north bank
  [GROVE.x, GROVE.z + 2], // the Blue Gum Grove: the fallen log to rest on
  [STATION.x - 6, STATION.z - 1], // the Station corner: the homestead's veranda side
  [4, 9], // the red plain's centre: where the mob grazes (a later slice)
  [-38, -12], // the dry creek bed's bend, west of the bluff
].map(([x, z]) => freeze({ x, z })));
