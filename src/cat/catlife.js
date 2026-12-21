// What the game adds to every cat's pose at start-up (main.js), in one lazy chunk: the idle life (idlelife.js), the
// swim (swimpose.js), and the tail's mood and the head's life (taillife.js, headlife.js). Until it is installed, and in tests that pin a
// pose, animateCat draws the plain pose. Sitting down and getting up: sitdown.js.
import { setBodyLook, setStretchEase } from './animator.js';
import { stretchEase } from './stretchease.js';
import { scaredEase } from './scaredease.js';
import { napEase, napRoot } from './napease.js';
import { purrFlutter } from './purrflutter.js';
import { installIdleLife } from './idlelife.js';
import { headLife } from './headlife.js';
import { headBunt } from './headbunt.js';
import { flankRub } from './flankrub.js';
import { tailLife } from './taillife.js';
import { tailTap } from './tailtap.js';
import { askPet } from './askpet.js';
import { pawBat } from './pawbat.js';
import { coldLife } from './coldlife.js';
import { sleepNod } from './sleepnod.js';
import { kitnap } from './kitnap.js';
import { whiskerLife } from './whiskerlife.js';
import { swimLook } from './swimpose.js';
import { sitMove } from './sitdown.js';
import { kneadLook } from './knead.js';
import { tailChase } from './tailchase.js';
import { tailWrap } from './tailwrap.js';
import { trotSkip } from './trotskip.js';
import { listenPaw } from './listenpaw.js';
import { tuckLook } from './loaftuck.js';
import { sploot } from './sploot.js';
import { sunnyRollMotion } from './sunnyroll.js';
import { oldCatOn } from '../oldcatflag.js';
import { OLD } from './oldcat.js';
import { peekMotion } from './peekmotion.js';
import { kitTumble } from './kittumble.js';

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function bodyLook(cat, state, t, moveSpeed, reducedMotion) {
  cat.userData.listenDo ??= listenPaw; // her paw lifts to listen for a job's cue: game/avatar.js calls it once the notice is aimed (cat/listenpaw.js)
  napRoot(cat, state); // the nap's settle: the tail's root, once the body has carried it (cat/napease.js)
  swimLook(cat, state, t, moveSpeed, reducedMotion); // before the tail's mood, which blends what it is given
  headLife(cat, state, t, moveSpeed, reducedMotion); // first: whom she looks at says whether the tail greets
  peekMotion(cat, state, t, reducedMotion); // after glance is set up: the curious rise on hind legs
  headBunt(cat, state, t, reducedMotion); // greeting a cat close by, her head presses to it (cat/headbunt.js)
  flankRub(cat, state, t, moveSpeed, reducedMotion); // beside a still friend she rubs her cheek and flank along them; the tail's mood reads the curl (cat/flankrub.js)
  tailLife(cat, state, t, moveSpeed, reducedMotion);
  tailChase(cat, state, t, moveSpeed, reducedMotion); // a standing cat spins after her own tail (cat/tailchase.js)
  tailTap(cat, state, t, moveSpeed, reducedMotion); // a cat that has waited a while taps the ground with her tail tip (cat/tailtap.js)
  trotSkip(cat, state, t, moveSpeed, reducedMotion); // the bounce in the first strides toward a friend (cat/trotskip.js)
  askPet(cat, state, t, reducedMotion); // the sitting cat that asks to be petted tilts her head and lifts a paw (cat/askpet.js)
  pawBat(cat, state, t, reducedMotion); // in a requestPet sit near a dangler, she reaches up and bats at it (cat/pawbat.js)
  coldLife(cat, state, t, moveSpeed, reducedMotion); // in Snowville's cold, a standing cat lifts a fore paw off the snow (cat/coldlife.js)
  sleepNod(cat, state, reducedMotion); // the nod before the nap, taking her head over from the tilt (cat/sleepnod.js)
  kitnap(cat, state, t, reducedMotion); // a kitten's drowsy topple: she nods, sways, then tips over asleep (cat/kitnap.js)
  whiskerLife(cat, state, t, reducedMotion); // the whiskers fan forward to sniff and stalk, lie back when scared (cat/whiskerlife.js)
  kneadLook(cat, state, t, reducedMotion); // a cat just lain down for a nap makes biscuits first (cat/knead.js)
  tailWrap(cat, state, t, moveSpeed, reducedMotion); // now and then the sitting tail wraps round her front paws (cat/tailwrap.js)
  tuckLook(cat, state, t, reducedMotion); // and a while later she draws her fore paws in under her chest (cat/loaftuck.js)
  sitMove(cat, state, t, moveSpeed, reducedMotion); // it draws the change between standing and sitting over the pose
  sunnyRollMotion(cat, state, t, moveSpeed, reducedMotion); // on a clear day, a still cat tips onto her side and half-rolls (cat/sunnyroll.js)
  kitTumble(cat, state, t, reducedMotion); // the kitten pounce tumble: she lands past target, tumbles, sits up pleased (cat/kittumble.js)
  sploot(cat, state, t, moveSpeed, reducedMotion); // last: a still cat now and then lies flat on her belly, hind legs stretched out behind (cat/sploot.js)
  elderWalk(cat, state, t, moveSpeed, reducedMotion);
}

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
function elderWalk(cat, state, t, moveSpeed, reducedMotion) {
  if (cat.userData.elder !== true || !oldCatOn()) return;
  const { head, tail } = cat.userData.parts;
  if (!cat.userData.headAim?.w && !cat.userData.noticeAim?.w) {
    if (head) head.rotation.x += OLD.headTipX;
  }
  if (tail) tail.rotation.x -= OLD.tailLowerX;
}

export function installCatLife() {
  installIdleLife();
  setBodyLook(bodyLook);
  setStretchEase((cat, state, bt, reducedMotion) => { stretchEase(cat, state, bt, reducedMotion); scaredEase(cat, state, bt, reducedMotion); napEase(cat, state, bt, reducedMotion); purrFlutter(cat, bt, reducedMotion); }); // the wake-up stretch, the startle, the nap's settle and (last, over the settled chest) the purr's flutter share the animator's one ease hook
}
