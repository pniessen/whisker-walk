import './helpers/jobtools.js';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createJobBox } from '../src/jobs/jobbox.js';

// A tiny fake DOM (the project's tests have no jsdom).
class FakeEl {
  constructor(tag = 'div') {
    this.tag = tag; this.children = []; this.parent = null; this.id = ''; this.className = ''; this.text = '';
    const self = this;
    this.classList = {
      _s() { return new Set(self.className.split(/\s+/).filter(Boolean)); },
      add(c) { const s = this._s(); s.add(c); self.className = [...s].join(' '); },
      remove(c) { const s = this._s(); s.delete(c); self.className = [...s].join(' '); },
      contains(c) { return this._s().has(c); },
    };
  }
  set textContent(t) { this.text = String(t); this.children = []; }
  get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  replaceChildren(...cs) { this.children = []; this.text = ''; cs.forEach((c) => this.appendChild(c)); }
  after(n) { const p = this.parent; n.parent = p; p.children.splice(p.children.indexOf(this) + 1, 0, n); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  querySelector(sel) {
    for (const c of this.children) {
      if (sel === `#${c.id}` || c.tag === sel) return c;
      const r = c.querySelector(sel); if (r) return r;
    }
    return null;
  }
  setAttribute(k, v) { (this.attrs ??= {})[k] = v; }
  addEventListener(t, f) { ((this.ls ??= {})[t] ??= []).push(f); }
  fire(t, e = {}) { (this.ls?.[t] ?? []).forEach((f) => f(e)); }
  find(cls) { return this.children.flatMap((c) => (c.classList.contains(cls) ? [c] : []).concat(c.find(cls))); }
}

let prevDoc, hud, goals, doc, styles;
beforeEach(() => {
  prevDoc = globalThis.document;
  styles = [];
  hud = new FakeEl(); hud.id = 'hud';
  goals = new FakeEl(); goals.id = 'hud-goals'; hud.appendChild(goals);
  doc = {
    createElement: (t) => new FakeEl(t),
    getElementById: (id) => styles.find((s) => s.id === id) ?? null,
    head: { appendChild: (s) => styles.push(s) },
  };
  hud.ownerDocument = doc;
  globalThis.document = doc;
});
afterEach(() => { if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc; });

const box = () => hud.children.find((c) => c.classList.contains('hud-job'));

describe('the job box', () => {
  it('on a phone the whole heading shows in small type, the box steps aside while a hint shows, and it hides while the glimpse caption says the same words', () => {
    createJobBox(hud);
    const css = styles[0].text;
    expect(css).toMatch(/html\.phone \.hud-job \.job-head[^{]*\{[^}]*font-size: 13px/);
    expect(css).not.toMatch(/\.job-head[^{]*\{[^}]*(nowrap|ellipsis)/); // (play-check 2026-12-04: the job's line was cut off)
    expect(css).toContain('body.touch-mode #hud.hinting:not(.hint-chip) .hud-job { display: none; }');
    expect(css).toContain('#hud.job-glimpse .hud-job { visibility: hidden; }');
  });
  it('sits next to the goals box, injects its style once, and starts hidden', () => {
    const jb = createJobBox(hud);
    createJobBox(hud);
    expect(hud.children.indexOf(box())).toBe(hud.children.indexOf(goals) + 1);
    expect(styles.length).toBe(1);
    expect(styles[0].id).toBe('hud-job-style');
    expect(styles[0].text).toContain('#hud.job-on #hud-goals');
    expect(box().classList.contains('hidden')).toBe(true);
    jb.dispose();
  });

  it('shows the heading, a picture for done steps, and a pulsing blank for the current one', () => {
    const jb = createJobBox(hud);
    jb.set({ heading: 'Fetch the mail', stamps: ['✉️', null, null], current: 1 });
    expect(hud.classList.contains('job-on')).toBe(true);
    expect(box().children[0].text).toBe('Fetch the mail');
    const items = box().children[1].children;
    expect(items.map((l) => l.text)).toEqual(['✉️', '○', '○']);
    expect(items[1].classList.contains('now')).toBe(true);
    expect(items[2].classList.contains('now')).toBe(false);
    for (const l of items) expect(/[A-Za-z]/.test(l.text)).toBe(false);
  });

  it('pops a step only on the call where it newly fills', () => {
    const jb = createJobBox(hud);
    jb.set({ heading: 'h', stamps: ['🐟', null], current: 1 });
    expect(box().children[1].children[0].classList.contains('pop')).toBe(true);
    jb.set({ heading: 'h', stamps: ['🐟', null], current: 1 });
    expect(box().children[1].children[0].classList.contains('pop')).toBe(false);
    jb.set({ heading: 'h', stamps: ['🐟', '🔑'], current: 2 });
    const items = box().children[1].children;
    expect(items[0].classList.contains('pop')).toBe(false);
    expect(items[1].classList.contains('pop')).toBe(true);
  });

  it('adds no animation classes with reduced motion', () => {
    const jb = createJobBox(hud, { reduced: true });
    jb.set({ heading: 'h', stamps: ['🐟', null], current: 1 });
    const items = box().children[1].children;
    expect(items[0].classList.contains('pop')).toBe(false);
    expect(box().classList.contains('reduced')).toBe(true);
    expect(styles[0].text).toContain('.hud-job.reduced li.pop { animation: none; }');
  });

  it('replaces the list with the finish line when finish is set', () => {
    const jb = createJobBox(hud);
    jb.set({ heading: 'Done!', stamps: ['🐟'], current: 1, finish: 'All done 🎉' });
    expect(box().find('job-finish')[0].text).toBe('All done 🎉');
    expect(box().children.some((c) => c.tag === 'ol')).toBe(false);
  });

  it('puts only text in, never markup', () => {
    const jb = createJobBox(hud);
    jb.set({ heading: '<img src=x onerror=1>', stamps: ['<b>'], current: 0 });
    expect(box().children[0].text).toBe('<img src=x onerror=1>');
    expect(box().children[0].children.length).toBe(0);
  });

  it('set(null) hides the box and gives the goals box back; dispose removes it', () => {
    const jb = createJobBox(hud);
    jb.set({ heading: 'h', stamps: [null], current: 0 });
    jb.set(null);
    expect(hud.classList.contains('job-on')).toBe(false);
    expect(box().classList.contains('hidden')).toBe(true);
    jb.set({ heading: 'h', stamps: [null], current: 0 });
    jb.dispose();
    expect(box()).toBeUndefined();
    expect(hud.classList.contains('job-on')).toBe(false);
    expect(styles.length).toBe(1);
  });

  it('with onTap: the box is a button for screen readers, takes the tap, and keeps the pointer-down from the camera drag', () => {
    let taps = 0, stopped = 0;
    const jb = createJobBox(hud, { onTap: () => { taps++; } });
    const b = box();
    expect(b.attrs.role).toBe('button');
    expect(b.attrs['aria-label']).toBe('Sniff for a clue');
    expect(b.classList.contains('tap')).toBe(true);
    b.fire('pointerdown', { stopPropagation: () => { stopped++; } });
    expect(stopped).toBe(1);
    b.fire('click', { stopPropagation() {} });
    expect(taps).toBe(1);
    expect(styles[0].text).toMatch(/\.hud-job\.tap \{ pointer-events: auto/);
    jb.dispose();
  });
  it('without onTap: no button, no pointer events', () => {
    const jb = createJobBox(hud);
    expect(box().attrs).toBeUndefined();
    expect(box().classList.contains('tap')).toBe(false);
    expect(jb.disposed).toBe(false);
    jb.dispose();
    expect(jb.disposed).toBe(true);
  });
});
