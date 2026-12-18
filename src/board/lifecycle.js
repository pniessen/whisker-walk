// Leaving and pausing on the Board console (loaded only by src/board/boot.js).
// 1. Quit never traps the player: `settleWithin` gives a save a few seconds, then lets the quit go ahead anyway.
// 2. Pause while the console's system menu is open. BoardOS does not pause the page's loop. Whether it hides the page
//    (visibilitychange) or only blurs it is not known without the console, so the hold follows either, and a first
//    real touch or the menu's own result lets go of it, so a hold can never outlast the menu.

export const QUIT_WAIT_MS = 3000;

/** Resolves when `work` settles (either way) or after `ms`, whichever is first. Never rejects. */
export function settleWithin(/** @type {unknown} */ work, ms = QUIT_WAIT_MS, wait = (/** @type {() => void} */ fn, /** @type {number} */ t) => setTimeout(fn, t)) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (/** @type {string} */ how) => { if (!done) { done = true; resolve(how); } };
    wait(() => finish('timeout'), ms);
    Promise.resolve(work).then(() => finish('done'), () => finish('failed'));
  });
}

/**
 * Holds the walk while the page is hidden or unfocused, and lets go when it is back. `hold(on)` is the walk loop's switch;
 * `release()` ends touches the page still holds (a joystick that was lifted while the menu was open).
 * @param {{ win: Window, doc: Document, hold: (on: boolean) => void, release: (why: string) => void, log?: (...a: unknown[]) => void }} d
 */
export function watchPause({ win, doc, hold, release, log = () => {} }) {
  let held = false;
  const set = (/** @type {boolean} */ on, /** @type {string} */ why) => {
    if (on === held) return;
    held = on;
    try { hold(on); } catch { /* the walk is not built yet */ }
    release(why); // held: nothing stays down while the menu has the glass; resumed: what the menu took while open is gone
    log(`pause: walk ${on ? 'held' : 'resumed'} (${why})`);
  };
  const check = () => set(doc.hidden, 'page hidden'); // visible again: let go (an unfocused-but-visible page is held only by blur)
  doc.addEventListener('visibilitychange', check);
  win.addEventListener('blur', () => set(true, 'page unfocused'));
  win.addEventListener('focus', () => { if (!doc.hidden) set(false, 'page focused'); });
  win.addEventListener('pageshow', () => { if (!doc.hidden) set(false, 'page shown'); });
  // A real finger on the page means the menu is not open: never stay held under a finger.
  for (const t of ['touchstart', 'pointerdown']) win.addEventListener(t, (e) => { if (held && e.isTrusted && !doc.hidden) set(false, 'a finger touched the game'); }, { capture: true, passive: true });
  return { resume: (why = 'menu closed') => { if (!doc.hidden) set(false, why); }, isHeld: () => held };
}
