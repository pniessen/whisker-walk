// The pause card's sound switches, the walk's hints and the guided walks, lifted out of init() in main.js.
// Pure move, same order. What init() makes later (the stray-feeding check) arrives as a thunk.

import { pauseCardFor, pauseSoundOf } from '../game/walk.js';
import { createTips } from '../game/tips.js';
import { createGuideWalk } from '../game/guidewalk.js';
import { createGuideBubble } from '../ui/guidebubble.js';
import { deviceStill } from '../reducedmotion.js';

/** @param {import('../types/bootdeps.js').GuidanceDeps} d */
export function createGuidance(d) {
  const { settings, player, progression, hud, audio, touchUI, camera, overlay, getSession, getIsTouch, canFeedStray } = d;
  // The pause card's Sound and Music switches (walk.js pauseCardFor) change
  // the same settings as the Sound & controls sheet: Sound is "Mute all
  // sound" turned round, Music is the music volume at 0 or not. Music back on
  // returns the volume it had before it was turned off.
  const MUSIC_BACK_ON = 0.5;
  let musicBefore = settings.get('musicVolume') > 0 ? settings.get('musicVolume') : MUSIC_BACK_ON;
  const pauseSound = () => pauseSoundOf(settings);
  function setPauseMusic(/** @type {boolean} */ on) {
    const now = settings.get('musicVolume');
    if (!on && now > 0) musicBefore = now;
    settings.set('musicVolume', on ? (musicBefore > 0 ? musicBefore : MUSIC_BACK_ON) : 0);
  }
  // The hints on a walk (src/game/tips.js): one line the first time something
  // comes up. Begun on the walk's first engage, ended with the walk.
  // The guided first walk and the first camp walk (src/game/guidewalk.js) use
  // the same bubble, with a ring round the real control (ui/guidebubble.js);
  // the hints begin, update and end them (their `coach`).
  const bubble = createGuideBubble({ hud, getIsTouch, getReduced: () => settings.get('reducedMotion') === true || deviceStill(getSession()) });
  const guideWalk = createGuideWalk({
    player, progression, settings, hud, audio, bubble, touchUI, camera, // (the camera is not on the session: the follow step turns the view to the guide)
    getIsTouch,
    // canFeedStray is interactions.js's, made further down; only called on a walk.
    canFeedStray: (/** @type {never} */ s, /** @type {never} */ stray) => canFeedStray(s, stray),
    // A lesson that ends or is skipped changes the pause card under it.
    onLessonChange: (/** @type {never} */ s) => { if (s === getSession() && overlay.querySelector('#btn-resume')) overlay.innerHTML = pauseCardFor(s, getIsTouch(), pauseSound()); },
  });
  const tips = createTips({ player, progression, settings, hud, getIsTouch, bubble, coach: guideWalk });
  return { pauseSound, setPauseMusic, tips, guideWalk };
}
