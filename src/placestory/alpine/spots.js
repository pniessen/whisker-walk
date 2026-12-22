// Where the Alpine story's things are, in the world's coordinates (alpinevillageplan.js, alpinevillagelifeplan.js). Numbers only; the contract test floods the walk and checks each is free and reached.
import { WEST_MEADOW, MID_MEADOW, EAST_MEADOW, DAIRY, FOUNTAIN } from '../../world/alpinevillageplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

/** The three wandered animals, in the story's order: where each grazes, what it is, its bell's note, and where it grazes once home (inside the pasture). */
export const ANIMALS = Object.freeze([
  Object.freeze({ id: 'bruna', kind: 'cow', look: 'patches', name: 'Bruna', at: pt(WEST_MEADOW.x + 1.5, WEST_MEADOW.z - 2), pitch: 0.7, rest: pt(-14.2, 26.6) }),
  Object.freeze({ id: 'heidi', kind: 'goat', look: 'white', name: 'Heidi', at: pt(MID_MEADOW.x + 1.5, MID_MEADOW.z + 2.5), pitch: 1.3, rest: pt(-10, 29.5) }),
  Object.freeze({ id: 'tan', kind: 'cow', look: 'brown', name: 'the tan cow', at: pt(EAST_MEADOW.x - 1.5, EAST_MEADOW.z - 2), pitch: 0.85, rest: pt(-14, 30.5) }),
]);
export const CALL_R = 5; // metres: near enough to call
export const FOUND_R = 9; // metres: near enough to see her, and the story says so
export const HOME = pt(-12, 27.5); // inside the pasture, just past the open gate
export const HOME_R = 3; // an animal this near the gate is home
export const BELL_POST = pt(-2.6, 31.5); // the village bell, by the lane (west side: the nature corners' log and stump now have colliders on the east side)
export const CHEESE = pt(DAIRY.x + 3.1, DAIRY.z + 1.7); // the new cheese, on a bench by the dairy
export const FOUNTAIN_AT = pt(FOUNTAIN.x, FOUNTAIN.z);
