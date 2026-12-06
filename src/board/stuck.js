// Stuck fingers on the Board console. Opening the console's system menu cancels every contact on the glass, but the
// WebView is not told: the game never gets the touchend for a finger that was on the joystick, so the cat walks on by
// itself. Board's own input feed (Board.input) does know when the glass is empty, so a finger the game still holds
// after the feed has shown no finger for a while is ended here with a touchcancel, which the touch controls
// (src/ui/touchui.js handleTouchEnd) already treat as a lifted finger. Loaded only by src/board/boot.js.

export const STALE_MS = 300; // longer than any gap between the feed's frames (about 17 ms) and the DOM's lag behind it

/**
 * The game's touches to end: each held longer than staleMs while the feed has shown no finger for staleMs.
 * @param {Map<number, { since: number }>} live  the touches the page has started and not ended, by identifier
 * @param {number} now
 * @param {number} lastFingerAt  when Board.input last reported a finger (-Infinity if never)
 * @param {number} [staleMs]
 * @param {boolean} [sawEmpty]  the feed has reported an empty glass since that finger. A quiet feed is not an empty glass:
 *   it may send nothing while a finger is held still (a joystick pushed one way), so silence alone never ends a touch.
 */
export function staleTouches(live, now, lastFingerAt, staleMs = STALE_MS, sawEmpty = true) {
  if (!sawEmpty || now - lastFingerAt < staleMs) return [];
  return [...live].filter(([, t]) => now - t.since >= staleMs).map(([id]) => id);
}

/**
 * Follows the page's own touches and ends the stale ones. Returns { feed(hasFinger), releaseAll(why), stop() }:
 * call feed() on every Board.input frame, releaseAll() when the system menu closes.
 * @param {{ win: Window, doc: Document, log: (...a: unknown[]) => void, now?: () => number, every?: number }} deps
 */
export function watchStuckTouches({ win, doc, log, now = () => performance.now(), every = 100 }) {
  /** @type {Map<number, { since: number, target: EventTarget, x: number, y: number }>} */
  const live = new Map();
  let lastFingerAt = -Infinity;
  let lastEmptyAt = -Infinity;
  const onStart = (/** @type {TouchEvent} */ e) => {
    if (!e.isTrusted) return;
    for (const t of e.changedTouches) live.set(t.identifier, { since: now(), target: t.target, x: t.clientX, y: t.clientY });
  };
  const onMove = (/** @type {TouchEvent} */ e) => {
    for (const t of e.changedTouches) { const l = live.get(t.identifier); if (l) { l.x = t.clientX; l.y = t.clientY; } }
  };
  const onEnd = (/** @type {TouchEvent} */ e) => { for (const t of e.changedTouches) live.delete(t.identifier); };
  win.addEventListener('touchstart', onStart, { capture: true, passive: true });
  win.addEventListener('touchmove', onMove, { capture: true, passive: true });
  win.addEventListener('touchend', onEnd, { capture: true, passive: true });
  win.addEventListener('touchcancel', onEnd, { capture: true, passive: true });

  const cancel = (/** @type {number[]} */ ids, /** @type {string} */ why) => {
    for (const id of ids) {
      const l = live.get(id);
      if (!l) continue;
      live.delete(id);
      try {
        const touch = new Touch({ identifier: id, target: l.target, clientX: l.x, clientY: l.y });
        const rest = [...live].map(([i, o]) => new Touch({ identifier: i, target: o.target, clientX: o.x, clientY: o.y }));
        l.target.dispatchEvent(new TouchEvent('touchcancel', { bubbles: true, cancelable: true, composed: true, changedTouches: [touch], touches: rest }));
      } catch (err) { log('stuck touch: cancel failed', String(err)); }
    }
    if (ids.length) log(`stuck touch: ended ${ids.length} finger(s) the game still held (${why})`);
  };
  const timer = win.setInterval(() => cancel(staleTouches(live, now(), lastFingerAt, STALE_MS, lastEmptyAt > lastFingerAt), 'no finger on the glass'), every);

  // What the console tells the page when its menu opens or closes, if anything: logged to learn it.
  const note = (/** @type {Event} */ e) => log(`page event: ${e.type}${e.type === 'visibilitychange' ? ` (${doc.visibilityState})` : ''}`);
  for (const type of ['blur', 'focus', 'pagehide', 'pageshow']) win.addEventListener(type, note);
  doc.addEventListener('visibilitychange', note);

  return {
    feed(/** @type {boolean} */ hasFinger) { if (hasFinger) lastFingerAt = now(); else lastEmptyAt = now(); },
    releaseAll(/** @type {string} */ why) { cancel([...live.keys()], why); },
    stop() { win.clearInterval(timer); },
  };
}
