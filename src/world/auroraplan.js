// =============================================================================
// AURORA ICE BAY: THE PLAN (slice 1: the place). Every coordinate of the walkable bay: the snow shore, the frozen bay, the packed-snow trails, the 60 m slide groove, the
// penguin colony's ledges, the lookout, the ice cave, the floes, the edge ridge and the cat's arrival: pure data and pure functions (no THREE, no clock, no Math.random;
// the scatters use seeded streams). aurora.js and aurorastageb.js draw from these; test/aurora.contract.test.js reads them. North is -z, east is +x, metres.
// Where things are (64 x 66 m; open black water with floes beyond the north edge, under the northern lights):
//                 ICE CAVE                                   LOOKOUT
//                     \________________ north trail _____________/
//                                   .-- the slide groove --.
//        COLONY (finish) __________ the crossroads ______________ SLIDE START
//                                        |  the arrival trail
//                                     ARRIVAL (south)
// The look and the plan: docs/superpowers/specs/2026-12-08-aurora-bay-design.md (the slide's length, bends, width and gates, the floes, the lookout, the cave).
// The slide ride, the penguins, the seal pup and the story are later slices.
// =============================================================================

import { mulberry32 } from '../rng.js';
import { spruceColliders } from './auroraplantplan.js';

export const AURORA_NAME = 'Aurora Ice Bay';
export const AURORA_BOUNDS = Object.freeze({ minX: -32, maxX: 32, minZ: -32, maxZ: 34 });
export const AURORA_SPAWN = Object.freeze({ x: 0, z: 29 }); // on the arrival trail, looking north up it

// The held polar night: the place is always in this light (its "evening" switch, so no weather), bright enough to walk by.
export const LOOK = Object.freeze({
  snow: 0xd4e4f4, ice: 0x86bce0, groove: 0x4f98cc, path: 0x9fb4d6, water: 0x123450,
  top: 0x0b1638, horizon: 0x35647c,
  sunColor: 0xbcd4ff, sunIntensity: 1.5, hemiSky: 0x9cc8ee, hemiIntensity: 1.5, envScale: 0.8, fogNear: 45, fogFar: 150,
});

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const segGap = (/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly number[]} */ [ax, az, bx, bz]) => {
  const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
};

// ---- the packed-snow trails: [x1, z1, x2, z2] segments by width ------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => Object.freeze({ w, segs: Object.freeze(segs.map((s) => Object.freeze(s))) });
export const CROSS = Object.freeze({ x: 0, z: 8 }); // where the trails meet
export const PATHS = Object.freeze([
  group(3, [[0, 34, 0, 8]]), // the arrival trail, in from the south edge
  group(2.2, [[0, 8, 12, 14], [12, 14, 23, 14]]), // east, to the slide's start
  group(2.2, [[0, 8, -9, 9], [-9, 9, -16, 7]]), // west, to the colony
  group(2.2, [[0, 8, 0, -22]]), // north, over the bay
  group(1.8, [[0, -22, 12, -21], [12, -21, 20, -19]]), // to the lookout
  group(1.8, [[0, -22, -12, -22], [-12, -22, -20, -21]]), // to the ice cave's mouth
]);
/** How far (x, z) is past the nearest trail's edge (negative: on a trail). */
export const pathGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...PATHS.flatMap((g) => g.segs.map((s) => segGap(x, z, s) - g.w / 2)));
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the frozen bay: the ice sheet's outline [x, z], from the north-west round the south shore ---------------------------------------
export const SHORE_Z = -32.6; // the ice and the snow end here; black water beyond
export const BAY = Object.freeze([[-34, SHORE_Z], [34, SHORE_Z], [34, -20], [28, -8], [27, 7], [18, 11], [7, 4], [-8, 6], [-15, 0], [-27, -4], [-34, -14]].map((p) => Object.freeze(p)));
export function onIce(/** @type {number} */ x, /** @type {number} */ z) {
  let inside = false;
  for (let i = 0, j = BAY.length - 1; i < BAY.length; j = i++) {
    const [ax, az] = BAY[i], [bx, bz] = BAY[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

// ---- the slide groove (design section 2): about 60 m, three wide bends, 3.4 m wide with low banks, six gold gates; flat ice ----------
export const SLIDE_WIDTH = 3.4;
export const SLIDE_GATES = 6;
const SLIDE_KNOTS = Object.freeze([[22, 14], [21.5, 3], [12, -2.5], [6, -12], [-4, -13.5], [-11, -7], [-13, 2]]);
const catmull = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d, /** @type {number} */ t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** The groove's middle line as points, start first (a smooth curve through the knots). */
export const SLIDE = Object.freeze(SLIDE_KNOTS.slice(0, -1).flatMap((p, i) => {
  const o = SLIDE_KNOTS[Math.max(0, i - 1)], q = SLIDE_KNOTS[i + 1], r = SLIDE_KNOTS[Math.min(SLIDE_KNOTS.length - 1, i + 2)];
  const n = i === SLIDE_KNOTS.length - 2 ? 9 : 8;
  return Array.from({ length: n }, (_, k) => Object.freeze([catmull(o[0], p[0], q[0], r[0], k / 8), catmull(o[1], p[1], q[1], r[1], k / 8)]));
}));
export const slideLength = () => SLIDE.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - SLIDE[i][0], p[1] - SLIDE[i][1]), 0);
export const slideGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...SLIDE.slice(1).map((p, i) => segGap(x, z, [...SLIDE[i], ...p]))) - SLIDE_WIDTH / 2;
/** The gates, evenly down the run: where, and the unit vector across the groove. */
export function slideGates() {
  return Array.from({ length: SLIDE_GATES }, (_, g) => {
    const i = Math.round(((g + 1) / (SLIDE_GATES + 1)) * (SLIDE.length - 2));
    const [ax, az] = SLIDE[i], [bx, bz] = SLIDE[i + 1], d = Math.hypot(bx - ax, bz - az);
    return Object.freeze({ x: ax, z: az, nx: -(bz - az) / d, nz: (bx - ax) / d });
  });
}

// ---- the landmarks ----------------------------------------------------------------------------------------------------------------
export const SLIDE_START = Object.freeze({ x: 22, z: 14 });
export const COLONY = Object.freeze({ x: -21, z: 6, r: 7 }); // the penguins' ledges ring this; the middle stays open
export const LEDGES = Object.freeze([[-27, 4, 2], [-25.5, 10, 1.7], [-20, 12.5, 1.5], [-25, -1, 1.4], [-18, 1, 1.1]].map(([x, z, r]) => Object.freeze({ x, z, r })));
export const LOOKOUT = Object.freeze({ x: 21, z: -21, r: 4 }); // a plank deck with a rail on the water side and a bench facing north
export const BENCH = Object.freeze({ x: 23, z: -21.5, r: 0.8 });
export const CAVE = Object.freeze({ x: -21, z: -26, r: 3.2, mouth: 2.2 }); // an ice arch, its mouth facing south, glowing inside
export const LAMPS = Object.freeze([[-2.4, 22], [2.4, 22]].map(([x, z]) => Object.freeze({ x, z }))); // the arrival's two lamp posts (the Winter Lights string hangs between them)

/** The ten floes: four flat ones at the bay's north edge (inside the walk), six out on the water. */
export const FLOES = Object.freeze([
  [-9, -29, 1.5], [-3, -30.5, 1.1], [7, -29.5, 1.7], [14, -30, 1.2],
  [-24, -39, 2.6], [-11, -43, 3.2], [1, -37, 1.8], [12, -45, 2.4], [22, -38, 3], [31, -47, 2.2],
].map(([x, z, r]) => Object.freeze({ x, z, r })));

// ---- the edge: a ridge of snow and ice boulders round the south, east and west (the north is open water) --------------------------------
export function ridge() {
  const rnd = mulberry32(0xa0b1);
  /** @type {{ x: number, z: number, r: number, h: number, ice: boolean }[]} */ const out = [];
  const add = (/** @type {number} */ x, /** @type {number} */ z) => {
    const r = 1.5 + rnd() * 0.9, h = 0.8 + rnd() * 1.6, ice = rnd() < 0.3;
    if (pathGap(x, z) - r > 0.5) out.push(Object.freeze({ x, z, r, h, ice }));
  };
  for (let z = -29; z <= 33; z += 2.8) { add(-31 - rnd(), z); add(31 + rnd(), z); }
  for (let x = -28; x <= 28; x += 2.8) add(x, 33 + rnd());
  return out;
}

export function auroraColliders() {
  return [
    ...ridge().map((k) => ({ x: k.x, z: k.z, r: k.r * 0.85 })),
    ...LEDGES.map((k) => ({ x: k.x, z: k.z, r: k.r })),
    { x: CAVE.x - CAVE.r, z: CAVE.z, r: 1.1 }, { x: CAVE.x + CAVE.r, z: CAVE.z, r: 1.1 }, { x: CAVE.x, z: CAVE.z - 2.2, r: 2.6 },
    { x: CAVE.x - 2.6, z: CAVE.z - 1.8, r: 2 }, { x: CAVE.x + 2.8, z: CAVE.z - 2, r: 2.1 }, // the two big lumps of ice behind the arch
    ...[-1.1, 0, 1.1].map((dx) => ({ x: CAVE.x + dx, z: CAVE.z - 0.4, r: 1.1 })), // the painted mouth: she stops at it, not through it
    { x: BENCH.x, z: BENCH.z, r: BENCH.r },
    ...LAMPS.map((k) => ({ x: k.x, z: k.z, r: 0.18 })),
    ...spruceColliders(), // the big plants beauty pass: the spruce by the arrival trail
  ];
}

// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const AURORA_POIS = Object.freeze([[CROSS.x, CROSS.z], [SLIDE_START.x, SLIDE_START.z], [COLONY.x + 2, COLONY.z], [LOOKOUT.x - 1, LOOKOUT.z + 1], [CAVE.x, CAVE.z + 3]]
  .map(([x, z]) => Object.freeze({ x, z })));
