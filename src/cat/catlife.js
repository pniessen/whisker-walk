// What the game adds to every cat's pose at start-up (main.js), in one lazy chunk: the idle life (idlelife.js), the
// swim (swimpose.js), and the tail's mood and the head's life (taillife.js, headlife.js). Until it is installed, and in tests that pin a
// pose, animateCat draws the plain pose.
import { setBodyLook, setStretchEase } from './animator.js';
import { stretchEase } from './stretchease.js';
import { scaredEase } from './scaredease.js';
import { napEase, napRoot } from './napease.js';
import { installIdleLife } from './idlelife.js';
import { headLife } from './headlife.js';
import { tailLife } from './taillife.js';
import { askPet } from './askpet.js';
import { swimLook } from './swimpose.js';

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function bodyLook(cat, state, t, moveSpeed, reducedMotion) {
  napRoot(cat, state); // the nap's settle: the tail's root, once the body has carried it (cat/napease.js)
  swimLook(cat, state, t, moveSpeed, reducedMotion); // before the tail's mood, which blends what it is given
  headLife(cat, state, t, moveSpeed, reducedMotion); // first: whom she looks at says whether the tail greets
  tailLife(cat, state, t, moveSpeed, reducedMotion);
  askPet(cat, state, t, reducedMotion); // the sitting cat that asks to be petted tilts her head and lifts a paw (cat/askpet.js)
}

export function installCatLife() {
  installIdleLife();
  setBodyLook(bodyLook);
  setStretchEase((cat, state, bt, reducedMotion) => { stretchEase(cat, state, bt, reducedMotion); scaredEase(cat, state, bt, reducedMotion); napEase(cat, state, bt, reducedMotion); }); // the wake-up stretch, the startle and the nap's settle share the animator's one ease hook
}
