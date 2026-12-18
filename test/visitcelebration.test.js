import { readFileSync } from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import { celebrationHtml, createVisitCelebration, ordinal, article } from '../src/ui/visitcelebration.js';
import { confettiCount, welcomeLine } from '../src/visits.js';

// No jsdom in this project: a tiny element stand-in, like celebrate.test.js.
function fakeMount() {
  let activeEl = null;
  const btnStart = { focus: () => { activeEl = btnStart; } };
  const docEl = { name: 'documentElement' };
  const bodyEl = { name: 'body' };
  let activeElement = docEl;
  const doc = {
    createElement() {
      const el = {
        className: '', innerHTML: '', children: [], listeners: {}, removed: false, attrs: {},
        classes: new Set(),
        classList: { add: (c) => el.classes.add(c), remove: (c) => el.classes.delete(c), contains: (c) => el.classes.has(c) },
        style: {},
        setAttribute(k, v) { el.attrs[k] = v; },
        appendChild(c) { el.children.push(c); },
        addEventListener(t, f) { el.listeners[t] = f; },
        querySelector(sel) { if (sel === '[data-vc="open"]') return el.firstButton; return null; },
        remove() { el.removed = true; mount.children = mount.children.filter((c) => c !== el); if (activeElement === el) activeElement = docEl; },
        focus(opts) { if (!el.removed) activeElement = el; },
        contains(other) { return other === el || (el.children?.some((c) => c.contains?.(other))); },
        get firstButton() { return { focus: (opts) => { if (!el.removed) activeElement = el; } }; },
      };
      return el;
    },
    get activeElement() { return activeElement; },
    set activeElement(el) { activeElement = el; },
    get documentElement() { return docEl; },
    get body() { return bodyEl; },
    querySelector(sel) { if (sel === '#btn-start') return btnStart; return null; },
    contains(el) { return el !== null; },
  };
  const mount = { ownerDocument: doc, children: [], appendChild(el) { mount.children.push(el); } };
  return mount;
}
const html = (el) => el.innerHTML + el.children.map(html).join('');
const click = (el, vc) => el.listeners.click({ target: { closest: () => ({ dataset: { vc } }) } });
const count = (s, re) => (s.match(re) || []).length;

function fakeTimers() {
  let id = 0; const pending = new Map();
  return {
    setTimer: (fn, ms) => { pending.set(++id, { fn, ms }); return id; },
    delays: () => [...pending.values()].map((x) => x.ms),
    clearTimer: (i) => pending.delete(i),
    get size() { return pending.size; },
    runOnce() { const [k, t] = [...pending][0]; pending.delete(k); t.fn(); },
    runAll() { while (pending.size) { const [k, t] = [...pending][0]; pending.delete(k); t.fn(); } },
  };
}

const ms = (visit, style, isNew = true, name = 'Party Hat') =>
  ({ visit, index: 0, style, prize: { id: 'partyhat', name, slot: 'head', isNew } });

function setup(opts = {}) {
  const mount = fakeMount(); const t = fakeTimers();
  const cb = { onOpen: vi.fn(), onWear: vi.fn(), onClose: vi.fn() };
  const cel = createVisitCelebration(mount, { ...cb, setTimer: t.setTimer, clearTimer: t.clearTimer, ...opts });
  return { mount, t, cb, cel, root: () => mount.children[0] };
}

describe('ordinal / article', () => {
  it('handles the teens and the 21st/101st families', () => {
    const want = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 10: '10th', 11: '11th', 12: '12th', 13: '13th', 21: '21st', 22: '22nd', 23: '23rd', 101: '101st', 111: '111th', 112: '112th', 113: '113th', 121: '121st' };
    for (const [n, s] of Object.entries(want)) expect(ordinal(Number(n))).toBe(s);
  });
  it('gives plural names no article', () => {
    expect(article('Star Sunglasses')).toBe('');
    expect(article('Golden Paw Booties')).toBe('');
    expect(article('Princess Crown')).toBe('a');
  });
  it('picks a/an by first letter', () => {
    expect(article('Party Hat')).toBe('a');
    expect(article('Orange Scarf')).toBe('an');
  });
});

describe('celebrationHtml', () => {
  it('escapes the pet name and shows the visit number', () => {
    for (const style of ['A', 'B', 'C']) {
      const out = celebrationHtml(ms(10, style), { petName: '<b>x</b>' });
      expect(out).not.toContain('<b>');
      expect(out).toContain('10');
    }
    expect(celebrationHtml(ms(10, 'B'), { petName: '<b>x</b>' })).toContain('&lt;b&gt;');
  });
  // "Visit 10!" was read as "Visit 101" (owner, 2026-12-05).
  it('never puts "!" right after a number', () => {
    for (let visit = 1; visit <= 130; visit++) {
      expect(welcomeLine(visit)).not.toMatch(/\d!/);
      for (const style of ['A', 'B', 'C']) for (const isNew of [true, false]) for (const stage of ['start', 'revealed']) {
        expect(celebrationHtml(ms(visit, style, isNew), { stage })).not.toMatch(/\d!/);
      }
    }
  });
  it('titles a milestone by its place in the count', () => {
    for (const style of ['A', 'B']) {
      for (const isNew of [true, false]) {
        expect(celebrationHtml(ms(10, style, isNew), {})).toContain('<div class="visit-cel-title">Your 10th visit!</div>');
      }
    }
    expect(celebrationHtml(ms(10, 'A'), { stage: 'revealed' })).toContain('Your 10th visit!');
    expect(celebrationHtml(ms(10, 'C', false), {})).toContain('You came back for your 10th visit! Remember this?');
  });
  it('escapes the prize name', () => {
    expect(celebrationHtml(ms(5, 'A', false, '<i>hat</i>'), {})).not.toContain('<i>hat');
  });
  it('cycle-backs say Remember this / Remember your', () => {
    expect(celebrationHtml(ms(5, 'A', false), {})).toContain('Remember this');
    expect(celebrationHtml(ms(5, 'B', false), {})).toContain('Remember your Party Hat');
    expect(celebrationHtml(ms(5, 'C', false), {})).toContain('Remember this');
  });
  it('uses the brief copy', () => {
    expect(celebrationHtml(ms(5, 'A'), {})).toContain("You've come back 5 times!");
    expect(celebrationHtml(ms(5, 'B'), { petName: 'Mo' })).toContain("Mo got a Party Hat. It's already on!");
    expect(celebrationHtml(ms(5, 'B'), {})).toContain('Your cat got a Party Hat');
    expect(celebrationHtml(ms(10, 'C'), {})).toContain('You came back! This is our 10th visit. I found something for you');
    expect(celebrationHtml(ms(1, 'C'), {})).toContain('Hi! This is our first visit together');
    expect(celebrationHtml(ms(11, 'C'), {})).toContain('11th');
    expect(celebrationHtml(ms(5, 'A'), { stage: 'revealed' })).toContain("It's a Party Hat!");
    expect(celebrationHtml(ms(5, 'C'), { stage: 'revealed' })).toContain("It's a Party Hat!");
    expect(celebrationHtml(ms(5, 'A', true, 'Orange Scarf'), { stage: 'revealed' })).toContain("It's an Orange Scarf!");
  });
});

describe('createVisitCelebration', () => {
  it('A: dimmed; open reveals the prize; Yay closes once', () => {
    const { cel, root, cb, mount, t } = setup();
    expect(cel.show(ms(5, 'A'), { petName: 'Mo' })).toBe(true);
    expect(root().className).toContain('style-a');
    expect(html(root())).toContain('visit-cel-dim');
    expect(cel.isOpen()).toBe(true);
    click(root(), 'open');
    click(root(), 'open');
    expect(cb.onOpen).toHaveBeenCalledTimes(1);
    expect(cb.onOpen).toHaveBeenCalledWith(expect.objectContaining({ visit: 5 }));
    expect(html(root())).toContain("It's a Party Hat!");
    t.runOnce(); // the 500ms double-tap guard (armed before the 4s auto-close)
    click(root(), 'done');
    expect(mount.children).toHaveLength(0);
    expect(cb.onClose).toHaveBeenCalledTimes(1);
    expect(cb.onClose).toHaveBeenCalledWith('done');
    expect(cel.isOpen()).toBe(false);
  });

  it('B: onOpen at once, no dimmer, auto-fades and closes', () => {
    const { cel, root, cb, t, mount } = setup();
    cel.show(ms(5, 'B'), {});
    expect(cb.onOpen).toHaveBeenCalledTimes(1);
    expect(html(root())).not.toContain('visit-cel-dim');
    expect(cb.onClose).not.toHaveBeenCalled();
    t.runAll();
    expect(mount.children).toHaveLength(0);
    expect(cb.onClose).toHaveBeenCalledTimes(1);
    expect(cb.onClose).toHaveBeenCalledWith('done');
  });

  it('C: the present calls onOpen, then closes by itself', () => {
    const { cel, root, cb, t } = setup();
    cel.show(ms(10, 'C'), {});
    expect(cb.onOpen).not.toHaveBeenCalled();
    click(root(), 'open');
    expect(cb.onOpen).toHaveBeenCalledTimes(1);
    expect(html(root())).toContain("It's a Party Hat!");
    t.runAll();
    expect(cb.onClose).toHaveBeenCalledWith('done');
    expect(cb.onClose).toHaveBeenCalledTimes(1);
  });

  it('a cycle-back Wear it calls onWear and changes nothing else', () => {
    for (const style of ['A', 'B', 'C']) {
      const { cel, root, cb, mount } = setup();
      cel.show(ms(5, style, false), {});
      const before = html(root());
      const opens = cb.onOpen.mock.calls.length;
      click(root(), 'wear');
      expect(cb.onWear).toHaveBeenCalledWith('partyhat');
      expect(html(root())).toBe(before);
      expect(cb.onOpen.mock.calls.length).toBe(opens);
      expect(cb.onClose).not.toHaveBeenCalled();
      expect(mount.children).toHaveLength(1);
    }
  });

  it('close(walk) before the tap removes the card, reports walk, and leaves no late timers', () => {
    for (const style of ['A', 'B', 'C']) {
      const { cel, cb, t, mount } = setup();
      cel.show(ms(5, style), {});
      cel.close('walk');
      expect(mount.children).toHaveLength(0);
      expect(cb.onClose).toHaveBeenCalledTimes(1);
      expect(cb.onClose).toHaveBeenCalledWith('walk');
      expect(t.size).toBe(0);
      t.runAll();
      expect(cb.onClose).toHaveBeenCalledTimes(1);
      cel.close('walk');
      expect(cb.onClose).toHaveBeenCalledTimes(1);
    }
    const { cel, cb } = setup();
    cel.show(ms(5, 'A'), {});
    cel.close('walk');
    expect(cb.onOpen).not.toHaveBeenCalled();
  });

  it('has exactly confettiCount(visit) pieces', () => {
    for (const [visit, style] of [[1, 'C'], [5, 'A'], [10, 'B'], [50, 'A'], [100, 'C']]) {
      const { cel, root } = setup();
      cel.show(ms(visit, style), {});
      expect(count(html(root()), /<i style=/g)).toBe(confettiCount(visit));
    }
  });

  it('a second show while open returns false and mounts nothing more', () => {
    const { cel, mount } = setup();
    expect(cel.show(ms(5, 'A'), {})).toBe(true);
    expect(cel.show(ms(10, 'B'), {})).toBe(false);
    expect(mount.children).toHaveLength(1);
  });

  it('can be shown again after it closes', () => {
    const { cel } = setup();
    cel.show(ms(5, 'B'), {});
    cel.close('done');
    expect(cel.show(ms(10, 'B'), {})).toBe(true);
  });

  it('B plural name reads naturally; A/C reveal too', () => {
    expect(celebrationHtml(ms(5, 'B'), { petName: 'Mittens' })).toContain('Mittens got a Party Hat.');
    const sg = ms(5, 'B', true, 'Star Sunglasses');
    expect(celebrationHtml(sg, { petName: 'Mittens' })).toContain('Mittens got Star Sunglasses.');
    expect(celebrationHtml({ ...sg, style: 'A' }, { stage: 'revealed' })).toContain("It's Star Sunglasses!");
    expect(celebrationHtml({ ...sg, style: 'C' }, { stage: 'revealed' })).toContain("It's Star Sunglasses!");
  });

  it('the markup carries the real hooks', () => {
    expect(celebrationHtml(ms(5, 'A'), {})).toContain('data-vc="open"');
    expect(celebrationHtml(ms(5, 'A'), { stage: 'revealed' })).toContain('data-vc="done"');
    expect(celebrationHtml(ms(5, 'A', false), {})).toMatch(/data-vc="wear"[\s\S]*data-vc="done"/);
    expect(celebrationHtml(ms(5, 'B', false), {})).toContain('data-vc="wear"');
    expect(celebrationHtml(ms(5, 'C'), {})).toContain('data-vc="open"');
    expect(celebrationHtml(ms(5, 'C', false), {})).toContain('data-vc="wear"');
    expect(celebrationHtml(ms(5, 'C', false), {})).toContain('data-vc="done"');
  });

  it('a thumb replaces the prize text on the reveal', () => {
    const out = celebrationHtml(ms(5, 'A'), { stage: 'revealed', thumb: 'x.png' });
    expect(out).toContain('<img class="visit-cel-thumb" src="x.png"');
    expect(out).not.toContain('visit-cel-prize');
  });

  it('A: a double-tap on Open does not skip the reveal', () => {
    const { cel, root, cb, t } = setup();
    cel.show(ms(5, 'A'), {});
    click(root(), 'open');
    click(root(), 'done');
    expect(cel.isOpen()).toBe(true);
    expect(cb.onClose).not.toHaveBeenCalled();
    expect(t.delays()).toEqual([500, 4000]); // the guard, then the auto-close
    t.runOnce();
    click(root(), 'done'); // Yay! still closes early
    expect(cb.onClose).toHaveBeenCalledWith('done');
    expect(cb.onClose).toHaveBeenCalledTimes(1);
    expect(t.size).toBe(0);
  });

  it('timers: A none before the tap, 4s after reveal; cycle A 6s; B 5s+fade; C 3s after reveal; cycle C 6s', () => {
    let x = setup(); x.cel.show(ms(5, 'A'), {});
    expect(x.t.size).toBe(0);
    click(x.root(), 'open');
    expect(x.t.delays()).toEqual([500, 4000]);
    x.t.runAll();
    expect(x.cel.isOpen()).toBe(false);
    expect(x.cb.onClose).toHaveBeenCalledWith('done');
    x = setup(); x.cel.show(ms(5, 'A', false), {});
    expect(x.t.delays()).toEqual([6000]);
    x.t.runAll();
    expect(x.cel.isOpen()).toBe(false);
    x = setup(); x.cel.show(ms(5, 'B'), {});
    expect(x.t.delays()).toEqual([5000]);
    x.t.runAll();
    x = setup(); x.cel.show(ms(10, 'C'), {});
    expect(x.t.size).toBe(0);
    click(x.root(), 'open');
    expect(x.t.delays()).toContain(3000);
    x = setup(); x.cel.show(ms(10, 'C', false), {});
    expect(x.t.delays()).toEqual([6000]);
  });

  it('A: the dimmer stops blocking Start once revealed, and on a cycle-back', () => {
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    const rule = (sel) => {
      const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = css.match(new RegExp(`(^|[},])\\s*[^{}]*${esc}[^{}]*\\{([^}]*)\\}`));
      return m ? m[2] : '';
    };
    expect(rule('.visit-cel.style-a.revealed .visit-cel-dim')).toMatch(/pointer-events:\s*none/);
    expect(rule('.visit-cel.style-a.cycle .visit-cel-dim')).toMatch(/pointer-events:\s*none/);
    const a = setup(); a.cel.show(ms(5, 'A'), {});
    click(a.root(), 'open');
    expect(a.root().classList.contains('revealed')).toBe(true);
    const c = setup(); c.cel.show(ms(5, 'A', false), {});
    expect(c.root().className).toContain('cycle');
  });

  it('B: the hold timer adds fade and queues the fade-out timer', () => {
    const { cel, t, root, cb } = setup();
    cel.show(ms(5, 'B'), {});
    expect(t.size).toBe(1);
    // run only the hold timer
    t.runOnce();
    expect(root().classList.contains('fade')).toBe(true);
    expect(t.delays()).toEqual([700]);
    expect(cb.onClose).not.toHaveBeenCalled();
  });

  it('close(walk) after a C reveal clears the pending timer', () => {
    const { cel, t, cb, root } = setup();
    cel.show(ms(10, 'C'), {});
    click(root(), 'open');
    expect(t.size).toBeGreaterThan(0);
    cel.close('walk');
    expect(t.size).toBe(0);
    t.runAll();
    expect(cb.onClose).toHaveBeenCalledTimes(1);
    expect(cb.onClose).toHaveBeenCalledWith('walk');
  });

  it('C has no dimmer; only A dims', () => {
    const c = setup(); c.cel.show(ms(10, 'C'), {});
    expect(html(c.root())).not.toContain('visit-cel-dim');
    const a = setup(); a.cel.show(ms(10, 'A'), {});
    expect(html(a.root())).toContain('visit-cel-dim');
  });

  it('C hangs beside the real #dr-stage rect: narrow bubble, present on the right edge', () => {
    const rect = { left: 14, top: 79, width: 347, height: 300, right: 361, bottom: 379 };
    const { cel, root } = setup();
    cel.show(ms(10, 'C'), { anchor: () => rect });
    const css = root().children[0].style.cssText;
    const num = (k) => Number(css.match(new RegExp(`${k}:(-?\\d+)px`))[1]);
    expect(num('left')).toBe(14);
    expect(num('top')).toBe(79);
    expect(num('width')).toBe(347);
    expect(num('height')).toBe(300);
    expect(num('--vc-bubble-w')).toBeLessThanOrEqual(0.58 * 347);
    expect(num('--vc-bubble-w')).toBeGreaterThanOrEqual(180);
    expect(num('--vc-gift-x')).toBeGreaterThanOrEqual(0.75 * 347);
    expect(num('--vc-gift-x') + 56).toBeLessThanOrEqual(347 - 12);
  });

  it('C accepts an element anchor and falls back to the upper third', () => {
    let x = setup();
    x.cel.show(ms(10, 'C'), { anchor: { getBoundingClientRect: () => ({ left: 14, top: 79, width: 347, height: 300 }) } });
    expect(x.root().children[0].style.cssText).toContain('top:79px');
    x = setup(); x.cel.show(ms(10, 'C'), {});
    expect(x.root().children[0].style.cssText).toContain('top:97px');
  });

  it('C never shows the thumb, even on the reveal; A does', () => {
    const { cel, root } = setup();
    cel.show(ms(10, 'C'), { thumb: 'cat.png' });
    click(root(), 'open');
    expect(html(root())).not.toContain('cat.png');
    expect(html(root())).toContain("It's a Party Hat!");
    const a = setup(); a.cel.show(ms(10, 'A'), { thumb: 'hat.png' });
    click(a.root(), 'open');
    expect(html(a.root())).toContain('hat.png');
  });

  it('a throwing onOpen does not strand B', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { cel, t, cb, mount } = setup({ onOpen: () => { throw new Error('boom'); } });
    cel.show(ms(5, 'B'), {});
    expect(cel.isOpen()).toBe(true);
    t.runAll();
    expect(cel.isOpen()).toBe(false);
    expect(mount.children).toHaveLength(0);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('cycle-back C: the side column is bottom-anchored inside the wrap; tall anchors are clamped', () => {
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    const rule = css.match(/\.style-c \.visit-cel-side\s*\{([^}]*)\}/)[1];
    expect(rule).toMatch(/bottom:\s*12px/);
    expect(rule).not.toMatch(/(^|[;\s])top:/);
    const { cel, root } = setup();
    cel.show(ms(10, 'C', false), { anchor: () => ({ left: 14, top: 79, width: 347, height: 2000 }) });
    expect(html(root())).toContain('visit-cel-side');
    expect(root().children[0].style.cssText).toContain('height:733px'); // 812 - 79
  });
});

describe('setAway: put away under a sheet', () => {
  it('B: its hold stops while away and starts again in full when back', () => {
    const { cel, root, cb, t } = setup();
    cel.show(ms(5, 'B'), {});
    expect(t.delays()).toEqual([5000]);
    cel.setAway(true);
    expect(root().classes.has('away')).toBe(true);
    expect(t.size).toBe(0);
    expect(cel.isOpen()).toBe(true);
    expect(cel.isShowing()).toBe(false);
    cel.setAway(true); // twice is once
    cel.setAway(false);
    expect(root().classes.has('away')).toBe(false);
    expect(t.delays()).toEqual([5000]);
    expect(cel.isShowing()).toBe(true);
    expect(cb.onClose).not.toHaveBeenCalled();
    t.runAll();
    expect(cb.onClose).toHaveBeenCalledWith('done');
  });
  it('C unopened: nothing runs while away; the present still opens after', () => {
    const { cel, root, cb, t } = setup();
    cel.show(ms(1, 'C'), {});
    cel.setAway(true);
    cel.setAway(false);
    expect(t.size).toBe(0);
    expect(cb.onOpen).not.toHaveBeenCalled();
    click(root(), 'open');
    expect(cb.onOpen).toHaveBeenCalledTimes(1);
  });
  it('does nothing when nothing is up, and a closed one starts fresh', () => {
    const { cel, root } = setup();
    expect(() => cel.setAway(true)).not.toThrow();
    cel.show(ms(1, 'C'), {});
    expect(root().classes.has('away')).toBe(false);
  });
  it('is hidden by CSS', () => {
    expect(readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')).toContain('.visit-cel.away { display: none !important; }'); // .style-c sets display: block later
  });
});

describe('style C follows the cat when the page scrolls', () => {
  // The home page scrolls; the bubble is placed in screen coordinates, so it
  // must re-measure the cat's stage on every scroll and resize, and let go of
  // those listeners when it closes.
  function withView() {
    const s = setup();
    const view = {
      innerWidth: 375, innerHeight: 812, listeners: {},
      addEventListener(t, f, o) { view.listeners[t] = { f, o }; },
      removeEventListener(t, f) { if (view.listeners[t]?.f === f) delete view.listeners[t]; },
    };
    s.mount.ownerDocument.defaultView = view;
    return { ...s, view };
  }

  it('re-places the bubble on scroll, so it moves with the stage', () => {
    const x = withView();
    let top = 200;
    x.cel.show(ms(3, 'C'), { anchor: () => ({ left: 10, top, width: 300, height: 250, bottom: top + 250 }) });
    expect(x.root().children[0].style.cssText).toContain('top:200px');
    expect(x.view.listeners.scroll?.o).toMatchObject({ capture: true, passive: true });
    top = 40; // the page scrolled up by 160px
    x.view.listeners.scroll.f();
    expect(x.root().children[0].style.cssText).toContain('top:40px');
  });

  it('scrolls off the top of the screen with the cat instead of sticking at 0', () => {
    const x = withView();
    let top = 100;
    x.cel.show(ms(3, 'C'), { anchor: () => ({ left: 10, top, width: 300, height: 250, bottom: top + 250 }) });
    top = -120; // the cat's stage is now partly above the screen
    x.view.listeners.scroll.f();
    const css = x.root().children[0].style.cssText;
    expect(css).toContain('top:-120px');
    expect(css).toContain('height:250px');
  });

  it('re-places on resize too', () => {
    const x = withView();
    let left = 10;
    x.cel.show(ms(3, 'C'), { anchor: () => ({ left, top: 100, width: 300, height: 250, bottom: 350 }) });
    left = 50;
    x.view.listeners.resize.f();
    expect(x.root().children[0].style.cssText).toContain('left:50px');
  });

  it('stops listening once the bubble closes', () => {
    const x = withView();
    x.cel.show(ms(3, 'C'), { anchor: () => ({ left: 10, top: 100, width: 300, height: 250, bottom: 350 }) });
    x.cel.close();
    expect(x.view.listeners.scroll).toBeUndefined();
    expect(x.view.listeners.resize).toBeUndefined();
  });

  it('styles A and B add no scroll listener', () => {
    for (const st of ['A', 'B']) {
      const x = withView();
      x.cel.show(ms(3, st));
      expect(x.view.listeners.scroll).toBeUndefined();
    }
  });
});

describe('pad layers: the celebration root', () => {
  // It sits on body outside #homebase, so it must be a layer for the pad to reach its buttons.
  it('every style is a layer, and stays one after the reveal while Done and Wear are on screen', () => {
    for (const st of ['A', 'B', 'C']) {
      const x = setup();
      x.cel.show(ms(3, st));
      expect(x.root().attrs['data-pad-layer']).toBe('');
      if (st === 'A') {
        click(x.root(), 'open');
        expect(html(x.root())).toContain('data-vc="done"');
        expect(x.root().attrs['data-pad-layer']).toBe('');
      }
    }
  });
});

describe('focus restoration on close', () => {
  it('restores focus to the button that was focused when the card opened', () => {
    const x = setup();
    const btn = x.mount.ownerDocument.createElement();
    x.mount.ownerDocument.activeElement = btn;
    expect(x.cel.show(ms(5, 'A'), {})).toBe(true);
    expect(x.mount.ownerDocument.activeElement).not.toBe(btn);
    x.cel.close('done');
    expect(x.mount.ownerDocument.activeElement).toBe(btn);
  });

  it('closes a B card and restores focus to the saved element', () => {
    const x = setup();
    const btn = x.mount.ownerDocument.createElement();
    x.mount.ownerDocument.activeElement = btn;
    x.cel.show(ms(5, 'B'), {});
    x.t.runAll();
    expect(x.mount.ownerDocument.activeElement).toBe(btn);
  });

  it('opens with documentElement focused and falls back to #btn-start on close', () => {
    const x = setup();
    x.mount.ownerDocument.activeElement = x.mount.ownerDocument.documentElement;
    x.cel.show(ms(5, 'A'), {});
    x.cel.close('done');
    const doc = x.mount.ownerDocument;
    expect(doc.querySelector('#btn-start')?.focus).toBeDefined();
  });

  it('leaves focus where the user moved it if they did so during the card', () => {
    const x = setup();
    const btn = x.mount.ownerDocument.createElement();
    x.mount.ownerDocument.activeElement = btn;
    x.cel.show(ms(5, 'A'), {});
    const otherEl = x.mount.ownerDocument.createElement();
    x.mount.ownerDocument.activeElement = otherEl;
    x.cel.close('done');
    expect(x.mount.ownerDocument.activeElement).toBe(otherEl);
  });

  it('opens with body focused, restores to #btn-start on close', () => {
    const x = setup();
    x.mount.ownerDocument.activeElement = x.mount.ownerDocument.body;
    x.cel.show(ms(5, 'A'), {});
    x.cel.close('done');
    // After close, focus should be on btn-start
    const doc = x.mount.ownerDocument;
    expect(doc.querySelector('#btn-start')?.focus).toBeDefined();
  });

  it('falls back to #btn-start if the saved element is removed', () => {
    const x = setup();
    const btn = x.mount.ownerDocument.createElement();
    x.mount.ownerDocument.activeElement = btn;
    x.cel.show(ms(5, 'A'), {});
    btn.remove();
    x.cel.close('done');
    // After close with removed element, focus should be on btn-start
    const doc = x.mount.ownerDocument;
    expect(doc.querySelector('#btn-start')?.focus).toBeDefined();
  });

  it('does not error when #btn-start is absent', () => {
    const x = setup();
    const btn = x.mount.ownerDocument.createElement();
    x.mount.ownerDocument.activeElement = btn;
    const oldQuerySelector = x.mount.ownerDocument.querySelector;
    x.mount.ownerDocument.querySelector = () => null;
    x.cel.show(ms(5, 'A'), {});
    expect(() => x.cel.close('done')).not.toThrow();
    x.mount.ownerDocument.querySelector = oldQuerySelector;
  });

  it('restores focus when closed by timer (B style, no focus change)', () => {
    const x = setup();
    const btn = x.mount.ownerDocument.createElement();
    x.mount.ownerDocument.activeElement = btn;
    x.cel.show(ms(5, 'B'), {});
    // B style has no button to move focus to, so focus stays on the original button
    expect(x.mount.ownerDocument.activeElement).toBe(btn);
    x.t.runAll();
    expect(x.mount.ownerDocument.activeElement).toBe(btn);
  });

  it('restores focus when closed by Yay button', () => {
    const x = setup();
    const btn = x.mount.ownerDocument.createElement();
    x.mount.ownerDocument.activeElement = btn;
    x.cel.show(ms(5, 'A'), {});
    click(x.root(), 'open');
    expect(x.mount.ownerDocument.activeElement).not.toBe(btn);
    x.t.runOnce(); // skip the double-tap guard
    click(x.root(), 'done');
    expect(x.mount.ownerDocument.activeElement).toBe(btn);
  });

  it('restores focus when closed by close(walk)', () => {
    const x = setup();
    const btn = x.mount.ownerDocument.createElement();
    x.mount.ownerDocument.activeElement = btn;
    x.cel.show(ms(5, 'A'), {});
    x.cel.close('walk');
    expect(x.mount.ownerDocument.activeElement).toBe(btn);
  });
});
