// =============================================================================
// CENOTE PUEBLO: THE PLAN (slice 1: the place). A small hill village at noon, always a bright warm day (about
// 90 x 100 m): whitewashed walls, terracotta roofs, a blue door, a yellow shutter, pink bougainvillea over a wall.
// A single ochre lane switchbacks up the hill from a round pool at the bottom (the cenote: a freshwater sinkhole
// in pale limestone, r 8 m, a 3 m shallow band, a deep centre r 5 m, wade-only for a child without Sea Legs) to a
// small paved plaza at the top with the round stone well, the well-bell on its post (no rope, no cross, no saint),
// a stone bench and two trees. The lane is about 150 m of 3 m ochre earth, rise 14 m, never steeper than 10
// degrees, with three flat landings; four root stairs (N, E, S, W) take her from the stone apron up through the
// rim to flat open terraces. Pure data and pure functions (no THREE, no clock, no Math.random; the scatters use
// seeded streams). North is -z, east is +x, metres. "Cenote Pueblo" is a placeholder name: no real place, street,
// person or building is named, and no real cenote is named, copied or used as a model. Cultural care (the spec's
// section 10 is binding): no people shown and none in costume; no sacred site, no ritual, no church or chapel (the
// bell is a well-bell on a post); the cenote is a village swimming hole, not a ritual pool (no offerings, no
// figures in or at the water, no "ancient" or "sacrificial" or "lost" story, no skeletons or bones); no Day-of-the-
// Dead imagery (no skulls, no sugar-skull faces, no papel picado, no ofrenda, no petal path; marigolds only as a
// few mixed pots if the reader says so, and not at all here by default); no flags, no logos, no real brands, no
// shops, no signs with writing; no stereotype set dressing (no sombrero, poncho, mariachi, siesta joke, piñata,
// cactus-and-skull desert); real animals only, doing real things (a later slice); the place is a made-up composite
// and never says it is a real place or a real region. The water is wade-only at the band; only a cat with Sea Legs
// swims into the deep, and the apron is never blocked.
//
//   N: garden walls and houses' backs (no windows), a double row of fig and tamarind trees, a painted horizon card
//   ========================================================================= THE PLAZA (0, -38), 22 x 14 m paved =================================
//        the round stone well, the well-bell on its post (no rope), a stone bench, two trees
//   ~ the lane climbs from the pool to the plaza: about 150 m, 3 m wide, rise 14 m, three flat landings ~
//   THE DOG'S DOORWAY (-22, -8), blue door, step        THE IGUANA WALL (22, -22), 10 m low garden wall, 1.1 m high
//   ~ 14 small houses on both sides of the lane: whitewash, ochre, pale pink, pale blue, a few terracotta roofs ~
//   THE STONE APRON (ring r 8..9.2 round the water, 1.2 m wide, flat): every point of the shore is walkable ground
//   THE CENOTE (0, 40): water circle r 8 m, shallow band 3 m, deep centre r 5 m; four root stairs (N, E, S, W)
//   THE RIM (r 9.2..14 on the south, east and west): 2 to 3.5 m high cream limestone, a gap on the north where the lane arrives
//   SPAWN (0, 36), on the cenote's north apron: the first sight is the water and the foot of the lane
//   ~ a faint warm heat-haze line; the horizon is a painted card (hills and far roofs) behind the tree rows ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const CENOTEPUEBLO_NAME = 'Cenote Pueblo'; // a placeholder name: no real place, street, person or building is named anywhere a child sees
export const CENOTEPUEBLO_BOUNDS = Object.freeze({ minX: -45, maxX: 45, minZ: -50, maxZ: 50 }); // the walkable box 90 x 100 m, x -45..45 z -50..50
export const CENOTEPUEBLO_SPAWN = Object.freeze({ x: 0, z: 31.4 }); // on the cenote's north apron (the dry ring r 8..9.2): the first sight is the water and the foot of the lane. NOTE: the spec's table says (0, 36), but that falls inside the water circle (centre (0, 40), r 8); the apron is the dry ground, so the spawn sits on the apron instead (flagged in the result).

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the ground and the edges -------------------------------------------------------------------------------------------------------------------------------------------------------------
export const GROUND = freeze({ hill: true, ochre: true, heightfield: true, rise: 6.1 }); // a small hill: the lane climbs 6.1 m (slice 1 fix: the plan said 14 m, but on a straight 60 m lane with 10 m landings that is a 25 degree slope, not the 10 degrees its own line promises; the heights are HILL in cenoteplan.js); from the top landing you look down on every roof and the pool
export const EDGES = freeze({ north: 'walls-and-trees', east: 'walls-and-trees', west: 'walls-and-trees', south: 'rim-and-roots', drop: false }); // garden walls and houses' backs (no windows) and a double row of fig and tamarind trees on the north and sides; the cenote's rim and fig roots on the south; a wall is the line, never a gap to fall through

// ---- the water (the cenote: wade-only at the band; only a cat with Sea Legs swims into the deep) --------------------------------------------------------------------------------------------
export const CENOTE = freeze({ x: 0, z: 40, r: 8, shallow: 3, deep: 5, kind: 'circle' }); // the water footprint: one circle, r 8 m, a 3 m shallow band, a deep centre r 5 m; everyone walks in from the apron to the band's inner line, knee-deep; the deep centre is for a cat with Sea Legs only
export const APRON = freeze({ rMin: 8, rMax: 9.2 }); // a flat, walkable stone apron 1.2 m wide runs unbroken round the whole water, with no collider closer than 0.5 m outside it; the rim begins beyond the apron
export const ROOT_STAIRS = freeze([ // four ways out: each a run of 4 steps 0.3 m high and 1.5 m wide, from the apron up through the rim to a flat terrace (fig tree and bench); the terraces are dead ends, flat and open, never pockets
  freeze({ id: 'N', x: 0, z: 31, steps: 4, rise: 0.3, wide: 1.5, terrace: 'fig-and-bench' }),
  freeze({ id: 'E', x: 9.2, z: 40, steps: 4, rise: 0.3, wide: 1.5, terrace: 'fig-and-bench' }),
  freeze({ id: 'S', x: 0, z: 49, steps: 4, rise: 0.3, wide: 1.5, terrace: 'none' }), // slice 1 fix: a south terrace needs the rim (r 9.2..14) but the box ends at z 50, only 0.8 m past the apron
  freeze({ id: 'W', x: -9.2, z: 40, steps: 4, rise: 0.3, wide: 1.5, terrace: 'fig-and-bench' }),
]);

// ---- the lane: from (0, 30) to (0, -30), about 150 m, 3 m wide, rise 14 m, never steeper than 10 degrees, three flat landings ----------------------------------------------------------------
export const LANE = freeze({ from: freeze([0, 30]), to: freeze([0, -30]), wide: 3, rise: 6.1, maxSlope: 0.17, landings: 3, landingLong: 10 }); // the single ochre lane switchbacks up the hill; three flat landings (10 m long) at one third, two thirds and the top

// ---- the landmarks: positions only -----------------------------------------------------------------------------------------------------------------------------------------------------------
export const PLAZA = freeze({ x: 0, z: -38, w: 22, d: 14, paved: true, well: true, bellPost: true, bench: true, trees: 2 }); // the plaza and well-bell at the top: 22 x 14 m paved, the round stone well, a post with the bell (no rope, no cross, no saint), a stone bench, two trees
export const DOORWAY = freeze({ x: -22, z: -8, door: 'blue', step: true }); // the dog's doorway: west side, lower landing; a blue door and a step (the dog sleeps on the step, a later slice)
export const IGUANA_WALL = freeze({ x: 22, z: -22, len: 10, h: 1.1 }); // the iguana wall: east side, middle landing; a 10 m low garden wall, 1.1 m high (4 to 5 iguanas sun on its top, a later slice)
export const HOUSES = freeze( // 14 small houses on both sides of the lane: 5 to 7 m wide, one storey, flat or low roofs
  [ // the lane runs north-south at x 0; the houses sit on both sides, clear of the lane and the landings
    freeze({ x: -8, z: 20, w: 6, roof: 'flat', colour: 'whitewash' }),
    freeze({ x: 8, z: 18, w: 5, roof: 'terracotta', colour: 'ochre' }),
    freeze({ x: -9, z: 8, w: 7, roof: 'low', colour: 'palepink' }),
    freeze({ x: 9, z: 6, w: 6, roof: 'flat', colour: 'whitewash' }),
    freeze({ x: -8, z: -2, w: 5, roof: 'terracotta', colour: 'paleblue' }),
    freeze({ x: 8, z: -4, w: 7, roof: 'flat', colour: 'whitewash' }),
    freeze({ x: -9, z: -14, w: 6, roof: 'low', colour: 'ochre' }),
    freeze({ x: 9, z: -16, w: 5, roof: 'terracotta', colour: 'palepink' }),
    freeze({ x: -8, z: -24, w: 7, roof: 'flat', colour: 'whitewash' }),
    freeze({ x: 8, z: -26, w: 6, roof: 'low', colour: 'paleblue' }),
    freeze({ x: -16, z: 24, w: 6, roof: 'flat', colour: 'ochre' }),
    freeze({ x: 16, z: 22, w: 5, roof: 'terracotta', colour: 'whitewash' }),
    freeze({ x: -17, z: -2, w: 7, roof: 'low', colour: 'palepink' }),
    freeze({ x: 17, z: -10, w: 6, roof: 'flat', colour: 'whitewash' }),
  ].map((h) => freeze(h)),
); // the blue-door house is the one at the lower landing's west side; the yellow shutter is one house's, a colour name a child can say
export const HORIZON = freeze({ cards: true, hills: true, farRoofs: true, walkable: false }); // a painted horizon card behind the tree rows: hills and far roofs as flat silhouettes; 0 walkable

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[0, 30, 0, -30]]), // the lane: from the pool's apron up to the plaza, about 150 m, 3 m wide (the spawn is on the apron beside it, 1 m inside its edge)
  group(3, [[0, -30, 0, -38]]), // the plaza's own strip, from the lane's top to the well and the bell
  group(2.4, [[0, 30, -14, 30], [0, 30, 14, 30]]), // the apron's north terrace: the lane's foot spreads to the west and east, to the root stairs' terraces
  group(2.4, [[-14, 30, -14, 40], [-14, 40, -9.2, 40]]), // the west terrace: down to the west root stair
  group(2.4, [[14, 30, 14, 40], [14, 40, 9.2, 40]]), // the east terrace: down to the east root stair
  group(4, [[-2, 31.4, 2, 31.4]]), // the north apron's landing: the dry ring where the spawn stands (1 m inside its edge), the water and the lane's foot in view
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

/** Is (x, z) in the cenote? The water is one circle footprint; the band (r 5..8) is wade-only for a child without Sea Legs, the deep centre (r 0..5) is for a cat with Sea Legs only. The apron (r 8..9.2) is dry ground and never "in water". */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  const C = CENOTE;
  if (onPath(x, z)) return false; // the apron and the terraces are dry ground: a point on a path is never "in water"
  return Math.hypot(x - C.x, z - C.z) <= C.r;
}

// ---- the zones the spec names -------------------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('spawn', 0, 36, 5, 'The Cenote\'s North Apron'),
  Z('cenote', 0, 40, 10, 'The Cenote'),
  Z('plaza', 0, -38, 12, 'The Plaza and Well-Bell'),
  Z('doorway', -22, -8, 5, 'The Dog\'s Doorway'),
  Z('iguana', 22, -22, 5, 'The Iguana Wall'),
  Z('lane', 0, 0, 8, 'The Lane'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded scatters: bougainvillea, potted geraniums, fig and tamarind rows --------------------------------------------------------------------------------------------
const BOUGAINVILLEA = freeze([0xc46a9a, 0xb85f8e]); // the pink bougainvillea over a wall
const GERANIUM = freeze([0xc45a5a, 0xb84f4f]); // the potted geraniums: a few mixed pots, never a path, an arch or an altar
const FIG = freeze([0x6f8f56, 0x7d9c64]); // the fig and tamarind rows' greens
const TAMARIND = freeze([0x7d8f6a, 0x8a9c76]);
/** Where a scatter may stand: inside the bounds, clear of the paths, the water, the apron, the houses, the plaza and the spawn. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = CENOTEPUEBLO_BOUNDS;
  if (x < B.minX + 1.5 + r || x > B.maxX - 1.5 - r || z < B.minZ + 1.5 + r || z > B.maxZ - 1.5 - r) return false; // the rim
  if (pathGap(x, z) < 0.8 + r) return false; // nothing crowds the lane and the terraces
  if (inWater(x, z)) return false; // nothing stands in the water
  if (Math.hypot(x - CENOTE.x, z - CENOTE.z) < 9.2 + 0.5 + r) return false; // the apron stays clear: no collider closer than 0.5 m outside it
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < 12 + r) return false; // the plaza's paving stays clear
  for (const h of HOUSES) if (Math.abs(x - h.x) < h.w / 2 + 1 + r && Math.abs(z - h.z) < h.w / 2 + 1 + r) return false; // the houses stay clear
  if (Math.hypot(x - DOORWAY.x, z - DOORWAY.z) < 3 + r) return false;
  if (Math.hypot(x - IGUANA_WALL.x, z - IGUANA_WALL.z) < 3 + r) return false;
  if (Math.hypot(x - CENOTEPUEBLO_SPAWN.x, z - CENOTEPUEBLO_SPAWN.z) < 3) return false;
  return true;
}
export function bougainvillea() {
  const rnd = mulberry32(0x3a11);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 700 && out.length < 12; i++) { // the pink bougainvillea over a wall: a few pots and a few overhangs
    const x = -43 + rnd() * 86, z = -48 + rnd() * 96;
    const s = 0.6 + rnd() * 0.5;
    if (!room(x, z, 0.7 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.7 * s + 0.7 * p.s + 1.5)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: BOUGAINVILLEA[Math.floor(rnd() * BOUGAINVILLEA.length)] }));
  }
  return out;
}
export function geraniums() {
  const rnd = mulberry32(0x4b22);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 600 && out.length < 10; i++) { // the potted geraniums: a few mixed pots beside doors and on the plaza's edge
    const x = -43 + rnd() * 86, z = -48 + rnd() * 96;
    const s = 0.4 + rnd() * 0.3;
    if (!room(x, z, 0.5 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 0.5 * s + 0.5 * p.s + 1)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GERANIUM[Math.floor(rnd() * GERANIUM.length)] }));
  }
  return out;
}
export function figTamarindRows() {
  const rnd = mulberry32(0x5c33);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 900 && out.length < 20; i++) { // the double row of fig and tamarind trees on the north and sides: 8 to 10 m, merged into one tree bucket
    const x = -43 + rnd() * 86, z = -48 + rnd() * 96;
    const s = 1.4 + rnd() * 0.8;
    if (!room(x, z, 1.2 * s)) continue;
    if (out.some((p) => Math.hypot(x - p.x, z - p.z) < 1.2 * s + 1.2 * p.s + 2)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: rnd() < 0.5 ? FIG[Math.floor(rnd() * FIG.length)] : TAMARIND[Math.floor(rnd() * TAMARIND.length)] }));
  }
  return out;
}

// ---- everything solid ------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The houses (as { x, z, r } circles that hold their 5 to 7 m plans), the plaza's well and bell post, the iguana wall's ends, the fig and tamarind rows and the bougainvillea pots as circles; the cenote's water, the apron, the root stairs, the lane, the terraces and the paths are not solid, so these are the only solid structures; nothing solid stands on a path, and no collider is closer than 0.5 m outside the apron. */
export function cenotePuebloColliders() {
  const out = [];
  for (const h of HOUSES) out.push({ x: h.x, z: h.z, r: round2(h.w * 0.5) }); // the houses: one storey, flat or low roofs
  out.push({ x: PLAZA.x - 4, z: PLAZA.z, r: 1.2 }); // the round stone well
  out.push({ x: PLAZA.x + 3, z: PLAZA.z - 2, r: 0.4 }); // the bell post (the bell is on it: no rope, no cross, no saint)
  out.push({ x: IGUANA_WALL.x - 5, z: IGUANA_WALL.z, r: 0.5 }); // the iguana wall's west end
  out.push({ x: IGUANA_WALL.x + 5, z: IGUANA_WALL.z, r: 0.5 }); // the iguana wall's east end
  for (const t of figTamarindRows()) out.push({ x: t.x, z: t.z, r: round2(0.6 * t.s) }); // the fig and tamarind rows
  for (const b of bougainvillea()) out.push({ x: b.x, z: b.z, r: round2(0.5 * b.s) }); // the bougainvillea pots
  for (const g of geraniums()) out.push({ x: g.x, z: g.z, r: round2(0.6 * g.s) }); // the potted geraniums (slice 1 fix: the plan left them without a collider, so a cat walked through a 0.5 m pot; the pot is drawn at twice the plan's scale)
  return out;
}

// ---- the look (a bright warm day at noon: whitewash, terracotta, ochre, and the cool green water) --------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xbfd4dd, horizon: 0xe8e2d0, // a bright warm day: a pale sky over a warm painted horizon
  whitewash: 0xefe9dc, terracotta: 0xc47a5a, ochre: 0xd8b57e, // the walls, the roofs, the lane's earth
  pink: 0xc46a9a, blue: 0x6a8fc4, // the bougainvillea, the blue door
  water: 0x5fae9c, // the cenote's cool green: the band's line is the water's colour change
});
export const CENOTEPUEBLO_POIS = freeze([
  [CENOTEPUEBLO_SPAWN.x, CENOTEPUEBLO_SPAWN.z], // the spawn: the cenote's north apron, the water and the foot of the lane in view
  [0, 31], // the north root stair: the lane's own wide ramp, from the apron up through the rim
  [9.2, 40], // the east root stair
  [0, 49], // the south root stair
  [-9.2, 40], // the west root stair
  [0, -30], // the lane's top landing
  [PLAZA.x - 4, PLAZA.z + 2.6], // the plaza: beside the round stone well and the well-bell on its post (slice 1 fix: the plan's point was the well's own centre, inside its collider)
  [DOORWAY.x, DOORWAY.z], // the dog's doorway: the blue door and the step
  [IGUANA_WALL.x, IGUANA_WALL.z + 1.8], // the iguana wall: 4 to 5 iguanas sun on its top (slice 1 fix: the plan's point was on the wall itself; she stands at its foot)
  [0, 10], // the lane's middle: a landing with a view down to the pool
].map(([x, z]) => freeze({ x, z })));
