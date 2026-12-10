// Loaded first by index.html as its own tiny script. Without ?splash=flat it does nothing at all (today's splash and
// its boot script are untouched); with it, it fetches the flat renderer and runs the show (src/splash/show.js).
// The iPhone/iPad app's own cover fades when the page says its splash has painted (index.html); the show starts a
// moment after, so the cat does not walk in under the fading cover.
import { runShow } from './show.js';
import { readSplash } from './store.js';
import { safeStorage } from '../safestorage.js';

const COVER_FADE_MS = 450;

/** @param {{ win?: Window & { __splashHide?: () => void }, doc?: Document, load?: () => Promise<{ createFlatRenderer: () => import('./show.js').SplashRenderer }> }} [o] */
export function bootSplash({ win = window, doc = document, load = () => import('./flat.js') } = {}) {
  let want = /** @type {string | null} */ (null);
  try { want = new URLSearchParams(win.location.search).get('splash'); } catch { want = null; }
  if (want !== 'flat') return;
  const hide = () => { if (typeof win.__splashHide === 'function') win.__splashHide(); };
  const storage = safeStorage(win);
  const record = readSplash(storage); // now: the game, a moment later, rewrites the coat, and a first launch must show the logo cat
  doc.getElementById?.('splash')?.classList?.add('flat-pending'); // the old logo is hidden at once: the drawn one takes its place without a jump
  const inApp = !!win.webkit?.messageHandlers?.launch;
  win.setTimeout(() => {
    load().then((m) => runShow({ win, doc, storage, record, renderer: m.createFlatRenderer(), hide })).catch(hide);
  }, inApp ? COVER_FADE_MS : 0);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') bootSplash();
