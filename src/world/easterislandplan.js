// =============================================================================
// GULL CRATER ISLE (slice 1: the place). THE PLAN: the invented volcanic island with sea on every side: the oval land, the low dark coast
// rocks with a continuous collider, the crater lake in its 3 m bowl with the wade-in gap in the south rim, the loop path and its spur,
// the landing cove with its jetty and boat hut, the windy hill with the pennant pole, the seabird lookout with its knee-high stone lip,
// the reed rafts and the seeded trees: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded
// streams). North is -z, east is +x, metres. Nothing real is named or copied: no sacred sites, figures, peoples or stories; the island
// is our own invention (the design's variant B). The boat, the birds and the story are later slices.
//
//        sea to the sky on all sides; two small faint far islands on the horizon (scenery, never walkable)
//   ---------------------------------------------------------------------------
//   |   [4] SEABIRD LOOKOUT (stone lip, the sea side)                          |
//   |        \                                                                 |
//   |         \       [2] WINDY HILL (pennant pole, the whole view)           |
//   |  [3] CRATER LAKE ---- spur (through the south rim's gap)                |
//   |   (wade-in shore)   |                                                    |
//   |   SPAWN on the jetty of [1] LANDING COVE (boat hut on the shore)        |
//   ---------------------------------------------------------------------------
//        coast rocks round the whole edge; no cliff, no drop; the sea is never crossed
// =============================================================================

import { mulberry32 } from '../rng.js';

export const EASTERISLAND_NAME = 'Gull Crater Isle';
export const EASTERISLAND_BOUNDS = Object.freeze({ minX: -42, maxX: 42, minZ: -34, maxZ: 34 });
export const EASTERISLAND_SPAWN = Object.freeze({ x: 2, z: 30 }); // on the jetty in the landing cove, on the jetty path, looking north up the island

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const deck = (/** @type {number} */ minX, /** @type {number} */ maxX, /** @type {number} */ minZ, /** @type {number} */ maxZ) => freeze({ minX, maxX, minZ, maxZ });

// ---- the island: an oval of land in the sea (84 x 68 m); there is no crossing: the coast is the edge of the world ------------------------------------------------------
export const ISLAND = freeze({ oval: freeze({ cx: 0, cz: 0, rx: 42, rz: 34 }) });
/** True on the sea: everywhere outside the oval. The sea is never crossed: the shore is the edge of the world. */
export function inSea(/** @type {number} */ x, /** @type {number} */ z) {
  const o = ISLAND.oval;
  return Math.hypot((x - o.cx) / o.rx, (z - o.cz) / o.rz) >= 1;
}
export const COAST_ROCKS = freeze({ count: 240, r: 0.8, drawH: 0.8 }); // the low dark rocks round the whole coast, a continuous wall with no gap
export const FAR_ISLANDS = freeze([freeze({ x: -160, z: -120, r: 18 }), freeze({ x: 140, z: 170, r: 12 })]); // two small faint shapes on the horizon: scenery, out of bounds

// ---- the crater lake (the signature): water radius 9 in a bowl with its rim at 13 and the rim 3 m high; a wade-in gap in the south rim ----
export const LAKE = freeze({ id: 'lake', kind: /** @type {const} */ ('circle'), x: -18, z: -12, r: 9, shallow: 3, rimR: 13, rimH: 3, gap: freeze({ x: -16.2, z: -24.9, w: 3 }) }); // the 3 m shallow band: every cat wades and a cat that can swim swims
export const RAFTS = freeze([freeze({ x: -21.5, z: -14.5 }), freeze({ x: -14.5, z: -9 })].map((r) => freeze({ ...r, r: 1.2 }))); // the reed rafts, inside the shallow band (the reeds are not solid; the rafts are a later slice's business)

// ---- the cove and its things: the jetty 10 x 2.4 m from the land into the cove, the boat hut 4 x 3.4 m on the shore, the boat at the jetty's end ----------
export const COVE = freeze({ cx: 2, cz: 28, rx: 7, rz: 6 }); // the landing cove: the water's bite into the oval's south side
export const COVE_WATER = freeze({ id: 'cove', kind: /** @type {const} */ ('ellipse'), cx: 2, cz: 30, rx: 5, rz: 4.5, decks: freeze([deck(0.8, 3.2, 21.4, 31.4)]) }); // the jetty deck crosses it; nobody swims
export const JETTY = freeze({ deck: deck(0.8, 3.2, 21.4, 31.4) }); // the jetty, 10 m long and 2.4 m wide, its deck the only way over the cove
export const HUT = freeze({ x: 8.5, z: 24, w: 4, d: 3.4 }); // the boat hut on the shore beside the jetty; not climbable
export const BOAT = freeze({ x: 2, z: 33, yaw: Math.PI }); // the boat in the cove beyond the jetty's end (was z 32: its hull then lay across the last 1.5 m of the deck; a ridden boat is a later slice)

// ---- the hill and the lookout -------------------------------------------------------------------------------------------------------------------------------------------------------
export const HILL = freeze({ x: 14, z: 2, r: 12, h: 5 }); // the windy hill: a soft rise, no cliff
export const PENNANT = freeze({ x: 14, z: 2, h: 4 }); // the pole with the cloth pennant that shows the wind, at the hill's top
export const LOOKOUT = freeze({ x: 29, z: -17, lip: freeze({ x: 33.5, z: -17, len: 5, h: 0.5 }) }); // the seabird lookout: a knee-high stone lip on the sea side, walk-over

// ---- the paths: one loop of about 140 m plus the spur into the crater, and the jetty; worn earth, about 3 m wide ----------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(3, [[2, 21.4, 12, 18], [12, 18, 20, 8], [20, 8, 26, -6], [26, -6, 29, -17], [29, -17, 20, -26], [20, -26, 4, -30], [4, -30, -14, -29], [-14, -29, -22, -27.5], [-22, -27.5, -30, -23], [-30, -23, -35, -14], [-35, -14, -34, -2], [-34, -2, -22, 6], [-22, 6, -10, 12], [-10, 12, 0, 18], [0, 18, 2, 21.4]]), // the loop: cove, hill, lookout, north side, back to the cove
  group(2.4, [[-14, -29, -18, -21.5]]), // the spur into the crater: through the gap in the south rim, down to the lake's shore
  group(2.4, [[2, 31.4, 2, 21.4]]), // the jetty: from the cove's water up the jetty deck to the loop's land end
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

/** True where the cat would be in water: in the lake (she wades between the rafts: the reeds are not decks) or in the cove off the jetty. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r) return true;
  const c = COVE_WATER;
  return Math.hypot((x - c.cx) / c.rx, (z - c.cz) / c.rz) < 1 && !c.decks.some((d) => x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ);
}

// ---- the zones the spec names --------------------------------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('cove', COVE.cx, COVE.cz, 9, 'Landing Cove'),
  Z('hill', HILL.x, HILL.z, HILL.r, 'Windy Hill'),
  Z('lookout', LOOKOUT.x, LOOKOUT.z, 6, 'Seabird Lookout'),
  Z('lake', LAKE.x, LAKE.z, LAKE.rimR, 'Crater Lake'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- the seeded trees: hardy little trees on the inland side of the island, clear of the paths, the water, the cove, the hill's pole, the lookout, the hut and the spawn ----
const GREENS = freeze([0x6f9455, 0x7fa35e, 0x86a862]);
/** Where a tree may stand: on land, well inside the oval, clear of everything the spec puts somewhere. */
function room(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  const B = EASTERISLAND_BOUNDS;
  if (x < B.minX + 2 + r || x > B.maxX - 2 - r || z < B.minZ + 2 + r || z > B.maxZ - 2 - r) return false;
  if (inSea(x, z)) return false;
  if (pathGap(x, z) < 1 + r) return false;
  if (inWater(x, z)) return false;
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.rimR + 2.5 + r) return false; // the whole bowl and its 3 m rim (was the water's edge + 2: a tree could stand on the crest)
  if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r + 1 + r) return false; // the hill is raised ground: no trunk is set into its slope
  if (x > COVE.cx - COVE.rx - 1 - r && x < COVE.cx + COVE.rx + 1 + r && z > COVE.cz - COVE.rz - 1 - r && z < COVE.cz + COVE.rz + 1 + r) return false;
  if (Math.hypot(x - HUT.x, z - HUT.z) < 3.5 + r) return false;
  if (Math.hypot(x - PENNANT.x, z - PENNANT.z) < 1.5 + r) return false;
  if (Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 3 + r) return false;
  if (Math.hypot(x - EASTERISLAND_SPAWN.x, z - EASTERISLAND_SPAWN.z) < 4) return false;
  return true;
}
export function trees() {
  const rnd = mulberry32(0x61de);
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const out = [];
  for (let i = 0; i < 400 && out.length < 22; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.8;
    const x = ISLAND.oval.cx + Math.cos(a) * d * ISLAND.oval.rx;
    const z = ISLAND.oval.cz + Math.sin(a) * d * ISLAND.oval.rz;
    const s = 0.9 + rnd() * 0.5;
    if (!room(x, z, 0.45 * s)) continue;
    out.push(freeze({ x: round2(x), z: round2(z), s: round2(s), colour: GREENS[Math.floor(rnd() * GREENS.length)] }));
  }
  return out;
}

// ---- everything solid ---------------------------------------------------------------------------------------------------------------------------------------------------------
/** The coast rocks as a ring of overlapping circles following the oval (the walk knows circles only), the hut's shell as a ring, the hill's pennant pole, and the tree trunks. The lookout's lip is knee-high and walk-over; there is nothing solid in the sea. */
export function islandColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  const o = ISLAND.oval;
  for (let i = 0; i < COAST_ROCKS.count; i++) { // the coast: on the oval, dense enough to overlap: one low wall with no gap (there is nothing beyond it)
    const a = (i / COAST_ROCKS.count) * Math.PI * 2;
    out.push({ x: round2(o.cx + Math.cos(a) * o.rx), z: round2(o.cz + Math.sin(a) * o.rz), r: COAST_ROCKS.r });
  }
  const hw = HUT.w / 2 - 0.9, hd = HUT.d / 2 - 0.9; // the hut's shell as a ring of circles round its edge
  const nx = Math.max(1, Math.ceil((2 * hw) / 1.2)), nz = Math.max(1, Math.ceil((2 * hd) / 1.2));
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) out.push({ x: round2(HUT.x - hw + (2 * hw * i) / nx), z: round2(HUT.z + s * hd), r: 0.9 });
  for (let i = 1; i < nz; i++) for (const s of [-1, 1]) out.push({ x: round2(HUT.x + s * hw), z: round2(HUT.z - hd + (2 * hd * i) / nz), r: 0.9 });
  out.push({ x: HUT.x, z: HUT.z, r: 1.4 }); // the fill, so no phantom free cell hides inside
  out.push({ x: PENNANT.x, z: PENNANT.z, r: 0.25 }); // the pole
  out.push(...trees().map((t) => ({ x: t.x, z: t.z, r: round2(0.4 * t.s) })));
  return out;
}

// ---- the look (start: clean salt light, green land, deep water, one bright sky) ---------------------------------------------------------------------------------------------
export const LOOK = freeze({
  top: 0x7fb4e0, horizon: 0xdcecf2, // a clean sky over a pale sea haze
  grass: 0x8fb46a, rock: 0x55504c, path: 0xb59a6e,
  water: 0x3f7fa8, lake: 0x4f93a6, // the sea and the crater lake
});
export const EASTERISLAND_POIS = freeze([
  [2, 30], // the spawn, on the jetty
  [2, 31], // the jetty's end: on the deck, not in the cove
  [8.5, 21.5], // the boat hut, a step off the loop
  [13.4, 2.6], // the windy hill's top, beside the pennant pole
  [29, -17], // the seabird lookout
  [-18, -21.5], // the crater spur's end, on the lake's shore, out of the water
  [-14, -29], // the spur's foot, on the loop's north bend
].map(([x, z]) => freeze({ x, z })));
