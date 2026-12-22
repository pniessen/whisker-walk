// Skyreach, slice 1 (the prototype: docs/superpowers/specs/2026-12-09-skyreach-design.md, section 2): the plan of the two cloud islands,
// pure data and pure maths (no THREE), so the never-stuck sweep (test/skyreach.test.js) and the drawing (skyreach.js) read the same numbers.
// Every size is a starting value for the owner to tune from pictures. x runs east, z south; the ground is flat at y = 0.
//
// Island A (the home island) is an oval about 32 x 26 m; ledge B an oval about 18 x 14 m, 18 m east of A's updraft pad (pad centre to pad centre).
// Each island is ringed by a rim of cloud puffs, and every puff is a circle collider: the rim is the island's edge, so pressing into it eases her
// back (the walk's own collider push) and there is no drop to fall off. The two rims are sealed, so the gap between the islands cannot be walked:
// only the glide (slice 2) crosses it. Nothing here is saved and nothing offers the place but `?skyreach=1`.

export const SKYREACH_ID = 'skyreach';
export const SKYREACH_NAME = 'Skyreach'; // its name on the map and its card (scripts/newworld-promote.mjs reads it)

const freeze = Object.freeze;

/** @typedef {{ id: string, x: number, z: number, rx: number, rz: number }} Island */

// The two islands: centre and the semi-axes of the rim's oval (the puffs sit on it).
export const ISLAND_A = freeze({ id: 'A', x: 0, z: 0, rx: 16, rz: 13 });
export const ISLAND_B = freeze({ id: 'B', x: 36, z: 0, rx: 9, rz: 7 });
export const ISLANDS = freeze([ISLAND_A, ISLAND_B]);

export const PUFF_SPACING = 0.8; // metres along the oval between two rim puffs' centres: closer than their width, so the rim has no gap
export const PUFF_R_MIN = 0.55; // collider radii, a cloud puff about 1.2 m wide (0.6 radius) on average
export const PUFF_R_MAX = 0.68;
export const PAD_R = 2.2; // the updraft pad's disc

// The pads: A's on its east lip, B's on its west lip, 18 m apart at the same height.
export const PAD_A = freeze({ id: 'pad-a', island: 'A', x: 12.6, z: 0, r: PAD_R });
export const PAD_B = freeze({ id: 'pad-b', island: 'B', x: 30.6, z: 0, r: PAD_R });
export const PADS = freeze([PAD_A, PAD_B]);
export const PAD_GAP = 18;

// Where she steps off a glide (slice 2): inboard of the far pad, never on it, so she is not carried straight back.
export const HOP_OFFS = freeze([
  freeze({ id: 'hop-b', island: 'B', x: 34.6, z: 0 }),
  freeze({ id: 'hop-a', island: 'A', x: 8.6, z: 0 }),
]);

// Three sky-flower spots on A, and the bell on B (drawn in slice 3; here they are only places a cat must be able to reach).
export const FLOWER_SPOTS = freeze([
  freeze({ id: 'flower-1', x: -9.5, z: -6 }),
  freeze({ id: 'flower-2', x: -3, z: 7.5 }),
  freeze({ id: 'flower-3', x: 3.5, z: -8 }),
]);
export const BELL_SPOT = freeze({ x: 39.5, z: -1.8 });
export const BELL_POSTS = freeze([freeze({ x: 39.5, z: -2.8, r: 0.14 }), freeze({ x: 39.5, z: -0.8, r: 0.14 })]); // the arch she stands under
export const WISP_SPOT = freeze({ x: -4, z: -3.2 }); // where the little cloud rests, in sight of the spawn
export const CUSHION_SPOT = freeze({ x: 38.4, z: 3 }); // the cloud cushion on B: a place to sit

// She starts on A, west of the pad, facing east at it; ledge B has its own arrival (?skyreach=1&at=b) so the owner can walk it too before the glide exists.
export const SKYREACH_SPAWN = freeze({ x: -9, z: 0 });
export const SKYREACH_ARRIVE_B = freeze({ x: 36, z: 1.5, yaw: Math.PI / 2 }); // facing west, back at A

// The walkable bounds: one box round both rims. Outside the rims the box is open air she cannot reach (the rims are sealed).
export const SKYREACH_BOUNDS = freeze({ minX: -17.5, maxX: 46.5, minZ: -14.5, maxZ: 14.5 });

// The camera never looks at a void: the sea of clouds lies this far below the islands, and fades into the sky's horizon.
export const SEA_Y = -16;

const h01 = (/** @type {number} */ n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); }; // a fixed pseudo-random, no stream

/** Points round an island's rim, about `spacing` metres apart: [{ x, z, r }] (r is the puff's collider radius). @param {Island} isl */
export function rimPuffs(isl, spacing = PUFF_SPACING) {
  // the oval's perimeter, walked in fine steps so the spacing is true along the curve
  const steps = 720;
  const out = [];
  /** @type {{ x: number, z: number } | null} */ let prev = null;
  let acc = 0;
  let k = 0;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const p = { x: isl.x + Math.cos(a) * isl.rx, z: isl.z + Math.sin(a) * isl.rz };
    if (prev) acc += Math.hypot(p.x - prev.x, p.z - prev.z);
    if (!prev || acc >= spacing) {
      out.push({ x: p.x, z: p.z, r: PUFF_R_MIN + (PUFF_R_MAX - PUFF_R_MIN) * h01(k + isl.x * 3 + 1) });
      acc = 0;
      k++;
    }
    prev = p;
  }
  // close the ring: drop the last point when it lands on top of the first
  const f = out[0];
  const l = out[out.length - 1];
  if (out.length > 2 && Math.hypot(f.x - l.x, f.z - l.z) < spacing * 0.5) out.pop();
  return out;
}

/** The nature corners' solid parts (skyreachcorners.js): three circles along the fallen spruce, two on the lichen boulder. */
const CORNER_COLLIDERS = freeze([[-8.25, -2.72, 0.35], [-7.2, -2.52, 0.35], [-6.15, -2.33, 0.35], [-3.9, 2.9, 0.5], [-2.9, 2.9, 0.5]].map(([x, z, r]) => freeze({ x, z, r })));

/** The walk's colliders: every rim puff of both islands, the bell arch's two posts, and the corners' log and boulder. */
export const SKYREACH_COLLIDERS = freeze([...ISLANDS.flatMap((isl) => rimPuffs(isl).map((p) => freeze({ x: p.x, z: p.z, r: p.r }))), ...BELL_POSTS, ...CORNER_COLLIDERS]);

/** True inside an island's rim oval (the grass; the rim's own width is inside it). @param {Island} isl */
export const insideIsland = (isl, /** @type {number} */ x, /** @type {number} */ z) => ((x - isl.x) / isl.rx) ** 2 + ((z - isl.z) / isl.rz) ** 2 <= 1;

/** The island a point is on, or null (open air). */
export const islandAt = (/** @type {number} */ x, /** @type {number} */ z) => ISLANDS.find((i) => insideIsland(i, x, z)) ?? null;
