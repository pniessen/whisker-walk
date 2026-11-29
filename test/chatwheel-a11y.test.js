import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { muteRowLabel, createChatWheel } from '../src/ui/chatwheel.js';

// The chat tray's per-player mute rows are toggles whose visible text is an
// emoji and a name ("🔈 Robin"): a screen reader heard "speaker Robin" and
// nothing about what pressing it does, or whether Robin is muted. Each row is
// now a labelled toggle button ("Mute Robin", aria-pressed); the 💬 toggle says whether the tray
// is open.
// A just-enough DOM for createChatWheel: elements with attributes, classes, children and
// click listeners; querySelector hands back one stable element per selector.
function el(tag = 'div') {
  const classes = new Set();
  const attrs = new Map();
  const found = new Map();
  const listeners = new Map();
  const e = {
    tag, children: [], parent: null, textContent: '', className: '', type: '',
    html: '',
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
      toggle: (c, on) => { if (on === undefined ? !classes.has(c) : on) classes.add(c); else classes.delete(c); },
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
    appendChild(c) { c.parent = e; e.children.push(c); return c; },
    remove() { if (e.parent) e.parent.children = e.parent.children.filter((x) => x !== e); },
    contains: (o) => o === e || e.children.includes(o),
    addEventListener: (t, fn) => listeners.set(t, fn),
    click: () => listeners.get('click')?.(),
    querySelector(sel) { if (!found.has(sel)) found.set(sel, el('x')); return found.get(sel); },
    set innerHTML(v) { e.html = v; e.children = []; },
    get innerHTML() { return e.html; },
  };
  Object.defineProperty(e, 'className', {
    get: () => [...classes].join(' '),
    set: (v) => { classes.clear(); for (const c of String(v).split(/\s+/).filter(Boolean)) classes.add(c); },
  });
  return e;
}

let saved;
beforeEach(() => {
  saved = globalThis.document;
  globalThis.document = { createElement: el, addEventListener() {}, removeEventListener() {} };
});
afterEach(() => { globalThis.document = saved; });

function wheel(over = {}) {
  const root = el();
  const muted = new Set(over.muted ?? []);
  const players = over.players ?? [{ id: 'a', name: 'Robin' }, { id: 'b', name: 'Sam' }];
  const wc = createChatWheel(root, {
    onPick: () => {}, getPlayers: () => players, isMuted: (id) => muted.has(id),
    toggleMute: (id) => { if (muted.has(id)) muted.delete(id); else muted.add(id); },
  });
  const wrap = root.children[0];
  return { wc, wrap, toggle: wrap.querySelector('.chat-toggle'), tray: wrap.querySelector('.chat-tray'), mutes: wrap.querySelector('.chat-mutes'), muted };
}

describe('chat wheel toggles have accessible labels', () => {
  it('a mute row is labelled "Mute <name>"; aria-pressed says whether it is on', () => {
    expect(muteRowLabel('Robin')).toBe('Mute Robin');
  });

  it('each mute row sets its label and pressed state', () => {
    const { wc, mutes, muted } = wheel({ muted: ['b'] });
    wc.openFromKeyboard();
    expect(mutes.children.map((r) => r.getAttribute('aria-label'))).toEqual(['Mute Robin', 'Mute Sam']);
    expect(mutes.children.map((r) => r.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    expect(mutes.children.every((r) => r.tag === 'button' && r.type === 'button')).toBe(true);
    // pressing a row toggles the mute and the row says so
    mutes.children[0].click();
    expect(muted.has('a')).toBe(true);
    expect(mutes.children.map((r) => r.getAttribute('aria-pressed'))).toEqual(['true', 'true']);
    mutes.children[1].click();
    expect(mutes.children.map((r) => r.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
  });

  it('the chat toggle reports whether the tray is open', () => {
    const { wc, wrap, toggle, tray } = wheel();
    expect(wrap.innerHTML).toContain('aria-expanded="false"'); // as it is drawn
    wc.openFromKeyboard();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(tray.classList.contains('hidden')).toBe(false);
    toggle.click(); // the toggle button closes it
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(tray.classList.contains('hidden')).toBe(true);
    toggle.click(); // and opens it
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    wc.closeFromKeyboard();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    wc.openFromKeyboard();
    wc.setVisible(false); // hiding the wheel closes the tray
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});
