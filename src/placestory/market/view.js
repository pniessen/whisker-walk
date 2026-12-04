// "He holds up the boat": the keyhole drawn large, with a paw print for size, and the three keys' ends drawn the same way, so
// shape and size can be compared on a phone. No words, no skill needed. Built node by node (no HTML string). A tap closes it.
import { KEY_ENDS } from './props.js';
import { KEY_IDS } from './rules.js';

const NS = 'http://www.w3.org/2000/svg';
export const PAW = 44; // the paw print's width in the picture's own units: the keyhole and the right key are the same width
export const CELL = Object.freeze({ w: 120, h: 170 });
const GOLD = '#e8b23a', INK = '#2b2118', HOLE = '#141210';

/** The shape a key's end (and the keyhole) is drawn as: centred on (cx, cy), `s` wide. */
export function endShape(/** @type {'square' | 'triangle'} */ end, /** @type {number} */ s, /** @type {number} */ cx, /** @type {number} */ cy) {
  const h = s / 2;
  return end === 'square' ? `M${cx - h} ${cy - h}h${s}v${s}h${-s}z` : `M${cx} ${cy - h}L${cx + h} ${cy + h}H${cx - h}z`;
}

const TOES = [[-0.36, -0.08], [-0.14, -0.34], [0.14, -0.34], [0.36, -0.08]];

/** @param {Document | null | undefined} doc */
export function createKeyView(doc) {
  let el = /** @type {HTMLElement | null} */ (null);
  let open = false;
  const can = typeof doc?.createElementNS === 'function' && typeof doc.createElement === 'function';
  const node = (/** @type {Element} */ into, /** @type {string} */ tag, /** @type {Record<string, string | number>} */ attrs) => {
    const n = /** @type {Document} */ (doc).createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    into.appendChild(n);
    return n;
  };
  const paw = (/** @type {Element} */ into, /** @type {number} */ x, /** @type {number} */ y) => {
    const g = node(into, 'g', { class: 'paw', fill: '#8a5a4a' });
    node(g, 'ellipse', { cx: x, cy: y + PAW * 0.16, rx: PAW * 0.28, ry: PAW * 0.23 });
    for (const [dx, dy] of TOES) node(g, 'circle', { cx: x + dx * PAW, cy: y + dy * PAW, r: PAW * 0.13 });
  };
  function picture(/** @type {boolean} */ keys, /** @type {string | null} */ held) {
    const box = /** @type {Document} */ (doc).createElement('div');
    box.className = 'market-keyview';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', keys ? 'The keyhole and the three keys, each beside a paw print' : 'The keyhole beside a paw print');
    box.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(54px + env(safe-area-inset-top));width:min(92vw,360px,58vh);' +
      'background:#fbf3df;border:3px solid #8a6a40;border-radius:16px;box-shadow:0 6px 24px rgba(0,0,0,0.35);pointer-events:auto;z-index:3;cursor:pointer';
    const W = CELL.w * 3;
    const svg = /** @type {Document} */ (doc).createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${keys ? CELL.h * 2 : CELL.h}`);
    svg.setAttribute('style', 'display:block;width:100%;height:auto');
    box.appendChild(svg);
    // the keyhole in its brass plate
    node(svg, 'rect', { x: W / 2 - 56, y: 14, width: 112, height: 104, rx: 14, fill: '#c8952a', stroke: INK, 'stroke-width': 3 });
    node(svg, 'path', { class: 'hole', d: endShape('square', PAW, W / 2, 66), fill: HOLE });
    paw(svg, W / 2, 144);
    if (keys) {
      node(svg, 'line', { x1: 14, y1: CELL.h, x2: W - 14, y2: CELL.h, stroke: '#b89a6a', 'stroke-width': 3 });
      KEY_IDS.forEach((id, i) => {
        const k = KEY_ENDS[/** @type {keyof typeof KEY_ENDS} */ (id)];
        const g = node(svg, 'g', { class: `key ${id}` });
        const cx = CELL.w * i + CELL.w / 2, cy = CELL.h + 72, s = PAW * k.big;
        if (held === id) node(g, 'rect', { class: 'held', x: cx - 57, y: CELL.h + 5, width: 114, height: CELL.h - 10, rx: 14, fill: 'none', stroke: '#2f6fd0', 'stroke-width': 4, 'stroke-dasharray': '10 7' });
        node(g, 'circle', { cx, cy: CELL.h + 15, r: 7, fill: 'none', stroke: GOLD, 'stroke-width': 5 });
        node(g, 'line', { x1: cx, y1: CELL.h + 22, x2: cx, y2: cy, stroke: GOLD, 'stroke-width': 6 });
        node(g, 'path', { class: 'end', d: endShape(/** @type {'square' | 'triangle'} */ (k.end), s, cx, cy), fill: GOLD, stroke: INK, 'stroke-width': 2 });
        paw(g, cx, CELL.h + 144);
      });
    }
    box.addEventListener('click', () => close());
    return box;
  }
  function close() {
    open = false;
    el?.remove();
    el = null;
  }
  return {
    get open() { return open; },
    get el() { return el; },
    show(/** @type {boolean} */ keys, /** @type {string | null} */ held = null) {
      close();
      open = true;
      if (!can) return;
      el = picture(keys, held);
      (/** @type {Document} */ (doc).getElementById('hud') ?? /** @type {Document} */ (doc).body)?.appendChild(el);
    },
    close,
  };
}
