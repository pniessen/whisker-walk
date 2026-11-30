// =============================================================================
// PLACE JOBS, THE FARM: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; the Farm's bounds are x -44..44, z -44..50.
// Read with src/world/farm.js (the barn at (0, -15), its hay door and hayloft, the four-hop bale stair, the wheat field) and test/jobsfarm.test.js, which holds every
// number here equal to the world's own and walks every point.
// =============================================================================
const P = (x, z) => Object.freeze({ x, z });

export const SPAWN = P(0, 47.8);
// The barn cat stands inside the hay door (the barn's front wall is at z -10.5; the hay door perch is (1.2, -10.8), y 3.0), a little to the side of where a climbing cat lands.
export const LOFT_Y = 3.0;
export const MUM = Object.freeze({ x: 2.5, y: LOFT_Y, z: -11.6 });
// She calls toward the wheat: the track into the field leaves the yard at (10.5, -21), round the barn's east side.
export const TRACK_MOUTH = P(10.5, -21);
// Step 1: the yard in front of the barn, under the hay door (the barn doors' own POI is at (0, -8.2)).
export const YARD = Object.freeze({ x: 2.2, z: -5.6, r: 3 });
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
