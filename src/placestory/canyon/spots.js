// Where the canyon story's things are, in the world's coordinates (rockcanyonplan.js, rockcanyonlifeplan.js). Numbers only; the contract test floods the walk and checks each is free and reached.
import { ECHO_STONES, LAMP_WALL, HALL } from '../../world/rockcanyonplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// Stage 1, the water: three glints on the channel (she steps up to each), then the cistern's rim
export const GLINT_SPOTS = Object.freeze([pt(-36, 0.8), pt(-8, 1.4), pt(15, 1.8)]);
export const GLINT_R = 3.6; // (play-fix 17: from 2.2, so walking down the canyon path wakes each glint; the channel lies 1.5 to 2.7 m off the path)
export const RIM = pt(21, -14.4);
export const RIM_REACH = 3.4; // (play-fix 17: from 2.4, so the stair head itself is near enough)
// Stage 2, the echo stones (the plan's three carved niches) and the lamp bowl at the hall door
export const STONE_SPOTS = ECHO_STONES;
export const STONE_REACH = 1.7; // (the stones stand 3.5 m apart: as wide as it goes with one press still touching one stone)
export const DOOR = pt(HALL.x, -16.3);
// Stage 3, the potter's shelf (the jar's place) and the cistern terrace where it is set down
export const SHELF = pt(14.8, -4.8); // (story-findable 3: by the carved stair's foot, west of it, clear of the view up the stair; was the kit's jar job start, 50 m off)
export const SHELF_R = 0.9; // the shelf is solid (a circle); the jar lies in front of it
export const JAR_SPOT = pt(17.6, -2.2); // (story-findable 3: set out from the shelf onto the path at the stair's foot, so coming down the stair she walks to it)
export const JAR_DOWN = pt(19, -12.5);
export const JAR_REACH = 2.2;
// Stage 4, the lamp wall: she stands this near it
export const LAMP = LAMP_WALL;
export const LAMP_REACH = 2.6;
