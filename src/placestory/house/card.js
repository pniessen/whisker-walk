// THE OLD HOUSE STORY, THE DRAWING CARD (lazy story chunk): the drawing, large, and an OK button. Plain DOM, no HTML strings, no inline handlers. It closes by
// touch (OK, or a tap on the picture), by key (E, Enter, Escape, Space, V) and by controller (the game's own interact, jump and meow reach the story). Only
// the story opens it, and only at her cushion. A card on a page that cannot draw still opens and closes.
import { paintPicture } from './pictures.js';
import { WORDS } from './words.js';

const CLOSE_KEYS = ['Enter', 'Escape', 'KeyE'];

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
    Object.assign(card.style, { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 'min(92vw, 30em, 90vh)', boxSizing: 'border-box', padding: '0.5em', background: '#fff6e0', border: '3px solid #c9a06a', borderRadius: '0.8em', textAlign: 'center', pointerEvents: 'auto', zIndex: '3' });
    const canvas = /** @type {HTMLCanvasElement} */ (doc.createElement('canvas'));
    canvas.width = 640;
    canvas.height = 480;
    Object.assign(canvas.style, { width: '100%', height: 'auto', display: 'block' });
    const g = canvas.getContext?.('2d');
    if (g) {
      g.scale?.(2, 2);
      paintPicture(g, id);
    }
    const ok = doc.createElement('button');
    Object.assign(ok.style, { marginTop: '0.4em', font: 'inherit', fontWeight: '800', padding: '0.3em 1.6em', minHeight: '44px', borderRadius: '1em', border: 'none', background: '#ffd98a', color: '#1e1828', cursor: 'pointer' });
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
