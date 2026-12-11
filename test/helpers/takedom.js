// A small recording fake `document` for a test that builds the real HUD (src/ui/hud.js) and reads its toasts. The project has no DOM environment;
// test/hud.test.js has the longer version. stubElementDocument() -> { root, toasts() the lines on screen, restore() }.
import { vi } from 'vitest';

class El {
  constructor() {
    this.children = [];
    this.own = '';
    this.cls = new Set();
    this.classList = { toggle: (c, on) => { if (on) this.cls.add(c); else this.cls.delete(c); }, add: (c) => this.cls.add(c), remove: (c) => this.cls.delete(c), contains: (c) => this.cls.has(c) };
  }
  get textContent() { return this.own + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.own = String(v); this.children = []; }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  appendChild(c) { this.children.push(c); c.parent = this; return c; }
  addEventListener() {}
  setAttribute() {}
  remove() {
    if (!this.parent) return;
    const i = this.parent.children.indexOf(this);
    if (i >= 0) this.parent.children.splice(i, 1);
    this.parent = null;
  }
}

export function stubElementDocument() {
  vi.useFakeTimers();
  const prev = globalThis.document;
  const byId = new Map();
  const root = new El();
  Object.defineProperty(root, 'innerHTML', {
    set(html) {
      byId.clear();
      for (const m of html.matchAll(/<(?:div|button type="button") class="([^"]*)" id="([^"]+)"/g)) {
        const el = new El();
        el.className = m[1];
        byId.set(m[2], el);
      }
      for (const m of html.matchAll(/<span id="([^"]+)"/g)) byId.set(m[1], new El());
    },
  });
  root.querySelector = (sel) => byId.get(sel.slice(1)) ?? null;
  globalThis.document = { getElementById: () => root, createElement: () => new El() };
  return {
    root,
    toasts: () => (byId.get('hud-toasts')?.children ?? []).map((c) => c.textContent),
    restore() {
      vi.runAllTimers();
      vi.useRealTimers();
      if (prev === undefined) delete globalThis.document;
      else globalThis.document = prev;
    },
  };
}
