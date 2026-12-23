// "Back to camp" (spec section 4.3): a quiet button, there whenever she is away from the tent, that fades her home to its door. Never a penalty; the story keeps its place.

/**
 * @param {Document | undefined} doc
 * @param {{ reducedMotion: boolean, go: () => void }} opts
 */
export function campButton(doc, opts) {
  const hud = doc?.getElementById?.('hud');
  /** @type {HTMLButtonElement | null} */ let button = null;
  /** @type {HTMLElement | null} */ let veil = null;
  if (doc && hud) {
    button = doc.createElement('button');
    button.id = 'steppe-back';
    button.type = 'button';
    button.textContent = 'Back to the tent'; // (not the spec's "camp": the everyday word set replaced that word)
    button.style.cssText = 'position:absolute;left:max(12px,env(safe-area-inset-left));top:50%;z-index:3;pointer-events:auto;border:0;border-radius:999px;padding:8px 14px;font-weight:700;font-size:14px;line-height:1.2;font-family:inherit;color:#fff;background:rgba(20,26,38,0.55);cursor:pointer;display:none';
    button.addEventListener('click', (e) => { e.stopPropagation(); button?.blur(); go(); });
    hud.appendChild(button);
    veil = doc.createElement('div');
    veil.id = 'steppe-veil';
    veil.style.cssText = 'position:fixed;inset:0;background:#2a2218;opacity:0;pointer-events:none;transition:opacity 0.6s ease';
    hud.appendChild(veil);
  }
  let fade = -1;
  /** Fade out, move, fade in (the caller's clock runs it); at once with reduced motion or without a screen. */
  function go() {
    if (fade >= 0) return;
    if (opts.reducedMotion || !veil) { opts.go(); return; }
    fade = 0;
    veil.style.opacity = '1';
  }
  return {
    go,
    show(/** @type {boolean} */ on) { if (button) button.style.display = on ? 'block' : 'none'; },
    update(/** @type {number} */ dt) {
      if (fade < 0) return;
      fade += dt;
      if (fade < 0.6) return;
      fade = -1;
      opts.go();
      if (veil) veil.style.opacity = '0';
    },
    dispose() { button?.remove(); veil?.remove(); },
  };
}
