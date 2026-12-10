import { describe, it, expect } from 'vitest';
import { followMover, leadMover, fleeMover } from '../src/jobs/movers.js';

const cat = (o = {}) => ({ x: 0, z: 0, running: false, stalking: false, pounced: false, interacted: false, ...o });
const run = (mover, s, c, secs, dt = 0.1) => { for (let t = 0; t < secs; t += dt) s = mover.step(s, typeof c === 'function' ? c(s) : c, dt); return s; };
const PATH = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }];

describe('followMover', () => {
  const mk = (o) => followMover({ path: PATH, hides: [{ x: 3, z: 3 }, { x: -5, z: 0 }], ...o });

  it('waits until the cat is within wake, then goes', () => {
    const m = mk(); let s = m.init();
    s = m.step(s, cat({ x: 6 }), 0.1);
    expect(s.mode).toBe('wait');
    expect(s.x).toBe(0);
    s = m.step(s, cat({ x: 4 }), 0.1);
    expect(s.mode).toBe('go');
    expect(s.x).toBeCloseTo(0.16);
  });
  it('returns new states and leaves the old one alone', () => {
    const m = mk(); const s0 = m.init(); const copy = { ...s0 };
    const s1 = m.step(s0, cat({ x: 1 }), 0.1);
    expect(s0).toEqual(copy);
    expect(s1).not.toBe(s0);
  });
  it('once started it keeps going out to lag, and waits beyond it', () => {
    const m = mk(); let s = m.step(m.init(), cat({ x: 1 }), 0.1);
    const x1 = s.x;
    s = m.step(s, cat({ x: 8 }), 0.1);
    expect(s.mode).toBe('go');
    expect(s.x).toBeGreaterThan(x1);
    const x2 = s.x;
    s = m.step(s, cat({ x: 12 }), 0.1);
    expect(s.mode).toBe('wait');
    expect(s.x).toBe(x2);
  });
  it('a cat that keeps rushing it makes it hide twice, then it flies on anyway and reaches the end', () => {
    const m = mk(); let s = m.init(), hides = 0, prev = s.mode;
    for (let t = 0; t < 120 && !s.done; t += 0.1) {
      s = m.step(s, cat({ x: s.x + 1, z: s.z, running: true }), 0.1);
      if (s.mode === 'hide' && prev !== 'hide') hides++;
      prev = s.mode;
    }
    expect(s.done).toBe(true);
    expect(hides).toBeGreaterThanOrEqual(2);
  });
  it('after 20 s of waiting without moving on, it flies on when she comes near, even running', () => {
    const m = mk(); let s = run(m, m.init(), cat({ x: 40 }), 21);
    expect(s.calm).toBe(true);
    s = m.step(s, cat({ x: 1, running: true }), 0.1);
    expect(s.mode).toBe('go');
  });
  it('is lost after more than 6 s beyond lag, not before', () => {
    const m = mk(); let s = m.step(m.init(), cat({ x: 1 }), 0.1);
    s = run(m, s, cat({ x: 30 }), 5.5);
    expect(s.lost).toBe(false);
    s = run(m, s, cat({ x: 30 }), 1);
    expect(s.lost).toBe(true);
  });
  it('coming back within lag resets the lost clock', () => {
    const m = mk(); let s = m.step(m.init(), cat({ x: 1 }), 0.1);
    s = run(m, s, cat({ x: 30 }), 5);
    s = m.step(s, cat({ x: 5 }), 0.1);
    s = run(m, s, cat({ x: 30 }), 5);
    expect(s.lost).toBe(false);
  });
  it('is not lost before it has started', () => {
    const m = mk(); const s = run(m, m.init(), cat({ x: 50 }), 20);
    expect(s.lost).toBe(false);
  });
  it('a rush within wake sends it to the nearest hide for 3 s, then it waits', () => {
    const m = mk(); let s = m.step(m.init(), cat({ x: 1 }), 0.1);
    s = m.step(s, cat({ x: 1, running: true }), 0.1);
    expect(s.mode).toBe('hide');
    expect(s.hideTo).toEqual({ x: 3, z: 3 });
    const calm = cat({ x: 40 });
    let t = 0;
    while (s.hideTo && t < 20) { s = m.step(s, calm, 0.1); t += 0.1; }
    expect(s.hideTo).toBe(null);
    let hidden = 0;
    while (s.mode === 'hide') { s = m.step(s, calm, 0.1); hidden += 0.1; }
    expect(hidden).toBeCloseTo(3, 0);
    expect(s.mode).toBe('wait');
  });
  it('after hiding it needs the cat within wake again, not lag', () => {
    const m = mk(); let s = m.step(m.init(), cat({ x: 1 }), 0.1);
    s = m.step(s, cat({ x: 1, running: true }), 0.1);
    s = run(m, s, cat({ x: 7 }), 12);
    expect(s.mode).toBe('wait');
    s = m.step(s, cat({ x: s.x + 4, z: s.z }), 0.1);
    expect(s.mode).toBe('go');
  });
  it('picks the nearest hide', () => {
    const m = followMover({ path: PATH, hides: [{ x: 50, z: 50 }, { x: 1, z: 1 }] });
    let s = m.step(m.init(), cat({ x: 1 }), 0.1);
    s = m.step(s, cat({ x: 1, running: true }), 0.1);
    expect(s.hideTo).toEqual({ x: 1, z: 1 });
  });
  it('never teleports: each step moves at most speed * dt (2x when hiding)', () => {
    const m = mk(); let s = m.init();
    let prev = s;
    for (let k = 0; k < 400; k++) {
      s = m.step(s, cat({ x: s.x + 1, running: k > 100 && k < 110 }), 0.1);
      const d = Math.hypot(s.x - prev.x, s.z - prev.z);
      expect(d).toBeLessThanOrEqual(1.6 * 2 * 0.1 + 1e-9);
      if (prev.mode !== 'hide' && s.mode !== 'hide') expect(d).toBeLessThanOrEqual(1.6 * 0.1 + 1e-9);
      prev = s;
    }
  });
  it('walks the path and is done at its end', () => {
    const m = mk(); let s = m.init();
    s = run(m, s, (st) => cat({ x: st.x + 1, z: st.z }), 30);
    expect(s.done).toBe(true);
    expect({ x: s.x, z: s.z }).toEqual({ x: 10, z: 10 });
  });
});

describe('leadMover', () => {
  const mk = () => leadMover({ start: { x: 0, z: 0 }, home: { x: 30, z: 0 } });
  it('follows the cat between near and far', () => {
    const m = mk(); const s = m.step(m.init(), cat({ x: 5 }), 0.1);
    expect(s.mode).toBe('follow');
    expect(s.x).toBeCloseTo(0.18);
  });
  it('does not close inside near', () => {
    const m = mk(); const s = run(m, m.init(), cat({ x: 5 }), 10);
    expect(5 - s.x).toBeCloseTo(2.5, 5);
  });
  it('does not stop when she runs: it goes after her faster than its own pace', () => {
    const m = mk(); const s = m.step(m.init(), cat({ x: 5, running: true }), 0.1);
    expect(s.mode).toBe('follow');
    expect(s.x).toBeGreaterThan(0.18);
  });
  it('before it has started, waits when she is beyond far, calls beyond call', () => {
    const m = mk();
    let s = m.step(m.init(), cat({ x: 8 }), 0.5);
    expect(s.mode).toBe('wait'); expect(s.x).toBe(0);
    s = m.step(s, cat({ x: 12 }), 0.5);
    expect(s.mode).toBe('call'); expect(s.x).toBe(0);
  });
  // a cat at a speed (m/s) walks a long route from near the start; the lead is never left more than CATCH_UP behind and is home soon after she is
  const route = (m, v, wetAt) => {
    let s = m.init(), x = 4, maxGap = 0, wet = 0;
    for (let t = 0; t < 120 && !s.done; t += 0.1) {
      x = Math.min(33, x + v * 0.1);
      s = m.step(s, cat({ x, speed: v, running: v > 3.8 }), 0.1);
      maxGap = Math.max(maxGap, x - s.x);
      if (wetAt?.(s.x, s.z)) wet++;
    }
    return { s, maxGap, wet };
  };
  it.each([1.0, 2.2, 3.5, 4.5, 5.4])('keeps up with a cat walking or running at %s m/s over a long route', (v) => {
    for (const trail of [false, true]) {
      const { s, maxGap } = route(leadMover({ start: { x: 0, z: 0 }, home: { x: 30, z: 0 }, near: 1.6, far: 7, call: 11, speed: 1.9, trail }), v);
      expect(s.done).toBe(true);
      expect(maxGap).toBeLessThan(7.5);
    }
  });
  it('still falls back to calling when she is left really far away (beyond 18 m)', () => {
    const m = mk(); let s = m.step(m.init(), cat({ x: 5 }), 0.1);
    const at = s.x;
    s = m.step(s, cat({ x: at + 25, speed: 3.5 }), 0.1);
    expect(s.mode).toBe('call'); expect(s.x).toBe(at);
  });
  it('still never steps into water, at any speed', () => {
    const wetAt = (x) => x > 14 && x < 17; // a river across the route; she swims over it
    for (const v of [2.2, 5.4]) {
      const m = leadMover({ start: { x: 0, z: 0 }, home: { x: 30, z: 0 }, near: 1.6, far: 7, call: 11, speed: 1.9, trail: true, wet: wetAt });
      const { s, wet } = route(m, v, wetAt);
      expect(wet).toBe(0);
      expect(s.x).toBeLessThanOrEqual(14);
    }
  });
  it('is done within 1.5 m of home with the cat within far', () => {
    const m = leadMover({ start: { x: 29, z: 0 }, home: { x: 30, z: 0 } });
    expect(m.step(m.init(), cat({ x: 27 }), 0.1).done).toBe(true);
    expect(m.step(m.init(), cat({ x: 10 }), 0.1).done).toBe(false);
  });
  it('is led all the way home', () => {
    const m = mk(); let s = m.init(); let c = cat({ x: 3 });
    for (let k = 0; k < 600 && !s.done; k++) {
      c = cat({ x: Math.min(32, Math.max(c.x, s.x + 4)) });
      s = m.step(s, c, 0.1);
    }
    expect(s.done).toBe(true);
  });
});

describe('fleeMover', () => {
  const SPOTS = [{ x: 0, z: 0 }, { x: 6, z: 0 }, { x: 6, z: 6 }];
  const mk = () => fleeMover({ spots: SPOTS });
  it('sits still while the cat is far', () => {
    const m = mk(); const s = m.step(m.init(), cat({ x: 10 }), 0.1);
    expect(s.mode).toBe('idle'); expect(s.x).toBe(0);
  });
  it('bolts to the next spot at 3 m/s when a walking cat comes within spook', () => {
    const m = mk(); let s = m.step(m.init(), cat({ x: 2 }), 0.1);
    expect(s.mode).toBe('bolt');
    expect(s.x).toBeCloseTo(0.3);
    s = run(m, s, cat({ x: 2 }), 3);
    expect(s).toMatchObject({ x: 6, z: 0, mode: 'idle', i: 1 });
  });
  it('a stalking cat inside spook does not spook it', () => {
    const m = mk(); const s = m.step(m.init(), cat({ x: 2, stalking: true }), 0.1);
    expect(s.mode).toBe('idle');
  });
  it('cycles the spots and never leaves them', () => {
    const m = mk(); let s = m.init(); const seen = new Set();
    for (let k = 0; k < 800; k++) {
      s = m.step(s, cat({ x: s.x + 1, z: s.z }), 0.1);
      if (s.mode === 'idle') seen.add(`${s.x},${s.z}`);
      expect(s.x).toBeGreaterThanOrEqual(-1e-9); expect(s.x).toBeLessThanOrEqual(6 + 1e-9);
      expect(s.z).toBeGreaterThanOrEqual(-1e-9); expect(s.z).toBeLessThanOrEqual(6 + 1e-9);
    }
    expect(seen.size).toBe(3);
  });
  it('is caught by a pounce within 1.2 m', () => {
    const m = mk(); const s = m.step(m.init(), cat({ x: 1.1, stalking: true, pounced: true }), 0.1);
    expect(s.caught).toBe(true);
    expect(m.step(s, cat({ x: 50 }), 1).caught).toBe(true);
  });
  it('is caught when a stalk reaches 0.8 m and interacts, not at 1 m', () => {
    const m = mk();
    expect(m.step(m.init(), cat({ x: 0.7, stalking: true, interacted: true }), 0.1).caught).toBe(true);
    expect(m.step(m.init(), cat({ x: 1, stalking: true, interacted: true }), 0.1).caught).toBe(false);
    expect(m.step(m.init(), cat({ x: 0.7, stalking: true }), 0.1).caught).toBe(false);
  });
  it('a missed pounce makes it bolt', () => {
    const m = mk(); const s = m.step(m.init(), cat({ x: 2, stalking: true, pounced: true }), 0.1);
    expect(s.caught).toBe(false);
    expect(s.mode).toBe('bolt');
  });
  it('never teleports', () => {
    const m = mk(); let s = m.init(); let prev = s;
    for (let k = 0; k < 300; k++) {
      s = m.step(s, cat({ x: s.x + 1 }), 0.1);
      expect(Math.hypot(s.x - prev.x, s.z - prev.z)).toBeLessThanOrEqual(0.3 + 1e-9);
      prev = s;
    }
  });
});

describe('a long frame', () => {
  it('is clamped to 0.1 s in every mover', () => {
    const f = followMover({ path: PATH_L });
    let s = f.step(f.init(), cat({ x: 1 }), 0.1);
    s = f.step(s, cat({ x: 50 }), 30);
    expect(s.lost).toBe(false);
    expect(s.x).toBeLessThanOrEqual(0.16 + 0.16 + 1e-9);
    const l = leadMover({ start: { x: 0, z: 0 }, home: { x: 30, z: 0 } });
    expect(l.step(l.init(), cat({ x: 5 }), 30).x).toBeCloseTo(0.18);
    const r = fleeMover({ spots: [{ x: 0, z: 0 }, { x: 20, z: 0 }] });
    expect(r.step(r.init(), cat({ x: 2 }), 30).x).toBeCloseTo(0.3);
  });
});
const PATH_L = [{ x: 0, z: 0 }, { x: 10, z: 0 }];

describe('a stop on the path', () => {
  it('the follower halts at a point with `stop` for that long, in wait mode, then goes on', async () => {
    const { followMover } = await import('../src/jobs/movers.js');
    const m = followMover({ path: [{ x: 0, z: 0 }, { x: 2, z: 0, stop: 1 }, { x: 6, z: 0 }], speed: 2, wake: 50, lag: 50 });
    let s = m.init();
    const cat = { x: 0, z: 0, running: false, stalking: false, pounced: false, interacted: false };
    for (let i = 0; i < 20 && s.stopLeft === undefined; i++) s = m.step(s, cat, 0.1);
    const x0 = s.x;
    s = m.step(s, cat, 0.1);
    expect(s.mode).toBe('wait');
    expect(s.x).toBe(x0);
    for (let i = 0; i < 12; i++) s = m.step(s, cat, 0.1);
    for (let i = 0; i < 5; i++) s = m.step(s, cat, 0.1);
    expect(s.x).toBeGreaterThan(x0);
  });
});
