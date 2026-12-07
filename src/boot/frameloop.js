// The frame guard, the last-resort stop, the graphics-context-loss reload and the animation loop, lifted out of init()
// in main.js (review F). Pure move: the same text in the same order; what it closed over is passed in.

import { note } from '../diagnostics.js';
import { clearResume } from '../game/walkresume.js';
import { createFrameGuard, claimAutoReload, stuckNoticeHtml, WALK_ENDED_LINE } from '../game/recovery.js';

/** @param {import('../types/bootdeps.js').FrameLoopDeps} d */
export function createFrameLoop(d) {
  const { renderer, canvas, overlay, storage, player, perfHud, endWalk, noteWalk, getSession, dropSession, getIsTouch } = d;
  // The frame guard (src/game/recovery.js holds the policy and its numbers).
  // A throw used to repeat on every frame with the game frozen. Now one is
  // noted and that frame skipped; frames that keep throwing end the walk
  // through endWalk, the same door the pause card's End walk button uses: it
  // tears everything down, pays the walk like any other (the points and finds
  // were saved as they were earned), forgets the resume note (onWalkEnded),
  // so a broken walk is never offered again, and leaves a co-walk room the
  // ordinary way. The child gets the summary with one gentle line on it.
  const frameGuard = createFrameGuard();
  let loopStopped = false;
  // The last resort: this page cannot carry on (the home screen's own frame
  // keeps throwing, a walk could not even be torn down, or the graphics are
  // lost and the page has reloaded itself once already this minute). The
  // loop stops, so nothing throws again, and a reload is offered.
  /** @param {Parameters<typeof stuckNoticeHtml>[0]} kind */
  function stopLoop(kind) {
    if (loopStopped) return;
    loopStopped = true;
    renderer.setAnimationLoop(null);
    if (kind === 'error' && getSession()) {
      // A walk that could not be torn down is not noted again on the way out
      // (pagehide) and is not picked up after the reload: it is dropped here.
      clearResume(storage);
      dropSession();
    }
    try { player.disable(); } catch { /* the notice matters more */ }
    overlay.innerHTML = stuckNoticeHtml(kind, { touch: getIsTouch() });
    overlay.classList.remove('hidden');
    perfHud.showDiagnostics();
  }
  /** @param {unknown} err */
  function onFrameError(err) {
    const verdict = frameGuard.fail(performance.now());
    note('frame', err, { tag: getSession()?.areaId });
    if (frameGuard.streak === 1) console.warn('Whisker Walk: a frame failed', err);
    if (verdict !== 'trip') return;
    frameGuard.reset();
    if (!getSession()) { stopLoop('error'); return; }
    try {
      endWalk();
    } catch (endErr) {
      note('frame', endErr);
      console.warn('Whisker Walk: could not end the walk cleanly', endErr);
      stopLoop('error');
      return;
    }
    // The one gentle line stands where the summary's cheer would ("What a
    // walk!" reads oddly after a walk that broke).
    const cheer = overlay.querySelector('.summary-cheer');
    if (cheer) cheer.textContent = WALK_ENDED_LINE;
    else overlay.querySelector('.summary-panel h1')?.insertAdjacentHTML('afterend', `<div class="summary-cheer">${WALK_ENDED_LINE}</div>`);
  }

  // The main canvas losing its graphics context (a GPU reset, memory pressure
  // on an iPad). three.js stops drawing until a restore, but what a walk
  // built on the GPU (the env map, the composer's targets, every texture) is
  // not rebuilt by it, so the game never carries on a restored context: the
  // page reloads once, and a walk picks up from its note on "Welcome back".
  // At most one automatic reload a minute (recovery.js claimAutoReload);
  // after that the plain notice. catstage.js handles its own small canvas.
  let glReloadPending = false;
  function reloadAfterContextLoss() {
    glReloadPending = false;
    let delay = 0;
    if (getSession()?.net) {
      // A walk together cannot be picked up: it ends the ordinary way, so
      // the room is left and a fight's intruder let go on the partner's
      // screen, and a reload waits a moment for that to be sent.
      try { endWalk(); } catch (err) { note('gl', err); }
      delay = 300;
    }
    let tabStorage = /** @type {Storage | null} */ (null);
    try { tabStorage = window.sessionStorage; } catch { /* blocked: no automatic reload */ }
    if (!claimAutoReload(tabStorage, Date.now())) { stopLoop('gl'); return; }
    // Not "running well" on the way out, so the pagehide note keeps its
    // count of tries: a walk that loses the context every time it is picked
    // up is settled after RESUME_MAX_TRIES like any walk that cannot run.
    if (getSession()) (/** @type {import('../types/session.js').WalkSession} */ (getSession())).healthy = false;
    noteWalk();
    setTimeout(() => window.location.reload(), delay);
  }
  canvas.addEventListener('webglcontextlost', (/** @type {Event} */ e) => {
    e.preventDefault(); // three.js does too; it is what allows a restore at all
    note('gl', 'graphics context lost');
    if (getSession()) (/** @type {import('../types/session.js').WalkSession} */ (getSession())).healthy = false;
    noteWalk();
    // A hidden page (put away on an iPad) reloads when it is back in front.
    if (document.hidden) glReloadPending = true;
    else reloadAfterContextLoss();
  });
  canvas.addEventListener('webglcontextrestored', () => note('gl', 'graphics context restored'));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && glReloadPending) reloadAfterContextLoss();
  });
  let held = false;
  /** @param {boolean} on  hold the walk (no frames run, nothing is drawn) until it is released */
  const hold = (on) => { held = !!on; };
  /** @param {() => boolean | void} walkFrame */
  function start(walkFrame) {
  // One try/catch around the whole frame: nothing allocated, nothing extra
  // read on a good frame, and the frame's own order is untouched. A refresh
  // the 30 fps cap skips (walkFrame gives false) ran nothing, so it does not
  // count as a good frame between two that threw.
  renderer.setAnimationLoop(() => {
    if (held) return; // the Board console's system menu is open (src/board/lifecycle.js): the walk stands still
    try {
      if (walkFrame() !== false) frameGuard.ok();
    } catch (err) {
      onFrameError(err);
    }
  });
  }
  return { start, hold };
}
