// src/world/lavendervalleylifeplan.js — Lavender Valley life plan (slice 2 data).
// Spec: docs/superpowers/specs/2026-12-10-lavender-valley-design.md §3 "Small life",
// §4 "Life & pacing", §8, §10 (slice 2). Pure data, zero imports from THREE.
//
//   z=-45 …+45: three terraces (T3 top, T1 bottom) cut by the DRY stream at x≈0.
//     The apprentice tends the marked row and follows the bees from the farmhouse
//     garden to the hive side. Bees (≤80, one InstancedMesh) hum the compass;
//     butterflies, one lizard and swallows keep the rows company.
//
// CARE (spec §4 binding): the apprentice is ONE unnamed drawn figure from the
// people kit — never the farmer, never a real person's likeness, no dialogue
// (the "thank you" is a Call ring). Bees never sting or chase; no health or
// fear system. The farmer is never shown.
//
// Slice-2 CODE (not data, omitted here): the ≤80 bees as one InstancedMesh with
// the hum compass + ripple + the near-pool cue; bee flight paths; swallow dives.
// All points are pure {x, z} ground anchors, probed against the slice-1 plan
// (walkable, off colliders, dry; the stream bed is never used).
// ============================================================================

/** Stillness spot: a marked row of T1 where the apprentice can sit (spec §4). */
export const MARKED_ROW = Object.freeze({ x: 20, z: 42 });

/** Follow-the-bees route: farmhouse garden → mid rows → hive side (spec §4). */
export const FOLLOW_BEE_ROUTE = Object.freeze([
  { x: 28, z: -8 },   // farmhouse garden by the plane tree
  { x: 10, z: 4 },    // mid-terrace rows on the cart track
  { x: -8, z: 18 },   // lower rows east of the dry stream
  { x: -24, z: 30 },  // open rows west of the stream
  { x: -38, z: 35 },  // hive side, clear of the hive's hedge and wall
]);

/** The apprentice's working spot beside the barn, facing the basket row. */
export const APPRENTICE_SPOT = Object.freeze({ x: -12, z: -28 });
/** Cut bunches waiting to carry to the barn racks (spec §4 verb). */
export const BUNCH_BASKET = Object.freeze({ x: -9, z: -29 });

/** Cut-and-carry route: row end → barn racks (spec §4 verb). */
export const BUNCH_RUN = Object.freeze([
  { x: 12, z: -34 },  // marked-row end of T3
  { x: -22, z: -23 }, // barn racks on the track
]);

/** Lizard basking on the sunny bank of the dry stream (one lizard, §4). */
export const LIZARD = Object.freeze({ x: 3, z: 6 });

/** Swallow perch ground below the barn eaves and the top-row sky. */
export const SWALLOW_SPOTS = Object.freeze([
  { x: -20, z: 42 },  // open sky over T1 rows
  { x: 22, z: -33 },  // open sky over T3 rows
]);

/** Butterfly patches: the plane-tree garden and the hive-side rows. */
export const BUTTERFLY_PATCHES = Object.freeze([
  { x: 30, z: 0 },
  { x: -30, z: 38 },
]);

/** Ambient sound anchors: hive-side hum, rows' cicadas, barn racks (code cue). */
export const SOUND_SPOTS = Object.freeze({
  hum: Object.freeze({ x: 14, z: 40 }),
  cicadas: Object.freeze({ x: 12, z: -34 }),
  barn: Object.freeze({ x: -22, z: -23 }),
});

/** How many of each life kind the code spawns from this plan (spec §4). */
export const LIFE_COUNTS = Object.freeze({
  apprentices: 1,
  bees: 80,
  butterflies: 12,
  lizards: 1,
  swallows: 4,
});
