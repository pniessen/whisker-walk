// The click handlers on the game canvas and the overlay (pause card, summary, crossing and find cards), lifted out of
// init() in main.js (review F). Pure move: the same handlers in the same order; what they closed over is passed in.

import { swallowsCanvasClick } from '../game/crossing.js';
import { clampZoomStep, maxZoomStep } from '../camzoom.js';
import { pauseCardFor, PAUSE_SOUND_ID, PAUSE_MUSIC_ID, PAUSE_VIEW_CLASS, SKIP_LESSON_ID } from '../game/walk.js';
import { RELOAD_BUTTON_ID } from '../game/recovery.js';
import { mochiShelfDue } from '../placestory/mochi/next.js';
import { mochiOn } from '../placestory/hook.js';

let shelfTried = false;

/** @param {import('../types/bootdeps.js').OverlayClicksDeps} d */
export function attachOverlayClicks(d) {
  const {
    canvas, overlay, getSession, getIsTouch, crossing, findCard, guideWalk, progression, settings, player, homebase, sync,
    resumeWalk, endWalk, takeCrossing, applySettings, setPauseMusic, pauseSound, pullThenNews, beginDenWalk,
  } = d;
  // During a room crossing's "Off we go!" pause a click on the game canvas
  // would re-lock the pointer (player.js's click handler): stopped here, in
  // the capture phase, before it reaches the canvas.
  document.addEventListener('click', (e) => {
    if (e.target === canvas && swallowsCanvasClick(getSession())) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
  overlay.addEventListener('click', /** @type {(e: Event) => void} */ ((/** @type {MouseEvent & { target: HTMLInputElement }} */ e) => {
    if (e.target.id === 'btn-resume') resumeWalk();
    if (e.target.id === 'btn-story') { getSession()?.storyCard?.open(); resumeWalk(); }
    if (e.target.id === 'btn-end') {
      // She found the way home by herself: that hint is never needed.
      if (getSession()) progression.knowHint('home');
      endWalk();
    }
    // Sound and Music on the pause card: the switch has already flipped.
    if (e.target.id === PAUSE_SOUND_ID) {
      settings.set('muted', !e.target.checked);
      applySettings();
      homebase.refresh();
    }
    if (e.target.id === PAUSE_MUSIC_ID) {
      setPauseMusic(e.target.checked);
      applySettings();
      homebase.refresh();
    }
    // The View chips on the pause card (controls review, 2026-11-19): the
    // camera's step, remembered like a pinch or the wheel would (settings).
    // The card is drawn again so the chosen chip shows.
    const viewChip = e.target.closest?.(`.${PAUSE_VIEW_CLASS}`);
    if (viewChip && getSession() && !viewChip.disabled) {
      const step = Number(viewChip.dataset.viewStep);
      if (Number.isInteger(step)) {
        const next = clampZoomStep(step, maxZoomStep(getSession()?.areaId));
        settings.set('cameraZoom', next);
        player.setCameraZoom(next);
        overlay.innerHTML = pauseCardFor(getSession(), getIsTouch(), pauseSound());
        overlay.querySelector(`.${PAUSE_VIEW_CLASS}[data-view-step="${next}"]`)?.focus();
      }
    }
    // "Skip the lesson": one tap, nothing asked; the card is redrawn without it.
    if (e.target.id === SKIP_LESSON_ID && getSession()) guideWalk.skip(getSession());
    if (e.target.id === 'btn-back') crossing.back();
    if (e.target.id === 'btn-cross-yes') crossing.confirm();
    if (e.target.id === 'btn-cross-no') crossing.cancel();
    // A gate's "Get it?" card (gatecross.js gateBuyHtml): Yes only from a
    // deliberate tap (crossing.buyYes reads the click), Not now buys nothing.
    if (e.target.id === 'confirm-card-yes') crossing.buyYes(e);
    if (e.target.id === 'confirm-card-no') crossing.cancel();
    if (e.target.id === 'btn-find-wear') findCard.wear();
    if (e.target.id === 'btn-find-later') findCard.later();
    if (e.target.id === RELOAD_BUTTON_ID) window.location.reload();
    if (e.target.id === 'btn-summary-continue') {
      overlay.classList.add('hidden');
      // takeCrossing() also clears the crossing. A crossing that picked the new
      // place lands on home, whose Today's walk card already shows it; one
      // that could not pick it (not open yet, or not enough 🐾) opens Change
      // place, where that place says what is missing.
      const c = takeCrossing();
      // A keepsake of Mochi's waits for her shelf: home goes by way of the den, where she puts it there (placestory/mochi/). If the den will not start, home as usual.
      const shelfDue = mochiOn() && mochiShelfDue(progression.state);
      if (!shelfDue) shelfTried = false;
      if (!c && shelfDue && !shelfTried && beginDenWalk) { // (once: if the den walk could not show it, the next Continue goes home)
        shelfTried = true;
        Promise.resolve(beginDenWalk()).then((r) => { if (r !== 'started') homebase.show(); }, () => homebase.show());
        sync.autoSync();
        return;
      }
      homebase.show(c && c.clan && !c.picked ? { sheet: 'places' } : undefined);
      sync.autoSync(); // fire-and-forget; no-op when unlinked/offline
      pullThenNews(); // fire-and-forget; catches up feeds made on this walk, then the news card
    }
  }));
}
