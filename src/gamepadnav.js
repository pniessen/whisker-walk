// Pad navigator, DOM glue (spec: docs/superpowers/specs/2026-11-21-gamepad-menus-design.md).
// Part 1: which layer owns the pad, and what in it can take focus. Part 2: the
// navigator (move, press, sliders, selects, scroll). The pure direction pick
// lives in gamepadnavcore.js.

import { pickNext, nearestTo } from './gamepadnavcore.js';

const LAYER = '[data-pad-layer]';
const OFF = '.hidden, [hidden], [inert], .visit-cel.away'; // (a visit present put away while a sheet or the map is up is display:none, not hidden)
const FOCUSABLE = 'button, a[href], [role=button], [tabindex], summary, input[type=checkbox], input[type=radio], input[type=range], select';
const TEXTY = new Set(['input', 'textarea']);

const shown = (el) => !el.closest(OFF);
// CSS can hide what the class test cannot see (the cat builder hides the Menu
// button with display:none): no boxes means focus() does nothing, so skip it.
// Fake DOMs without getClientRects count as drawn.
// A bare SVG <g role=button> can report no client rect in Safari, so a real
// bounding box counts too; visibility:hidden keeps its box but cannot be
// focused (opacity:0 is fine: the Sound switch's real checkbox is opacity:0).
const drawn = (el) => {
  if (typeof el.getClientRects !== 'function') return true;
  if (!(el.getClientRects().length > 0 || el.getBoundingClientRect?.().width > 0)) return false;
  return el.checkVisibility?.({ visibilityProperty: true }) !== false;
};

// "Last in DOM order" is safe only because home cards exclude each other (root.after inserts at the front).
// The last visible [data-pad-layer] in DOM order; else #overlay (the pause card
// and walk summaries) when it holds something; else the home base root.
export function topLayer(doc) {
  const layers = [...doc.querySelectorAll(LAYER)];
  for (let i = layers.length - 1; i >= 0; i--) if (shown(layers[i])) return layers[i];
  const overlay = doc.getElementById('overlay');
  if (overlay && shown(overlay) && overlay.children.length) return overlay;
  return doc.getElementById('homebase');
}

// The walk-around map (src/worldwalk/, root class .wwm) is the top layer: its own input already walks her with the left stick.
/** @param {Document} doc */
export function walkMapIsTop(doc) {
  const layer = topLayer(doc);
  return !!layer && (!!layer.classList?.contains?.('wwm') || !!layer.querySelector?.('.wwm'));
}

// Visible, enabled things inside `layer` the pad can land on, in DOM order.
export function candidates(layer) {
  return [...layer.querySelectorAll(FOCUSABLE)].filter((el) => {
    const tag = el.tagName.toLowerCase();
    if (TEXTY.has(tag) && !/^(checkbox|radio|range)$/.test(el.type)) return false;
    if (el.disabled || el.hasAttribute('disabled') || !shown(el) || !drawn(el)) return false;
    const ti = el.getAttribute('tabindex');
    if (ti !== null && Number(ti) < 0) return false; // spec: tabindex >= 0
    return true;
  });
}

// The pause card's one neighbour: the den walk's HUD "Den shop" button sits
// outside #overlay (z-index over it) yet is what the card's hint points at.
// While the card is the top layer it joins the card's controls.
export function layerControls(doc, layer) {
  const list = candidates(layer);
  if (layer?.id !== 'overlay') return list;
  const shop = doc.getElementById('btn-den-shop');
  if (shop && !list.includes(shop) && candidates({ querySelectorAll: () => [shop] }).length) list.push(shop);
  return list;
}

const fire = (el, type, init) => {
  const view = el.ownerDocument?.defaultView ?? globalThis;
  el.dispatchEvent(new view[init ? 'KeyboardEvent' : 'Event'](type, { bubbles: true, ...init }));
};

// Range: one `step` left or right, clamped; input and change both fire.
export function nudgeRange(el, dir) {
  const step = Number(el.step) || 1;
  const min = el.min === '' || el.min == null ? 0 : Number(el.min);
  const max = el.max === '' || el.max == null ? 100 : Number(el.max);
  const dp = (String(step).split('.')[1] || '').length;
  const v = Math.min(max, Math.max(min, Number(el.value) + (dir === 'right' ? step : -step)));
  const next = Number(v.toFixed(dp));
  if (next === Number(el.value)) return false;
  el.value = String(next);
  fire(el, 'input');
  fire(el, 'change');
  return true;
}

// Select: next option (dir 1) or previous (dir -1), wrapping, skipping disabled
// and hidden ones; no native list opens.
export function cycleSelect(el, dir = 1) {
  const n = el.options.length;
  for (let i = 1; i < n; i++) {
    const at = (((el.selectedIndex + dir * i) % n) + n) % n;
    const o = el.options[at];
    if (o.disabled || o.hidden) continue;
    el.selectedIndex = at;
    fire(el, 'change');
    return true;
  }
  return false;
}

// HTML elements click once; SVG / role=button nodes have no click(), so they
// get the Enter keydown+keyup the map's own handler listens for.
export function activate(el) {
  if (el.tagName.toLowerCase() === 'select') return cycleSelect(el);
  if (typeof el.click === 'function') el.click();
  else { fire(el, 'keydown', { key: 'Enter', code: 'Enter' }); fire(el, 'keyup', { key: 'Enter', code: 'Enter' }); }
  return true;
}

// The world map (src/ui/mappan.js) registers its api while it is attached, so
// the pad can pan and zoom it and recentre it on a place it hops to.
let map = /** @type {{ zoom: (dir: number) => void, pan: (dx: number, dy: number) => void } | null} */ (null);
export function registerMap(api) { map = api || null; }

const placeCentre = (el) => {
  const x = Number(el.getAttribute?.('data-x'));
  const y = Number(el.getAttribute?.('data-y'));
  return (el.hasAttribute?.('data-dr-map-place') || el.hasAttribute?.('data-map-spot')) && Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
};
// A place off-screen after a pad hop: centre the view on it, through api.pan
// (not onFocusIn, whose :focus-visible test a scripted focus() often fails).
function recentre(api, el) {
  const c = placeCentre(el);
  const v = api.view;
  if (!c || !v) return;
  if (c.x >= v.x && c.x <= v.x + v.w && c.y >= v.y && c.y <= v.y + v.h) return;
  const s = api.scale?.() ?? 1;
  api.pan((c.x - (v.x + v.w / 2)) * s, (c.y - (v.y + v.h / 2)) * s);
}

// What a control IS, not which node it is: a rebuilt section replaces every
// node, so the pad finds its place again by this key (id, then data-* pairs,
// then aria-label, then tag and text). Read off the old, detached node.
function keyOf(el) {
  if (el.id) return `id:${el.id}`;
  const d = Object.entries(el.dataset || {}).filter(([k]) => k !== 'padDefault');
  const tag = el.tagName?.toLowerCase();
  if (d.length) return `d:${tag}:${d.map(([k, v]) => `${k}=${v}`).sort().join('&')}`;
  const label = el.getAttribute?.('aria-label');
  if (label) return `a:${label}`;
  const text = (el.textContent ?? '').trim();
  return text ? `x:${tag}:${text}` : null; // nothing to tell it from its neighbours
}

const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const middle = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** @param {any} opts */
export function createNav({ doc, back, onActive, now = () => globalThis.performance?.now?.() ?? Date.now() }) {
  let cache = /** @type {{ layer: Element, list: ReturnType<typeof layerControls> } | null} */ (null); // { layer, list }
  let last = /** @type {{ x: number, y: number } | null} */ (null); // centre of the last focused element
  let mem = /** @type {{ layer: Element, list: ReturnType<typeof layerControls>, el: Element } | null} */ (null); // { layer, list, el } the pad last focused in
  const MO = doc.defaultView?.MutationObserver ?? globalThis.MutationObserver;
  const root = doc.documentElement ?? doc.body;
  let dirty = true; // the DOM changed since the last settle pass
  let passAt = -Infinity;
  const mo = MO && root ? new MO(() => { cache = null; dirty = true; }) : null;
  mo?.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'inert', 'disabled', 'tabindex', 'style'] });

  const view = () => {
    const layer = topLayer(doc);
    if (!layer) return { layer, list: [] };
    if (!cache || cache.layer !== layer) cache = { layer, list: layerControls(doc, layer) };
    if (!mo) { const list = cache.list; cache = null; return { layer, list }; }
    return cache;
  };
  const focusEl = (el, layer, list) => {
    el.focus({ preventScroll: true });
    mem = { layer, list, el };
    if (!el.closest?.('.wwm-view')) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // (never the walk-around map's names: it would drag the whole map out of its frame)
    last = middle(rectOf(el));
    if (map) recentre(map, el);
  };
  const entry = (layer, list) => {
    const el = list.find((e) => e.hasAttribute('data-pad-default')) ?? list.find((e) => e.classList.contains('primary')) ?? list[0];
    if (!el) return false;
    focusEl(el, layer, list);
    return true;
  };
  // Focus was lost to a re-render of the SAME layer (a pick rebuilds the
  // builder's section): the equivalent of the control the pad was on, by key,
  // the same position among identical keys. null for a genuinely new screen.
  const recover = (layer, list) => {
    if (!mem || mem.layer !== layer || !mem.el || list.includes(mem.el)) return null;
    const k = keyOf(mem.el);
    if (!k) return null;
    const idx = mem.list.filter((e) => keyOf(e) === k).indexOf(mem.el);
    const same = list.filter((e) => keyOf(e) === k);
    return same.length ? same[Math.min(Math.max(idx, 0), same.length - 1)] : null;
  };
  const current = (list) => (list.includes(doc.activeElement) ? doc.activeElement : null);
  // Nothing focused: a different screen (new top layer, or the old controls all gone)
  // starts at its entry control; a re-render of the same screen keeps the place.
  const isNewScreen = (layer, list) => !mem || mem.layer !== layer || (!list.includes(mem.el) && !mem.list.some((e) => list.includes(e)));
  const isText = () => {
    const a = doc.activeElement;
    const tag = a?.tagName?.toLowerCase();
    return !!a && (tag === 'textarea' || (tag === 'input' && !/^(checkbox|radio|range|button|submit)$/.test(a.type)));
  };

  return {
    step(dir) {
      if (!dir) return false;
      onActive?.();
      const { layer, list } = view();
      if (!list.length) return false;
      const cur = current(list);
      if (!cur) {
        const back = recover(layer, list);
        if (back) { focusEl(back, layer, list); return true; }
        if (!last || isNewScreen(layer, list)) return entry(layer, list);
        focusEl(list[/** @type {number} */ (/** @type {unknown} */ (nearestTo(last, list.map((e, id) => ({ id, rect: rectOf(e) })))))], layer, list);
        return true;
      }
      const from = rectOf(cur);
      last = middle(from);
      const id = pickNext(from, list.map((e, i) => ({ id: i, rect: rectOf(e) })), dir);
      if (id === null) return false;
      focusEl(list[id], layer, list);
      return true;
    },
    press() {
      onActive?.();
      const { layer, list } = view();
      const cur = current(list);
      if (cur && cur.tagName?.toLowerCase() !== 'select') mem = { layer, list, el: cur }; // the press may rebuild the screen
      return cur ? activate(cur) : false;
    },
    alt(dir) {
      onActive?.();
      const cur = current(view().list);
      if (!cur) return false;
      if (cur.type === 'range') return nudgeRange(cur, dir);
      if (cur.tagName?.toLowerCase() === 'select') return cycleSelect(cur, dir === 'left' ? -1 : 1);
      return false;
    },
    enter() {
      onActive?.();
      if (isText()) return false; // someone is typing a name or a code: do not steal it
      const { layer, list } = view();
      if (layer?.id === 'homebase' && (!shown(layer) || !drawn(layer))) return false;
      if (current(list)) return false;
      const back = recover(layer, list);
      if (back) { focusEl(back, layer, list); return true; }
      if (last && !isNewScreen(layer, list)) {
        focusEl(list[/** @type {number} */ (/** @type {unknown} */ (nearestTo(last, list.map((e, id) => ({ id, rect: rectOf(e) })))))], layer, list);
        return true;
      }
      return entry(layer, list);
    },
    // Called each idle frame while the ring is on (the pad was the last input):
    // a screen or card that opened under the pad gets its entry control focused
    // once. Same screen re-rendered, focus already in the layer, or a text box
    // being typed in: left alone.
    settle() {
      // Cheap per frame: nothing is read unless the DOM changed, and then at most
      // once per 250 ms (no observer: the throttle alone), so no layout per frame.
      if (mo && !dirty) return false;
      const t = now();
      if (t - passAt < 250) return false;
      passAt = t;
      dirty = false;
      if (isText()) return false;
      const layer0 = topLayer(doc);
      if (layer0?.id === 'homebase' && (!shown(layer0) || !drawn(layer0))) return false; // a walk is live
      const { layer, list } = view();
      if (!list.length || current(list)) return false;
      const back = recover(layer, list);
      if (back) { focusEl(back, layer, list); return true; }
      if (!isNewScreen(layer, list)) return false;
      return entry(layer, list);
    },
    destroy() { mo?.disconnect?.(); cache = null; },
    zoom(dir) {
      if (!map) return false;
      onActive?.();
      map.zoom(dir);
      return true;
    },
    scroll(dx, dy) {
      if (!dx && !dy) return false;
      onActive?.();
      const { layer, list } = view();
      const cur = current(list);
      if (map && cur?.closest?.('.wm-frame')) { map.pan(dx, dy); return true; }
      const win = doc.defaultView;
      const cs = win?.getComputedStyle?.bind(win);
      const real = (o) => !cs || /auto|scroll/.test(o);
      const test = (n) => {
        const st = cs ? cs(n) : {};
        return { x: dx && n.scrollWidth > n.clientWidth && real(st.overflowX || ''), y: dy && n.scrollHeight > n.clientHeight && real(st.overflowY || '') };
      };
      const words = /** @type {HTMLElement | null | undefined} */ (cur?.closest?.('.summary-panel')?.querySelector('.summary-body'));
      if (dy && words && words.scrollHeight > words.clientHeight) { words.scrollBy({ left: 0, top: dy }); return true; } // the walk summary: Continue is under its words
      for (let n = cur ? cur.parentElement : layer; n; n = n.parentElement) {
        const { x, y } = test(n);
        if (x || y) { n.scrollBy({ left: x ? dx : 0, top: y ? dy : 0 }); return true; }
      }
      const root = doc.scrollingElement ?? doc.documentElement;
      if (root) {
        const x = dx && root.scrollWidth > root.clientWidth;
        const y = dy && root.scrollHeight > root.clientHeight;
        if (x || y) { (root.scrollBy ?? win.scrollBy).call(root.scrollBy ? root : win, { left: x ? dx : 0, top: y ? dy : 0 }); return true; }
      }
      return false;
    },
  };
}
