// The tour's DOM: the stop card, the flight and the balloon's mark on the 2-D world map. Built with createElement and textContent
// only. Keyboard (Tab, Enter, Escape), pad (the layer's buttons; B through tourSeam.close) and touch.
import { tourSeam } from '../tourflag.js';
import { balloonArt, postcardArt, skyArt, svg } from './art.js';
import { MAP_SPOT, MAP_HIT_R } from './stops.js';

export const FLIGHT_MS = 4000;
export const FADE_MS = 900;

/** @param {Document} doc @param {string} tag @param {Record<string, string>} attrs @param {string} [css] @param {string} [text] */
export function make(doc, tag, attrs, css = '', text = '') {
  const el = /** @type {HTMLElement} */ (doc.createElement(tag));
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (css) el.style.cssText = css;
  if (text) el.textContent = text;
  return el;
}

const BUTTON = 'font:inherit;font-weight:800;border:0;border-radius:14px;padding:12px 18px;min-height:48px;cursor:pointer;color:#33261c;';

/**
 * The stop card. Returns its closer. `blocked` (a room walk waits) says why no stop can be taken.
 * @param {{ doc: Document, words: ReturnType<typeof import('./words.js').tourWords>, stops: readonly import('./stops.js').Stop[],
 *   blocked?: boolean, onPick: (stop: import('./stops.js').Stop) => void }} o
 */
export function openCard({ doc, words, stops, blocked = false, onPick }) {
  const was = /** @type {HTMLElement | null} */ (doc.activeElement);
  const wrap = make(doc, 'div', { id: 'tour-card', 'data-pad-layer': '' }, 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(20,30,45,.55);padding:16px;box-sizing:border-box');
  const card = make(doc, 'div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': words.balloon }, 'background:#fff8e8;color:#33261c;border-radius:22px;padding:18px;width:min(92vw,22em);max-height:100%;overflow:auto;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.35)');
  card.appendChild(make(doc, 'h2', {}, 'margin:0 0 4px;font-size:1.35em', words.balloon));
  card.appendChild(make(doc, 'p', {}, 'margin:0 0 12px', blocked ? words.alone : words.ask));
  for (const stop of blocked ? [] : stops) {
    const b = make(doc, 'button', { type: 'button', 'data-tour-stop': stop.id }, `${BUTTON}display:block;width:100%;margin:0 0 10px;background:#ffe3a3;padding:8px`);
    const pic = make(doc, 'span', {}, 'display:block;border:5px solid #fff;border-radius:6px;overflow:hidden;line-height:0');
    pic.appendChild(postcardArt(doc, stop.id));
    b.appendChild(pic);
    b.appendChild(make(doc, 'span', {}, 'display:block;padding-top:6px', words.names[stop.id] ?? stop.id));
    b.addEventListener('click', () => { close(); onPick(stop); });
    card.appendChild(b);
  }
  const later = make(doc, 'button', { type: 'button', 'data-tour-close': '' }, `${BUTTON}background:#e8dcc4`, words.later);
  later.addEventListener('click', () => close());
  card.appendChild(later);
  wrap.appendChild(card);
  wrap.addEventListener('click', (ev) => { if (ev.target === wrap) close(); });
  const onKey = (/** @type {KeyboardEvent} */ ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); close(); return; }
    if (ev.key !== 'Tab') return; // Tab stays inside the card
    const all = /** @type {HTMLElement[]} */ ([...card.querySelectorAll('button')]);
    const i = all.indexOf(/** @type {HTMLElement} */ (doc.activeElement));
    ev.preventDefault();
    all[(i + (ev.shiftKey ? all.length - 1 : 1)) % all.length]?.focus();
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
  /** @type {HTMLElement | null} */ (card.querySelector('button'))?.focus?.({ preventScroll: true });
  return close;
}

/**
 * The trip: the balloon over sea and clouds for FLIGHT_MS, then `done` once. A tap, a key, a pad button or Skip goes at once.
 * Under reduced motion nothing moves: the picture fades in and out (FADE_MS).
 * @param {{ doc: Document, words: ReturnType<typeof import('./words.js').tourWords>, line: string, reduced: boolean, done: () => void }} o
 */
export function flight({ doc, words, line, reduced, done }) {
  const win = /** @type {Window & typeof globalThis} */ (doc.defaultView ?? globalThis);
  const fade = reduced ? FADE_MS / 2 : 300;
  const wrap = make(doc, 'div', { id: 'tour-flight', 'data-pad-layer': '', role: 'dialog', 'aria-label': line }, `position:fixed;inset:0;z-index:70;background:#9fd0ee;overflow:hidden;opacity:${reduced ? 0 : 1};transition:opacity ${fade}ms`);
  const sky = skyArt(doc);
  wrap.appendChild(sky);
  wrap.appendChild(make(doc, 'p', { role: 'status' }, 'position:absolute;left:50%;bottom:16%;transform:translateX(-50%);margin:0;padding:6px 18px;border-radius:999px;white-space:nowrap;background:#fff8e8;font-weight:800;font-size:1.3em;color:#1f3a52', line));
  const skip = make(doc, 'button', { type: 'button', 'data-tour-skip': '' }, `${BUTTON}position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));background:#fff8e8`, words.skip);
  wrap.appendChild(skip);
  const flyer = sky.querySelector('[data-tour-flyer]'), clouds = sky.querySelector('[data-tour-clouds]');
  const length = reduced ? FADE_MS : FLIGHT_MS;
  let over = false, frame = 0, start = -1;
  const held = new Set(pressed());
  function pressed() {
    try { return [...(win.navigator.getGamepads?.() ?? [])].flatMap((p) => (p ? p.buttons.flatMap((b, i) => (b.pressed ? [i] : [])) : [])); } catch { return []; }
  }
  function finish() {
    if (over) return;
    over = true;
    tourSeam.close = null;
    win.cancelAnimationFrame?.(frame);
    win.clearTimeout(timer);
    win.removeEventListener('keydown', onKey, true);
    wrap.style.opacity = '0';
    wrap.style.pointerEvents = 'none';
    win.setTimeout(() => wrap.remove(), fade);
    done();
  }
  const onKey = (/** @type {KeyboardEvent} */ ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat) finish(); };
  function step(/** @type {number} */ now) {
    if (over) return;
    if (start < 0) start = now;
    const down = pressed();
    if (down.some((i) => !held.has(i))) { finish(); return; }
    for (const i of [...held]) if (!down.includes(i)) held.delete(i);
    if (!reduced) {
      const k = Math.min(1, (now - start) / length);
      flyer?.setAttribute('transform', `translate(${170 + 460 * k} ${330 - 90 * Math.sin(k * Math.PI) + 6 * Math.sin(k * 14)}) scale(1.8)`);
      clouds?.setAttribute('transform', `translate(${-140 * k} 0)`);
    }
    frame = win.requestAnimationFrame(step);
  }
  wrap.addEventListener('click', finish); // anywhere, the Skip button included
  win.addEventListener('keydown', onKey, true);
  doc.body.appendChild(wrap);
  tourSeam.close = finish;
  const timer = win.setTimeout(finish, length);
  if (reduced) win.setTimeout(() => { if (!over) wrap.style.opacity = '1'; }, 20);
  frame = win.requestAnimationFrame(step);
  skip.focus?.({ preventScroll: true });
  return finish;
}

/**
 * Put the balloon on a drawn 2-D world map (once). A keyboard button of its own: not a place, so no place card opens for it.
 * @param {ParentNode} root @param {string} label @param {() => void} open
 */
export function markMap(root, label, open) {
  const map = root.querySelector('svg.world-map');
  if (!map || map.querySelector('[data-tour-balloon]')) return false;
  const doc = map.ownerDocument;
  const { x, y } = MAP_SPOT;
  const art = balloonArt(doc);
  art.setAttribute('transform', `translate(${x} ${y})`);
  const text = svg(doc, 'text', { class: 'tm-label tm-small', x, y: y + 68, 'text-anchor': 'middle' });
  text.textContent = label;
  const g = svg(doc, 'g', { class: 'tm-region built', 'data-tour-balloon': '', 'data-map-spot': '', 'data-x': x, 'data-y': y, role: 'button', tabindex: 0, 'aria-label': label }, [
    art, text, svg(doc, 'circle', { class: 'tm-hit', cx: x, cy: y - 12, r: MAP_HIT_R }),
  ]);
  g.addEventListener('click', open);
  g.addEventListener('keydown', (ev) => {
    const key = /** @type {KeyboardEvent} */ (ev).key;
    if (key !== 'Enter' && key !== ' ') return;
    ev.preventDefault();
    open();
  });
  map.appendChild(g);
  return true;
}
