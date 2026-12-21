// Where Clockbend's story things are, in the world's coordinates (clockbendplan.js, clockbendlifeplan.js). Numbers only; the contract test floods the walk and checks each is free and reached.
import { TUPPENCE, RAVENS } from '../../world/clockbendlifeplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const TUPPENCE_AT = pt(TUPPENCE.spot.x, TUPPENCE.spot.z); // at her stop (the life strolls her a step or two)
export const RAVEN_AT = pt(RAVENS[0].spot.x + 0.5, RAVENS[0].spot.z); // the oldest raven, on the lawn path by the keep
/** The perch on the foreshore where the oldest raven lands, and the three shiny things on the pebbles (the key is the one the raven looked at). */
export const PERCH = pt(-26.6, 6.5);
export const FINDS = Object.freeze({ chip: pt(-38, 6.7), button: pt(-32, 6.4), key: pt(-25.2, 6.6) });
/** The key hook on its post in Clock Court, east of the footbridge's foot and clear of the tower's base. */
export const HOOK = pt(28.7, -19.6);
export const HOOK_POST_R = 0.25;
export const HOOK_TOP = 1.5; // metres: where the key hangs
export const TOWER_FACE_Y = 13.6; // the dials' height (clockbendtown.js drawTower)
