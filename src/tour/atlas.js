// The World Tour atlas page: the World Tour stops: two on a world map, the rest on a Europe inset (spots.js).
// Names come from words.js only.
// Opens when the balloon is clicked, closed by a back button or Escape.
import { tourSeam } from '../tourflag.js';
import { atlasArt } from './atlasart.js';
import { tourWords } from './words.js';

/** @param {Document} doc @param {string} tag @param {Record<string, string>} attrs @param {string} [css] @param {string} [text] */
function make(doc, tag, attrs, css = '', text = '') {
  const el = /** @type {HTMLElement} */ (doc.createElement(tag));
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (css) el.style.cssText = css;
  if (text) el.textContent = text;
  return el;
}

/**
 * Open the atlas page. Returns its closer.
 * @param {{ doc: Document, words: ReturnType<typeof import('./words.js').tourWords>,
 *   stops: readonly import('./stops.js').Stop[], onPick: (stop: import('./stops.js').Stop) => void }} o
 */
export function openAtlas({ doc, words, stops, onPick }) {
  const was = /** @type {HTMLElement | null} */ (doc.activeElement);
  const wrap = make(doc, 'div', { id: 'tour-atlas', 'data-pad-layer': '' }, 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(20,30,45,.55);padding:16px;box-sizing:border-box');
  const page = make(doc, 'div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': words.atlas }, 'background:#fff8e8;color:#33261c;border-radius:22px;padding:18px;width:min(95vw,32em);max-height:100%;overflow:auto;box-sizing:border-box');

  // Title
  const title = make(doc, 'h2', {}, 'margin:0 0 12px;font-size:1.3em;text-align:center', words.atlas);
  page.appendChild(title);

  // Map container with SVG
  const mapContainer = make(doc, 'div', {}, 'position:relative;width:100%;margin-bottom:12px;border:3px solid #8b7355;border-radius:14px;background:#9fd0ee;overflow:hidden');
  const svg = atlasArt(doc, { stops, onPick: (stopId) => {
    const stop = stops.find((s) => s.id === stopId);
    if (stop) { close(); onPick(stop); }
  }, words });
  mapContainer.appendChild(svg);
  page.appendChild(mapContainer);

  // Stop buttons below map
  const buttonsContainer = make(doc, 'div', {}, 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px');
  for (const stop of stops) {
    const name = words.names[stop.id] ?? stop.id;
    const btn = make(doc, 'button', { type: 'button', 'data-tour-stop': stop.id }, 'font:inherit;font-weight:800;border:2px solid #8b7355;border-radius:10px;padding:10px;background:#ffe3a3;color:#33261c;cursor:pointer;min-height:44px');
    btn.textContent = name;
    btn.addEventListener('click', () => { close(); onPick(stop); });
    buttonsContainer.appendChild(btn);
  }
  page.appendChild(buttonsContainer);

  // Close button
  const closeBtn = make(doc, 'button', { type: 'button', 'data-atlas-close': '' }, 'font:inherit;font-weight:800;border:0;border-radius:14px;padding:12px 18px;width:100%;min-height:48px;cursor:pointer;background:#e8dcc4;color:#33261c', words.back);
  closeBtn.addEventListener('click', () => close());
  page.appendChild(closeBtn);

  wrap.appendChild(page);
  wrap.addEventListener('click', (ev) => { if (ev.target === wrap) close(); });

  const onKey = (/** @type {KeyboardEvent} */ ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); close(); return; }
  };

  let up = true;
  function close() {
    if (!up) return;
    up = false;
    tourSeam.close = null;
    doc.removeEventListener('keydown', onKey, true);
    wrap.remove();
    try { was?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
  }

  doc.addEventListener('keydown', onKey, true);
  doc.body.appendChild(wrap);
  tourSeam.close = close;
  const pad = doc.body.classList?.contains('pad-focus'); // (with a controller the first stop is ringed, scrolled into view; Circle is Back)
  /** @type {HTMLElement} */ ((pad && buttonsContainer.querySelector('button')) || closeBtn).focus?.({ preventScroll: !pad });
  return close;
}
