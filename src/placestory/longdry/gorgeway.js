// The Gorge's way to the foot of the climb, for a cat who has been let pass and stands WEST of the climb's low rock lip (x 2.0..2.4, from
// z 34 north): the lip is no way in, its foot is round the south end. The world says so: the guide waits at the south end, and the
// prints are laid from where she stands round it, at once.
/** @typedef {{ x: number, z: number }} Point */

export const ROUND = Object.freeze({ x: 0.5, z: 36 }); // round the lip's south end
export const WAIT = Object.freeze({ x: 1.6, z: 36.4 }); // where the guide waits for her: a straight walk from the lip's west side, past its south end
export const FOOT = Object.freeze({ x: 3.9, z: 36 }); // then east, to the foot of the climb
export const NEAR_WAIT = 2.5; // she is this near the guide at WAIT (or already south of the lip): it leads on to the foot
export const LIP_X = 2.4;

export const besideLip = (/** @type {Point} */ p) => p.x > -8 && p.x < LIP_X && p.z > 8 && p.z < 35.2;
// not yet on the climb (east of the lip and north of its foot)
export const belowClimb = (/** @type {Point} */ p) => p.x < LIP_X || p.z > 34;
