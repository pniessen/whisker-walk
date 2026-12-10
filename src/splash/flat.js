// The flat (2-D) loading-screen renderer (?splash=flat): the drawing is static markup in index.html (#splash-stage) and
// the motion is CSS keyframes (flat.css); this only sets her coat and starts the chosen ending. The four endings:
// 1 sit, slow blink, wave a paw; 2 bat a letter of the logo; 3 circle twice and nap; 4 chase a butterfly and tumble.
import './flat.css';

export const SHOW_MS = 4000;
export const REDUCED_MS = 1000;

/** Is this coat dark enough to vanish into the navy? (perceived brightness, 0 to 1) @param {string} hex '#rrggbb' */
export function isDark(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.28;
}

/** @returns {import('./show.js').SplashRenderer} */
export function createFlatRenderer({ setT = (/** @type {() => void} */ f, /** @type {number} */ ms) => setTimeout(f, ms), clearT = (/** @type {ReturnType<typeof setTimeout> | null} */ t) => clearTimeout(t ?? undefined) } = {}) {
  /** @type {ReturnType<typeof setTimeout> | null} */ let timer = null;
  const r = {
    name: /** @type {const} */ ('flat'),
    /** @type {(() => void) | null} */ onDone: null,
    start(/** @type {HTMLElement} */ host, /** @type {{ ending: number, coat: import('./store.js').SplashCoat, reducedMotion: boolean }} */ { ending, coat, reducedMotion }) {
      const stage = host.ownerDocument.getElementById('splash-stage');
      if (!stage) { r.onDone?.(); return; }
      host.classList.add('flat');
      stage.style.removeProperty('display');
      const set = (/** @type {string} */ k, /** @type {string} */ v) => stage.style.setProperty(k, v);
      set('--base', coat.base); set('--belly', coat.belly); set('--stripe', coat.stripe); set('--eye', coat.eye);
      set('--pat', coat.pattern === 'stripes' ? '1' : '0');
      if (isDark(coat.base)) set('--rim', 'drop-shadow(0 0 1.6px rgba(214, 224, 244, .85)) drop-shadow(0 0 4px rgba(150, 170, 210, .4))'); // a dark coat is lifted off the navy; other coats are left alone
      if (reducedMotion) {
        stage.classList.add('rm'); // she simply sits under the logo
        timer = setT(() => r.onDone?.(), REDUCED_MS);
      } else {
        stage.getBoundingClientRect?.(); // the cat is off screen at the left; the ending starts her walk
        stage.setAttribute('data-e', String(ending));
        timer = setT(() => r.onDone?.(), SHOW_MS);
      }
    },
    skip() { clearT(timer); timer = null; },
  };
  return r;
}
