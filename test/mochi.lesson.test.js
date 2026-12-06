// The Up lesson (src/placestory/mochi/lesson.js, pose.js): can't, three shows, three tries, got it (design 4.3 and beat 2).
import { describe, it, expect } from 'vitest';
import * as L from '../src/placestory/mochi/lesson.js';
import * as P from '../src/placestory/mochi/pose.js';

const run = (lesson, secs, dt = 0.05) => { const evs = []; for (let t = 0; t < secs; t += dt) { const e = lesson.update(dt); if (e) evs.push(e); } return evs; };

describe('the Up lesson', () => {
  it('goes can’t, watch, then three shows and three tries, and she makes the third', () => {
    const l = L.createLesson();
    expect(l.cant()).toBe(true);
    expect(l.s.phase).toBe('cant');
    expect(l.show()).toBeNull(); // (not while she is saying it)
    expect(run(l, L.CANT_S + 0.2)).toEqual(['watch']);
    const tries = [];
    for (let i = 1; i <= 3; i++) {
      expect(l.show()).toBe('show');
      expect(l.s.halves).toBe(2 * i);
      expect(l.show()).toBeNull(); // (a second hop during the try is not a second show)
      const evs = run(l, L.TRY_DELAY_S + L.TRY_S.win + 0.3);
      tries.push(l.s.kind);
      expect(evs[0]).toBe('try');
      expect(evs[1]).toBe(i < 3 ? 'failed' : 'won');
    }
    expect(tries).toEqual(['early', 'near', 'win']);
    expect(l.s.learned).toBe(true);
    expect(l.s.tries).toBe(3);
    expect(l.slots()).toEqual([0, 0]); // (learned: nothing left open)
    expect(l.beat()).toBe(true); // (the pay-off holds the toasts)
    expect(run(l, L.PAYOFF_S + 0.2)).toEqual(['idle']);
    expect(l.beat()).toBe(false);
    expect(l.cant()).toBe(false); // (never again)
    expect(l.show()).toBeNull();
  });
  it('a sloppy show is half a step, so it only takes more shows', () => {
    const l = L.createLesson();
    l.cant(); run(l, L.CANT_S + 0.1);
    for (let i = 0; i < 5; i++) { expect(l.show(false)).toBe('show'); run(l, L.TRY_DELAY_S + L.TRY_S.win + 0.2); }
    expect(l.s.halves).toBe(5);
    expect(l.s.learned).toBe(false);
    expect(l.show(false)).toBe('show');
    expect(run(l, L.TRY_DELAY_S + L.TRY_S.win + 0.2)).toContain('won');
  });
  it('says can’t at most once in two minutes, and watches for twenty seconds without a show', () => {
    const l = L.createLesson();
    expect(l.cant()).toBe(true);
    run(l, L.CANT_S + 0.1);
    expect(run(l, L.WATCH_S + 0.2)).toEqual(['idle']);
    expect(l.s.open).toBe(true); // (the lesson stays open: nothing decays)
    expect(l.cant()).toBe(false);
    run(l, L.CANT_GAP_S);
    expect(l.cant()).toBe(true);
  });
  it('picks up where it was left: the saved half-steps, and a learned lesson is done', () => {
    const l = L.createLesson({ halves: 4, open: true });
    expect(l.s.halves).toBe(4);
    l.cant(); run(l, L.CANT_S + 0.1);
    l.show();
    expect(l.s.kind).toBe('win');
    expect(l.slots()).toEqual([1, 6]);
    const done = L.createLesson({ halves: 4, open: true, learned: true });
    expect(done.cant()).toBe(false);
    expect(done.slots()).toEqual([0, 0]);
  });
  it('is only a lesson for a real hop (a kerb is not one)', () => {
    expect(L.UP_MIN_M).toBeGreaterThan(0.2);
    expect(L.UP_MIN_M).toBeLessThan(0.58); // the playground bench
  });
});

describe('her poses', () => {
  const sample = (fn, secs) => Array.from({ length: Math.round(secs * 30) + 1 }, (_, i) => fn(i / 30));
  it('each try is the same wiggle and leap, and ends as it says', () => {
    const win = sample((t) => P.tryPose('win', t), L.TRY_S.win);
    const last = win.at(-1);
    expect(last.u).toBe(1);
    expect(last.h).toBe(1);
    const early = sample((t) => P.tryPose('early', t), L.TRY_S.early);
    expect(Math.max(...early.map((p) => p.h))).toBeLessThan(0.6); // (the first try fails early)
    expect(early.at(-1).h).toBe(0);
    expect(early.at(-1).u).toBeLessThan(0.05);
    const near = sample((t) => P.tryPose('near', t), L.TRY_S.near);
    const reach = Math.max(...near.map((p) => p.h));
    expect(reach).toBeGreaterThan(0.7); // (the second nearly makes it)
    expect(reach).toBeLessThan(1);
    expect(near.at(-1).h).toBe(0);
    for (const p of [...win, ...early, ...near]) for (const v of Object.values(p)) expect(Number.isFinite(v)).toBe(true);
  });
  it('every pose is finite and sits on the ground when it ends', () => {
    for (const fn of [P.bow, P.watching, P.cant, P.didIt, P.circle, P.lookAt]) for (const p of sample(fn, 4)) for (const v of Object.values(p)) expect(Number.isFinite(v)).toBe(true);
    const done = P.didIt(1);
    expect(done.y).toBeCloseTo(0, 5);
    expect(Math.abs(done.yaw - Math.PI * 2)).toBeLessThan(1e-9); // a whole turn on the spot
  });
});
