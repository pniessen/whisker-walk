// =============================================================================
// HARVEST HOLLOW: THE PLAN (slice 1: the place). Every coordinate of the walkable hollow: the ground, the ring of red and gold trees, the cart lane and its paths, the apple
// orchard, the pumpkin patch with its scarecrow, Burdock's burrow under the great oak, and the cat's arrival: pure data and pure functions (no THREE, no clock, no Math.random;
// the scatters use seeded streams). hollow.js and hollowstageb.js draw from these; test/hollow.contract.test.js reads them. North is -z, east is +x, metres.
// Where things are (60 x 60 m, a bowl of trees round a green):
//                         the great oak   BURROW (north end of the north path)
//                                  |
//        ORCHARD  ---- west path ---- THE GREEN ---- east path ---- PUMPKIN PATCH (scarecrow)
//        3 x 4 trees                   |
//                                  the cart lane
//                              ARRIVAL (south, on the lane: she walks in from the farm trail)
// Numbers marked "start" are tuned from pictures. The story and the jobs come in later slices (docs/research/2026-12-08-great-outdoors-stories-jobs.md section 3).
// =============================================================================

import { mulberry32 } from '../rng.js';

export const HOLLOW_NAME = 'Harvest Hollow';
export const HOLLOW_BOUNDS = Object.freeze({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 });
export const HOLLOW_SPAWN = Object.freeze({ x: 0, z: 26 }); // on the cart lane, looking north up it

// ---- the paths: [x1, z1, x2, z2] segments by width (metres) ---------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => Object.freeze({ w, segs: Object.freeze(segs.map((s) => Object.freeze(s))) });
export const PATHS = Object.freeze([
  group(3, [[0, 30, 0, 2]]), // the cart lane: in from the south edge, up to the green
  group(2.4, [[0, 2, 0, -12], [0, -12, 0, -20]]), // the north path: to Burdock's door
  group(2, [[0, 0, -27, 0]]), // the west path: along the middle of the orchard
  group(2, [[0, 0, 8, 0]]), // the east path: to the patch's gate
  group(1.6, [[8, 0, 25, 0]]), // the patch's middle row, between the pumpkins
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** The distance from (x, z) to the nearest path's middle line, and that path's half width: how far the point is past the path's edge is `dist - half`. */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best; // negative: on a path
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

// ---- the green and the zones -------------------------------------------------------------------------------------------------------
export const GREEN = Object.freeze({ x: 0, z: 0, r: 4.5 }); // where the paths meet: open grass, nothing planted
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => Object.freeze({ id, x, z, r, name });
export const ZONES = Object.freeze([
  Z('lane', 0, 20, 8, 'Cart Lane'),
  Z('green', GREEN.x, GREEN.z, GREEN.r, 'The Green'),
  Z('orchard', -18, 0, 13, 'The Orchard'),
  Z('patch', 17, 0, 11, 'Pumpkin Patch'),
  Z('burrow', 0, -23, 6, "Burdock's Burrow"),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the apple orchard: 3 columns x 4 rows, the west path between rows 2 and 3 ---------------------------------------------------
export const ORCHARD = Object.freeze({ cols: Object.freeze([-24, -18, -12]), rows: Object.freeze([-9, -3, 3, 9]), scale: 1.05, apples: 7 });
export const orchardTrees = () => ORCHARD.rows.flatMap((z) => ORCHARD.cols.map((x) => Object.freeze({ x, z, s: ORCHARD.scale })));

// ---- the pumpkin patch: rows either side of the middle row ----------------------------------------------------------------------------
export const PATCH = Object.freeze({ minX: 9, maxX: 25.5, minZ: -10, maxZ: 10, step: 2.4, clearMiddle: 2.1, keep: 0.82 });
export const SCARECROW = Object.freeze({ x: 21, z: -6.4, yaw: -0.5 });
export function pumpkins() {
  const rnd = mulberry32(0x70a1);
  /** @type {{ x: number, z: number, r: number, tone: number }[]} */ const out = [];
  for (let z = PATCH.minZ + 1; z <= PATCH.maxZ - 1; z += PATCH.step) {
    for (let x = PATCH.minX + 1.2; x <= PATCH.maxX - 1; x += PATCH.step) {
      const jx = (rnd() - 0.5) * 0.8, jz = (rnd() - 0.5) * 0.8, size = 0.28 + rnd() * 0.3, keep = rnd(), tone = rnd();
      const px = x + jx, pz = z + jz;
      if (Math.abs(pz) < PATCH.clearMiddle + size || keep > PATCH.keep || Math.hypot(px - SCARECROW.x, pz - SCARECROW.z) < 1.4) continue;
      out.push(Object.freeze({ x: Math.round(px * 100) / 100, z: Math.round(pz * 100) / 100, r: Math.round(size * 100) / 100, tone: Math.round(tone * 100) / 100 }));
    }
  }
  return out;
}

// ---- Burdock's burrow under the great oak ---------------------------------------------------------------------------------------------
export const BURROW = Object.freeze({ x: 0, z: -23.4, r: 2.3, doorR: 0.62 }); // a grassy mound, its round door facing south onto the north path
export const GREAT_OAK = Object.freeze({ x: -5.2, z: -24.6, s: 2.5 });
export const LEAF_PILES = Object.freeze([[-4, 8], [5.5, 9.5], [-6, -8], [8, -6], [-9.5, 17], [10, 17], [3.2, -16]].map(([x, z]) => Object.freeze({ x, z, r: 1.05 }))); // for the leaf-pile leap (a later slice, which must let the leap land in one); solid now, being heaps taller than a cat

// ---- the ring of trees: a square ring about 26.5 m out, thick, with an inner scatter; gaps for the lane, the paths and the burrow --------------
export const RING = Object.freeze({ half: 26.5, count: 46, inner: 16, reds: Object.freeze([0xb8402c, 0xc84c30, 0xa8372b]), golds: Object.freeze([0xe0a830, 0xd69a2a, 0xeab640]), oranges: Object.freeze([0xd8782c, 0xcf6a2a]) });
/** Where a ring tree may stand: inside the bounds, clear of the paths, the green, the burrow, the great oak and the orchard. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = HOLLOW_BOUNDS;
  if (x < B.minX + 1.2 || x > B.maxX - 1.2 || z < B.minZ + 1.2 || z > B.maxZ - 1.2) return false;
  if (pathGap(x, z) < 2.4 + r) return false;
  if (Math.hypot(x - BURROW.x, z - BURROW.z) < BURROW.r + 3) return false;
  if (Math.hypot(x - GREAT_OAK.x, z - GREAT_OAK.z) < 4.5) return false;
  if (Math.hypot(x - HOLLOW_SPAWN.x, z - HOLLOW_SPAWN.z) < 6) return false;
  if (x > PATCH.minX - 1.5 && x < PATCH.maxX + 1.5 && z > PATCH.minZ - 1.5 && z < PATCH.maxZ + 1.5) return false;
  for (const o of orchardTrees()) if (Math.hypot(x - o.x, z - o.z) < 3.2) return false;
  return true;
}
export function ringTrees() {
  const rnd = mulberry32(0x4a11);
  /** @type {{ x: number, z: number, s: number, colour: number, hue: number }[]} */ const out = [];
  const colour = () => { const k = rnd(); const list = k < 0.4 ? RING.reds : k < 0.8 ? RING.golds : RING.oranges; return list[Math.floor(rnd() * list.length)]; };
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => {
    if (!room(x, z, 0.5 * s)) return;
    out.push(Object.freeze({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: Math.round(s * 100) / 100, colour: colour(), hue: Math.round(rnd() * 100) / 100 }));
  };
  for (let i = 0; i < RING.count; i++) {
    const a = (i / RING.count) * Math.PI * 2 + (rnd() - 0.5) * 0.08;
    const c = Math.cos(a), s = Math.sin(a), k = Math.max(Math.abs(c), Math.abs(s));
    const d = RING.half + (rnd() - 0.5) * 2.6;
    add((c / k) * d, (s / k) * d, 1.35 + rnd() * 0.75);
  }
  for (let i = 0; i < RING.inner; i++) {
    const a = rnd() * Math.PI * 2, d = 12 + rnd() * 10;
    add(Math.cos(a) * d, Math.sin(a) * d, 0.95 + rnd() * 0.45);
  }
  return out;
}

/** Trees the big-plants pass redraws with the nature kit (hollowtrees.js): indexes into ringTrees() and orchardTrees() (not the squirrel's, at -12, 3). The great oak is redrawn too. */
export const KIT_RING = Object.freeze([32]);
export const KIT_ORCHARD = Object.freeze([3, 4, 5, 7]);

// ---- everything solid -----------------------------------------------------------------------------------------------------------------
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
/** Trunks, the great oak, the burrow's mound, the scarecrow's post, every pumpkin (the smallest is knee high on a cat) and the leaf piles, as { x, z, r } circles (the walk's colliders). Apples and litter are not solid. */
export function hollowColliders() {
  return [
    ...ringTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.42 * t.s) })),
    ...orchardTrees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })),
    { x: GREAT_OAK.x, z: GREAT_OAK.z, r: round2(0.5 * GREAT_OAK.s) },
    { x: BURROW.x, z: BURROW.z, r: round2(BURROW.r - 0.2) }, // the mound, out to where it is ankle high
    { x: SCARECROW.x, z: SCARECROW.z, r: 0.35 },
    ...pumpkins().map((p) => ({ x: p.x, z: p.z, r: p.r })),
    ...LEAF_PILES.map((p) => ({ x: p.x, z: p.z, r: p.r })),
  ];
}

// ---- the look (start: tuned from pictures) --------------------------------------------------------------------------------------------
export const LOOK = Object.freeze({
  top: 0x8fb4dc, horizon: 0xf3d5a6, // a clear blue over an amber haze
  grass: 0xa6a04a, soil: 0x6f4a2c, // dry gold-green grass; the patch's earth
  sunColor: 0xffc884, sunIntensity: 0.95, hemiSky: 0xf2dcc0, hemiIntensity: 0.68, envScale: 0.55, fogNear: 30, fogFar: 135, // the low orange sun
  path: 0xb58b5a,
});
export const HOLLOW_POIS = Object.freeze([[0, 8], [-16, 0], [-16, 6], [17, 1.2], [17, -3], [0, -17], [-4, 18]].map(([x, z]) => Object.freeze({ x, z })));
