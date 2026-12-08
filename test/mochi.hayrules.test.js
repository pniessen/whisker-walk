// The Hayloft's rules (src/placestory/mochi/hayrules.js): the goat's clock, and Mochi's four hops a beat behind the cat.
import { describe, it, expect } from 'vitest';
import * as R from '../src/placestory/mochi/hayrules.js';

const DT = 0.05;
// runs `secs`, with the cat on `landing`; returns the events
function run(climb, clock, secs, landing, onEvent) {
  const evs = [];
  for (let t = 0; t < secs; t += DT) {
    climb.catAt(landing());
    clock.update(DT);
    const e = climb.update(DT, clock.shuddering());
    clock.help(climb.worst());
    if (e) { evs.push(e); onEvent?.(e); }
  }
  return evs;
}

describe('the goat clock', () => {
  it('rests, tells (backs up and lowers its head), butts and shakes the stack, then rests again', () => {
    const c = R.createGoatClock();
    const seen = [];
    for (let t = 0; t < 12; t += DT) { const e = c.update(DT); if (e) seen.push([e, +t.toFixed(2)]); if (c.shuddering()) seen.push('shake'); }
    const names = seen.filter((x) => Array.isArray(x)).map((x) => x[0]);
    expect(names.slice(0, 4)).toEqual(['tell', 'butt', 'tell', 'butt']);
    expect(seen.includes('shake')).toBe(true);
    expect(seen[0][1]).toBeGreaterThan(R.REST_S - 0.1); // the first tell comes after a rest
    expect(c.s.butts).toBe(2);
  });
  it('the tell comes before the butt by TELL_S, and the shudder lasts BUTT_S', () => {
    const c = R.createGoatClock();
    let tellAt = 0; let buttAt = 0; let endAt = 0; let t = 0;
    for (; t < 12 && !endAt; t += DT) {
      const e = c.update(DT);
      if (e === 'tell') tellAt = t;
      if (e === 'butt') buttAt = t;
      if (buttAt && !c.shuddering()) endAt = t;
    }
    expect(buttAt - tellAt).toBeCloseTo(R.TELL_S, 1);
    expect(endAt - buttAt).toBeCloseTo(R.BUTT_S, 1);
  });
  it('silent help: after three tumbles at one landing it waits longer, after six it wanders off', () => {
    const c = R.createGoatClock();
    c.help(2); expect(c.s.wait).toBe(1);
    c.help(3); expect(c.s.wait).toBe(R.WAIT_LONGER);
    expect(c.s.phase).not.toBe('away');
    c.help(6); expect(['away', 'tell', 'butt']).toContain(c.s.phase); // (it goes at the next rest)
    for (let i = 0; i < 400; i++) { c.update(DT); c.help(6); }
    expect(c.s.phase).toBe('away');
    expect(c.shuddering()).toBe(false);
    expect(c.update(5)).toBeNull(); // (it never butts again)
  });
});

describe('Mochi’s four hops', () => {
  it('a beat behind the cat: one hop for each landing the cat reaches, and the last is the loft', () => {
    const climb = R.createClimb();
    const clock = R.createGoatClock();
    clock.s.phase = 'away'; // (no goat: nothing shakes)
    let at = -1;
    const evs = [];
    for (let t = 0; t < 20; t += DT) {
      if (t > 0.5 && at < 0) at = 0;
      if (t > 3 && at < 1) at = 1;
      if (t > 5 && at < 2) at = 2;
      if (t > 7 && at < 3) at = 3;
      climb.catAt(at);
      const e = climb.update(DT, false);
      if (e) evs.push([e, +t.toFixed(1)]);
    }
    expect(evs.map((e) => e[0])).toEqual(['hop', 'landed', 'hop', 'landed', 'hop', 'landed', 'hop', 'done']);
    expect(evs[0][1] - 0.5).toBeGreaterThanOrEqual(R.BEAT_S - 0.1); // (a beat behind the cat's own hop)
    expect(climb.s.at).toBe(3);
    expect(climb.clean()).toBe(true);
  });
  it('a hop in the air when the stack shudders ends in the soft hay: she is back at the foot, and it counts', () => {
    const climb = R.createClimb();
    climb.catAt(0);
    let e = null;
    for (let t = 0; t < 1 && e !== 'hop'; t += DT) e = climb.update(DT, false);
    expect(e).toBe('hop');
    expect(climb.update(DT, true)).toBe('tumble');
    expect(climb.s.tumbles[0]).toBe(1);
    expect(climb.clean()).toBe(false);
    const evs = [];
    for (let t = 0; t < 4; t += DT) { const x = climb.update(DT, false); if (x) evs.push(x); }
    expect(evs).toEqual(['popped']);
    expect(climb.s.at).toBe(-1); // (the climb restarts at the foot)
    expect(climb.s.phase).toBe('wait');
    // the cat is still up on the first landing: she does not hop again on her own
    climb.catAt(0);
    for (let t = 0; t < 2; t += DT) expect(climb.update(DT, false)).toBeNull();
    // the cat comes down and goes up again: that is a fresh hop for her
    climb.catAt(-1); climb.catAt(0);
    const again = [];
    for (let t = 0; t < 2; t += DT) { const x = climb.update(DT, false); if (x) again.push(x); }
    expect(again).toEqual(['hop', 'landed']);
  });
  it('the child who hops just after a butt gets all four landings clean; one who hops into the tell may not', () => {
    // the goat: rest 3.4, tell 1.8, butt 0.5. The cat hops the moment each shudder ends.
    const climb = R.createClimb(); const clock = R.createGoatClock();
    let at = -1; let after = 0;
    for (let t = 0; t < 60 && climb.s.at < 3; t += DT) {
      const e = clock.update(DT);
      if (clock.s.phase === 'rest' && clock.s.t < DT * 1.5 && at < 3 && climb.s.phase === 'wait' && climb.s.queue.length === 0) at += 1; // just after a butt: one landing
      if (e === 'butt') after = t;
      climb.catAt(at);
      climb.update(DT, clock.shuddering());
    }
    void after;
    expect(climb.s.at).toBe(3);
    expect(climb.clean()).toBe(true);
  });
  it('the cat going down brings her down after it', () => {
    const climb = R.createClimb();
    climb.catAt(0);
    for (let t = 0; t < 1.5; t += DT) climb.update(DT, false);
    expect(climb.s.at).toBe(0);
    climb.catAt(-1);
    const evs = [];
    for (let t = 0; t < 2; t += DT) { const e = climb.update(DT, false); if (e) evs.push(e); }
    expect(evs).toEqual(['down']);
    expect(climb.s.at).toBe(-1);
  });
  it('there are four landings, as the cat’s own bale route has', () => { expect(R.LANDINGS).toBe(4); });
});
