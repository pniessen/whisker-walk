// The preview frame (bars, banner, hint): letterbox bars and optional title
// banner shown when a preview or glimpse starts. Lazy-loaded only when needed.
// Lives in the lazy jobs chunk.
import { ensureJobStyle } from './jobbox.js';
import { phrase } from '../clanphrases.js';

const CSS = `#hud-preview-frame{inset:0;position:fixed;pointer-events:none;z-index:100}#hud-preview-frame-top,#hud-preview-frame-bottom{position:absolute;width:100%;height:10%;background:rgba(32,24,16,.85);opacity:0;animation:f 0.4s ease-out forwards}#hud-preview-frame-top{top:0}#hud-preview-frame-bottom{bottom:0;animation-delay:.1s}#hud-preview-frame-top.reduced,#hud-preview-frame-bottom.reduced{opacity:1}#hud-preview-title{position:absolute;top:50%;left:50%;translate:-50% -50%;color:#e8dcc0;font-weight:700;font-size:clamp(14px,3vw,20px);opacity:0;animation:f 0.3s ease-out 0.3s forwards;text-align:center;white-space:nowrap}#hud-preview-title.reduced{opacity:1}#hud-preview-skip{position:absolute;bottom:50%;left:50%;translate:-50% 50%;color:#c0b8a8;font-size:clamp(12px,2.5vw,16px);opacity:0;animation:f 0.3s ease-out 0.5s forwards;text-align:center;white-space:nowrap}#hud-preview-skip.reduced{opacity:1}@keyframes f{to{opacity:1}}#hud-preview-frame.closing *{animation:none;opacity:0}`;

export function createPreviewFrame(/** @type {{ hudRoot?: HTMLElement, title?: string | null, skipHint?: boolean, reduced?: boolean, doc?: Document }} */ { hudRoot, title = null, skipHint = true, reduced = false, doc = globalThis.document } = {}) {
  if (!hudRoot) return null;
  ensureJobStyle(hudRoot, CSS);
  const frameRoot = hudRoot || doc.getElementById('hud') || doc.body;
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
    skipEl.textContent = phrase('frame.skipHint');
    bottom.appendChild(skipEl);
  }
  frameRoot.appendChild(frame);
  return frame;
}

export function removePreviewFrame(/** @type {HTMLElement | null} */ frame, /** @type {boolean} */ reduced) {
  if (!frame) return;
  if (reduced) {
    frame.remove();
  } else {
    frame.classList.add('closing');
    setTimeout(() => { frame?.remove(); }, 400);
  }
}
