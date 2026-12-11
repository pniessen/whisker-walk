// The loading screen's 3-D version as a renderer for the shared core (show.js): the drawn logo (the stage in index.html) is the
// backdrop, shown at once, and the real 3-D cat (splash3d.js) walks in over it on its own transparent canvas. Only boot.js loads this
// file, only for a launch that wants 3-D, so three and the cat model stay out of today's splash.
// Falls back to the drawn cat, for this launch only, when 3-D cannot draw: no WebGL, or the cat fails to start (boot.js also falls back
// when this file is not loaded within 1.5 s). The player's choice in Settings is never touched by a fallback.
import { createSplash3d } from './splash3d.js';
import { createFlatRenderer, copyEdition, showStage } from './flat.js';

/** The "2" wobbles when her paw hits it, as the drawn version's does (flat.css @keyframes wobble: 1 s, ease-out between the keyframes). */
const WOBBLE = [[0, 0, 0, 0], [0.1, 22, 8, -10], [0.28, -16, 0, 0], [0.46, 10, 0, 0], [0.64, -6, 0, 0], [0.82, 3, 0, 0], [1, 0, 0, 0]];
const easeOut = (/** @type {number} */ x) => x * (2 - x);

/** @param {HTMLElement | null} el the "2" @returns {(sinceHit: number) => void} */
export function letterWobble(el) {
  return (since) => {
    if (!el) return;
    if (!(since >= 0) || since >= 1) { el.style.rotate = ''; el.style.translate = ''; return; }
    let i = 1; while (WOBBLE[i][0] < since) i++;
    const a = WOBBLE[i - 1], b = WOBBLE[i], k = easeOut((since - a[0]) / (b[0] - a[0]));
    el.style.rotate = `${a[1] + (b[1] - a[1]) * k}deg`;
    el.style.translate = `${a[2] + (b[2] - a[2]) * k}px ${a[3] + (b[3] - a[3]) * k}px`;
  };
}

/** Where the logo's ground line, width and "2" are on screen now, as fractions of the host (the 3-D camera is framed from them). @param {HTMLElement} host @param {Document} doc */
export function measureLogo(host, doc) {
  const hr = host.getBoundingClientRect();
  const rect = (/** @type {string} */ id) => doc.getElementById(id)?.getBoundingClientRect?.();
  const g = rect('splash-ground'), st = rect('splash-stage'), l = rect('letter2');
  if (!hr.width || !hr.height) return {};
  return {
    ...(g ? { ground: (g.top - hr.top) / hr.height } : {}),
    ...(st ? { logoWidth: st.width / hr.width } : {}),
    ...(l ? { letterX: (l.left + l.width / 2 - hr.left) / hr.width, letterY: (l.top + l.height / 2 - hr.top) / hr.height } : {}),
  };
}

/** @param {{ create?: typeof createSplash3d, createFlat?: typeof createFlatRenderer }} [o] @returns {import('./show.js').SplashRenderer} */
export function createSplash3dRenderer({ create = createSplash3d, createFlat = createFlatRenderer } = {}) {
  /** @type {ReturnType<typeof createSplash3d> | null} */ let inner = null;
  /** @type {import('./show.js').SplashRenderer | null} */ let fallback = null;
  /** @type {MutationObserver | null} */ let edition = null;
  /** @type {HTMLElement | null} */ let letter = null;
  const r = {
    name: /** @type {const} */ ('3d'),
    /** @type {(() => void) | null} */ onDone: null,
    /** @param {HTMLElement} host @param {{ ending: number, coat: import('./store.js').SplashCoat, reducedMotion: boolean }} opts */
    start(host, opts) {
      const doc = host.ownerDocument;
      const stage = showStage(host);
      if (!stage) { r.onDone?.(); return; }
      edition = copyEdition(doc);
      letter = doc.getElementById('letter2');
      const s = create();
      inner = s;
      s.onDone = (why) => {
        if (why === 'unavailable') { drawn(host, opts); return; } // no WebGL: the drawn cat plays this launch
        if (why === 'done') r.onDone?.(); // 'skipped' is the core's own tap: it needs no call back
      };
      try {
        s.start(host, { ending: opts.ending, coat: opts.coat, reducedMotion: opts.reducedMotion, ...measureLogo(host, doc), onLetter: letterWobble(letter) });
      } catch {
        if (!fallback) drawn(host, opts);
      }
    },
    skip() { inner?.skip(); fallback?.skip(); edition?.disconnect(); },
    /** The core calls it after the fade: the canvas and its WebGL context go. */
    dispose() { inner?.dispose(); inner = null; edition?.disconnect(); letterWobble(letter)(-1); },
  };
  /** @param {HTMLElement} host @param {{ ending: number, coat: import('./store.js').SplashCoat, reducedMotion: boolean }} opts */
  function drawn(host, opts) {
    if (fallback) return;
    edition?.disconnect(); edition = null;
    fallback = createFlat();
    fallback.onDone = () => r.onDone?.();
    try { fallback.start(host, opts); } catch { r.onDone?.(); }
  }
  return r;
}
