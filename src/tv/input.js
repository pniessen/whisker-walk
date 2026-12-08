// What was the last thing the player used? body[data-input] is 'pad', 'touch'
// or 'keys' (keyboard and mouse), and the hints follow it: glyphs after the pad,
// key words after the keyboard. Real events only (isTrusted), as gamepad.js
// does for the focus ring: the pad's own synthetic Enter on a map place must
// not flip the hints back to the keyboard.
import { tvHooks } from '../tvseam.js';

/** setInput(v) is told every change; returns { destroy } which gives the hooks back. @param {{ win: Window, doc: Document, setInput?: (v: string) => void, hooks?: typeof tvHooks, initial?: string | null }} opts */
export function createInputTracker({ win, doc, setInput, hooks = tvHooks, initial = null }) {
  const body = doc.body;
  /** @type {string | null} */
  let current = null;
  /** @param {string} v */
  const set = (v) => {
    if (v === current) return;
    current = v;
    try { body.dataset.input = v; } catch { /* no body yet */ }
    setInput?.(v);
  };
  /** @param {Event | null | undefined} e */
  const real = (e) => e?.isTrusted !== false;
  /** @param {Event} e */
  const onKey = (e) => { if (real(e)) set('keys'); };
  /** @param {Event} e */
  const onTouch = (e) => { if (real(e)) set('touch'); };
  /** @param {PointerEvent} e */
  const onPointer = (e) => { if (real(e)) set(e?.pointerType === 'touch' ? 'touch' : 'keys'); };
  win.addEventListener('keydown', onKey, true);
  win.addEventListener('touchstart', onTouch, true);
  win.addEventListener('pointerdown', onPointer, true);
  /** @type {{ padUse: (() => void) | null }} */ (hooks).padUse = () => set('pad');
  // TV mode starts on the pad's words (a sofa player has not touched a key yet); a real key, touch or mouse click takes it back.
  set(initial ?? (body?.classList?.contains?.('touch-mode') ? 'touch' : 'keys'));
  return {
    destroy() {
      win.removeEventListener('keydown', onKey, true);
      win.removeEventListener('touchstart', onTouch, true);
      win.removeEventListener('pointerdown', onPointer, true);
      hooks.padUse = null;
      try { delete body.dataset.input; } catch { /* gone */ }
    },
  };
}
