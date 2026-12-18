// The loading screen's shared core (docs/superpowers/specs/2026-12-09-loading-screen-design.md): which ending this
// launch plays, tap-to-skip, reduced motion, and the hand-off to index.html's boot script (`hide`, which fades the
// splash and fires `splash-hidden`). A renderer (flat.js now, the 3-D one later) only draws:
//   renderer = { name: 'flat' | '3d', onDone: (() => void) | null,
//                start(host, { ending: 1-4, coat, reducedMotion }),  // host = #splash; calls onDone when its show ends
//                skip() }                                            // stop at once (a tap); onDone is not called
// The show ends when the renderer is done AND the page has loaded (the cat stays in her last pose until then), or on
// a tap, or after `maxMs`, whichever is first. Pure of the page: win, doc, storage and the timers are passed in.
import { readSplash, writeSplash, followingEnding } from './store.js';
import { swallowClick, swallowKey } from './swallow.js';

/** @typedef {{ name: 'flat' | '3d', onDone: (() => void) | null, start(host: HTMLElement, opts: { ending: number, coat: import('./store.js').SplashCoat, reducedMotion: boolean }): void, skip(): void, dispose?(): void }} SplashRenderer */

export const MAX_MS = 12000;
export const DISPOSE_MS = 700;

/** The game's own Settings "Reduced motion" switch, read raw (settings.js's key; importing that module would pull it in here). Missing or junk: off. @param {Pick<Storage, 'getItem'> | null} storage */
const switchedStill = (storage) => {
  try { return JSON.parse(storage?.getItem('whisker-walk-settings') ?? 'null')?.reducedMotion === true; } catch { return false; }
};

/**
 * @param {{ win: Window, doc: Document, storage: Pick<Storage, 'getItem' | 'setItem'> | null, renderer: SplashRenderer, hide: () => void, maxMs?: number, record?: import('./store.js').SplashRecord }} o
 * @returns {{ finish(): void } | null}
 */
export function runShow({ win, doc, storage, renderer, hide, maxMs = MAX_MS, record }) {
  const host = doc.getElementById('splash');
  if (!host) { hide(); return null; }
  const rec = record ?? readSplash(storage); // boot.js reads it before the game can rewrite the coat
  const reducedMotion = !!win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || switchedStill(storage);
  let finished = false;
  let showOver = false;
  let loaded = doc.readyState === 'complete';
  /** @type {number | undefined} */ let cap;

  const finish = () => {
    if (finished) return;
    finished = true;
    win.clearTimeout(cap);
    win.removeEventListener('load', onLoad);
    host.removeEventListener('pointerdown', tap);
    win.removeEventListener('keydown', key, true);
    hide();
    // after the 650 ms fade: free what the renderer holds (the 3-D one closes its WebGL context, so the walk never inherits it)
    if (typeof renderer.dispose === 'function') win.setTimeout(() => { try { renderer.dispose?.(); } catch { /* gone anyway */ } }, DISPOSE_MS);
  };
  const tryFinish = () => { if (showOver && loaded) finish(); };
  const onLoad = () => { loaded = true; tryFinish(); };
  const skip = () => { try { renderer.skip(); } catch { /* the show is over anyway */ } finish(); };
  // A skip only skips: what is left of that touch or key never reaches the home screen (swallow.js).
  const tap = () => { if (finished) return; swallowClick(win, host); skip(); };
  const key = (/** @type {KeyboardEvent | undefined} */ e) => { if (finished) return; swallowKey(win, e); skip(); };

  renderer.onDone = () => { showOver = true; tryFinish(); };
  if (!loaded) win.addEventListener('load', onLoad);
  host.addEventListener('pointerdown', tap);
  win.addEventListener('keydown', key, true); // capture: ahead of the page's own key handlers
  cap = win.setTimeout(finish, maxMs);
  // One ending per launch, in turn; a skipped show still counts. A reduced-motion launch plays none, so it takes none.
  // (`style` is the player's Settings choice: a show never writes it, so a forced ?splash= or a fallback leaves the choice alone.)
  if (!reducedMotion) writeSplash(storage, { next: followingEnding(rec.next) });
  try {
    renderer.start(host, { ending: rec.next, coat: rec.coat, reducedMotion });
  } catch {
    finish(); // a drawing that will not start must never hold the game behind it
  }
  return { finish };
}
