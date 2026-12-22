// THE FIRST WATER: where things stand (world/redrockdesertplan.js: north is -z, the Flats at the south, the Stone Windows beyond the rim). Numbers only, read with the plan so a spot and the picture never disagree;
// the contract test floods the walk from the spawn and checks that every spot can be reached on foot. Animals only: no people, no ruins, no rock art, nothing from any other people's land.
import { DRY_WASH, JUNIPER_SHADE, ROCK_POOL, POTHOLES, FRAME_STONE, FREESTANDING_ARCH, LANDING_SHELF, THE_GAP, FINS } from '../../world/redrockdesertplan.js';
import { WREN_SPOT } from '../../world/redrockdesertlifeplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
/** @param {number[][]} a */ const route = (a) => Object.freeze(a.map(([x, z]) => pt(x, z)));

// ---- chapter 1, the dry pool --------------------------------------------------------------------------------------------------------------------------------------------------------------
export const SHADE = pt(JUNIPER_SHADE.x - 1.9, JUNIPER_SHADE.z - 2.3); // where she sits in the juniper's shade: 2.9 m from the trunk
export const MOSEY_HOME = pt(18.5, 26.5); // Mosey's own spot by the juniper (the life's MOSEY_SPOT): where she stands when she is met
export const MEET_R = 2.6; // metres: a press beside a character
/** Mosey's slow way from the juniper to the pool's east bank (she waits for the cat; open ground, clear of the road's post). */
export const MOSEY_ROUTE = route([[18.5, 26.5], [10, 25.5], [0, 23.5], [-10, 20], [-19, 18.5], [-21.4, 19.2]]);
export const POOL_SPOT = pt(-21.6, 16.2); // the bank of the rock pool, where she looks in
export const POOL_R = 3;

// ---- chapter 2, the first water --------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The dry wash's line, as the world paints it (world/redrockdesert.js drawGroundPaint): the head in the north-east, a bend, and the pool at its south-west end. */
export const WASH = route([[DRY_WASH.from.x, DRY_WASH.from.z], [(DRY_WASH.from.x + DRY_WASH.to.x) / 2 + 3, (DRY_WASH.from.z + DRY_WASH.to.z) / 2 - 2], [DRY_WASH.to.x, DRY_WASH.to.z]]);
export const BED_R = 3.7; // metres either side of the wash line: the dry bed (the world paints it 3.2 either side)
export const BANK = route([[33.6, -25.9], [28.1, -21], [22.5, -16.1], [17, -11.2], [11.4, -6.3], [5.7, -1.4], [0.1, 3.3], [-5.6, 8], [-11.2, 12.8], [-16.8, 17.5], [-22.5, 22.2]]); // the high bank, 5.5 m off the bed's south-east side
export const HEAD_SPOT = pt(33.6, -25.9); // the high bank at the wash's head, where Skitter waits
export const HEAD_R = 3.5;
/** Skitter's run up the road and along the paths to the wash's head (she waits for the cat). */
export const SKITTER_ROUTE = route([[0, 10], [0, -12], [0, -26], [14, -30.5], [26, -31.5], [33.6, -25.9]]);
export const SHELTER_R = 3; // she sits within this of the shade spot
export const SIT_S = 11; // seconds she sits while the far shower falls (it only counts while she stays near)
export const BOW_S = 8; // seconds the rainbow is looked at
export const FRONT_MPS = 3; // the water front's pace down the wash; it waits when she is in the bed or far behind
export const FRONT_WAIT_R = 15; // metres: the front waits while she is farther than this from it
export const FRONT_START_R = 14; // the front sets off when she is this near the wash's head
export const POOL_END_R = 7; // she must be this near the pool for the run to end
export const SPLASH_R = 3.4;

// ---- chapter 3, the stone windows ----------------------------------------------------------------------------------------------------------------------------------------------------------------
export const LANDING = pt(LANDING_SHELF.x, LANDING_SHELF.z);
export const LANDING_R = 3.8;
/** Skitter's way from the pool's bank, by the road and the paths, through the Gap to the landing shelf (she waits for the cat). */
export const GAP_TRAIL = route([[-22.5, 22.2], [-4, 24], [0, 12], [0, -12], [0, -26], [14, -30.5], [26, -31.5], [28.5, -35], [28, -41], [26.5, -47]]);
export const RUSK_AT = pt(24, -53.5);
export const RUSK_ROUTE = route([[24, -53.5], [12, -57.5], [-1, -60], [-8, -60.5], [-14, -61], [-14, -63.5]]); // Rusk leads along the fin walk's path to the wren
export const WREN = pt(WREN_SPOT.x, WREN_SPOT.z);
export const WREN_R = 3.2;
export const SLOT_X = FINS.cols[0] + 1.2; // the first slot: -10.8
export const PEEK_ROUTE = route([[-14, -63.5], [-14, -61], [SLOT_X, -61], [SLOT_X, -66]]); // Rusk goes round the fins' end to the slot
export const PEEK_SPOT = pt(SLOT_X, -77); // in the slot, at the little arch
export const PEEK_R = 2;
export const PEEK_ARCH = pt(SLOT_X, -81.3); // the little arch at the slot's north end (the window)
export const HERD = Object.freeze([{ x: -13.5, z: -97.5, yaw: 2.6 }, { x: -9, z: -98.5, yaw: 3.6 }]); // two bighorn on the far ledge, seen through the window (the spec's two more bighorn)
export const POTHOLE_ROUTE = route([[-10.8, -66], [-10.8, -61], [-1, -60], [12, -57.5], [24, -56], [29, -60], [31.2, -62.8]]); // Rusk goes back along the paths to the potholes
export const POTHOLE_SPOT = pt(31.4, -63.4); // the west edge of the field, by the dishes (the east dishes are the Pools job's)
export const POTHOLE_R = 3;
export const SIT_POTHOLE_S = 6;
export const FRAME_SPOT = pt(FRAME_STONE.x + 1.0, FRAME_STONE.z + 0.5); // beside the worn stone (the plan's own point)
export const FRAME_R = 2.2;
export const SUNSET_S = 12; // the sun goes down over this long once she sits (only while she stays near)
export const ARCH_MID = pt((FREESTANDING_ARCH.legs[0].x + FREESTANDING_ARCH.legs[1].x) / 2, FREESTANDING_ARCH.legs[0].z);
export const RUSK_END = pt(ARCH_MID.x + 0.4, ARCH_MID.z + 1.9); // Rusk steps in under the arch
export const RUSK_FRAME = pt(FRAME_STONE.x + 3.6, FRAME_STONE.z - 0.8);
export const SUN_AT = Object.freeze({ x: ARCH_MID.x, y: 3.4, z: ARCH_MID.z - 1.4 }); // the low sun, seen through the arch from the stone

/** The nine potholes' dishes exactly as the world paints them (world/redrockdesert.js drawGroundPaint), so the water lies in them. */
export const POTHOLE_DISHES = Object.freeze(Array.from({ length: POTHOLES.count }, (_, i) => {
  const a = i * 2.39996, d = POTHOLES.r * Math.sqrt((i + 0.5) / POTHOLES.count), across = 0.8 + ((i * 5) % 9) * 0.2125;
  return Object.freeze({ x: POTHOLES.x + Math.cos(a) * d, z: POTHOLES.z + Math.sin(a) * d, r: across / 2 });
}));

export const POOL = Object.freeze({ cx: (ROCK_POOL.minX + ROCK_POOL.maxX) / 2, cz: (ROCK_POOL.minZ + ROCK_POOL.maxZ) / 2, w: ROCK_POOL.maxX - ROCK_POOL.minX, d: ROCK_POOL.maxZ - ROCK_POOL.minZ });
export const GAP = pt(THE_GAP.x, THE_GAP.z);
export const NEAR_R = 6; // a character that is guiding waits until she is this near
/** The long shadows the two buttes throw across the Gap, toward the east and a little south (the evening sun is low in the west): from each butte's foot, a strip `len` long and `w` wide. */
export const SHADOWS = Object.freeze([{ x: 22, z: -37, len: 15, w: 5, dx: 0.94, dz: 0.34 }, { x: 34, z: -37, len: 14, w: 5.5, dx: 0.94, dz: 0.34 }]);
