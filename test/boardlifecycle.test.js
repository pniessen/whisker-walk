import { describe, it, expect, vi } from 'vitest';
import { settleWithin, watchPause } from '../src/board/lifecycle.js';

describe('quit never traps the player', () => {
  it('a save that never settles lets the quit go after the wait', async () => {
    let fire;
    const p = settleWithin(new Promise(() => {}), 3000, (fn) => { fire = fn; });
    fire();
    expect(await p).toBe('timeout');
  });
  it('a done or failed save resolves at once, never rejects', async () => {
    expect(await settleWithin(Promise.resolve(), 3000, () => {})).toBe('done');
    expect(await settleWithin(Promise.reject(new Error('x')), 3000, () => {})).toBe('failed');
  });
});

function pageStub() {
  const l = { win: {}, doc: {} };
  const add = (bag) => (t, fn) => { (bag[t] ??= []).push(fn); };
  const win = { addEventListener: add(l.win) };
  const doc = { hidden: false, addEventListener: add(l.doc) };
  const emit = (bag, t, e = {}) => (bag[t] || []).forEach((fn) => fn(e));
  return { win, doc, l, emit };
}

describe('the walk holds while the console menu is open', () => {
  const setup = () => {
    const pg = pageStub();
    const hold = vi.fn(); const release = vi.fn();
    const w = watchPause({ win: pg.win, doc: pg.doc, hold, release });
    return { pg, hold, release, w };
  };
  it('hidden page: held, then resumed when visible', () => {
    const { pg, hold, release } = setup();
    pg.doc.hidden = true; pg.emit(pg.l.doc, 'visibilitychange');
    expect(hold).toHaveBeenLastCalledWith(true);
    expect(release).toHaveBeenCalled();
    pg.doc.hidden = false; pg.emit(pg.l.doc, 'visibilitychange');
    expect(hold).toHaveBeenLastCalledWith(false);
  });
  it('page only blurred (never hidden): held on blur, let go by focus, by a real touch, or by the menu result', () => {
    const { pg, hold, w } = setup();
    pg.emit(pg.l.win, 'blur');
    expect(hold).toHaveBeenLastCalledWith(true);
    pg.emit(pg.l.win, 'focus');
    expect(hold).toHaveBeenLastCalledWith(false);
    pg.emit(pg.l.win, 'blur');
    pg.emit(pg.l.win, 'touchstart', { isTrusted: false });
    expect(w.isHeld()).toBe(true); // a replayed (untrusted) touch does not count
    pg.emit(pg.l.win, 'touchstart', { isTrusted: true });
    expect(w.isHeld()).toBe(false);
    pg.emit(pg.l.win, 'blur');
    w.resume();
    expect(w.isHeld()).toBe(false);
  });
  it('holds only once per change', () => {
    const { pg, hold } = setup();
    pg.emit(pg.l.win, 'blur'); pg.emit(pg.l.win, 'blur');
    expect(hold).toHaveBeenCalledTimes(1);
  });
  it('a hold that throws (walk not built yet) does not break the page', () => {
    const pg = pageStub();
    const w = watchPause({ win: pg.win, doc: pg.doc, hold: () => { throw new ReferenceError('x'); }, release: () => {} });
    expect(() => pg.emit(pg.l.win, 'blur')).not.toThrow();
    expect(w.isHeld()).toBe(true);
  });
});
