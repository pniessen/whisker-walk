// Where the Fairground story's things are (metres, the Fair's own map: src/world/fair.js). Plain numbers, no THREE.
// test/placestoryfair.contract.test.js ("layout") holds every spot free, every way clear and the roof out of an ordinary jump's reach.

/** @typedef {{ x: number, z: number }} Spot */
const spot = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const round = (/** @type {number} */ v) => Math.round(v * 100) / 100;

// ---- the merry-go-round's east side: where he sits, the star, the hop -------------------------
export const MGR = spot(0, 0);
export const HOME = spot(6.9, 2.4);            // he takes the little ginger stray's place, watching the ride
export const HOP_ANGLE = 0;                    // atan2(z, x) about the ride's middle: due east
export const FLAG = Object.freeze({ x: 4.92, z: 0, h: 2.55 }); // the tall flag with the star, just off the plinth, where nobody lands
export const FLAG_ASK = spot(6.1, -0.5);       // by the flag, on free ground
const LAND_R = 5.6;
const BOARD_ANGLE = (-65 * Math.PI) / 180;     // he leaps onto a horse a couple of seconds before it comes to the star
export const HORSE_R = 3.45;                   // the outer horses (world/fairrides.js)
const onRing = (/** @type {number} */ a, r = LAND_R) => spot(round(Math.cos(a) * r), round(Math.sin(a) * r));
export const boardSpot = () => onRing(BOARD_ANGLE);
export const hopLandSpot = () => onRing(HOP_ANGLE);
export { BOARD_ANGLE, LAND_R };

// ---- Ding! (the Fair's own bell pad) ---------------------------------------------------------
export const PAD = spot(4.65, 21.5);
export const PAD_TOP = 0.16;                   // world/fairparts.js BELL.padY
const LEAP = 1.8; // m a running pounce carries her: she presses it about this far short of the pad's middle
/** Where a run-up of `need` metres (run before she presses pounce) starts: straight west of the pad, across the midway. */
export const runStart = (/** @type {Spot} */ pad, /** @type {number} */ need) => spot(round(pad.x - need - LEAP), pad.z);
/** Where he sits while she has her go. */
export const padWatch = (/** @type {Spot} */ pad) => spot(round(pad.x - 1.2), round(pad.z + 2.1));

// ---- the crowd --------------------------------------------------------------------------------
export const CROWD = Object.freeze({
  ding: Object.freeze([spot(2.3, 19.4), spot(3.7, 19.1), spot(0.9, 19.3), spot(2.3, 24.2), spot(3.8, 24.6)]),
  hop: Object.freeze([spot(7.7, 5.7), spot(9.0, 4.5), spot(7.7, -5.0), spot(9.0, -3.6), spot(6.1, -6.4)]),
});
export const SHOW_MID = spot(4, 11);           // between the two tricks
export const SHOW_FAR = 36;                    // this far from there, a show is put off

// ---- the bandstand: chalk marks, the rosette, the roof ----------------------------------------
export const BAND = spot(-25, 35);
const MARK_R = 4.1, CROUCH_R = 3.85, CROUCH_SIDE = 0.75, ROOF_R = 3.45;
const bandAt = (/** @type {number} */ deg, /** @type {number} */ r, side = 0) => {
  const a = (deg * Math.PI) / 180; // atan2(x, z): the roof's corners are at 22.5 + n x 45 degrees
  return spot(round(BAND.x + Math.sin(a) * r + Math.cos(a) * side), round(BAND.z + Math.cos(a) * r - Math.sin(a) * side));
};
const MARK_DEG = [22.5, 157.5, 247.5];
export const MARKS = Object.freeze(MARK_DEG.map((deg) => Object.freeze({
  mark: bandAt(deg, MARK_R),
  crouch: bandAt(deg, CROUCH_R, CROUCH_SIDE),
  yaw: (deg * Math.PI) / 180 + Math.PI / 2,     // he stands along the wall
})));
export const ROSETTE_MARK = 1;
export const ROOF = Object.freeze({ ...bandAt(MARK_DEG[ROSETTE_MARK], ROOF_R), y: 3.36 });
export const ROSETTE = Object.freeze({ ...bandAt(MARK_DEG[ROSETTE_MARK], 3.55, -0.65), y: 3.62, yaw: (MARK_DEG[ROSETTE_MARK] * Math.PI) / 180 });
export const BACK_Y = 0.46;                    // her paws on his back as he crouches
export const BAND_WAIT = spot(-20.8, 33.1);    // where he waits for her beside the bandstand

// ---- reach ------------------------------------------------------------------------------------
export const R = Object.freeze({
  rival: 1.5,      // beside him: the prompt and a meow
  flag: 1.6,
  mark: 0.7,
  back: 1.5,       // from here a jump takes her onto his back
});

// ---- ways -------------------------------------------------------------------------------------
export const CAT_CLEAR = 0.28;
export const PERSON_CLEAR = 0.44;
/** Points his ways may pass through (ways.js joins any two with nothing between them). */
export const CAT_NODES = Object.freeze([
  spot(6.6, -2.8), spot(5.4, -4.8), spot(1.6, -5.2), spot(5.2, 8.4), spot(0.6, 12.8), spot(-0.9, 19.6), spot(1.2, 24.5),
  spot(-1.0, 29), spot(-8.5, 33.2), spot(-15, 33.4), spot(-19.9, 33.9),
  ...[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => bandAt(deg, 4.45)),
]);
