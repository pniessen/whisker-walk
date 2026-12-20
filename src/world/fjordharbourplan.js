// =============================================================================
// FJORD HARBOUR: THE PLAN (slice 1: the place). A rowing world between rock walls (walkable box 70 x 140 m, north
// is -z): the fjord's water runs north between 18 to 24 m rock walls, 8 to 30 m wide; the village sits on the south
// shore (four painted wooden houses, a boathouse, three drying racks); the jetty is the arrival; Echo Narrows pinches
// the water to 8 m; the shelf path climbs the west wall (about 80 m, 1 in 16, a stone lip on the water side) to
// Curtain Ledge behind Curtain Fall; Float Cove sits behind a rock tooth and is reached only by the boat (no path
// goes there, so it is a landmark, not a walking POI); Thread Fall is thin on the east, the Great Fall caps the head.
// The sky is a fixed blue hour (a low rose band under deep blue, warm windows); the horizon is two flat blue ridge
// layers beyond the Great Fall, in fog. Pure data and pure functions (no THREE, no clock, no Math.random; the
// scatters use seeded streams). No real place, street, person or building is named; the village is made up and the
// cast is animals only (the spec's section 2 is binding: no Sami content, no reindeer, no real fjord's name, no
// flags, no church copy). The life, the story and the jobs are later slices.
//
//   N: the Great Fall caps the head (z -63); two flat blue ridge layers beyond it, in fog (0 walkable)
//   THE WEST WALL (18 to 24 m rock, drawn past the walkable line): the shelf path climbs it to CURTAIN LEDGE (-16, -26)
//        behind Curtain Fall (z -24); the ledge is the shelf path's end, a stone lip keeps her off the water side
//   ECHO NARROWS (z -4): the walls pinch the water to 8 m; a meow comes back twice (a later slice)
//   THE EAST WALL (18 to 24 m rock): Thread Fall (thin, z 17) comes down it; an east shore path looks at it
//   FLOAT COVE (21, -38): behind a rock tooth, boat only — a small beach, an arch, glass net floats (a landmark)
//   ================= THE VILLAGE, south shore (z 42..68): four painted houses, a boathouse, three drying racks =================
//   THE JETTY (0, 45): the arrival, a deck over the water's edge; SPAWN on the jetty's land side, the village ahead
//   ~ the village meadow and shore paths are flat; the drystone wall and a flat far card of open sea are south ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const FJORDHARBOUR_NAME = 'Fjord Harbour'; // a working name: no real place, person, fjord or building is named anywhere a child sees
export const FJORDHARBOUR_BOUNDS = Object.freeze({ minX: -35, maxX: 35, minZ: -70, maxZ: 70 }); // the walkable box 70 x 140 m, as the spec's section 3.1 says
export const FJORDHARBOUR_SPAWN = Object.freeze({ x: 0, z: 46 }); // on the jetty's land side, 1 m inside its edge, the village and the water's head in view

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the ground and the edges -------------------------------------------------------------------------------------------------------------------------------------------------------------
export const GROUND = freeze({ heightfield: true, meadow: true, rock: true, rise: 0 }); // the village meadow and shore are flat; the shelf path climbs 5 m up the west wall
export const EDGES = freeze({ north: 'great-fall-and-fog', east: 'rock-wall', west: 'rock-wall', south: 'drystone-wall-and-sea-card', wallHeightMin: 18, wallHeightMax: 24, drop: false }); // rock walls 18 to 24 m east and west, drawn past the walkable line; the Great Fall and fog north; a drystone wall then a flat far card of open sea south; the walls are drawn data here, never a drop

// ---- the water: the fjord runs north between the walls, 8 to 30 m wide ---------------------------------------------------------------------------------------------------------------------------------
/** The water's half-width by z, as [z, halfWidth] keypoints, linearly between them: 30 m wide at the village, pinching to 8 m at Echo Narrows (z -4), widening again to the Great Fall. */
const WIDTH = /** @type {[number, number][]} */ ([[44, 15], [30, 15], [6, 7], [-4, 4], [-14, 9], [-40, 9], [-55, 13], [-63, 13]]);
export const WATER = freeze({ fromZ: -63, toZ: 44, width: WIDTH }); // the fjord's water: one north-south channel; beyond it is boat water and the rock walls
/** The water's half-width at z (linear between the keypoints; 0 outside the channel's z range). */
export function halfWidth(/** @type {number} */ z) {
  if (z > WIDTH[0][0] || z < WIDTH[WIDTH.length - 1][0]) return 0;
  for (let i = 0; i < WIDTH.length - 1; i++) {
    const [z0, w0] = WIDTH[i], [z1, w1] = WIDTH[i + 1];
    if (z <= z0 && z >= z1) return w0 + ((z - z0) / (z1 - z0)) * (w1 - w0);
  }
  return 0;
}

// ---- the landmarks: positions only -----------------------------------------------------------------------------------------------------------------------------------------------------------
export const JETTY = freeze({ x: 0, z: 45, deck: true }); // the jetty at the arrival: a wooden deck over the water's edge; the spawn stands on its land side, the village and the water's head in view
export const HOUSES = freeze( // four painted wooden houses on the south shore (the spec: the village, z 42..68)
  /** @type {{ x: number, z: number, w: number, colour: string }[]} */ ([
    { x: -14, z: 58, w: 6, colour: 'ochre' },
    { x: -6, z: 62, w: 5, colour: 'paleblue' },
    { x: 4, z: 60, w: 6, colour: 'barnred' },
    { x: 13, z: 63, w: 5, colour: 'palegreen' },
  ].map((h) => freeze(h))));
export const BOATHOUSE = freeze({ x: -22, z: 52, w: 7, d: 5 }); // the boathouse by the village's west side: the boat waits inside (slice 2)
export const RACKS = freeze({ minX: 15, maxX: 25, minZ: 49, maxZ: 57, count: 3 }); // three drying racks at (15..25, 49..57): the village's job's racks (the job is a later slice)
export const NARROWS = freeze({ z: -4, wide: 8 }); // Echo Narrows: the walls pinch the water to 8 m; a meow comes back twice (a later slice)
export const SHELF_PATH = freeze({ from: freeze([-14, 56]), to: freeze([-16, -26]), long: 85, rise: 5, maxSlope: 0.08, lip: 0.3, hops: 2, hopMax: 1.4 }); // the shelf path up the west wall: about 85 m from the village lane's west end to Curtain Ledge (the spec's figure), 1 in 12.5 or less, with a stone lip of 0.3 m on the water side so she never falls; two hops of at most 1.4 m on the way
export const CURTAIN_LEDGE = freeze({ x: -16, z: -26, up: 5, behind: 'Curtain Fall' }); // Curtain Ledge: the shelf path's end, 5 m up, behind Curtain Fall; the stone lip keeps her off the water side
export const THREAD_FALL = freeze({ x: 15, z: 17, thin: true }); // Thread Fall: thin, on the east wall; seen from the east shore path
export const CURTAIN_FALL = freeze({ x: -15, z: -24, wide: 6 }); // Curtain Fall: on the west wall, 6 m wide; the ledge sits behind it
export const GREAT_FALL = freeze({ z: -63, wide: 26 }); // the Great Fall at the head: caps the north end; two flat blue ridge layers beyond it, in fog
export const FLOAT_COVE = freeze({ x: 21, z: -38, boatOnly: true, beach: true, arch: true, floats: 3 }); // Float Cove: behind a rock tooth, boat only — a small beach, an arch, glass net floats washed up. No path goes there, so it is a landmark, not a walking POI (the spec's section 3.1)
export const ROCK_TOOTH = freeze({ x: 15, z: -34, r: 2.5 }); // the rock tooth that hides the cove: the boat rows behind it (the tide changes the route, a later slice)

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[0, 46, 0, 56]]), // the village's spine: from the jetty's land side north through the meadow, between the houses
  group(2.4, [[0, 56, -14, 56], [0, 56, 13, 56]]), // the village lane: west to the boathouse, east to the racks' side
  group(2.4, [[-14, 56, -22, 52]]), // the boathouse's door: the lane's west end to the boathouse
  group(2.4, [[13, 56, 20, 52]]), // the racks' side: the lane's east end to the racks' south side
  group(2.2, [[0, 46, 0, 43.5]]), // the jetty's deck: from the spawn run south over the water's edge (the boat ties up here)
  group(2.4, [[-14, 56, -14, 40], [-14, 40, -13, 34]]), // the shelf path's foot: from the village lane's west end down to the west wall's foot
  group(2.4, [[-13, 34, -13, -26]]), // the shelf path itself: up the west wall, 5 m rise, to Curtain Ledge
  group(2.4, [[-13, -26, -16, -26]]), // the ledge's own strip: the shelf path's end to the ledge's seat behind Curtain Fall
  group(2.4, [[0, 56, 15, 44], [15, 44, 15, 17]]), // the east shore path: from the village's east side down the east bank to Thread Fall's lookout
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

/** Is (x, z) in the fjord's water? The water is one north-south channel whose half-width varies by z; a point on a path (the jetty's deck, a bank path) is dry ground and never "in water". The shore chain of rock colliders (below) keeps a swimmer in the shallows; beyond it is boat water. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (onPath(x, z)) return false;
  return Math.abs(x) <= halfWidth(z) && z >= WATER.fromZ && z <= WATER.toZ;
}

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('jetty', 0, 45, 6, 'The Jetty'),
  Z('village', 0, 58, 16, 'The Village'),
  Z('narrows', 0, -4, 6, 'Echo Narrows'),
  Z('ledge', -16, -26, 5, 'Curtain Ledge'),
  Z('cove', 21, -38, 6, 'Float Cove'),
  Z('greatfall', 0, -63, 10, 'The Great Fall'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the shore chain: rock colliders keep a swimmer in the shallows (the cave's bank pattern) --------------------------------------------------------------------------------------------
/** A chain of rock circles along each bank, just inside the water's edge, so a swimmer cannot reach the deep water's middle; the gaps are where the shore paths and the jetty meet the water. */
export function shoreChain() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (let z = WATER.toZ - 1; z >= WATER.fromZ + 1; z -= 0.8) { // 0.8 m spacing: the gap between two shore rocks stays under the cat's 0.7 m opening budget
    const w = halfWidth(z);
    if (w <= 0) continue;
    // the west bank: a gap where the shelf path's foot and the ledge's lip meet the water (z 34..40 and z -26..-20)
    if (!((z > 33 && z < 41) || (z > -27 && z < -19))) out.push({ x: round2(-w + 0.8), z: round2(z), r: 0.9 });
    // the east bank: a gap where the east shore path meets the water (z 17..24) and at the cove's mouth (z -34..-42)
    if (!((z > 16 && z < 25) || (z > -43 && z < -33))) out.push({ x: round2(w - 0.8), z: round2(z), r: 0.9 });
  }
  return out;
}

// ---- the seeded scatters: meadow grass tufts and a few shore stones ----------------------------------------------------------------------------------------------------------------------------------
const TUFT = freeze([0x8a9c76, 0x7d8f6a]); // the meadow's grass tufts
const STONE = freeze([0x9a9a92, 0x8a8a82]); // a few shore stones
/** Where a scatter may stand: inside the bounds, clear of the paths, the water, the shore chain, the houses, the boathouse, the racks, the jetty and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = FJORDHARBOUR_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false; // the edge band
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the paths
  if (inWater(x, z)) return false; // nothing stands in the water
  if (Math.abs(x) < halfWidth(z) + 1.5 + r && z >= WATER.fromZ - 1 && z <= WATER.toZ + 1) return false; // the banks stay clear of the water's edge
  for (const h of HOUSES) if (Math.abs(x - h.x) < h.w / 2 + 1.5 + r && Math.abs(z - h.z) < h.w / 2 + 1.5 + r) return false; // the houses stay clear
  if (Math.abs(x - BOATHOUSE.x) < BOATHOUSE.w / 2 + 1.5 + r && Math.abs(z - BOATHOUSE.z) < BOATHOUSE.d / 2 + 1.5 + r) return false; // the boathouse stays clear
  if (x > RACKS.minX - 1.5 - r && x < RACKS.maxX + 1.5 + r && z > RACKS.minZ - 1.5 - r && z < RACKS.maxZ + 1.5 + r) return false; // the racks stay clear
  if (Math.hypot(x - JETTY.x, z - JETTY.z) < 4 + r) return false; // the jetty stays clear
  if (Math.hypot(x - FJORDHARBOUR_SPAWN.x, z - FJORDHARBOUR_SPAWN.z) < 3) return false;
  return true;
}
export function grassTufts() {
  const rnd = mulberry32(0x8f66);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  for (let i = 0; i < 900 && out.length < 24; i++) {
    const x = -33 + rnd() * 66, z = -68 + rnd() * 136;
    const s = 0.4 + rnd() * 0.4;
    if (!room(x, z, 0.5 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.5 * s + 0.5 * p.s + 1)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: TUFT[Math.floor(rnd() * TUFT.length)] }));
  }
  return out;
}
export function shoreStones() {
  const rnd = mulberry32(0x9077);
  /** @type {{ x: number, z: number, s: number }[]} */
  const out = [];
  for (let i = 0; i < 700 && out.length < 12; i++) {
    const x = -33 + rnd() * 66, z = -68 + rnd() * 136;
    const s = 0.5 + rnd() * 0.7;
    if (!room(x, z, 0.6 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.6 * s + 0.6 * p.s + 1.5)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s) }));
  }
  return out;
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The four houses, the boathouse, the three drying racks (as { x, z, r } circles), the rock tooth that hides the cove, the shore chain's rocks and the shore stones as circles; the jetty's deck, the shelf path, the paths, the water and the Great Fall's pool are not solid, so these are the only solid structures; nothing solid stands on a path, and the rock walls are drawn data (EDGES), not colliders. */
export function fjordHarbourColliders() {
  const out = [];
  for (const h of HOUSES) out.push({ x: h.x, z: h.z, r: round2(h.w * 0.5) }); // the four painted houses: one storey, pitched roofs
  out.push({ x: BOATHOUSE.x, z: BOATHOUSE.z, r: round2(BOATHOUSE.w * 0.5) }); // the boathouse: 7 x 5 m held by one circle
  for (let i = 0; i < RACKS.count; i++) { // the three drying racks: posts with crossbars, low, seen over the rail
    const x = RACKS.minX + 2 + i * 4, z = RACKS.minZ + 3;
    out.push({ x: round2(x), z: round2(z), r: 0.5 });
  }
  out.push({ x: ROCK_TOOTH.x, z: ROCK_TOOTH.z, r: ROCK_TOOTH.r }); // the rock tooth that hides Float Cove: the boat rows behind it
  for (const c of shoreChain()) out.push(c); // the shore chain: keeps a swimmer in the shallows
  for (const s of shoreStones()) out.push({ x: s.x, z: s.z, r: round2(0.5 * s.s) }); // the few shore stones: low stones, not rails; the self-check's post-gap warning names them (results/T19.md)
  return out;
}

// ---- the look (a fixed blue hour: a low rose band under deep blue, warm windows in the houses; the aurora is dropped) ---------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x2e4a7a, horizon: 0xd9a0a0, // the blue hour: deep blue above, a low rose band at the horizon
  rock: 0x6a7280, rockShade: 0x565e6c, // the fjord's rock walls, both sides
  house: 0xc47a5a, houseBlue: 0x6a8fc4, houseGreen: 0x7d9c64, // the painted houses: ochre, pale blue, pale green (barn red is the third)
  water: 0x3a6a8a, // the fjord's deep water: cool blue, never a glow
  spray: 0xe8eef2, // the falls' pooled spray: a soft fade, never a wall
});
export const FJORDHARBOUR_POIS = freeze([
  [FJORDHARBOUR_SPAWN.x, FJORDHARBOUR_SPAWN.z], // the spawn: on the jetty's land side
  [JETTY.x, JETTY.z], // the jetty: the arrival, the boat ties up here
  [0, 56], // the village lane: between the houses
  [BOATHOUSE.x, BOATHOUSE.z], // the boathouse: the boat waits inside
  [RACKS.minX + 4, RACKS.minZ + 3], // the drying racks: the village's job's racks
  [0, -4], // Echo Narrows: the walls pinch the water to 8 m
  [-16, -26], // Curtain Ledge: the shelf path's end, behind Curtain Fall
  [15, 17], // Thread Fall: thin, on the east wall, seen from the east shore path
  [21, -34], // Float Cove's mouth: the boat rows behind the rock tooth to the cove (the cove itself is boat-only, a landmark)
].map(([x, z]) => freeze({ x, z })));
