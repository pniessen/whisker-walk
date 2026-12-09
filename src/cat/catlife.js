// What the game adds to every cat's pose at start-up (main.js), in one lazy chunk: the idle life (idlelife.js), and
// the tail's mood and the head's life (taillife.js, headlife.js), and sitting down and getting up (sitdown.js).
// Until it is installed, and in tests that pin a pose, animateCat draws the plain pose.
import { setBodyLook } from './animator.js';
import { installIdleLife } from './idlelife.js';
import { headLife } from './headlife.js';
import { tailLife } from './taillife.js';
import { sitMove } from './sitdown.js';

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function bodyLook(cat, state, t, moveSpeed, reducedMotion) {
  headLife(cat, state, t, moveSpeed, reducedMotion); // first: whom she looks at says whether the tail greets
  tailLife(cat, state, t, moveSpeed, reducedMotion);
  sitMove(cat, state, t, moveSpeed, reducedMotion); // last: it draws the change between standing and sitting over the pose
}

export function installCatLife() {
  installIdleLife();
  setBodyLook(bodyLook);
}
