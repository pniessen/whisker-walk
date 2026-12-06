import { describe, it, expect } from 'vitest';
import { createAttempt, hazardPhase, hoopPassed } from '../src/trials/core.js';
import { readSource } from './helpers/readsrc.js';

// The pure attempt machine and hazard rhythm of a skill trial
// (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.5, §6.4-6.6).

const HOOPS = [
  { x: 0, y: 5, z: 0, r: 1 },
  { x: 10, y: 5, z: 0, r: 1 },
  { x: 20, y: 5, z: 0, r: 1 },
];
/** @returns {import('../src/types/trials.js').Course} */
function course(over = {}) {
  return {
    id: 'test-course', skill: 'long-leap', area: 'roofs',
    start: { x: -5, y: 5, z: 0 }, hoops: HOOPS, seconds: 60, hazards: [],
    finale: { gap: 'long-lantern' },
    ...over,
  };
}
const AIR = { x: 50, y: 5, z: 50 };
/** @param {{x:number,y:number,z:number}} pos */
function on(pos, extra = {}) {
  return { pos, grounded: true, belowCourse: false, hazardHit: null, ...extra };
}
const at = (/** @type {number} */ i) => ({ x: HOOPS[i].x, y: HOOPS[i].y, z: HOOPS[i].z });

describe('createAttempt: hoops', () => {
  it('starts running at hoop 0 with the full clock', () => {
    const a = createAttempt(course());
    expect(a.snapshot()).toEqual({ status: 'running', reason: null, hazard: null, nextHoop: 0, timeLeft: 60, total: 3 });
  });

  it('hoops must be passed in order: passing hoop 2 first does nothing', () => {
    const a = createAttempt(course());
    expect(a.step(0.1, on(at(2))).nextHoop).toBe(0);
    expect(a.step(0.1, on(at(1))).nextHoop).toBe(0);
    expect(a.step(0.1, on(at(0))).nextHoop).toBe(1);
    expect(a.step(0.1, on(at(2))).nextHoop).toBe(1);
    expect(a.step(0.1, on(at(1))).nextHoop).toBe(2);
    expect(a.step(0.1, on(at(1))).status).toBe('running');
  });

  it('one hoop per step, even if the position is inside the next one too', () => {
    const a = createAttempt(course({ hoops: [{ x: 0, y: 0, z: 0, r: 2 }, { x: 1, y: 0, z: 0, r: 2 }] }));
    expect(a.step(0.1, on({ x: 0.5, y: 0, z: 0 })).nextHoop).toBe(1);
    expect(a.step(0.1, on({ x: 0.5, y: 0, z: 0 })).status).toBe('passed');
  });

  it('the last hoop in time passes, and further steps stay passed', () => {
    const a = createAttempt(course());
    a.step(1, on(at(0)));
    a.step(1, on(at(1)));
    const s = a.step(1, on(at(2)));
    expect(s).toEqual({ status: 'passed', reason: null, hazard: null, nextHoop: 3, timeLeft: 57, total: 3 });
    // Nothing afterwards undoes a pass: not the ground, a hazard, or the clock running out.
    expect(a.step(1, on(AIR, { belowCourse: true })).status).toBe('passed');
    expect(a.step(1, on(AIR, { hazardHit: 'washing' })).status).toBe('passed');
    expect(a.step(1000, on(AIR))).toEqual(s);
  });

  it('an empty course never passes (a data bug must not grant a skill); it runs out of time', () => {
    const a = createAttempt(course({ hoops: [] }));
    expect(a.step(1, on(AIR)).status).toBe('running');
    expect(a.step(100, on(AIR))).toMatchObject({ status: 'failed', reason: 'time' });
  });
});

describe('createAttempt: failing', () => {
  it('feet on the ground below the course fails with reason ground', () => {
    const a = createAttempt(course());
    a.step(0.1, on(at(0)));
    expect(a.step(0.1, on(AIR, { belowCourse: true }))).toEqual({
      status: 'failed', reason: 'ground', hazard: null, nextHoop: 1, timeLeft: expect.closeTo(59.8, 9), total: 3,
    });
  });

  it('below the course but still in the air (mid-tumble) is not a fail yet', () => {
    const a = createAttempt(course());
    expect(a.step(0.1, on(AIR, { belowCourse: true, grounded: false })).status).toBe('running');
    expect(a.step(0.1, on(AIR, { belowCourse: true, grounded: true })).reason).toBe('ground');
  });

  it('standing on the course (grounded, not below) is fine', () => {
    const a = createAttempt(course());
    expect(a.step(1, on(AIR)).status).toBe('running');
  });

  it('the clock reaching 0 fails with reason time; timeLeft never goes below 0', () => {
    const a = createAttempt(course({ seconds: 2 }));
    expect(a.step(1.5, on(AIR)).timeLeft).toBe(0.5);
    expect(a.step(1.5, on(AIR))).toEqual({ status: 'failed', reason: 'time', hazard: null, nextHoop: 0, timeLeft: 0, total: 3 });
  });

  it('the clock hitting exactly 0 fails', () => {
    const a = createAttempt(course({ seconds: 2 }));
    expect(a.step(2, on(AIR))).toMatchObject({ status: 'failed', reason: 'time', timeLeft: 0 });
  });

  it('a hazard hit fails with reason hazard and names the hazard', () => {
    const a = createAttempt(course());
    expect(a.step(0.1, on(AIR, { hazardHit: 'washing' }))).toMatchObject({ status: 'failed', reason: 'hazard', hazard: 'washing' });
  });

  it('after failing, further steps stay failed with the same reason, and the clock stops', () => {
    const a = createAttempt(course());
    const f = a.step(1, on(AIR, { hazardHit: 'washing' }));
    // The tumble that follows a hit lands on the ground: still 'hazard', not 'ground'.
    expect(a.step(1, on(AIR, { belowCourse: true }))).toEqual(f);
    expect(a.step(1000, on(AIR))).toEqual(f);
    // A hoop after a fail does not count.
    expect(a.step(1, on(at(0)))).toEqual(f);
    expect(f.timeLeft).toBe(59);
  });

  it('bad dt (negative, NaN) does not move the clock; an infinite dt runs it out', () => {
    const a = createAttempt(course());
    expect(a.step(-5, on(AIR)).timeLeft).toBe(60);
    expect(a.step(NaN, on(AIR)).timeLeft).toBe(60);
    expect(a.step(Infinity, on(AIR))).toMatchObject({ status: 'failed', reason: 'time', timeLeft: 0 });
  });

  it('a course with no usable seconds fails by time on the first step', () => {
    expect(createAttempt(course({ seconds: NaN })).step(0, on(at(0)))).toMatchObject({ status: 'failed', reason: 'time', timeLeft: 0 });
  });
});

describe('createAttempt: several things on one frame', () => {
  // Within one frame the true order is unknowable, so the child gets the benefit of the doubt:
  // the last hoop wins over every failure on the same step.
  it('the last hoop on the same frame as the clock hitting 0 passes', () => {
    const a = createAttempt(course({ seconds: 3 }));
    a.step(1, on(at(0)));
    a.step(1, on(at(1)));
    expect(a.step(1, on(at(2)))).toMatchObject({ status: 'passed', reason: null, timeLeft: 0 });
  });

  it('the last hoop on the same frame as a ground touch passes', () => {
    const a = createAttempt(course());
    a.step(1, on(at(0)));
    a.step(1, on(at(1)));
    expect(a.step(1, on(at(2), { belowCourse: true })).status).toBe('passed');
  });

  it('the last hoop on the same frame as a hazard hit passes', () => {
    const a = createAttempt(course());
    a.step(1, on(at(0)));
    a.step(1, on(at(1)));
    expect(a.step(1, on(at(2), { hazardHit: 'gulls' })).status).toBe('passed');
  });

  it('a middle hoop on a failing frame still counts toward nextHoop, but the step fails', () => {
    const a = createAttempt(course());
    expect(a.step(1, on(at(0), { belowCourse: true }))).toMatchObject({ status: 'failed', reason: 'ground', nextHoop: 1 });
  });

  it('failures on one frame: hazard, then ground, then time', () => {
    const all = { belowCourse: true, hazardHit: 'wave' };
    expect(createAttempt(course({ seconds: 1 })).step(1, on(AIR, all))).toMatchObject({ reason: 'hazard', hazard: 'wave' });
    expect(createAttempt(course({ seconds: 1 })).step(1, on(AIR, { belowCourse: true }))).toMatchObject({ reason: 'ground', hazard: null });
  });
});

describe('createAttempt: Again', () => {
  it('reset() puts the attempt back at the start, after a fail or a pass', () => {
    const a = createAttempt(course());
    a.step(5, on(at(0)));
    a.step(1, on(AIR, { hazardHit: 'sleeper' }));
    const fresh = { status: 'running', reason: null, hazard: null, nextHoop: 0, timeLeft: 60, total: 3 };
    expect(a.reset()).toEqual(fresh);
    expect(a.snapshot()).toEqual(fresh);
    expect(a.step(1, on(at(0))).nextHoop).toBe(1);
    a.step(1, on(at(1)));
    expect(a.step(1, on(at(2))).status).toBe('passed');
    expect(a.reset()).toEqual(fresh);
  });

  it('a returned status is a copy: changing it does not change the attempt', () => {
    const a = createAttempt(course());
    const s = a.step(1, on(AIR));
    s.status = 'passed'; s.nextHoop = 3;
    expect(a.snapshot()).toMatchObject({ status: 'running', nextHoop: 0 });
  });
});

describe('hoopPassed', () => {
  const hoop = { x: 1, y: 2, z: 3, r: 2 };
  it('is a 3D sphere test with an inclusive radius', () => {
    expect(hoopPassed(hoop, { x: 1, y: 2, z: 3 })).toBe(true);
    expect(hoopPassed(hoop, { x: 3, y: 2, z: 3 })).toBe(true); // exactly on the radius
    expect(hoopPassed(hoop, { x: 1, y: 2, z: 5.01 })).toBe(false);
    // Right above in plan view, but too high: height counts.
    expect(hoopPassed(hoop, { x: 1, y: 4.5, z: 3 })).toBe(false);
    expect(hoopPassed(hoop, { x: 2, y: 3, z: 4 })).toBe(true); // sqrt(3) < 2
  });
  it('bad numbers never pass', () => {
    expect(hoopPassed(hoop, { x: NaN, y: 2, z: 3 })).toBe(false);
    expect(hoopPassed({ ...hoop, r: NaN }, { x: 1, y: 2, z: 3 })).toBe(false);
  });
});

describe('hazardPhase', () => {
  const h = { period: 6, tell: 1, active: 1.5, offset: 0 };
  it('cycles idle, then tell, then active, ending at the period', () => {
    expect(hazardPhase(h, 0.5)).toBe('idle');
    expect(hazardPhase(h, 4.0)).toBe('tell');
    expect(hazardPhase(h, 5.2)).toBe('active');
    expect(hazardPhase(h, 6.6)).toBe('idle');
  });
  it('has exact edges: idle [0, 3.5), tell [3.5, 4.5), active [4.5, 6)', () => {
    expect(hazardPhase(h, 0)).toBe('idle');
    expect(hazardPhase(h, 3.49)).toBe('idle');
    expect(hazardPhase(h, 3.5)).toBe('tell');
    expect(hazardPhase(h, 4.49)).toBe('tell');
    expect(hazardPhase(h, 4.5)).toBe('active');
    expect(hazardPhase(h, 5.99)).toBe('active');
    expect(hazardPhase(h, 6)).toBe('idle');
  });
  it('the same t always gives the same phase', () => {
    for (const t of [0.5, 4.0, 5.2, 123.456]) {
      const first = hazardPhase(h, t);
      for (let i = 0; i < 5; i++) expect(hazardPhase(h, t)).toBe(first);
    }
  });
  it('repeats every period, far ahead and for negative t', () => {
    for (const t of [0.5, 4.0, 5.2]) {
      expect(hazardPhase(h, t + 6 * 1000)).toBe(hazardPhase(h, t));
      expect(hazardPhase(h, t - 6 * 7)).toBe(hazardPhase(h, t));
    }
    expect(hazardPhase(h, -0.5)).toBe('active'); // = 5.5
    expect(hazardPhase(h, -2)).toBe('tell'); // = 4
    expect(hazardPhase(h, -1e-17)).toBe('idle'); // rounds onto the period's end: wraps to 0, never past it
  });
  it('offset is where in its cycle the hazard is at t = 0', () => {
    const o = { ...h, offset: 4 };
    expect(hazardPhase(o, 0)).toBe('tell');
    expect(hazardPhase(o, 1)).toBe('active');
    expect(hazardPhase(o, 2)).toBe('idle');
    expect(hazardPhase({ ...h, offset: -1 }, 0)).toBe('active');
  });
  it('a broken rhythm never throws: period <= 0 or non-finite is always idle', () => {
    expect(hazardPhase({ ...h, period: 0 }, 1)).toBe('idle');
    expect(hazardPhase({ ...h, period: -6 }, 5)).toBe('idle');
    expect(hazardPhase({ ...h, period: NaN }, 5)).toBe('idle');
    expect(hazardPhase(h, NaN)).toBe('idle');
    expect(hazardPhase(h, Infinity)).toBe('idle');
  });
  it('tell + active over the period keeps the tell and shortens the active window', () => {
    const over = { period: 2, tell: 1, active: 3, offset: 0 };
    expect(hazardPhase(over, 0)).toBe('tell');
    expect(hazardPhase(over, 0.9)).toBe('tell');
    expect(hazardPhase(over, 1)).toBe('active');
    expect(hazardPhase(over, 1.9)).toBe('active');
    // A tell longer than the period fills it: always warning, never active.
    expect(hazardPhase({ period: 2, tell: 5, active: 1, offset: 0 }, 1.9)).toBe('tell');
    // Negative lengths count as 0.
    expect(hazardPhase({ period: 2, tell: -1, active: 1, offset: 0 }, 1.5)).toBe('active');
    expect(hazardPhase({ period: 2, tell: 1, active: -1, offset: 0 }, 1.5)).toBe('tell');
  });
});

describe('core.js is pure', () => {
  it('imports nothing and uses no randomness, clock or DOM', () => {
    const src = readSource('src/trials/core.js');
    expect(src).not.toMatch(/^\s*import\s/m);
    expect(src).not.toMatch(/Math\.random|Date\b|performance\.now|document\.|window\./);
  });
});
