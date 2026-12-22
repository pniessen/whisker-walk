// =============================================================================
// STILLWATER GARDEN: THE PLAN (slice 1: the place). A calm walled garden, a
// 64 x 52 m box inside a low tile-capped mud wall with painted hills beyond:
// the gate court and the gate (a doorway only), the koi pond with its nine
// stepping stones, the bamboo grove with its winding 2 m gravel path to the
// stone bench, the lantern path of seven stone lanterns, the tea house with
// its veranda (the cat's perch), the moss garden, the raked-sand corner and
// the heron's rock: pure data and pure functions (no THREE, no clock, no
// Math.random; the scatters use seeded streams). North is -z, east is +x,
// metres, and the box runs x -32..32, z -26..26 as the spec's layout gives it.
// A garden, not a religion: no shrine, no torii, no statues, no people; the
// lanterns are garden lights and nothing here is an offering. The koi, the
// heron, the leaves and the story come in later slices.
//
//      . . . the painted hill horizon beyond the low wall . . .
//      THE TEA HOUSE (17, -17)  [veranda = the perch]      MAPLE
//      lantern path o o o o o o o (seven stone lanterns)
//      ~~~~~~~~~~~ THE KOI POND, 22 x 13 m, nine stepping stones ~~~~~~~~~~~~
//      heron's rock (-10, -3.2)     [stones cross at x -4..3.6]
//      THE BAMBOO GROVE (west)  ~ the winding path to the bench (-19, -19)
//      GATE COURT (0, 22) [GATE = a doorway]  SPAWN here, on the gravel spine
//      raked-sand corner (12..31, 10..25.5): three rocks   MOSS GARDEN (east)
// =============================================================================

import { mulberry32 } from '../rng.js';
import { createGround } from '../ground.js';
import { waterGap } from './water.js';

export const TEMPLEGARDEN_NAME = 'Stillwater Garden';
export const TEMPLEGARDEN_BOUNDS = Object.freeze({ minX: -32, maxX: 32, minZ: -26, maxZ: 26 }); // the spec's 64 x 52 m box inside the wall
export const TEMPLEGARDEN_SPAWN = Object.freeze({ x: 0, z: 22 }); // in the gate court, on the gravel spine that leaves the gate

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the water: the koi pond (a shallow rim the cat can wade; a deeper middle the stones cross) --------------------------------------
export const POND = freeze({ minX: -9, maxX: 13, minZ: -5.5, maxZ: 7.5 }); // about 22 x 13 m as a rect; the builder draws the irregular oval and the bank stones inside it
export const STONES = freeze(/** @type {{ x: number, z: number, r: number }[]} */ ([
  freeze({ x: -4, z: 7, r: 0.75 }), // nine stepping stones, about 1.8 m apart, each about 1.5 m across with a moss cap
  freeze({ x: -3.05, z: 5.5, r: 0.75 }),
  freeze({ x: -2.1, z: 4, r: 0.75 }),
  freeze({ x: -1.15, z: 2.5, r: 0.75 }),
  freeze({ x: -0.2, z: 1, r: 0.75 }),
  freeze({ x: 0.75, z: -0.5, r: 0.75 }),
  freeze({ x: 1.7, z: -2, r: 0.75 }),
  freeze({ x: 2.65, z: -3.5, r: 0.75 }),
  freeze({ x: 3.6, z: -5, r: 0.75 }),
]));
// The nine stones lie on one straight line (x moves 0.95 for each 1.5 of z), so one strip deck over the pond covers the crossing; its ends run 1.2 m past the first and last stone.
const STONE_LINE = (() => {
  const a = STONES[0], b = STONES[STONES.length - 1], len = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
  return freeze({ x1: round2(a.x - ux * 1.2), z1: round2(a.z - uz * 1.2), x2: round2(b.x + ux * 1.2), z2: round2(b.z + uz * 1.2), halfW: 0.75 });
})();
// Four dry outcrops of rock cut into the rect's corners (r 2.4), so the pond reads as an irregular oval, not a box: water.js draws a rect minus its islands.
export const POND_ISLANDS = freeze([[POND.minX, POND.minZ], [POND.maxX, POND.minZ], [POND.minX, POND.maxZ], [POND.maxX, POND.maxZ]].map(([x, z]) => freeze({ x, z, r: 2.4 })));
export const WATERS = freeze(/** @type {readonly { id: string, kind: 'rect', shallow: number, islands: readonly { x: number, z: number, r: number }[], minX: number, maxX: number, minZ: number, maxZ: number, decks: readonly { x1: number, z1: number, x2: number, z2: number, halfW: number }[] }[]} */ ([
  freeze({ id: 'pond', kind: /** @type {const} */ ('rect'), shallow: 1.6, islands: POND_ISLANDS, minX: POND.minX, maxX: POND.maxX, minZ: POND.minZ, maxZ: POND.maxZ, decks: freeze([STONE_LINE]) }), // a wadeable rim 1.6 m wide, a deeper middle she swims; the deck is the stones
]));
export const STONE_TOP = 0.12; // how high the stones' tops stand over the ground (the deck's tread)
/** True where the cat would be in the pond: inside the water rect and outside its four rock islands. The nine stones are crossed on the stone path (below); a slip is a swim to a bank, never a fail. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  return WATERS.some((w) => waterGap(w, x, z) < 0);
}

// ---- the landmarks (positions only; the builders draw them) ------------------------------------------------------------------------------
export const GATE = freeze({ x: 0, z: 25.8, w: 2.4 }); // the low timber gate in the south wall: a doorway only, the way home
export const HERON_ROCK = freeze({ x: -10, z: -3.2, r: 0.8 }); // the flat grey rock at the pond's west bank: the heron's place (the heron is a later slice)
export const TEA_HOUSE = freeze({ x: 17, z: -17, w: 13, d: 8.6 }); // a plain timber house, a closed shell: no room inside, nothing to build in it
export const VERANDA = freeze({ x: 17, z: -11.2, w: 17, d: 3, y: 0.4 }); // the deep south veranda at one-step height: the cat's perch (a HIGH_TOR-style record: y 0.4, reached by a step); three floor cushions and a kettle are later-slice life
/** Seven stone lanterns, about 1 m high, a lit glass box in each: the only lights in the garden; props, not colliders. They stand in a row along the lantern path's north side, 1.35 m from its centre line and 0.8 m apart (the plan's first list had five of the seven on the path itself). */
export const LANTERNS = freeze(/** @type {{ x: number, z: number }[]} */ (Array.from({ length: 7 }, (_, i) => {
  const [ax, az, bx, bz] = [3.6, -7.1, 11, -10.8], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, s = 0.8 + i * 0.8;
  return freeze({ x: round2(ax + ux * s + uz * 1.35), z: round2(az + uz * s - ux * 1.35) }); // the north side (the south side is the pond's loop path)
})));
export const MOSS = freeze({ minX: 18, maxX: 31, minZ: -9, maxZ: 8 }); // the moss garden: mounds of moss, soft and walkable
export const BOULDERS = freeze(/** @type {{ x: number, z: number, r: number }[]} */ ([
  freeze({ x: 20, z: -6, r: 1.0 }), freeze({ x: 23, z: -3, r: 1.0 }), freeze({ x: 26, z: -6.5, r: 1.0 }),
  freeze({ x: 29, z: -1, r: 1.0 }), freeze({ x: 22, z: 4, r: 1.0 }),
])); // five large boulders in the moss garden
export const BASINS = freeze(/** @type {{ x: number, z: number, r: number }[]} */ ([
  freeze({ x: 19.5, z: 2, r: 0.4 }), freeze({ x: 25, z: 1.5, r: 0.4 }), freeze({ x: 28.5, z: -4.5, r: 0.4 }),
])); // three small stone basins
export const SAND = freeze({ minX: 12, maxX: 31, minZ: 10, maxZ: 25.5 }); // the raked-sand corner: pale sand raked in long lines
export const SAND_ROCKS = freeze(/** @type {{ x: number, z: number, r: number }[]} */ ([
  freeze({ x: 17, z: 15, r: 1.1 }), freeze({ x: 23, z: 18, r: 1.1 }), freeze({ x: 28, z: 13.5, r: 1.1 }),
])); // three large rocks with ripple rings round them; look-only sand (decision D3's second option)
export const GROVE = freeze({ minX: -32, maxX: -15, minZ: -26, maxZ: 14 }); // the bamboo grove strip, west
export const BENCH = freeze({ x: -19, z: -19, r: 0.6 }); // the small stone bench where the grove path ends: a quiet corner with a view back over the grove
export const MAPLE = freeze({ x: 26.5, z: -16, s: 1.7 }); // a maple stands beside the tea house (falling leaves: a later slice)
export const PINES = freeze(/** @type {{ x: number, z: number, s: number }[]} */ ([
  freeze({ x: -28.5, z: -22, s: 1.8 }), freeze({ x: 29.5, z: 3, s: 1.6 }),
])); // two pines: one at the grove's north end, one at the moss garden's east edge

// ---- the raised ground: the veranda is one step up (0.4 m) by two treads along its whole front (risers 0.133 m: the walk's legal step is 0.12 m plus 0.5 m per metre walked, so a riser walks as a step) ----------
const TREAD_RUN = 0.433;
export const VERANDA_STEPS = freeze({ x: VERANDA.x, w: VERANDA.w, treads: freeze([0, 1].map((i) => freeze({ z0: round2(VERANDA.z + VERANDA.d / 2 + i * TREAD_RUN), z1: round2(VERANDA.z + VERANDA.d / 2 + (i + 1) * TREAD_RUN), y: round2(VERANDA.y * (2 - i) / 3) }))) }); // z grows south: tread 0 is next to the boards (y 0.267), tread 1 below it (y 0.133)
export function templegardenGroundSpec() {
  const V = VERANDA, S = VERANDA_STEPS;
  return {
    base: 0,
    strips: [
      { x0: V.x - V.w / 2, z0: V.z, y: V.y, x1: V.x + V.w / 2, z1: V.z, width: V.d },
      ...S.treads.map((t) => ({ x0: S.x, z0: t.z0, y: t.y, x1: S.x, z1: t.z1, width: S.w })),
    ],
    discs: [],
    ceilings: [],
  };
}
export const TEMPLEGARDEN_GROUND = createGround(templegardenGroundSpec());

// ---- the zones ---------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze(/** @type {{ id: string, x: number, z: number, r: number, name: string }[]} */ ([
  Z('gate', 0, 22, 6, 'The Gate Court'),
  Z('pond', 2, 1, 11, 'The Koi Pond'),
  Z('grove', -22, -6, 13, 'The Bamboo Grove'),
  Z('lantern', 8.5, -9, 5, 'The Lantern Path'),
  Z('teahouse', 17, -14, 9, 'The Tea House'),
  Z('moss', 24.5, -0.5, 8, 'The Moss Garden'),
  Z('sand', 21.5, 17.5, 9, 'The Raked-Sand Corner'),
]));
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.5, [[0, 22, 0, 9.1]]), // the gravel spine from the gate court to the pond's south bank
  group(2, [[0, 22, -12, 19], [-12, 19, -14, 6], [-14, 6, -19, -6], [-19, -6, -19, -17]]), // the grove path: it leaves the court, bends twice and ends 2 m short of the bench (the plan's end at -17.5 ran into the bench's collider)
  group(2, [[0, 22, 12, 18], [12, 18, 14.6, 9.1]]), // the east branch, round to the pond's east bank
  group(1.6, [[-12.4, 9.1, 14.6, 9.1], [14.6, 9.1, 14.6, -7.1], [14.6, -7.1, -12.4, -7.1], [-12.4, -7.1, -12.4, 9.1]]), // the loop path round the pond (the far bank on foot, without the stones); its west leg is 1.8 m further west than the plan's, which ran through the heron's rock
  group(1.5, [[-4, 8.6, -4, 7], [-4, 7, -3.05, 5.5], [-3.05, 5.5, -2.1, 4], [-2.1, 4, -1.15, 2.5], [-1.15, 2.5, -0.2, 1], [-0.2, 1, 0.75, -0.5], [0.75, -0.5, 1.7, -2], [1.7, -2, 2.65, -3.5], [2.65, -3.5, 3.6, -5], [3.6, -5, 3.6, -6.6]]), // the stone path: south bank, the nine stones, north bank (a deck over water on the crossing alone)
  group(1.8, [[3.6, -7.1, 11, -10.8]]), // the lantern path: from the stone crossing's north landing to the veranda (it starts 1.9 m further west than the plan's, so seven lanterns fit beside it)
  group(1.5, [[13.5, 10, 30, 10]]), // the stone-edged path along the sand corner's north side
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const len = (bx - ax) ** 2 + (bz - az) ** 2;
      if (len === 0) continue; // no zero-length path segments
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / len);
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the seeded scatters: about 160 bamboo poles in the grove, moss mounds in the moss garden --------------------------------------
/** Where a bamboo pole may stand: inside the grove strip, clear of the grove path (so no pole is ever in the way) and of the bench. */
function groveRoom(/** @type {number} */ x, /** @type {number} */ z) {
  const g = GROVE;
  if (x < g.minX + 1 || x > g.maxX - 1 || z < g.minZ + 1 || z > g.maxZ - 1) return false;
  if (pathGap(x, z) < 1.35) return false; // the 2 m gravel path stays open, with a margin
  if (Math.hypot(x - BENCH.x, z - BENCH.z) < 3) return false;
  if (PINES.some((t) => Math.hypot(x - t.x, z - t.z) < 0.4 * t.s + 0.6)) return false; // no pole inside the grove-end pine's trunk (the plan's scatter put one there)
  return true;
}
export function bambooPoles() {
  const rnd = mulberry32(0x6a2ce5);
  /** @type {{ x: number, z: number, h: number, yaw: number }[]} */
  const out = [];
  let tries = 0;
  while (out.length < 160 && tries < 2500) {
    tries += 1;
    const x = GROVE.minX + 1 + rnd() * (GROVE.maxX - GROVE.minX - 2);
    const z = GROVE.minZ + 1 + rnd() * (GROVE.maxZ - GROVE.minZ - 2);
    if (!groveRoom(x, z)) continue;
    const h = 4 + rnd() * 4; // three heights: short, mid, tall (the builder draws the node rings and the leaf cluster)
    out.push(freeze({ x: round2(x), z: round2(z), h: round2(h), yaw: round2(rnd() * Math.PI * 2) }));
  }
  return out;
}
/** Where a moss mound may stand: inside the moss garden, clear of the paths, the boulders, the basins and the spawn. */
function mossRoom(/** @type {number} */ x, /** @type {number} */ z) {
  if (x < MOSS.minX + 0.8 || x > MOSS.maxX - 0.8 || z < MOSS.minZ + 0.8 || z > MOSS.maxZ - 0.8) return false;
  if (pathGap(x, z) < 1) return false;
  if (BOULDERS.some((b) => Math.hypot(x - b.x, z - b.z) < b.r + 0.9)) return false;
  if (BASINS.some((b) => Math.hypot(x - b.x, z - b.z) < b.r + 0.8)) return false;
  return true;
}
export function mossMounds() {
  const rnd = mulberry32(0xc0ffee);
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  let tries = 0;
  while (out.length < 12 && tries < 600) {
    tries += 1;
    const x = MOSS.minX + 0.8 + rnd() * (MOSS.maxX - MOSS.minX - 1.6);
    const z = MOSS.minZ + 0.8 + rnd() * (MOSS.maxZ - MOSS.minZ - 1.6);
    if (!mossRoom(x, z)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), r: round2(0.5 + rnd() * 0.7) })); // soft mounds: walkable, not colliders
  }
  return out;
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------
/** The bench, the heron's rock, the tea house's shell (two rows of wall circles), the five boulders, the three basins, the three sand rocks and the maple and two pines, as { x, z, r } circles (the walk's colliders). The wall and the painted hills are drawn by the builder; the bamboo poles and the moss mounds are soft (not colliders); the nine stones are a path over water, not colliders. */
export function templegardenColliders() {
  return [
    { x: BENCH.x, z: BENCH.z, r: BENCH.r },
    { x: HERON_ROCK.x, z: HERON_ROCK.z, r: HERON_ROCK.r },
    { x: 12.2, z: -19.4, r: 2.3 }, { x: 15.6, z: -19.4, r: 2.3 }, { x: 19, z: -19.4, r: 2.3 }, { x: 22.4, z: -19.4, r: 2.3 },
    { x: 12.2, z: -14.6, r: 2.3 }, { x: 15.6, z: -14.6, r: 2.3 }, { x: 19, z: -14.6, r: 2.3 }, { x: 22.4, z: -14.6, r: 2.3 },
    { x: 13.9, z: -17, r: 2.3 }, { x: 17.3, z: -17, r: 2.3 }, { x: 20.7, z: -17, r: 2.3 }, // a middle row: the two rows alone left three-cat-wide pockets inside the shell (found by the flood)
    ...POND_ISLANDS.map((o) => ({ x: o.x, z: o.z, r: 1.2 })), // the heap of boulders on each of the pond's four rock islands (added to the plan)
    ...BOULDERS.map((b) => ({ x: b.x, z: b.z, r: b.r })),
    ...BASINS.map((b) => ({ x: b.x, z: b.z, r: b.r })),
    ...LANTERNS.map((l) => ({ x: l.x, z: l.z, r: 0.24 })), // a stone lantern is solid (the plan had them as props only)
    ...SAND_ROCKS.map((k) => ({ x: k.x, z: k.z, r: k.r })),
    { x: MAPLE.x, z: MAPLE.z, r: round2(0.4 * MAPLE.s) },
    ...PINES.map((p) => ({ x: p.x, z: p.z, r: round2(0.4 * p.s) })),
  ];
}

// ---- the look (start: soft greens, grey stone, pale sand, still water) -----------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0xb9c6c2, horizon: 0xe4e0d2, // a soft, still afternoon sky
  ground: 0x8ba070, path: 0xc9c2ae, gravel: 0xd2ccba, sand: 0xe6dfc8, // the garden ground; the paths; the court's gravel; the raked sand
  water: 0x7f9c94, stone: 0xa8a49a, moss: 0x6e8f5e, // still water; the bank stones and lanterns; the moss mounds
  bamboo: 0x86a45e, timber: 0x8a6f52, roof: 0x6f6a60, // the poles; the tea house and veranda; its tiled roof
  hill: 0xa9b4a0, // the painted hill horizon beyond the wall
  wall: 0xcfc3a4, // the low mud wall
});
export const WALL = freeze({ h: 1.8, t: 0.5, off: 6.5 }); // the low tile-capped mud wall: 1.8 m high, 0.5 m thick, standing 6.5 m outside the bounds (the camera trails 4.5 m behind her, so a wall at the bounds filled the screen); a low bamboo fence marks the bounds themselves
export const TEMPLEGARDEN_POIS = freeze(/** @type {{ x: number, z: number }[]} */ ([
  [0, 22], // the gate court and the spawn
  [-19, -17.6], // the bench in the grove (a spot beside it: the plan's point was inside the bench's collider)
  [-11.4, -3.2], // the heron's rock (a spot beside it: the plan's point was inside the rock's collider)
  [-4, 7], // the south stepping stone (in water: the crossing starts here)
  [3.6, -5], // the north stepping stone (in water: the crossing ends here)
  [17, -11.2], // the veranda, the cat's perch
  [8.5, -9], // the lantern path
  [24.5, -1.5], // the moss garden
  [21, 16], // the raked-sand corner
  [14.6, 1], // the pond's east bank, on the loop path
].map(([x, z]) => freeze({ x, z }))));
