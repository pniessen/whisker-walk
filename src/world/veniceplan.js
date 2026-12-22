// =============================================================================
// VENICE (World Tour stop 1, slice 1: the place). THE PLAN: every coordinate of the walkable canal city: the canals and the dry decks over them, the paths, the paved square,
// the landmarks (bell tower, domed front, winged-cat column, arcade), the houses, the moored boats and the cat's arrival: pure data and pure functions (no THREE, no clock, no
// Math.random). venice.js and venicestageb.js draw from these; test/venice.contract.test.js reads them. North is -z, east is +x, metres. All of it Venice-inspired, drawn our way.
//
//                  houses            THE DOMED FRONT              houses
//                        |  arcade  tower     (path)    column  | RIO |  glass workshop
//                        |          THE SQUARE ---- cross path ---- bridge ----
//                  ===== north quay ======================
//                  ~~~~~ THE GRAND CANAL ~~~[small bridge]~~~~[HUMP BRIDGE]~~~~~~~~~~~~~~~
//                  ===== south quay ======================
//                     houses      (lane)   houses ...
//                  ===== the promenade (ARRIVAL: she steps off the water bus) ========
//                  ~~~~~~~~~~~~~~~~~~~~~~~ THE LAGOON ~~[jetty + water bus]~~~~~~~~~
// =============================================================================

import { hash01 } from './hashmath.js';

export const VENICE_NAME = 'Venice';
export const VENICE_BOUNDS = Object.freeze({ minX: -32, maxX: 32, minZ: -34, maxZ: 34 });
export const VENICE_SPAWN = Object.freeze({ x: 0, z: 24 }); // on the promenade, at the head of the jetty, looking north up the lane

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const deck = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ minX, maxX, minZ, maxZ });

// ---- the water (the `waters` records; the meshes are built from them). None is called `canal`: waterends.js draws a sluice gate for that id. ------
export const DECKS = freeze({
  jetty: deck(-2, 2, 25.5, 32),
  hump: deck(-2, 2, 1.5, 11.5), // the main bridge over the grand canal
  small: deck(-21.2, -18.8, 1.5, 11.5),
  rio: deck(15, 26, -9.6, -6.4), // over the side canal, to the glass workshop
});
/** The two bridges the gondola goes under: real humps the cat walks over, each a ramp up, a level top over the middle of the water and a ramp down (venice.js's ground). */
export const BRIDGE = freeze({ h: 1.5, top: 1, thick: 0.1 });
export const BRIDGES = freeze([freeze({ deck: DECKS.hump, axis: /** @type {const} */ ('z') }), freeze({ deck: DECKS.rio, axis: /** @type {const} */ ('x') })]);
/** The bridges as ground.js strips. */
export function bridgeStrips() {
  return BRIDGES.flatMap(({ deck: k, axis }) => {
    const [a0, a1] = axis === 'z' ? [k.minZ, k.maxZ] : [k.minX, k.maxX];
    const cross = axis === 'z' ? (k.minX + k.maxX) / 2 : (k.minZ + k.maxZ) / 2;
    const width = axis === 'z' ? k.maxX - k.minX : k.maxZ - k.minZ;
    const lo = (a0 + a1 - BRIDGE.top) / 2, hi = (a0 + a1 + BRIDGE.top) / 2;
    return [[a0, lo, 0, BRIDGE.h], [lo, hi, BRIDGE.h, BRIDGE.h], [hi, a1, BRIDGE.h, 0]].map(([from, to, y0, y1]) =>
      (axis === 'z' ? { x0: cross, z0: from, x1: cross, z1: to, width, y0, y1 } : { x0: from, z0: cross, x1: to, z1: cross, width, y0, y1 }));
  });
}
/** The gondola's two landing stages: planks on the quay. */
export const STAGES = freeze([deck(-14.6, -11.4, 10, 11.5), deck(16.4, 18, -18.6, -15.4)]);
export const WATERS = freeze([
  freeze({ id: 'lagoon', kind: /** @type {const} */ ('rect'), minX: -60, maxX: 60, minZ: 27, maxZ: 60, shallow: 1.2, decks: freeze([DECKS.jetty]) }),
  freeze({ id: 'grandwater', kind: /** @type {const} */ ('rect'), minX: -60, maxX: 60, minZ: 3, maxZ: 10, shallow: 1.2, decks: freeze([DECKS.hump, DECKS.small]) }),
  freeze({ id: 'rio', kind: /** @type {const} */ ('rect'), minX: 18, maxX: 23, minZ: -60, maxZ: 3, shallow: 1.2, decks: freeze([DECKS.rio]) }),
]);
/** The stone kerbs along the water: [x1, z1, x2, z2], broken where a deck or the rio's mouth is. */
export const QUAY_EDGES = freeze([
  [-34, 27, -2, 27], [2, 27, 34, 27], // the lagoon front
  [-34, 10, -21.2, 10], [-18.8, 10, -2, 10], [2, 10, 34, 10], // grand canal, south bank
  [-34, 3, -21.2, 3], [-18.8, 3, -2, 3], [2, 3, 18, 3], [23, 3, 34, 3], // grand canal, north bank
  [18, -34, 18, -9.6], [18, -6.4, 18, 3], [23, -34, 23, -9.6], [23, -6.4, 23, 3], // the rio
].map((e) => freeze(e)));

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) -----------------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[-31, 24, 31, 24]]), // the promenade along the lagoon
  group(3, [[0, 24, 0, 31.5]]), // the jetty
  group(3, [[0, 24, 0, -21]]), // the lane, over the hump bridge, up the square to the domed front
  group(2.4, [[-30, 12.5, 30, 12.5]]), // the south quay
  group(2.4, [[-30, 0.5, 16, 0.5]]), // the north quay
  group(1.8, [[-20, 24, -20, 0.5]]), // the west lane, over the small bridge
  group(2.4, [[-15, -8, 27, -8]]), // across the square, over the rio, to the workshop
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the square and the landmarks -------------------------------------------------------------------------------------------------------------
export const SQUARE = freeze({ minX: -16.5, maxX: 15.5, minZ: -22, maxZ: -1 });
export const TOWER = freeze({ x: -10.5, z: -13.4, side: 3.6, shaft: 13 }); // the bell tower
export const FRONT = freeze({ x: 0, z: -27, w: 20, d: 7, h: 6.4 }); // the domed front (seen from the ground; nothing to climb)
export const COLUMN = freeze({ x: 8.5, z: -3.6, h: 5.2 }); // the winged cat on its column
export const ARCADE = freeze({ x: -17, minZ: -21, maxZ: -2, bay: 2.7 }); // a covered walk along the square's west side
export const COLUMN2 = freeze({ x: 13, z: -3.6, h: 5.2 }); // and a gold fish on its twin
export const WELL = freeze({ x: -5.6, z: -15.4 });
/** The flag masts before the domed front. */
export const MASTS = freeze([[-4.2, -21], [4.2, -21], [10.4, -21]].map(([x, z]) => freeze({ x, z })));
/** The café tables: `turn` is where the first of its `chairs` stands. All off the paths. */
export const CAFES = freeze([[-14.2, -3.9, 3, 0.6], [-14, -11.6, 2, 1.7], [-14.1, -18.2, 2, 0], [6.2, -12.2, 3, 2.1], [10.6, -14.4, 2, 0.8], [6.8, -18, 3, 1.1]]
  .map(([x, z, chairs, turn]) => freeze({ x, z, chairs, turn })));
export const SQUARE_Y = 0.02; // the square's stone lies over the paths where they cross it
export const PAVING_Y = 0.024; // and the inlay over that
/** Where the pigeons start, in two huddles, and the open places they come down on. */
export const PIGEONS = freeze([[-1.2, -4.2], [-0.4, -4.9], [0.7, -4.4], [1.4, -5.4], [-1.9, -5.6], [0.1, -5.9], [2.3, -4.1], [-0.9, -3.3],
  [1.6, -13.4], [2.5, -14.1], [0.8, -14.6], [2, -15.6], [-0.2, -13.2], [3.3, -13], [-1.1, -15]].map(([x, z]) => freeze({ x, z })));
export const PIGEON_LANDS = freeze([[-6, -3.4], [3.4, -4], [-1, -11.4], [-7.6, -11], [2.6, -17], [-2.4, -18.4], [3.6, -9.6], [-12.4, -6.2], [10.6, -6.4], [-9, -18.4], [-3.2, -6.4], [9.4, -10.4]]
  .map(([x, z]) => freeze({ x, z })));
export const WORKSHOP = freeze({ x: 27.6, z: -13.4, w: 7, d: 6, h: 3.8 }); // the glassmaker's, a warm glow behind its door
/** The big plants' spots (venicegreen.js draws them): two shade trees on the grand canal's north bank (`r`: the trunk collider, `ring`: the low stone guard round it) and two bay tubs flanking the lane's mouth, off every door. */
export const TREE_SPOTS = freeze([freeze({ x: -7.6, z: 2.35, r: 0.35, ring: 0.62 }), freeze({ x: 14.4, z: 2.3, r: 0.3, ring: 0.5 })]);
export const TUB_SPOTS = freeze([freeze({ x: -3.4, z: 21.35, r: 0.5 }), freeze({ x: 3.5, z: 21.4, r: 0.42 })]);

// ---- the houses: { x, z, w, d, h, wall } (pastel walls, terracotta roofs) ----------------------------------------------------------------------
const H = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ h, /** @type {number} */ wall) => freeze({ x, z, w, d, h, wall });
const ROSE = 0xd4806c, OCHRE = 0xdda452, CREAM = 0xe6d2a4, TERRA = 0xbf6246, SAGE = 0xc7a266, BLUSH = 0xe3a98f, SKY = 0xcf7a5c; // warm and faded (SAGE: a mustard; SKY: a salmon)
export const HOUSES = freeze([
  // between the promenade and the grand canal (the lane at x 0 and the west lane at x -20 are left open)
  H(-27.5, 18.2, 6.4, 5.4, 5.4, ROSE), H(-14.6, 18.2, 6, 5.4, 6.4, CREAM), H(-8, 18.2, 6.6, 5.4, 4.8, OCHRE), H(7.8, 18.2, 6.6, 5.4, 5.6, SKY),
  H(14.6, 18.2, 6.4, 5.4, 4.6, ROSE), H(21.6, 18.2, 6.6, 5.4, 6.2, OCHRE), H(28.2, 18.2, 5.8, 5.4, 5, SAGE),
  // west of the arcade
  H(-27, -3.8, 7, 5, 5.8, BLUSH), H(-27, -10.4, 7, 6.2, 7, TERRA), H(-27, -17.2, 7, 5.6, 5.2, CREAM), H(-27, -26, 7, 8, 6.4, SAGE),
  // behind the domed front, and east of the rio
  H(-15, -30.5, 7, 5, 6.8, OCHRE), H(13.8, -29, 6, 6, 5.6, ROSE), H(28, -2.6, 6.4, 5, 4.8, CREAM), H(28, -23, 6.4, 8, 6.4, BLUSH), H(28, -31, 6.4, 5, 5, TERRA),
]);

const TINTS = freeze([ROSE, OCHRE, CREAM, TERRA, SAGE, BLUSH, SKY, 0xa8503f, 0xe0c08a]);
/** Each house is drawn as two tall narrow ones, side by side, of their own heights and colours (the footprint, and so what is solid, stays HOUSES'). `shared` is the way
 * the party wall looks (a yaw): nothing is drawn on it. The two side columns split north to south, the rest east to west. */
export function houseUnits() {
  return HOUSES.flatMap((h, n) => {
    const alongX = h.z > 10 || Math.abs(h.x) < 20;
    const long = alongX ? h.w : h.d, cut = long * (0.45 + hash01(h.x, h.z, 91) * 0.1), tall = hash01(h.x, h.z, 92);
    const other = TINTS[(n * 4 + 1) % TINTS.length] === h.wall ? TINTS[(n * 4 + 2) % TINTS.length] : TINTS[(n * 4 + 1) % TINTS.length];
    return [[-long / 2, cut, tall, h.wall, alongX ? Math.PI / 2 : 0], [cut - long / 2, long - cut, (tall + 0.5) % 1, other, alongX ? -Math.PI / 2 : Math.PI]].map(([from, size, k, wall, shared]) => {
      const mid = from + size / 2;
      return freeze({ x: round2(alongX ? h.x + mid : h.x), z: round2(alongX ? h.z : h.z + mid), w: round2(alongX ? size : h.w), d: round2(alongX ? h.d : size), h: round2(h.h + 1.4 + k * 1.8), wall, shared });
    });
  });
}
/** Washing lines over the lanes: [from x, to x, z, height]. */
export const WASHING = freeze([[-24.3, -17.6, 17.4, 5.4], [-24.3, -17.6, 20, 6.4], [-4.7, 4.5, 16.4, 6.4], [-4.7, 4.5, 20, 7]].map((w) => freeze(w)));
/** The old houses past the town's edge, standing in the water; `face` is the way the water front looks. */
export const PALAZZI = freeze([
  ...[36.5, 40.9, 45.3, 49.7, 54.1].flatMap((x, i) => [-1, 1].flatMap((s) => [
    { x: s * x, z: 1.8, w: 4.2, d: 3.4, face: 0 }, { x: s * x, z: 11.2, w: 4.2, d: 3.4, face: Math.PI },
  ].map((p, j) => freeze({ ...p, h: round2(6.4 + hash01(s * x, j, 93) * 3.2), wall: TINTS[(i * 2 + j * 3 + (s > 0 ? 1 : 0)) % TINTS.length] })))),
  ...[-37, -41.4, -45.8, -50.2].flatMap((z, i) => [{ x: 17, face: Math.PI / 2 }, { x: 24, face: -Math.PI / 2 }].map((p, j) =>
    freeze({ ...p, z, w: 3.2, d: 4.2, h: round2(6 + hash01(z, j, 94) * 3), wall: TINTS[(i * 2 + j * 5) % TINTS.length] }))),
]);
/** Stone steps down into the water: [x, the bank's z, the way the water lies]. */
export const STEPS = freeze([[-9, 3, 1], [13, 3, 1], [-7, 10, -1], [9, 10, -1], [-12, 27, 1], [13, 27, 1]].map((s) => freeze(s)));

// ---- boats (moored, they do not move yet), mooring poles and lamps ------------------------------------------------------------------------------
export const BOATS = freeze([[-9, 5.3, 0], [9, 7.7, 0], [-29, 7.7, 0], [13, 5.3, 0], [20.5, -28, Math.PI / 2]].map(([x, z, yaw]) => freeze({ x, z, yaw })));
export const WATERBUS = freeze({ x: 5.4, z: 30.4 });
export const POLES = freeze([[-6.4, 4.6], [-11.6, 4.6], [6.4, 8.4], [11.6, 8.4], [10.4, 4.6], [15.6, 4.6], [-2.6, 31.6], [2.6, 31.6], [21.7, -15.6], [21.7, -22.4], [-10.8, 28.6], [-13.4, 28.8], [11.6, 28.7], [14.5, 28.5], [-9.4, 8.5], [-4.8, 8.3], [21.7, -3.2], [-15.7, 8.5], [-10.2, 8.5], [18.35, -20], [18.35, -14]].map(([x, z]) => freeze({ x, z })));
export const LAMPS = freeze([[-8.5, 25.8], [9.5, 22], [-10, 22], [-12, 13.9], [14, 13.9], [-6, -1.6], [12, -1.6], [-6, -20], [6, -20], [26, -6]].map(([x, z]) => freeze({ x, z })));

// ---- everything solid --------------------------------------------------------------------------------------------------------------------------
/** A box footprint as a ring of circle colliders round its edge (the walk knows circles only). */
function boxColliders(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d) {
  const r = 0.9, ax = Math.max(0, w / 2 - r), az = Math.max(0, d / 2 - r);
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  const nx = Math.max(1, Math.ceil((2 * ax) / 1.2)), nz = Math.max(1, Math.ceil((2 * az) / 1.2));
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) out.push({ x: round2(x - ax + (2 * ax * i) / nx), z: round2(z + s * az), r });
  for (let i = 1; i < nz; i++) for (const s of [-1, 1]) out.push({ x: round2(x + s * ax), z: round2(z - az + (2 * az * i) / nz), r });
  return out;
}
export function arcadeColumns() {
  const n = Math.floor((ARCADE.maxZ - ARCADE.minZ) / ARCADE.bay);
  return Array.from({ length: n + 1 }, (_, i) => freeze({ x: ARCADE.x, z: round2(ARCADE.minZ + i * ARCADE.bay) }));
}
/** The bridges' parapets as lines of small circles down both sides of each (the jetty has none): she crosses a bridge, never through its side.
 *  They stop a metre short of each end, where she hops off onto the bank (the hop-off spots need clear ground beside them). */
function parapetColliders() {
  const bridges = /** @type {const} */ ([[DECKS.hump, 'z'], [DECKS.small, 'z'], [DECKS.rio, 'x']]);
  return bridges.flatMap(([k, axis]) => {
    const [a0, a1, c0, c1] = axis === 'z' ? [k.minZ + 1, k.maxZ - 1, k.minX, k.maxX] : [k.minX + 1, k.maxX - 1, k.minZ, k.maxZ];
    const n = Math.ceil((a1 - a0) / 0.5);
    return [c0 + 0.1, c1 - 0.1].flatMap((v) => Array.from({ length: n + 1 }, (_, i) => {
      const u = round2(a0 + ((a1 - a0) * i) / n);
      return axis === 'z' ? { x: round2(v), z: u, r: 0.12 } : { x: u, z: round2(v), r: 0.12 };
    }));
  });
}
export function veniceColliders() {
  return [
    ...HOUSES.flatMap((h) => boxColliders(h.x, h.z, h.w, h.d)),
    ...boxColliders(FRONT.x, FRONT.z, FRONT.w, FRONT.d),
    ...boxColliders(WORKSHOP.x, WORKSHOP.z, WORKSHOP.w, WORKSHOP.d),
    ...boxColliders(ARCADE.x - 4, (ARCADE.minZ + ARCADE.maxZ) / 2, 4, ARCADE.maxZ - ARCADE.minZ), // the long house behind the arcade
    ...arcadeColumns().map((c) => ({ x: c.x, z: c.z, r: 0.3 })),
    { x: TOWER.x, z: TOWER.z, r: round2(TOWER.side * 0.62) },
    { x: COLUMN.x, z: COLUMN.z, r: 0.7 },
    { x: COLUMN2.x, z: COLUMN2.z, r: 0.7 },
    { x: WELL.x, z: WELL.z, r: 0.8 },
    ...MASTS.map((m) => ({ x: m.x, z: m.z, r: 0.3 })),
    ...CAFES.map((c) => ({ x: c.x, z: c.z, r: 0.85 })),
    ...LAMPS.map((l) => ({ x: l.x, z: l.z, r: 0.22 })),
    ...[...TREE_SPOTS, ...TUB_SPOTS].map((g) => ({ x: g.x, z: g.z, r: g.r })),
    ...parapetColliders(),
  ];
}

// ---- the look (start: tuned from pictures) ------------------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x7d93c4, horizon: 0xf2bd8c, warm: 0xffa066, // always a golden evening: a soft blue-mauve over apricot haze
  stone: 0xa89a86, path: 0xbcae93, square: 0x938b84, inlay: 0xeee7d6, kerb: 0xe6dfd0,
  water: 0x357f70, foam: 0.3, foamStrength: 0.14, glare: 0.2, // a deep green canal, hardly any pale rim (a bank, not a beach), a gentler sun glint
});
/** The evening light on a walk (render/dusk.js applies it): a low warm sun, a lavender fill, long soft haze. */
export const LIGHT = freeze({
  sunColor: 0xffc58a, sunIntensity: 2.5, hemiSky: 0xbcb4e6, hemiIntensity: 0.55, groundDim: 0.9, envScale: 0.5, fogNear: 45, fogFar: 150,
  lawnTint: freeze({ desat: 0, dark: 1, cool: freeze([1, 1, 1]) }),
});
/** The canals in that light. */
export const WATER_LIGHT = freeze({ dusk: freeze({ mul: freeze([1.2, 1.08, 0.95]), glow: 0x000000 }) });
export const VENICE_POIS = freeze([[0, 18], [-20, 18], [0, 6.5], [-8, -5], [6, -15], [26, -8], [-24, 12.5]].map(([x, z]) => freeze({ x, z })));

// Job hook points (added in S2)
export const LAMP_HOOK = Object.freeze({ x: 16.9, z: -17 });
export const PARCEL_PICKUP = Object.freeze({ x: -20, z: 18.5 });

// ---- S4: things to do between jobs. The special places pay 'scenic' within 4 m (src/game/interactprompts.js) and are photo subjects; the finds are the
// generic collectibles (a press of E: "E — pick up …"). Ids only: the names are phrase ids in venicewords.js. None of this is a save key.
export const SCENICS = freeze([
  { id: 'venice-column', x: 8.5, z: -1.2 }, // in front of the winged cat's column
  { id: 'venice-tower', x: -10.5, z: -9.4 }, // at the tower's south foot
  { id: 'venice-well', x: -5.6, z: -13.2 }, // by the well, on the square's stone
  { id: 'venice-workshop', x: 27.1, z: -8.9 }, // on the path under the workshop's glowing window
]);
export const FINDS = freeze([
  { id: 'venice-mask', x: -13.2, z: -8.4 }, // between two café tables, under the arcade's end
  { id: 'venice-button', x: -9, z: 12.4 }, // on the south quay, by the steps
  { id: 'venice-coin', x: -24, z: 23.4 }, // on the lagoon promenade, by the houses
]);

// ---- S4: the two-cat moments (src/jobs/needstwo.js): the parcel's gate at the small bridge, and the lamp boat's calm by the north quay's steps
export const PARCEL_GATE = freeze({ plate: { x: -20, z: 16.5 }, beyond: { x: -20, z: 11 }, bar: { x: -20, z: 14 } }); // a cat on the plate, the other past the bar
export const LAMP_CALM = freeze({ stones: [{ x: 5, z: 1.4 }, { x: 11, z: 1.4 }], spray: { x: 8, z: 4.6 } }); // a stone each side of the lamp's water
