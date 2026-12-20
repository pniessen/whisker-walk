// Where Castle Hill's story things are, in the world's coordinates (castlehillplan.js, castlehilllifeplan.js). Numbers only; the contract test checks each is free and reached.
import { BELL_TOWER, BROKEN_CORNER, NOOK_GATE, NOOK_LOOKOUT, WELL } from '../../world/castlehillplan.js';
import { MERLON } from '../../world/castlehilllifeplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const MERLON_AT = pt(MERLON.spot.x, MERLON.spot.z); // on the yard by the well (the life walks her a step or two)
export const GATE_AT = pt(NOOK_GATE.x, NOOK_GATE.z);
export const LOOKOUT_AT = pt(NOOK_LOOKOUT.x, NOOK_LOOKOUT.z);
export const TWINE_AT = pt(-4.5, -12); // in the yard, by where the gardener sweeps
export const NEST_AT = pt(BROKEN_CORNER.x, BROKEN_CORNER.z); // the jackdaws' stump: the rope's end hangs from the nest on it
export const NEST_Y = BROKEN_CORNER.stumpY + 0.6; // metres: the nest's height (castlehillparts.js growth)
export const ROPE_AT = pt(BROKEN_CORNER.x - 0.4, BROKEN_CORNER.z + 0.3); // where the rope's end lies once it is let go
export const BELL_AT = pt(BELL_TOWER.x, BELL_TOWER.z);
export const BELL_Y = 1.7; // metres above the tower floor: the bell's middle
export const SAUCERS = Object.freeze([pt(WELL.x - 1.7, WELL.z + 1.7), pt(WELL.x - 2.1, WELL.z - 0.2), pt(WELL.x - 0.6, WELL.z + 2.3)]);
export const WHEEL = Object.freeze({ centre: pt(0, -14), radius: 17, height: 19, count: 6 }); // the jackdaws' ring round the castle
