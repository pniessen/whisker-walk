// The preview frame (bars, banner, hint): letterbox bars and optional title
// banner shown when a preview or glimpse starts. Lazy-loaded only when needed.
// Lives in the lazy jobs chunk.
// It imports nothing, so the one dynamic import of it (glimpselive.js) carries no preload list into the runner.

const CSS = `#hud-preview-frame{inset:0;position:fixed;pointer-events:none;z-index:100}#hud-preview-frame-top,#hud-preview-frame-bottom{position:absolute;width:100%;height:10%;background:rgba(32,24,16,.85);opacity:0;animation:f 0.4s ease-out forwards}#hud-preview-frame-top{top:0}#hud-preview-frame-bottom{bottom:0;animation-delay:.1s}#hud-preview-frame-top.reduced,#hud-preview-frame-bottom.reduced{opacity:1}#hud-preview-title{position:absolute;top:50%;left:50%;translate:-50% -50%;color:#e8dcc0;font-weight:700;font-size:clamp(14px,3vw,20px);opacity:0;animation:f 0.3s ease-out 0.3s forwards;text-align:center;white-space:nowrap}#hud-preview-title.reduced{opacity:1}#hud-preview-skip{position:absolute;bottom:50%;left:50%;translate:-50% 50%;color:#c0b8a8;font-size:clamp(12px,2.5vw,16px);opacity:0;animation:f 0.3s ease-out 0.5s forwards;text-align:center;white-space:nowrap}#hud-preview-skip.reduced{opacity:1}@keyframes f{to{opacity:1}}#hud-preview-frame.closing *{animation:none;opacity:0}`;

// (positional, to keep the call in the runner short; `hint` is the skip hint's words, said by the caller because this file imports nothing)
export function createPreviewFrame(/** @type {HTMLElement} */ hudRoot, /** @type {string | null | undefined} */ title, /** @type {boolean | undefined} */ skipHint = true, /** @type {string} */ hint = '', /** @type {boolean} */ reduced = false) {
  if (!title && !skipHint) return null; // no title and no hint asked for: no frame
  const doc = hudRoot.ownerDocument ?? globalThis.document;
  if (!doc.getElementById('hud-preview-style')) {
    const st = doc.createElement('style');
    st.id = 'hud-preview-style';
    st.textContent = CSS;
    (doc.head ?? hudRoot).appendChild(st);
  }
  const frame = doc.createElement('div');
  frame.id = 'hud-preview-frame';
  frame.className = reduced ? 'reduced' : '';
  const top = doc.createElement('div');
  top.id = 'hud-preview-frame-top';
  top.className = reduced ? 'reduced' : '';
  frame.appendChild(top);
  const bottom = doc.createElement('div');
  bottom.id = 'hud-preview-frame-bottom';
  bottom.className = reduced ? 'reduced' : '';
  frame.appendChild(bottom);
  if (title) {
    const titleEl = doc.createElement('div');
    titleEl.id = 'hud-preview-title';
    titleEl.className = reduced ? 'reduced' : '';
    titleEl.textContent = title;
    top.appendChild(titleEl);
  }
  if (skipHint) {
    const skipEl = doc.createElement('div');
    skipEl.id = 'hud-preview-skip';
    skipEl.className = reduced ? 'reduced' : '';
    skipEl.textContent = hint;
    bottom.appendChild(skipEl);
  }
  hudRoot.appendChild(frame);
  // the closer: the bars slide out, or go at once with reduced motion
  return () => {
    if (reduced) frame.remove();
    else { frame.classList.add('closing'); setTimeout(() => frame.remove(), 400); }
  };
}
