// THE OLD HOUSE STORY, THE DRAWING CARD (lazy story chunk): the drawing, large, and an OK button. Plain DOM, no HTML strings, no inline handlers. It closes by
// touch (OK, or a tap on the picture), by key (E, Enter, Escape, Space, V) and by controller (the game's own interact, jump and meow reach the story). Only
// the story opens it, and only at her cushion. A card on a page that cannot draw still opens and closes.
import { paintPicture } from './pictures.js';
import { WORDS } from './words.js';

const CLOSE_KEYS = ['Enter', 'Escape', 'KeyE'];

// The card stands clear above the "put the drawing away" prompt (style.css .hud-prompt: 222px up on an upright touch screen and ~68px tall in two lines;
// 96px up on a short touch screen; with a keyboard 96px, or 128px while a hint shows; ~60px tall there). The picture is sized by the height left over. On a short screen the OK stands beside the picture, not under it.
export const SHORT_H = 500;
export function cardPlace(/** @type {boolean} */ touch, /** @type {number} */ height) {
  const short = height > 0 && height <= SHORT_H;
  const keep = !touch ? 196 : short ? 164 : 298; // px up from the foot of the screen
  const spare = short ? 36 : 92; // the card's frame, a little air above it, and the OK under the picture
  return {
    row: short,
    bottom: `calc(${keep}px + env(safe-area-inset-bottom, 0px))`,
    width: `min(${short ? '60vw' : 'calc(92vw - 22px)'}, 29em, calc((100vh - ${keep + spare}px - env(safe-area-inset-bottom, 0px)) * 4 / 3))`,
  };
}

export function createDrawingCard(doc = globalThis.document) {
  let el = /** @type {HTMLElement | null} */ (null);
  let shown = /** @type {string | null} */ (null);
  const onKey = (/** @type {KeyboardEvent} */ e) => {
    if (!e.repeat && CLOSE_KEYS.includes(e.code)) close();
  };
  function close() {
    if (!el) return;
    doc?.removeEventListener?.('keydown', onKey);
    el.remove?.();
    el = null;
    shown = null;
  }
  function open(/** @type {import('./pictures.js').PictureId} */ id) {
    close();
    shown = id;
    if (!doc?.body || !doc.createElement) { el = /** @type {HTMLElement} */ (/** @type {unknown} */ ({ remove() {} })); return; }
    const card = doc.createElement('div');
    card.setAttribute?.('data-house-drawing', id);
    card.setAttribute?.('role', 'dialog');
    card.setAttribute?.('aria-label', WORDS.card);
    const place = cardPlace(!!doc.body.classList?.contains?.('touch-mode'), doc.defaultView?.innerHeight ?? 0);
    Object.assign(card.style, { position: 'absolute', left: '50%', bottom: place.bottom, transform: 'translateX(-50%)', width: 'max-content', display: 'flex', flexDirection: place.row ? 'row' : 'column', alignItems: 'center', gap: '0.4em', boxSizing: 'border-box', padding: '0.5em', background: '#fff6e0', border: '3px solid #c9a06a', borderRadius: '0.8em', textAlign: 'center', pointerEvents: 'auto', zIndex: '3' });
    const canvas = /** @type {HTMLCanvasElement} */ (doc.createElement('canvas'));
    canvas.width = 640;
    canvas.height = 480;
    Object.assign(canvas.style, { width: place.width, height: 'auto', display: 'block' });
    const g = canvas.getContext?.('2d');
    if (g) {
      g.scale?.(2, 2);
      paintPicture(g, id);
    }
    const ok = doc.createElement('button');
    Object.assign(ok.style, { font: 'inherit', fontWeight: '800', padding: '0.3em 1.6em', minHeight: '44px', borderRadius: '1em', border: 'none', background: '#ffd98a', color: '#1e1828', cursor: 'pointer' });
    ok.setAttribute?.('type', 'button');
    ok.textContent = WORDS.close;
    ok.addEventListener?.('click', close);
    canvas.addEventListener?.('click', close);
    card.appendChild(canvas);
    card.appendChild(ok);
    (doc.getElementById?.('hud') ?? doc.body).appendChild(card);
    el = card;
    // (added while a key is going out to this same page, this listener does not hear that key: the E that opened the card does not close it)
    doc.addEventListener?.('keydown', onKey);
  }
  return { open, close, get isOpen() { return !!el; }, get shown() { return shown; } };
}
