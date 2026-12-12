// Fetched by gate.js (start-up's only piece) when index.html's inline script found a show asked for. It plays the new loading screen only when asked: `?splash=flat` or
// `?splash=3d` for one page load, or the player's choice in Settings (Drawn or 3D, kept in `ww.splash`'s style field). With neither,
// it is not fetched, and would do nothing at all (today's splash and its boot script are untouched). The renderer is fetched lazily and run by the shared
// core (src/splash/show.js). 3-D falls back to the drawn cat for this launch when its code is not ready within ENGINE_MS or fails
// to load (no WebGL is caught later, inside render3d.js). The choice itself is never changed by a fallback.
// The iPhone/iPad app's own cover fades when the page says its splash has painted (index.html); the show starts a
// moment after, so the cat does not walk in under the fading cover.
import { readSplash, wantedStyle } from './store.js';
import { safeStorage } from '../safestorage.js';

const COVER_FADE_MS = 450;
export const ENGINE_MS = 1500;

/** @typedef {() => import('./show.js').SplashRenderer} MakeRenderer */
/**
 * @param {{ win?: Window & { __splashHide?: () => void }, doc?: Document, storage?: Pick<Storage, 'getItem' | 'setItem'>, load?: () => Promise<{ createFlatRenderer: MakeRenderer }>, load3d?: () => Promise<{ createSplash3dRenderer: MakeRenderer }>, engineMs?: number }} [o]
 * @returns {Promise<void> | undefined} settles once the show has started (tests wait on it)
 */
export function bootSplash({ win = window, doc = document, storage, load = () => import('./flat.js'), load3d = () => import('./render3d.js'), engineMs = ENGINE_MS } = {}) {
  let query = /** @type {string | null} */ (null);
  try { query = new URLSearchParams(win.location.search).get('splash'); } catch { query = null; }
  const store = storage ?? safeStorage(win);
  const record = readSplash(store); // now: the game, a moment later, rewrites the coat, and a first launch must show the logo cat
  const want = wantedStyle(query, record);
  if (!want) return undefined;
  const hide = () => { if (typeof win.__splashHide === 'function') win.__splashHide(); };
  const inApp = !!win.webkit?.messageHandlers?.launch;
  // The old logo stays up until the renderer is in hand: then it is hidden and the drawn one shown in the same task (runShow starts the
  // renderer, which calls showStage), so no frame is bare navy. If the code never arrives, the old logo stays and the splash ends as usual.
  // In the app it also stays up while the native cover fades (LaunchCover.swift: 0.25 s, on "painted").
  const hideOldLogo = () => doc.getElementById?.('splash')?.classList?.add('flat-pending');
  /** @param {import('./show.js').SplashRenderer} renderer */
  const go = async (renderer) => {
    const { runShow } = await import('./show.js'); // the core is fetched only for a show
    hideOldLogo();
    runShow({ win, doc, storage: store, record, renderer, hide });
  };
  const drawn = async () => { await go((await load()).createFlatRenderer()); };
  const threeD = async () => {
    /** @type {import('./show.js').SplashRenderer | null} */
    let renderer = null;
    try {
      const slow = new Promise((_, no) => win.setTimeout(() => no(new Error('3-D not ready in time')), engineMs));
      const m = /** @type {{ createSplash3dRenderer: MakeRenderer }} */ (await Promise.race([load3d(), slow]));
      renderer = m.createSplash3dRenderer();
    } catch { renderer = null; } // too slow, or the code would not load: the drawn cat plays this launch
    if (renderer) await go(renderer); else await drawn();
  };
  return new Promise((resolve) => {
    win.setTimeout(() => {
      (want === '3d' ? threeD() : drawn()).catch(hide).then(() => resolve(), () => resolve());
    }, inApp ? COVER_FADE_MS : 0);
  });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') bootSplash();
