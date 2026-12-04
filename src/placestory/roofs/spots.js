// The Magpie's Stash: where things are. Plain data over the Rooftops' ground (world/roofsplan.js): the warehouse roof is 11.1,
// the tank's, the loft's and the lantern's tops 12.6, the corner shop 9.6 and the tower top 17.1. The nest is on the lantern
// roof (reached by the long leap off the tank alone) and everything in it falls to the warehouse roof just south of it.
// test/magpiestory.test.js checks every spot on the real plan.
const at = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => Object.freeze({ x, y, z });

export const WAREHOUSE_Y = 11.1;
export const HIGH_Y = 12.6; // the lantern roof, the tank and the loft
export const TOP_Y = 17.1; // the tower top

export const LANTERN = Object.freeze({ x0: -21, x1: -17, z0: -36, z1: -32 });
export const LOFT = Object.freeze({ x0: -36, x1: -30, z0: -48, z1: -43 });
export const TAKEOFF = at(-25, HIGH_Y, -34); // long-lantern's take-off, on the tank's rim
export const NEST = at(-18.2, HIGH_Y, -33.4);

// The theft: down on the cobbles in front of her with the bell (from the alley the garages hide the roofs beyond), on to
// the course's start on the low back roofs, then away to the lantern.
export const THEFT_FROM = at(-2, 3, 38);
export const THEFT_PASS = at(4.7, 0, 37.2);
export const THEFT_LAND = at(1.75, 3.6, 17.2);

export const PILE = Object.freeze({ bell: at(-20.2, WAREHOUSE_Y, -29.6), eyepiece: at(-18.6, WAREHOUSE_Y, -29.9), cock: at(-17, WAREHOUSE_Y, -29.5) });
export const GUARD = at(-16.4, WAREHOUSE_Y, -29.2); // the magpie beside the weathercock
export const FOIL_AT = at(-10, WAREHOUSE_Y, -36);
// three places the foil may go: the first is in the sun, the other two in the shadow of the tank and of the lantern
export const FOIL_SPOTS = Object.freeze([at(-14.5, WAREHOUSE_Y, -28.5), at(-23.5, WAREHOUSE_Y, -31), at(-15, WAREHOUSE_Y, -37.5)]);
export const SUN = 0;

export const SCARED_AT = at(-26.7, HIGH_Y, -34.5); // the magpie while she is on the lantern roof
export const LOFT_PERCH = at(-30.5, HIGH_Y, -43.4); // ...and while she carries the bell
export const TOWER_PERCH = at(25.2, 18.45, -17); // ...and once the weathercock may be taken
export const BELL_HUNG = at(-33, 12.1, -42.82); // under the loft's eave
export const TELESCOPE_AT = at(35, 9.6, 8.55); // beside the tube's near end
export const RING_AT = at(34.85, 10.27, 8.35); // the empty brass ring, at the eyepiece end of the tube
export const SPIKE_AT = at(26.6, TOP_Y, -16.5);

export const TAKE_R = 0.9; // m: beside a thing that lies, or a place for the foil
export const TAKEOFF_R = 0.95; // the jump button's own reach of the take-off, a hair over
export const NEST_R = 1.5;
export const TELESCOPE_R = 1.1;
export const SPIKE_R = 1.2;
