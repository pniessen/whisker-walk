// The controls at start-up: camera zoom, the touch buttons and the game controller, lifted out of init() in main.js.
// Pure move, same order. What was later in init() (the den shop, the home base, the pad hints) arrives as a getter or a thunk.

import { createZoomControl, zoomActionDir } from '../camzoom.js';
import { createButtonUses } from '../ui/buttonwords.js';
import { createTouchUI } from '../ui/touchui.js';
import { createGamepad } from '../gamepad.js';
import { yOpensDen } from '../gamepadinput.js';
import { answerChallenge, flowFighting, flowPress } from '../ui/fightanswer.js';
import { createNav, walkMapIsTop } from '../gamepadnav.js';
import { tvHooks } from '../tvseam.js';

/** @typedef {import('../types/bootdeps.js').ControlsDeps} Deps */
/** @param {Deps} d */
export function createControls(d) {
  const { settings, player, hud, storage, overlay, getSession, getDenShop, getHomebase, handleTouchAction, padBack, padHintsOn, tvOffer } = d;
  // Camera zoom (src/camzoom.js): keys, wheel, the touch +/− pair and pinch
  // all land in zoomControl.step(dir). Only during an engaged walk, so the
  // wheel and +/− keys do nothing on the home base or the pause card.
  const zoomControl = createZoomControl({
    settings,
    player,
    area: () => getSession()?.areaId,
    onCapped: () => hud.toast(getSession()?.areaId === 'crystal' ? 'The cave can’t zoom out any more 💎' : getSession()?.areaId === 'treehouse' ? 'The leaves are in the way of zooming out any more 🌳' : 'The den can’t zoom out any more 🏠'),
  });
  const zoomBy = (/** @type {number} */ dir) => {
    if (getSession() && player.engaged) zoomControl.step(dir);
  };
  // Each touch button keeps its small word until it has been used twice
  // (ui/buttonwords.js): counted here, when a button does its thing in a walk.
  const buttonUses = createButtonUses(storage);
  const touchUI = createTouchUI(document.getElementById('hud'), {
    onMove: (/** @type {never} */ v) => player.setTouchMove(v),
    onOrbit: (/** @type {number} */ dx, /** @type {number} */ dy) => player.addOrbit(dx, dy),
    onKick: (/** @type {never} */ v) => player.setKick(v), // the touch kick button held (the Reef; the button is the pounce slot)
    onAction: (/** @type {never} */ name) => {
      // The challenge pill (Fight! / Back off) is E and Q on a keyboard: Square and Circle on a pad.
      if (answerChallenge(getSession()?.clanFight, name) || flowPress(getSession()?.clanFight, 'touch', name)) return;
      const zoomDir = zoomActionDir(name);
      if (zoomDir) zoomBy(zoomDir);
      else {
        handleTouchAction(name);
        if (getSession() && player.engaged && buttonUses.use(name)) touchUI.setLabels(buttonUses.words());
      }
    },
    onZoom: zoomBy,
  }, { leftHanded: settings.get('leftHanded'), tapPx: __BOARD__ ? 24 : 10 }); // a child's finger on the Board's glass moves further while it taps
  // Game controller (walk only, gamepad.js): feeds the same paths as touch —
  // setTouchMove / addOrbit / handleTouchAction / zoomBy. Polled from walkFrame.
  const gamepad = createGamepad({
    getEngaged: () => !!getSession() && player.engaged,
    getCameraMode: () => !!getSession()?.cameraMode,
    isFighting: () => getSession()?.clanFight?.uiShowing === 'fight' && !flowFighting(), // the ?flow=1 fight leaves the pad on the walk
    isWalkingOn: () => !!getSession()?.walkingOn,
    // Menus: the pad moves focus through whatever layer is on top; B is Back
    // (padBack, below), never a fake Escape. A walk keeps the pad otherwise.
    menuNavFactory: () => createNav({ doc: document }),
    padBack: () => padBack(),
    stickWalks: () => walkMapIsTop(document),
    padOwned: () => walkMapIsTop(document) && !!document.querySelector('.wwm[data-pad-own]'), // (worldwalk/padmap.js steers the map)
    canResume: () => !!getSession() && !getSession()?.walkingOn && !!overlay.querySelector('#btn-resume'),
    onMove: (v) => player.setTouchMove(v),
    onOrbit: (/** @type {number} */ dx, /** @type {number} */ dy) => player.addOrbit(dx, dy),
    onKick: (v) => player.setKick(v), // A held: the Reef's kick (nothing floats elsewhere)
    onAction: (name) => {
      // Square and Circle answer the challenge pill, same as the touch buttons (they used to fall through to a plain interact / meow).
      if (answerChallenge(getSession()?.clanFight, name) || flowPress(getSession()?.clanFight, 'pad', name)) return;
      // Y / Triangle opens the den panel on a den walk (photo mode stays on its touch and key buttons there).
      if (yOpensDen(name, getDenShop().isActive, getSession()?.cameraMode)) { getDenShop().open(); return; }
      const zoomDir = zoomActionDir(name);
      if (zoomDir) zoomBy(zoomDir);
      else handleTouchAction(name);
    },
    // No mouse to click for pointer lock, so a pad resumes the way touch does.
    onResume: () => player.setTouchEngaged(true),
    toast: (m) => hud.toast(m),
    onPadUse: (/** @type {import('../types/padglue.js').PadInfo} */ i) => { if (tvHooks.padUse) tvHooks.padUse(i); else padHintsOn(i); tvOffer(); },
    onPadConnect: (/** @type {import('../types/padglue.js').PadInfo} */ i) => tvHooks.padConnect?.(i),
    onPadDisconnect: (/** @type {import('../types/padglue.js').PadInfo} */ i) => tvHooks.padDisconnect?.(i),
    onMenuButton: (/** @type {number} */ i) => getDenShop().padButton(i) || (tvHooks.button?.(i) ?? false),
    onLook: (/** @type {number} */ rad) => getHomebase().spinHero(rad),
  });
  return { zoomBy, buttonUses, touchUI, gamepad };
}
