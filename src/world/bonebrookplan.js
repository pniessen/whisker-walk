// =============================================================================
// BONEBROOK VALLEY: THE PLAN (slice 1: the place). Every coordinate of the walkable valley: the pale cliffs round it, the brook, the paths, the dig cliff with the bones in it, the dig
// tent and the museum frame, the great ribcage, the nest, the lookout rock and the cat's arrival: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use
// seeded streams). bonebrook.js and bonebrookstageb.js draw from these; test/bonebrook.contract.test.js reads them. North is -z, east is +x, metres.
// Where things are (68 x 64 m, a valley of pale stone):
//                  THE DIG CLIFF (bones in the rock)          THE PASS (to the herd, later)
//                                \                    RIBS   /
//        NEST ---- west path ---- THE CROSSROADS ------------        LOOKOUT ROCK
//                                       |      \--- east path --- DIG TENT + MUSEUM FRAME
//        ~~~~~~~~~~~~~~~~~~~~~~~~~ the brook (stepping stones) ~~~~~~~~~~~~~~~~~~~~~~~~~
//                              ARRIVAL (south, on the lakeside trail)
// Numbers marked "start" are tuned from pictures. The dinosaurs, the story and the jobs come in later slices (docs/research/2026-12-08-great-outdoors-stories-jobs.md section 6).
// =============================================================================

import { mulberry32 } from '../rng.js';

export const BONEBROOK_NAME = 'Bonebrook Valley';
export const BONEBROOK_BOUNDS = Object.freeze({ minX: -34, maxX: 34, minZ: -32, maxZ: 32 });
export const BONEBROOK_SPAWN = Object.freeze({ x: 0, z: 25 }); // on the lakeside trail, looking north up it
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => Object.freeze({ w, segs: Object.freeze(segs.map((s) => Object.freeze(s))) });
export const CROSSROADS = Object.freeze({ x: 0, z: -4, r: 4 });
export const PATHS = Object.freeze([
  group(3, [[0, 32, 0, 16], [0, 16, 0, -4]]), // the lakeside trail: in from the south, over the brook, to the crossroads
  group(2.4, [[0, -4, 8, -14], [8, -14, 16, -26], [16, -26, 16, -32]]), // the north-east path: through the ribs and out by the pass
  group(2, [[0, -4, -9, -12], [-9, -12, -15, -22]]), // the dig path: to the foot of the cliff
  group(1.8, [[0, -4, -9, -1], [-9, -1, -17, 0]]), // the west path: to the nest
  group(2.2, [[0, -4, 17.5, -4]]), // the east path: to the dig tent
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is from the segment a-b. */
export function segDistance(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) {
  const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
}
/** How far (x, z) is past the nearest path's edge; negative: on a path. */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) for (const [ax, az, bx, bz] of g.segs) best = Math.min(best, segDistance(x, z, ax, az, bx, bz) - g.w / 2);
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the brook: shallow all the way, so she can cross anywhere (no swimming, no water colliders) ------------------------------------
export const BROOK = Object.freeze({
  half: 1.9,
  points: Object.freeze([[-34, 13], [-23, 10.5], [-12, 7.5], [0, 8.5], [11, 10], [22, 6], [34, 4]].map((p) => Object.freeze(p))),
});
/** How far (x, z) is past the brook's edge; negative: in the water. */
export function brookGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (let i = 1; i < BROOK.points.length; i++) {
    const [ax, az] = BROOK.points[i - 1], [bx, bz] = BROOK.points[i];
    best = Math.min(best, segDistance(x, z, ax, az, bx, bz));
  }
  return best - BROOK.half;
}
export const STEPPING_STONES = Object.freeze([[-0.45, 6.6], [0.4, 7.6], [-0.35, 8.65], [0.45, 9.7], [-0.2, 10.65]].map(([x, z]) => Object.freeze({ x, z, r: 0.52 })));

// ---- the valley's walls: pale stone, the face line [x1, z1] to [x2, z2], the way it looks (nx, nz), its height and depth --------------------
const wall = (/** @type {string} */ id, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ n, /** @type {number} */ h, /** @type {number} */ depth) =>
  Object.freeze({ id, x1: a[0], z1: a[1], x2: b[0], z2: b[1], nx: n[0], nz: n[1], h, depth });
export const PASS = Object.freeze({ minX: 11.5, maxX: 20.5 }); // the gap in the north cliff
export const WALLS = Object.freeze([
  wall('dig', [-31, -27], [PASS.minX, -27], [0, 1], 9, 5), // the tall dig cliff
  wall('north', [PASS.maxX, -27], [31, -27], [0, 1], 7.5, 5),
  wall('west', [-31, -27], [-31, 29], [1, 0], 3.6, 3),
  wall('east', [31, -27], [31, 29], [-1, 0], 3.6, 3),
  wall('southw', [-31, 29], [-5, 29], [0, -1], 1.6, 2.5),
  wall('southe', [5, 29], [31, 29], [0, -1], 1.6, 2.5),
]);
const COLUMN = 2.6;
/** The wall's columns of stone: where each stands (its middle), how wide and tall, and its tone. Seeded: the same cliff every walk. */
export function wallColumns() {
  const rnd = mulberry32(0xb0e5);
  return WALLS.flatMap((w) => {
    const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1), n = Math.round(len / COLUMN), step = len / n;
    return Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n, jut = (rnd() - 0.5) * 0.5, h = w.h * (0.85 + rnd() * 0.3), tone = rnd();
      return Object.freeze({
        wall: w.id, x: round2(w.x1 + (w.x2 - w.x1) * t - w.nx * (w.depth / 2 - jut)), z: round2(w.z1 + (w.z2 - w.z1) * t - w.nz * (w.depth / 2 - jut)),
        w: round2(step + 0.25), d: w.depth, h: round2(h), alongX: w.nx === 0, tone: round2(tone),
      });
    });
  });
}
/** The little heaps of rubble at the foot of every other column (the drawn blobs' spots, radii and seeds): solid (0.4 to 0.6 tall). */
export function rubblePiles() {
  return wallColumns().flatMap((c, i) => {
    const w = WALLS.find((q) => q.id === c.wall) ?? WALLS[0];
    return i % 2 === 0 ? [Object.freeze({ x: c.x + w.nx * (c.d / 2 + 0.2), z: c.z + w.nz * (c.d / 2 + 0.2), r: 0.35 + c.tone * 0.35, seed: i, tone: c.tone })] : [];
  });
}
function wallColliders() {
  return WALLS.flatMap((w) => {
    const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1), n = Math.ceil(len / 1.8);
    const line = (/** @type {number} */ out, /** @type {number} */ r) => Array.from({ length: n + 1 }, (_, i) => ({ x: round2(w.x1 + ((w.x2 - w.x1) * i) / n - w.nx * out), z: round2(w.z1 + ((w.z2 - w.z1) * i) / n - w.nz * out), r }));
    // The rock is w.depth deep behind the face (wallColumns): a second line through its middle, so she cannot walk into the cliff from behind.
    // The north and dig walls' ends at the pass stay open (no circle inside the gap).
    const inPass = (/** @type {{ x: number, z: number }} */ p) => w.z1 === -27 && w.z2 === -27 && p.x >= PASS.minX && p.x <= PASS.maxX;
    const body = line(w.depth / 2, w.depth / 2).filter((p) => !inPass(p));
    return [...line(1, 1.3), ...body];
  });
}

// ---- the landmarks ----------------------------------------------------------------------------------------------------------------------
export const SKELETON = Object.freeze({ x: -17, z: -26.5, y: 3 }); // the great skeleton half out of the dig cliff, its skull above the end of the dig path
export const TENT = Object.freeze({ x: 21, z: -4, w: 4.6, l: 4.4, h: 3 }); // its open front faces west, at the end of the east path
export const FRAME = Object.freeze({ x: 14.5, z: 0.4, w: 4.6, d: 2.4 }); // the museum frame: a skeleton with bones still missing
export const RIBS = Object.freeze({ from: Object.freeze([8.8, -15.2]), to: Object.freeze([13.6, -22.4]), count: 5, r: 2.4 }); // the walk-through ribcage over the north-east path
export const NEST = Object.freeze({ x: -19.2, z: 0, r: 1.5 });
export const LOOKOUT = Object.freeze({ x: 25, z: -18, r: 3.4 });
/** The ribs, one by one: the middle of each arch, the way the path runs under it, and its radius. */
export function ribArches() {
  const [ax, az] = RIBS.from, [bx, bz] = RIBS.to, yaw = Math.atan2(bx - ax, bz - az);
  return Array.from({ length: RIBS.count }, (_, i) => {
    const t = i / (RIBS.count - 1);
    return Object.freeze({ x: round2(ax + (bx - ax) * t), z: round2(az + (bz - az) * t), yaw, r: round2(RIBS.r * (1 - 0.12 * Math.abs(t - 0.4))) });
  });
}
const ribFeet = () => ribArches().flatMap((a) => [-1, 1].map((s) => ({ x: round2(a.x + Math.cos(a.yaw) * a.r * s), z: round2(a.z - Math.sin(a.yaw) * a.r * s), r: 0.3 })));

// ---- the zones ----------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => Object.freeze({ id, x, z, r, name });
export const ZONES = Object.freeze([
  Z('trail', 0, 21, 8, 'Lakeside Trail'),
  Z('brook', 0, 8.5, 4, 'The Stream'),
  Z('crossroads', CROSSROADS.x, CROSSROADS.z, CROSSROADS.r, 'The Crossroads'),
  Z('cliff', -15, -22, 8, 'The Dig Rocks'),
  Z('tent', 17, -2, 8, 'The Dig Tent'),
  Z('ribs', 11, -19, 5, 'The Great Ribs'),
  Z('nest', NEST.x, NEST.z, 5, 'The Nest'),
  Z('pass', 16, -28, 5, 'The Dusty Pass'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

/** The two open meadows south of the brook where the long-necks graze (slice 2, bonebrookherd.js): ellipses with no tree ferns in them, so a herd walks through grass, not through trunks. */
export const MEADOWS = Object.freeze([{ x: -16, z: 20.5, rx: 12, rz: 7.5 }, { x: 18, z: 19.5, rx: 12, rz: 7.5 }].map((m) => Object.freeze(m)));

// ---- the green: tree ferns and ferns, kept off the paths, the water and the landmarks ------------------------------------------------------
function clearOfLandmarks(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const far = (/** @type {{ x: number, z: number }} */ p, /** @type {number} */ d) => Math.hypot(x - p.x, z - p.z) > d + r;
  return far(BONEBROOK_SPAWN, 5) && far(CROSSROADS, CROSSROADS.r) && far(TENT, 4.5) && far(FRAME, 3.8) && far(NEST, 3) && far(LOOKOUT, LOOKOUT.r + 1)
    && far({ x: 11.2, z: -18.8 }, 5.5) && far({ x: SKELETON.x + 5, z: -23 }, 8) && far({ x: -10, z: -15 }, 5); // (the dig cliff stays in view)
}
/** Scatters up to `count` things of radius about `r` inside the walls, `gap` clear of the paths and the water. */
function scatter(/** @type {number} */ seed, /** @type {number} */ count, /** @type {number} */ r, /** @type {number} */ gap, meadows = false) {
  const rnd = mulberry32(seed);
  /** @type {{ x: number, z: number, s: number, hue: number }[]} */ const out = [];
  for (let i = 0; i < count * 8 && out.length < count; i++) {
    const x = -29 + rnd() * 58, z = -25 + rnd() * 52, s = 0.75 + rnd() * 0.55, hue = rnd();
    if (pathGap(x, z) < gap + r * s || brookGap(x, z) < 0.5 + r * s || !clearOfLandmarks(x, z, r * s)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < r * 3)) continue;
    if (meadows && MEADOWS.some((m) => ((x - m.x) / m.rx) ** 2 + ((z - m.z) / m.rz) ** 2 < 1)) continue; // (the herd's meadows stay open)
    out.push(Object.freeze({ x: round2(x), z: round2(z), s: round2(s), hue: round2(hue) }));
  }
  return out;
}
export const treeFerns = () => scatter(0x7e11, 22, 1, 1.6, true);
export const ferns = () => scatter(0xfe27, 90, 0.4, 0.3);
/** The big three-toed prints beside the north-east path, going to the pass. */
export const FOOTPRINTS = Object.freeze([[3.8, -4.9], [4.2, -7.8], [7.2, -9], [7.6, -12], [14.4, -15], [14.4, -17.8], [17, -19.6], [17, -22.8], [18.6, -24.4], [17.4, -27]]
  .map(([x, z]) => Object.freeze({ x, z, yaw: Math.atan2(8, -12) })));

// ---- everything solid -----------------------------------------------------------------------------------------------------------------
/** The nature corners' big things (bonebrookcorners.js CORNERS): the fallen log (five small circles along its 3.6 m), the boulder and the stump. Pure data, so the start-up walk knows them before the lazy stage draws them. */
export const CORNER_SOLIDS = Object.freeze([[-2.8, 16.13, 0.3], [-2.95, 16.87, 0.3], [-3.1, 17.6, 0.3], [-3.25, 18.34, 0.3], [-3.4, 19.07, 0.3], [4.6, 17.4, 0.65], [-11.4, 2.3, 0.42]]
  .map(([x, z, r]) => Object.freeze({ x, z, r })));
/** The walls, tree ferns, tent, frame, rib feet, nest and lookout as { x, z, r } circles (the walk's colliders). Ferns, stones and footprints are not solid. */
export function bonebrookColliders() {
  return [
    ...CORNER_SOLIDS.map((c) => ({ ...c })),
    ...wallColliders(),
    ...rubblePiles().map((p) => ({ x: round2(p.x), z: round2(p.z), r: round2(p.r) })),
    ...treeFerns().map((t) => ({ x: t.x, z: t.z, r: round2(0.3 * t.s) })),
    ...[[-0.4, -1.8, 0.7], [-0.4, 1.8, 0.7], [0.8, -1.3, 1], [0.8, 1.3, 1], [1.5, 0, 1.2]].map(([dx, dz, r]) => ({ x: round2(TENT.x + dx), z: round2(TENT.z + dz), r })),
    ...[-1.4, 0, 1.4].map((dx) => ({ x: round2(FRAME.x + dx), z: FRAME.z, r: 1.1 })),
    ...ribFeet(),
    { x: NEST.x, z: NEST.z, r: NEST.r },
    { x: LOOKOUT.x, z: LOOKOUT.z, r: LOOKOUT.r },
  ];
}

// ---- the look (start: tuned from pictures) --------------------------------------------------------------------------------------------
export const LOOK = Object.freeze({
  top: 0x86c4e6, horizon: 0xf2dfba, // a warm, steamy haze
  grass: 0x7fa24a, soil: 0xb99566, // warm valley green; the dusty ground under the cliffs
  path: 0xd0ad76, water: 0x59aeb4, mud: 0x8d6c4a,
  stone: Object.freeze([0xd2b68a, 0xbd9a6c, 0xe0cca2]), // the cliff's three strata
  bone: 0xfbf4e0,
});
export const BONEBROOK_POIS = Object.freeze([[0, -4], [-13, -20], [15, 4], [-16, 3], [16, -24], [0, 18]].map(([x, z]) => Object.freeze({ x, z })));
