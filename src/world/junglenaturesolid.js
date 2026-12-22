// =============================================================================
// THE JUNGLE LODGE: NATURE CORNERS, the solid part (beauty pass 25, round 2, 2026-12-22). Pure data, so the stage that owns the walk's colliders can read it without
// loading the corners' drawing (junglenature.js, lazy). The fallen log (about 0.5 m thick, 3 m long) and the mossy stump (about a metre high) are solid: they get small round
// colliders, so the cat walks round them and not through them. Same spots and shapes as the drawing; nothing here draws.
// =============================================================================

/** The three corners: where each one stands and how it is shaped. `yaw` is the log's and limb's lie, `len` its length, `r0`/`r1` its radius at each end. */
export const CORNERS = Object.freeze({
  log: Object.freeze({ x: -2.9, z: 30.2, yaw: -0.9, len: 2.6, r0: 0.5, r1: 0.37 }),
  stump: Object.freeze({ x: 2.7, z: 29.6, r: 0.7, h: 1.0 }),
  windfall: Object.freeze({ x: -19.6, z: 2.5, yaw: 2.5, len: 2.4, r0: 0.34, r1: 0.26 }),
});

/** Round colliders ({ x, z, r }) for the solid corners: the log as three overlapping rounds along its axis (its ends inside the log's length), the stump as one round at its foot. The windfall limb is light and stays soft. */
export function cornerSolids() {
  const L = CORNERS.log, dx = Math.cos(L.yaw), dz = Math.sin(L.yaw);
  const logRounds = [-0.9, 0, 0.9].map((o) => Object.freeze({ x: L.x + dx * o, z: L.z + dz * o, r: 0.45 }));
  const S = CORNERS.stump;
  return [...logRounds, Object.freeze({ x: S.x, z: S.z, r: 0.7 })];
}
