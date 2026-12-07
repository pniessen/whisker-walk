// The queen's trot reaction (src/rolequest/trot.js): the pure rule. It starts when a kit is near her and she walks, stops after the distance, waits out its
// cooldown, and never runs when she is not queen, is outside her own camp, or a deed or her duty is leading the kits.
import { describe, it, expect } from 'vitest';
import { trotStart, trotTick, trotHome, trotAllowed, NOTICE_R, TROT_DIST, COOLDOWN } from '../src/rolequest/trot.js';

const kits = [{ x: 1, z: 0 }, { x: 1.5, z: 0.5 }];
/** walk her along +x at 1.5 m/s for `secs`, returning the state and the events seen */
function walk(/** @type {any} */ s, /** @type {number} */ secs, /** @type {number} */ x0 = 0, /** @type {boolean} */ go = true, /** @type {any[] | undefined} */ k = undefined) {
  const events = [];
  let x = x0;
  for (let i = 0; i < secs * 10; i++) {
    x += 0.15;
    const r = trotTick(s, { go, cat: { x, z: 0 }, kits: k ?? [{ x: x + 1, z: 0 }], dt: 0.1 });
    s = r.s; if (r.event) events.push(r.event);
  }
  return { s, events, x };
}

describe('trotTick', () => {
  it('starts when she walks near the kits, once the first moments have passed', () => {
    const r = walk(trotStart(), 8);
    expect(r.events[0]).toBe('start');
  });
  it('does not start when she stands still or the kits are far', () => {
    let s = trotStart();
    for (let i = 0; i < 100; i++) { const r = trotTick(s, { go: true, cat: { x: 0, z: 0 }, kits, dt: 0.1 }); s = r.s; expect(r.event).toBeNull(); }
    const far = walk(trotStart(), 8, 0, true, [{ x: NOTICE_R + 40, z: 0 }]);
    expect(far.events).toEqual([]);
  });
  it('stops once she has walked the distance, and not before', () => {
    let s = { ...trotStart(), cool: 0 };
    let r = trotTick(s, { go: true, cat: { x: 0, z: 0 }, kits, dt: 0.1 });
    r = trotTick(r.s, { go: true, cat: { x: 0.2, z: 0 }, kits, dt: 0.1 });
    expect(r.event).toBe('start');
    s = r.s;
    let x = 0.2, walked = 0, stopped = false;
    for (let i = 0; i < 100 && !stopped; i++) {
      x += 0.15; walked += 0.15;
      const q = trotTick(s, { go: true, cat: { x, z: 0 }, kits, dt: 0.1 }); s = q.s;
      stopped = q.event === 'stop';
      if (!stopped) expect(walked).toBeLessThan(TROT_DIST + 0.2);
    }
    expect(stopped).toBe(true);
    expect(walked).toBeGreaterThanOrEqual(TROT_DIST - 0.01);
    expect(walked).toBeLessThan(TROT_DIST + 0.3);
    expect(s.phase).toBe('home');
  });
  it('waits out the cooldown before it trots again', () => {
    const home = trotHome({ ...trotStart(), phase: 'home' });
    expect(home.phase).toBe('idle');
    expect(home.cool).toBe(COOLDOWN);
    expect(walk(home, COOLDOWN - 2).events).toEqual([]);
    expect(walk(home, COOLDOWN + 2).events).toEqual(['start']);
  });
  it('never starts when the reaction is not allowed, and ends a trot that is cut off', () => {
    expect(walk(trotStart(), 20, 0, false).events).toEqual([]);
    const on = { ...trotStart(), cool: 0, phase: /** @type {'trot'} */ ('trot') };
    expect(trotTick(on, { go: false, cat: { x: 1, z: 0 }, kits, dt: 0.1 }).event).toBe('stop');
  });
});

describe('trotAllowed', () => {
  const base = { queen: true, mine: true, cat: { x: 1, z: 1 }, centre: { x: 0, z: 0 }, leading: false };
  it('needs the queen, her own camp, her inside it, and no lead', () => {
    expect(trotAllowed(base)).toBe(true);
    expect(trotAllowed({ ...base, queen: false })).toBe(false);
    expect(trotAllowed({ ...base, mine: false })).toBe(false);
    expect(trotAllowed({ ...base, cat: { x: 30, z: 0 } })).toBe(false);
    expect(trotAllowed({ ...base, centre: null })).toBe(false);
    expect(trotAllowed({ ...base, leading: true })).toBe(false);
  });
});
