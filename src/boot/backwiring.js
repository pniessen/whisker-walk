// The browser's Back, Escape and the pad's B, lifted out of init() in main.js (review F). Pure move: the same
// functions and the same attach, in the same order; what they closed over is passed in.

import { attachBackStack, walkBackAction, padBackAction } from '../ui/backstack.js';
import { tvHooks } from '../tvseam.js';
import { coop } from '../coopseam.js';

/** @param {import('../types/bootdeps.js').BackWiringDeps} d */
export function createBackWiring(d) {
  const { overlay, getSession, getIsTouch, denShop, player, findCard, crossing, homebase, doCameraToggle, handleTouchAction, resumeWalk } = d;
  // The browser's Back (an iPad's edge-swipe) goes one level up inside the
  // game instead of leaving the page, and Escape closes the home screen's top
  // layer (ui/backstack.js). During a walk Back pauses; the walk's own Escape
  // is not touched (homebase.back() does nothing while home is hidden).
  const summaryUp = () => !getSession() && !overlay.classList.contains('hidden') && !!overlay.querySelector('#btn-summary-continue');
  // The den sheet opened from the home screen: Esc (and Back, and the pad's B) close it one step at a time.
  function homeDenBack() {
    if (!denShop.isHome) return false;
    walkBack();
    return true;
  }
  function walkBack() {
    const action = walkBackAction({
      summary: summaryUp(),
      walking: !!getSession(),
      home: denShop.isHome,
      walkingOn: !!getSession()?.walkingOn,
      shopAsk: denShop.isAsking,
      placing: denShop.isPlacing,
      shop: denShop.isOpen,
      findCard: !!getSession()?.findCard,
      crossing: !!getSession()?.crossing,
      engaged: player.engaged,
      photo: !!getSession()?.cameraMode,
      started: !!getSession()?.started,
      touch: getIsTouch(),
    });
    if (action === 'continue') overlay.querySelector('#btn-summary-continue')?.click();
    else if (action === 'shop-not-now') denShop.notNow();
    else if (action === 'shop-later') denShop.stopPlacing();
    else if (action === 'shop-done') denShop.close();
    else if (action === 'find-later') findCard.later();
    else if (action === 'cross-no') crossing?.cancel();
    else if (action === 'photo-off') doCameraToggle();
    else if (action === 'pause') handleTouchAction('pause');
    else if (action === 'resume') resumeWalk();
  }
  const backStack = attachBackStack({
    win: window,
    depth: () => homebase.depth() + (getSession() || summaryUp() || denShop.isHome ? 1 : 0),
    closeTop: () => { if (denShop.isHome || !homebase.back()) walkBack(); },
    escape: () => (denShop.isHome ? homeDenBack() : homebase.back()),
  });
  // The pad's B in a menu: the same one level up as the browser's Back.
  function padBack() {
    if (tvHooks.back?.()) return; // a TV card (the offer, the letter picker) is the top layer
    if (!denShop.isHome && homebase.back()) { backStack?.sync?.(); return; }
    const act = padBackAction({
      fight: getSession()?.clanFight?.uiShowing === 'fight', summary: summaryUp(), walking: !!getSession(), walkingOn: !!getSession()?.walkingOn,
      cardUp: !!overlay.querySelector('#btn-resume'), lost: coop.lost, shopAsk: denShop.isAsking, placing: denShop.isPlacing, shop: denShop.isOpen, findCard: !!getSession()?.findCard, crossing: !!getSession()?.crossing,
    });
    if (act === 'none') return;
    if (act === 'resume') { player.setTouchEngaged(true); return; }
    walkBack();
    backStack?.sync?.();
  }
  return { summaryUp, padBack };
}
