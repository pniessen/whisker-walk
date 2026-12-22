// The World Tour atlas page: 10 real places on a world map arranged by longitude and latitude.
// SVG flat art: continents as soft shapes, an Europe inset for the 5 European stops.
// Opens when the balloon is clicked, closed by a back button or Escape.
import { tourSeam } from '../tourflag.js';
import { atlasArt } from './atlasart.js';
import { tourWords } from './words.js';

/** @typedef {{ lat: number, lon: number, name: string }} AtlasCoords */

// Mapping of stop IDs to their real-world coordinates and display names.
// Includes all 10 real places that go on the atlas.
const ATLAS_COORDS = Object.freeze(/** @type {const} */ ({
  terraces: { lat: -12, lon: -76, name: 'Andean Terraces' },
  greatwall: { lat: 40.4, lon: 115.6, name: 'Great Wall' },
  polder: { lat: 52.6, lon: 5, name: 'Tulip Polder' },
  clockbend: { lat: 51.5, lon: -0.1, name: 'London' },
  silverleaf: { lat: 48.9, lon: 2.4, name: 'Paris' },
  paris: { lat: 48.85, lon: 2.35, name: 'Paris' },
  // Placeholder IDs for not-yet-implemented places; real world coordinates
  granitevalley: { lat: 37.9, lon: -120.5, name: 'Yosemite' },
  eastisland: { lat: -27, lon: -109.4, name: 'Easter Island' },
  pyramids: { lat: 29.9, lon: 31.1, name: 'Pyramids' },
  fjord: { lat: 60.5, lon: 5, name: 'Fjord Harbour' },
  venice: { lat: 45.4, lon: 12.3, name: 'Venice' },
}));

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
  const mapContainer = make(doc, 'div', {}, 'position:relative;width:100%;margin-bottom:12px;border:3px solid #8b7355;border-radius:14px;background:#9fd0ee;overflow:auto;max-height:400px');
  const atlasStops = stops.map((s) => {
    const coords = Object.hasOwn(ATLAS_COORDS, s.id) ? ATLAS_COORDS[/** @type {keyof typeof ATLAS_COORDS} */ (s.id)] : undefined;
    return {
      ...s,
      lat: coords?.lat ?? 0,
      lon: coords?.lon ?? 0,
      text: coords?.name ?? words.names?.[s.id] ?? s.id,
    };
  });
  const svg = atlasArt(doc, { stops: atlasStops, onPick: (stopId) => {
    const stop = stops.find((s) => s.id === stopId);
    if (stop) { close(); onPick(stop); }
  }, words });
  mapContainer.appendChild(svg);
  page.appendChild(mapContainer);

  // Stop buttons below map
  const buttonsContainer = make(doc, 'div', {}, 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px');
  for (const stop of stops) {
    const coords = Object.hasOwn(ATLAS_COORDS, stop.id) ? ATLAS_COORDS[/** @type {keyof typeof ATLAS_COORDS} */ (stop.id)] : undefined;
    const name = coords?.name ?? words.names?.[stop.id] ?? stop.id;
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
  closeBtn.focus?.({ preventScroll: true });
  return close;
}
