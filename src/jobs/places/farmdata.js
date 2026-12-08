// =============================================================================
// PLACE JOBS, THE FARM: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; the Farm's bounds are x -44..44, z -44..50.
// Read with src/world/farm.js (the barn at (0, -15), its hay door and hayloft, the four-hop bale stair, the wheat field) and test/jobsfarm.test.js, which holds every
// number here equal to the world's own and walks every point.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const SPAWN = P(0, 47.8);
export const LOFT_Y = 3.0;
// The barn cat waits on the lane between the gate and the barn, in plain view from the spawn (17 m up the lane). When the child comes near she trots off along the lane, the yard and the
// barn's east side to the wheat field's edge (waiting whenever the child falls back) and calls into the wheat. After the pick-up she trots to the foot of the bale stair and calls there.
export const MUM_START = P(1.5, 30);
export const FIELD_EDGE = Object.freeze({ x: 10.2, z: -22.4, r: 2.2 }); // step 1 ends here, beside her: the track into the wheat leaves the yard at (10.5, -21)
export const GAZE = P(8, -34); // she stares out into the wheat
export const STAIR_FOOT = P(7.6, -8.0); // east of the first bale, where she is in view from the wheat's edge round the barn's corner
export const ROUTES = Object.freeze({
  edge: Object.freeze([P(3, 14), P(8.5, -3), P(9.6, -9), P(10.5, -19.5), P(FIELD_EDGE.x + 0.8, FIELD_EDGE.z + 0.6)]),
  foot: Object.freeze([P(10.5, -19.5), P(9.6, -9), STAIR_FOOT]),
});
// Where she is when the job ends: up in the loft, by the hay door (the barn's front wall is at z -10.5; the hay door perch is (1.2, -10.8), y 3.0).
export const MUM_LOFT = Object.freeze({ x: 2.5, y: LOFT_Y, z: -11.6 });
// Three tufts of wheat that sway, in the field (x -16..22, z -41..-23.5, not on the track or the scarecrow's clearing); the kitten is in one of them (seeded).
export const SPOTS = Object.freeze([P(12.5, -28.5), P(1, -33.5), P(-5.5, -27.5)]);
// The bale stair and the loft, as the world has them (the four perches of area.anchors.baleRoute): ground to bale, bale to bale, bale to hay door, hay door to loft.
export const CLIMB = Object.freeze([
  Object.freeze({ x: 4.6, y: 0.9, z: -9.55 }), Object.freeze({ x: 3.2, y: 1.8, z: -9.95 }), Object.freeze({ x: 1.2, y: LOFT_Y, z: -10.8 }), Object.freeze({ x: 0.3, y: LOFT_Y, z: -12.8 }),
]);
export const HAYLOFT = CLIMB[3];
// Her nest, and the orange kitten's place in it: the hayloft's own barn cat and kittens (src/farmanimals.js) sit at these spots, and on a job walk they sit out (world/farm.js).
export const NEST = Object.freeze({ x: -2.2, y: LOFT_Y, z: -14.6 });
const TO_LOFT = Math.atan2(HAYLOFT.x - NEST.x, HAYLOFT.z - NEST.z); // she lies facing the visitor's side
export const NEST_KITTEN = Object.freeze({ x: NEST.x + Math.sin(TO_LOFT + 0.15) * 0.72, y: LOFT_Y, z: NEST.z + Math.cos(TO_LOFT + 0.15) * 0.72 });
// Her coat: the hayloft cat's own (a grey tabby with white paws); the kitten is the orange one of her litter's three (the item the child carries is a plain tabby).
export const MUM_COAT = Object.freeze({ base: 0x8d8a86, belly: 0xf1ece2, accent: 0x5e5b58, scale: 1, stripes: true });
