// The flat (2-D) loading-screen renderer (?splash=flat): the drawing is static markup in index.html (#splash-stage) and
// the motion is CSS keyframes (flat.css); this only sets her coat and starts the chosen ending. The five endings:
// 1 sit, slow blink, wave a paw; 2 bat the k of the logo; 3 circle twice and nap; 4 chase a butterfly and tumble;
// 5 chase a mouse, which ends up on her head. A kitten trots in a step behind her and joins each one (flatkitten.css); its coat
// goes with hers (kitcoat.js). The lettering is drawn paths, not a font, so the k is in the same place on every device and the
// pounce is aimed once, in flat.css (--hx, --hy).
import './flat.css';
import './flatkitten.css';
import { isDark, kittenCoat } from './kitcoat.js';

export { isDark };
export const SHOW_MS = 4000;
export const REDUCED_MS = 1000;

/** The edition line under the word: blank until the game names it (homerender.js fills .splash-edition), then copied. Returns the watcher, to disconnect. @param {Document} doc @returns {MutationObserver | null} */
export function copyEdition(doc) {
  const from = doc.querySelector?.('#splash .splash-edition');
  const to = doc.getElementById?.('splash-edition-flat');
  if (!from || !to) return null;
  const copy = () => { to.textContent = (from.textContent ?? '').trim(); };
  copy();
  if (typeof MutationObserver !== 'function') return null;
  const o = new MutationObserver(copy);
  o.observe(from, { childList: true, characterData: true, subtree: true });
  return o;
}

/** Shows the drawn logo (the stage) in place of the old one: the flat show and the 3-D one both stand on it. @param {HTMLElement} host @returns {HTMLElement | SVGElement | null} */
export function showStage(host) {
  const stage = host.ownerDocument.getElementById('splash-stage');
  if (!stage) return null;
  host.classList.add('flat');
  host.classList.remove?.('flat-pending');
  stage.style.removeProperty('display');
  return stage;
}

/** @returns {import('./show.js').SplashRenderer} */
export function createFlatRenderer({ setT = (/** @type {() => void} */ f, /** @type {number} */ ms) => setTimeout(f, ms), clearT = (/** @type {ReturnType<typeof setTimeout> | null} */ t) => clearTimeout(t ?? undefined) } = {}) {
  /** @type {ReturnType<typeof setTimeout> | null} */ let timer = null;
  /** @type {MutationObserver | null} */ let edition = null;
  const r = {
    name: /** @type {const} */ ('flat'),
    /** @type {(() => void) | null} */ onDone: null,
    start(/** @type {HTMLElement} */ host, /** @type {{ ending: number, coat: import('./store.js').SplashCoat, reducedMotion: boolean }} */ { ending, coat, reducedMotion }) {
      const stage = showStage(host);
      if (!stage) { r.onDone?.(); return; }
      const set = (/** @type {string} */ k, /** @type {string} */ v) => stage.style.setProperty(k, v);
      set('--base', coat.base); set('--belly', coat.belly); set('--stripe', coat.stripe); set('--eye', coat.eye);
      set('--pat', coat.pattern === 'stripes' ? '1' : '0');
      stage.setAttribute('data-pat', coat.pattern); // which coat layers show (flat.css): points, patches, socks, calico
      set('--patch2', coat.patch2 ?? coat.stripe);
      const doc = host.ownerDocument;
      edition = copyEdition(doc);
      const kit = kittenCoat(coat);
      set('--kbase', kit.base); set('--kbelly', kit.belly); set('--kstripe', kit.stripe); set('--keye', kit.eye);
      if (isDark(coat.base)) set('--rim', 'drop-shadow(0 0 1.6px rgba(214, 224, 244, .85)) drop-shadow(0 0 4px rgba(150, 170, 210, .4))'); // a dark coat is lifted off the navy; other coats are left alone
      if (reducedMotion) {
        stage.classList.add('rm'); // she simply sits under the logo
        if (ending === 3) stage.classList.add('rm-nap'); // or, on a nap's turn, lies already curled in her bed
        if (ending === 5) stage.classList.add('rm-mouse'); // or, after the chase, sits with the mouse on her head
        timer = setT(() => r.onDone?.(), REDUCED_MS);
      } else {
        stage.getBoundingClientRect?.(); // the cat is off screen at the left; the ending starts her walk
        stage.setAttribute('data-e', String(ending));
        timer = setT(() => r.onDone?.(), SHOW_MS);
      }
    },
    skip() { clearT(timer); timer = null; edition?.disconnect(); },
  };
  return r;
}
