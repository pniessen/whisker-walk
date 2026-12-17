// Story frame for cutscenes: letterbox bars, captions, and skip hint.
// Reuses the preview frame's CSS but allows dynamic caption and hint updates.
// Lives in the lazy jobs chunk (scenes player imports it).

const CSS = `#hud-story-frame{inset:0;position:fixed;pointer-events:none;z-index:100}#hud-story-frame-top,#hud-story-frame-bottom{position:absolute;width:100%;height:10%;background:rgba(32,24,16,.85);opacity:0;animation:f 0.4s ease-out forwards}#hud-story-frame-top{top:0}#hud-story-frame-bottom{bottom:0;animation-delay:.1s}#hud-story-frame-top.reduced,#hud-story-frame-bottom.reduced{opacity:1}#hud-story-frame-caption{position:absolute;top:50%;left:50%;translate:-50% -50%;color:#e8dcc0;font-weight:700;font-size:clamp(14px,3vw,20px);opacity:0;animation:f 0.3s ease-out 0.3s forwards;text-align:center;white-space:normal;max-width:90vw;overflow-wrap:break-word}#hud-story-frame-caption.reduced{opacity:1}#hud-story-frame-hint{position:absolute;bottom:50%;left:50%;translate:-50% 50%;color:#c0b8a8;font-size:clamp(12px,2.5vw,16px);opacity:0;animation:f 0.3s ease-out 0.5s forwards;text-align:center;white-space:nowrap}#hud-story-frame-hint.reduced{opacity:1}@keyframes f{to{opacity:1}}#hud-story-frame.closing *{animation:none;opacity:0}html.tv #hud-story-frame-caption{font-size:calc(32px * var(--tv-s, 1));max-width:calc(90vw * var(--tv-s, 1))}html.tv #hud-story-frame-hint{font-size:calc(16px * var(--tv-s, 1))}`;

/** @type {(hudRoot: HTMLElement, opts?: { tv?: boolean, reduced?: boolean }) => { caption: (text: string) => void, hint: (text: string) => void, dispose: () => void }} */
export function createStoryFrame(/** @type {HTMLElement} */ hudRoot, { tv = false, reduced = false } = {}) {
  const doc = hudRoot.ownerDocument ?? globalThis.document;
  if (!doc.getElementById('hud-story-style')) {
    const st = doc.createElement('style');
    st.id = 'hud-story-style';
    st.textContent = CSS;
    (doc.head ?? hudRoot).appendChild(st);
  }
  const frame = doc.createElement('div');
  frame.id = 'hud-story-frame';
  frame.className = reduced ? 'reduced' : '';
  const top = doc.createElement('div');
  top.id = 'hud-story-frame-top';
  top.className = reduced ? 'reduced' : '';
  frame.appendChild(top);
  const bottom = doc.createElement('div');
  bottom.id = 'hud-story-frame-bottom';
  bottom.className = reduced ? 'reduced' : '';
  frame.appendChild(bottom);

  const captionEl = doc.createElement('div');
  captionEl.id = 'hud-story-frame-caption';
  captionEl.className = reduced ? 'reduced' : '';
  top.appendChild(captionEl);

  const hintEl = doc.createElement('div');
  hintEl.id = 'hud-story-frame-hint';
  hintEl.className = reduced ? 'reduced' : '';
  bottom.appendChild(hintEl);

  hudRoot.appendChild(frame);

  let disposed = false;
  return {
    caption(/** @type {string} */ text) {
      if (!disposed) captionEl.textContent = text;
    },
    hint(/** @type {string} */ text) {
      if (!disposed) hintEl.textContent = text;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (reduced) frame.remove();
      else { frame.classList.add('closing'); setTimeout(() => frame.remove(), 400); }
    },
  };
}
