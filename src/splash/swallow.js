// A tap or key that skips the loading screen only skips it. The skip happens as the finger or key goes down, so what follows
// (the click of that touch; the key's repeats and its lift) would otherwise reach the home screen underneath.

export const CLICK_WAIT_MS = 400; // after the lift: a click that has not come by now (a drag) is not coming
export const HOLD_MS = 8000; // a lift that is never reported

/** @param {Event} e */
const stop = (e) => { e.preventDefault?.(); e.stopImmediatePropagation?.(); };

/**
 * The splash keeps taking the pointer (index.html's `.hide` would let go at once), and that touch's click is eaten even if
 * it comes after the splash is `display: none` (a finger held through the fade).
 * @param {Window} win
 * @param {HTMLElement} host
 */
export function swallowClick(win, host) {
  /** @type {number | undefined} */ let wait;
  const release = () => {
    win.clearTimeout(cap);
    win.clearTimeout(wait);
    for (const [t, f] of on) win.removeEventListener(t, f, true);
    if (host.style) host.style.pointerEvents = '';
  };
  const click = (/** @type {Event} */ e) => { stop(e); release(); };
  const up = () => { wait = win.setTimeout(release, CLICK_WAIT_MS); };
  const on = /** @type {[string, (e: Event) => void][]} */ ([['click', click], ['pointerup', up], ['pointercancel', release], ['pointerdown', release]]);
  const cap = win.setTimeout(release, HOLD_MS);
  for (const [t, f] of on) win.addEventListener(t, f, true);
  if (host.style) host.style.pointerEvents = 'auto';
}

/**
 * Stops the skipping key: its default and the page's own key handlers, its repeats while held, and its lift (Space presses a
 * button on the way up). A shortcut (Ctrl, Alt or Cmd held) stays the browser's.
 * @param {Window} win
 * @param {KeyboardEvent | undefined} down
 */
export function swallowKey(win, down) {
  if (!down || down.ctrlKey || down.altKey || down.metaKey) return;
  stop(down);
  const release = () => {
    win.removeEventListener('keydown', again, true);
    win.removeEventListener('keyup', up, true);
  };
  const again = (/** @type {KeyboardEvent} */ e) => { if (e.key !== down.key) return; if (e.repeat) stop(e); else release(); };
  const up = (/** @type {KeyboardEvent} */ e) => { if (e.key !== down.key) return; stop(e); release(); };
  win.addEventListener('keydown', again, true);
  win.addEventListener('keyup', up, true);
}
