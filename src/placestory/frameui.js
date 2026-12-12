// Frame UI for story and job previews: letterbox bars, title banner, skip hint.
// Lives in the lazy placestory chunk and is shared between story previews and job previews.
import { phrase } from '../clanphrases.js';
import { ensureJobStyle } from '../jobs/jobbox.js';

const FRAME_CSS = `#hud-preview-frame{inset:0;position:fixed;pointer-events:none;z-index:100}#hud-preview-frame-top,#hud-preview-frame-bottom{position:absolute;width:100%;background:rgba(32,24,16,.85);opacity:0;animation:frameIn 0.4s ease-out forwards}#hud-preview-frame-top{top:0;height:10%}#hud-preview-frame-bottom{bottom:0;height:10%;animation-delay:.1s}#hud-preview-frame-top.reduced,#hud-preview-frame-bottom.reduced{animation:none;opacity:1}@media(max-height:500px){#hud-preview-frame-top,#hud-preview-frame-bottom{height:6%}}@keyframes frameIn{to{opacity:1}}#hud-preview-title{position:absolute;top:50%;left:50%;translate:-50% -50%;color:#e8dcc0;font-weight:700;font-size:clamp(14px,3vw,20px);opacity:0;animation:frameIn 0.3s ease-out 0.3s forwards;text-align:center;white-space:nowrap}#hud-preview-title.reduced{animation:none;opacity:1}#hud-preview-skip{position:absolute;bottom:50%;left:50%;translate:-50% 50%;color:#c0b8a8;font-size:clamp(12px,2.5vw,16px);opacity:0;animation:frameIn 0.3s ease-out 0.5s forwards;text-align:center;white-space:nowrap}#hud-preview-skip.reduced{animation:none;opacity:1}#hud-preview-frame.closing #hud-preview-frame-top,#hud-preview-frame.closing #hud-preview-frame-bottom,#hud-preview-frame.closing #hud-preview-title,#hud-preview-frame.closing #hud-preview-skip{animation:none;opacity:0}`;

export function createPreviewFrame(/** @type {HTMLElement | null} */ hudRoot, { reduced = false, title = null, skipHint = false } = {}) {
  if (!hudRoot && !(hudRoot = typeof globalThis.document !== 'undefined' ? globalThis.document.getElementById('hud') : null)) return null;
  ensureJobStyle(hudRoot, FRAME_CSS);
  const doc = hudRoot.ownerDocument ?? globalThis.document;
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

export function closePreviewFrame(/** @type {HTMLElement | null} */ frame, /** @type {boolean} */ reduced = false) {
  if (!frame) return;
  if (reduced) {
    frame.remove();
  } else {
    frame.classList.add('closing');
    setTimeout(() => { frame.remove(); }, 400);
  }
}
