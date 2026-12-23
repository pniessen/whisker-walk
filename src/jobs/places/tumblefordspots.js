// PLACE JOBS, TUMBLEFORD: WHERE THINGS ARE (lazy jobs chunk only). Numbers only, on the plan's ground (world/tumblefordplan.js). Every job stands clear of the story's own spots (the Jammed Windmill,
// src/placestory/tumbleford/beats.js): a test holds them apart, so no job opens beside an open story step. Animals only.
const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
/** @param {number[][]} a */ const route = (a) => Object.freeze(a.map(([x, z]) => pt(x, z)));

// ---- tumbleford-roundup: three tumbleweeds, each down its own way to the pen south of the corral ----
export const PEN_AT = pt(3, 7.6);
export const PEN_R = 1.8;
export const WEED_PATHS = Object.freeze([route([[18, -3], [11, 1], [4.2, 7.2]]), route([[19, 8], [11, 6], [3.2, 8]]), route([[-1, -3], [0, 2], [2, 7.4]])]);
export const WEED_END_R = 1.6;

// ---- tumbleford-calf: from the flats by the cactus garden home to the corral's south side ----
export const CALF_LISTEN = pt(30.5, 9.5);
export const CALF_LISTEN_R = 2.4;
export const CALF_AT = pt(33, 8.5);
export const CALF_HOME = pt(10, 7.6);
export const CALF_HOME_R = 2;
export const CALF_REST_HOLD = 1.6;

// ---- tumbleford-milk: from the General Store's porch to the west end of the Milk Bar ----
export const MILK_LISTEN = pt(-25, -14.9);
export const MILK_LISTEN_R = 2.4;
export const MILK_AT = pt(-22.6, -15.1);
export const MILK_R = 1.5;
export const MILK_DROP = pt(-11, -14.9);
export const MILK_DROP_R = 1.6;
