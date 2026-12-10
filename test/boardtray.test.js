import { describe, it, expect } from 'vitest';
import { createEdgeTray } from '../src/board/tray.js';
import { readSource } from './helpers/readsrc.js';

// A tiny stand-in for the DOM: just what the tray touches (no DOM library in this project's tests).
function el(tag = 'div', attrs = {}) {
  const classes = new Set();
  const o = {
    tag, kids: [], listeners: {}, attrs: { ...attrs }, textContent: '', clicks: 0, events: [],
    get dataset() { return new Proxy({}, { get: (_t, k) => o.attrs[`data-${String(k)}`], set: (_t, k, v) => { o.attrs[`data-${String(k)}`] = v; return true; } }); },
    classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (c) => classes.delete(c), contains: (c) => classes.has(c), toggle: (c, on) => { if (on ?? !classes.has(c)) classes.add(c); else classes.delete(c); } },
    set className(v) { classes.clear(); String(v).split(' ').filter(Boolean).forEach((c) => classes.add(c)); },
    get className() { return [...classes].join(' '); },
    getAttribute: (a) => (a in o.attrs ? o.attrs[a] : null),
    setAttribute: (a, v) => { o.attrs[a] = v; },
    removeAttribute: (a) => { delete o.attrs[a]; },
    appendChild: (c) => { o.kids.push(c); c.parent = o; return c; },
    remove: () => { if (o.parent) o.parent.kids = o.parent.kids.filter((k) => k !== o); },
    addEventListener: (t, fn) => { (o.listeners[t] ||= []).push(fn); },
    dispatchEvent: (e) => { o.events.push(e.type); (o.listeners[e.type] || []).forEach((f) => f(e)); },
    click: () => { o.clicks++; },
    cloneNode: () => { const c = el(tag, o.attrs); c.className = o.className; c.kids = o.kids.map((k) => k.cloneNode()); return c; },
    querySelector: (sel) => {
      const all = []; const walk = (n) => { n.kids.forEach((k) => { all.push(k); walk(k); }); }; walk(o);
      if (sel === '.tui-label') return all.find((k) => k.classList.contains('tui-label')) || null;
      const m = sel.match(/data-action="(\w+)"/);
      return m ? all.find((k) => k.attrs['data-action'] === m[1]) || null : null;
    },
    querySelectorAll: (sel) => { const all = []; const walk = (n) => { n.kids.forEach((k) => { all.push(k); walk(k); }); }; walk(o); return all.filter((k) => k.classList.contains(sel.slice(1))); },
    get dataset2() { return null; },
  };
  return o;
}
const doc = { createElement: (t) => el(t), defaultView: undefined };
function walkControls() {
  const wrap = el('div');
  for (const a of ['pounce', 'meow', 'camera']) {
    const b = el('button', { 'data-action': a }); b.className = 'tui-btn';
    const label = el('span'); label.className = 'tui-label'; label.textContent = a; b.appendChild(label);
    wrap.appendChild(b);
  }
  for (const a of ['zoomIn', 'zoomOut']) { const b = el('button', { 'data-action': a }); b.className = 'tui-zoom-btn'; wrap.appendChild(b); }
  return wrap;
}

describe('Board edge tray', () => {
  it('copies the three action buttons and the zoom pair into the walk controls', () => {
    const wrap = walkControls();
    const t = createEdgeTray({ wrap, doc });
    expect(t).not.toBeNull();
    expect(wrap.kids.at(-1)).toBe(t.el);
    const [actions, zoom] = t.el.kids;
    expect(actions.kids.map((k) => k.attrs['data-action'])).toEqual(['pounce', 'meow', 'camera']);
    expect(zoom.kids.map((k) => k.attrs['data-action'])).toEqual(['zoomIn', 'zoomOut']);
    expect(actions.kids[0].classList.contains('board-tray-btn')).toBe(true);
  });

  it('a press on a copy is a press on the real button, once', () => {
    const wrap = walkControls();
    const t = createEdgeTray({ wrap, doc });
    const meowCopy = t.el.kids[0].kids[1];
    meowCopy.listeners.click[0]();
    expect(wrap.querySelector('[data-action="meow"]').clicks).toBe(1);
    expect(wrap.querySelector('[data-action="pounce"]').clicks).toBe(0);
  });

  it('the Reef float: a held copy holds the real button, and does not also click it', () => {
    const wrap = walkControls();
    const real = wrap.querySelector('[data-action="pounce"]');
    real.attrs['data-kick'] = '1';
    const t = createEdgeTray({ wrap, doc });
    const copy = t.el.kids[0].kids[0];
    let prevented = 0;
    copy.listeners.touchstart[0]({ preventDefault: () => prevented++ });
    copy.listeners.click[0]();
    copy.listeners.touchend[0]({ preventDefault: () => prevented++ });
    expect(real.events).toEqual(['touchstart', 'touchend']);
    expect(real.clicks).toBe(0);
    expect(prevented).toBe(2);
  });

  it('in a fight the far-side copies show the same move as the real buttons, and drop it after', () => {
    const wrap = walkControls();
    const seen = [];
    class Obs { constructor(fn) { this.fn = fn; } observe(_t, o) { seen.push({ fn: this.fn, o }); } disconnect() {} }
    const t = createEdgeTray({ wrap, doc: { ...doc, defaultView: { MutationObserver: Obs } } });
    const real = wrap.querySelector('[data-action="meow"]');
    const copy = t.el.kids[0].kids[1];
    expect(seen[0].o.attributeFilter).toContain('data-flow');
    real.setAttribute('data-flow', 'Swipe');
    seen[0].fn();
    expect(copy.getAttribute('data-flow')).toBe('Swipe');
    real.removeAttribute('data-flow');
    seen[0].fn();
    expect(copy.getAttribute('data-flow')).toBeNull();
    expect(readSource('src/ui/flowfight.css')).toMatch(/#hud\.flow-fighting \.board-tray-zoom, #hud\.flow-pair \.board-tray \{ display: none; \}/);
  });

  it('on the walk without the buttons there is no tray', () => {
    expect(createEdgeTray({ wrap: el('div'), doc })).toBeNull();
  });

  it('is turned for the far edge, big, and left alone by the finger-leads layer', () => {
    const css = readSource('src/board/board.css');
    expect(css).toMatch(/\.board-tray \{[^}]*rotate\(180deg\)/);
    expect(css).toMatch(/\.board-tray \.board-tray-btn \{[^}]*width: 84px/);
    expect(readSource('src/board/touchplay.js')).toMatch(/const BUTTONS = '[^']*\.board-tray-btn/);
    expect(readSource('src/board/boot.js')).toMatch(/createEdgeTray/);
  });
});
