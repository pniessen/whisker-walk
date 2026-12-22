// =============================================================================
// THE STEPPE: THE PLAN (slice 1: the place). Every coordinate of the walkable grassland: the wide box, the slow
// river with its one ford of flat stones, the camp with its three felt tents and the felt rack, the two far hollows
// with their lone trees and springs, the broad rise with the cairn, and the cat's arrival: pure data and pure
// functions (no THREE, no clock, no Math.random; the ford stones use a seeded stream). North is -z, east is +x,
// metres. Layout only: the herd, the sky layers, the dust and the story come in later slices. Nothing real is
// named or drawn: no real person, family, place or brand. The cairn is a plain landmark point (kind 'cairn'):
// no cloth, no ring path, no offering spot, no name - the owner's questions stay open.
//
//   x 0                                                             x 400 (east)
//   z 0    ~ RIVER in (152,0), a slow S-bend to the south-east ~
//             HOLLOW A (120,40)                               THE RISE (330,58)
//              lone tree + spring, 5 m across                  a broad 6 m rise: a walk, no climb
//                 \                                            the CAIRN (330,55): a view, nothing to press
//                  \  the river, 8 m wide
//   z 110            BEND (192,116): where the herd drinks (a later slice)
//   z 120                FORD (204.5,120): flat stones, the one crossing
//   z 190   CAMP (70,190): three tents + the rack         HOLLOW B (250,190): tree, spring, flat stone
//           SPAWN (70,190), on the herd track
//   z 240                          ~ RIVER out (392,236), south-east ~
// =============================================================================

import { mulberry32 } from '../rng.js';

export const STEPPE_NAME = 'The Steppe';
export const STEPPE_BOUNDS = Object.freeze({ minX: 0, maxX: 400, minZ: 0, maxZ: 240 });
export const STEPPE_SPAWN = Object.freeze({ x: 70, z: 190 }); // in the camp, on the herd track, looking north-east toward the bend

const freeze = Object.freeze;
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the river: the place's only water, a slow S-bend from the north edge to the south-east -------------------------
export const RIVER = freeze({
  /** @type {readonly (readonly number[])[]} */
  pts: freeze([[152, 0], [150, 40], [138, 76], [174, 94], [201, 108], [208, 132], [242, 160], [300, 196], [392, 236]].map((p) => freeze(p))),
  w: 8, // the width in metres
});
export const SPRINGS = freeze([
  freeze({ id: 'hollow-a', minX: 120.5, maxX: 125.5, minZ: 41.5, maxZ: 46.5 }), // 5 m across, at far hollow A
  freeze({ id: 'hollow-b', minX: 251.5, maxX: 256.5, minZ: 190.5, maxZ: 195.5 }), // 5 m across, at far hollow B
]);

// ---- the ford: the one crossing, flat stones where a track meets the river ---------------------------------------------
export const FORD = freeze({ x: 204.5, z: 120, across: 11 }); // the crossing point on the river's middle line and its width along the bank
export function fordStones() {
  const rnd = mulberry32(0x57ee);
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    out.push(freeze({
      x: round2(199 + t * 12 + (rnd() - 0.5) * 1.2),
      z: round2(121.6 - t * 3.2 + (rnd() - 0.5) * 1.2),
      r: round2(0.35 + rnd() * 0.3),
    }));
  }
  return out; // flat stones: not solid; the ford path covers the water here
}

// ---- the camp: three round felt tents and a felt rack, in a shallow fold ----------------------------------------------------------------
export const TENTS = freeze([
  freeze({ x: 62, z: 183, yaw: 0.85 }),
  freeze({ x: 78, z: 180, yaw: -0.67 }), // was (76, 182): it stood 2.7 m inside the hollow track and touched the herd track's edge (slice 1 fix)
  freeze({ x: 72, z: 197, yaw: -2.87 }),
]); // 6.4 m across at the base, 3 m tall; each yaw faces the camp middle where the spawn stands
export const RACK = freeze({ x: 69, z: 182.5, len: 4, yaw: 1.5 }); // the felt rack between the two north tents

// ---- the two far hollows, the rise and the cairn ------------------------------------------------------------------------------------
export const HOLLOW_A = freeze({ x: 120, z: 40 });
export const TREE_A = freeze({ x: 116, z: 37, s: 1.7 }); // the lone tree of hollow A
export const HOLLOW_B = freeze({ x: 250, z: 190 });
export const TREE_B = freeze({ x: 246, z: 186, s: 1.7 }); // the lone tree of hollow B
export const FLAT_STONE = freeze({ x: 249, z: 193, r: 0.9 }); // the flat stone by hollow B's spring: ankle-high, solid
export const RISE = freeze({ x: 330, z: 58, r: 14, h: 6 }); // a broad rise: a walk to the top, no climb, no leap
export const CAIRN = freeze({ x: 330, z: 55, kind: 'cairn' }); // a plain landmark point: a stack of flat stones, a view; nothing to press

// ---- the paths: polylines of [x, z] points by width (metres) ----------------------------------------------------------------------------
const group = (/** @type {number} */ w, /** @type {number[][]} */ segs) => freeze({ w, segs: freeze(segs.map((s) => freeze(s))) });
export const PATHS = freeze([
  group(2.4, [[62, 194], [70, 190], [118, 163], [160, 138], [188, 114]]), // the herd track: from the camp to the bend's bank
  group(1.8, [[70, 190], [83, 190], [92, 152], [106, 100], [112, 48]]), // the hollow track: from the camp to far hollow A (it leaves east of the tents: it first ran through the tent at (76, 182) and the rack)
  group(2.4, [[200, 121], [210, 119]]), // the ford: flat stones across the river, the one crossing
]);

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far (x, z) is past the nearest path's edge (negative: on a path). */
export function pathGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const g of PATHS) {
    for (let i = 0; i < g.segs.length - 1; i += 1) { // the groups are polylines of [x, z] points
      const [ax, az] = g.segs[i];
      const [bx, bz] = g.segs[i + 1];
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) - g.w / 2);
    }
  }
  return best;
}
export const onPath = (/** @type {number} */ x, /** @type {number} */ z) => pathGap(x, z) <= 0;

/** How far (x, z) is from the river's middle line. */
function riverGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  const pts = RIVER.pts;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
    best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)));
  }
  return best;
}
/** True where the cat would be in water: in the river's band or in a spring pool. The ford is crossed on the ford path, which covers the water there. */
export function inWater(/** @type {number} */ x, /** @type {number} */ z) {
  if (SPRINGS.some((s) => x > s.minX && x < s.maxX && z > s.minZ && z < s.maxZ)) return true;
  return riverGap(x, z) < RIVER.w / 2;
}

// ---- the zones ----------------------------------------------------------------------------------------------------------------------------
const Z = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ name) => freeze({ id, x, z, r, name });
export const ZONES = freeze([
  Z('camp', 70, 190, 14, 'The Camp'),
  Z('bend', 192, 116, 12, 'The River Bend'),
  Z('ford', 205, 120, 5, 'The Ford'),
  Z('hollow-a', 120, 40, 9, 'Far Hollow A'),
  Z('hollow-b', 250, 190, 9, 'Far Hollow B'),
  Z('rise', 330, 58, 14, 'The Rise'),
]);
export const zoneAt = (/** @type {number} */ x, /** @type {number} */ z) => ZONES.find((k) => Math.hypot(x - k.x, z - k.z) <= k.r)?.id ?? null;

// ---- everything solid -------------------------------------------------------------------------------------------------------------------------
/** The three tents, the felt rack, the two lone trees, the flat stone and the cairn, as { x, z, r } circles (the walk's colliders). The ford stones are flat (not solid) and the rise is ground, not an object. */
export function steppeColliders() {
  return [
    ...TENTS.map((t) => ({ x: t.x, z: t.z, r: 3 })),
    { x: RACK.x, z: RACK.z, r: 2.1 },
    { x: TREE_A.x, z: TREE_A.z, r: round2(0.45 * TREE_A.s) },
    { x: TREE_B.x, z: TREE_B.z, r: round2(0.45 * TREE_B.s) },
    { x: FLAT_STONE.x, z: FLAT_STONE.z, r: FLAT_STONE.r },
    { x: CAIRN.x, z: CAIRN.z, r: 1 },
  ];
}

// ---- the look (start: a big pale sky, dry gold-green grass, slow grey water) -----------------------------------------------------------------
export const LOOK = freeze({
  top: 0x9db8d8, horizon: 0xe8dfc6, // a big pale blue sky over a pale haze
  grass: 0xa9a458, // the base grass: a dry gold-green
  riseTint: 0xc9bd90, flatTint: 0x8fa06a, foldTint: 0xbdb48a, // the ground's three tints: the pale dry rise, the green river flat, the yellow-grey fold
  water: 0x93a8b4, // slow grey-blue water
  path: 0xc2b483, // flattened, bent grass: the tracks and the ford are a vertex colour, not geometry
});
/** @type {readonly Readonly<{ x: number, z: number }>[]} */
export const STEPPE_POIS = freeze([
  [70, 190], // the camp and the spawn
  [188, 114], // the bend's bank, where the herd track ends
  [112, 48], // far hollow A, below the lone tree
  [116, 40], // under the lone tree of hollow A, on its south side (the tree's trunk stands at 116, 37: a point in the trunk could not be reached)
  [246, 189], // under the lone tree of hollow B, on its south side (trunk at 246, 186)
  [249, 195.5], // by the flat stone at hollow B, on its south side (the stone is at 249, 193)
  [330, 57.5], // at the cairn on the rise, on its south side (the cairn stands at 330, 55)
].map(([x, z]) => freeze({ x, z })));
