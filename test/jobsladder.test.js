import { describe, it, expect } from 'vitest';
import { createLadder, LADDER } from '../src/jobs/ladder.js';

describe('ladder', () => {
  it('constants', () => expect(LADDER).toEqual({ rung1: 40, rung2: 90, closer: 3 }));
  it('39.9 s is rung 0, 40 s is rung 1', () => {
    const l = createLadder();
    expect(l.tick(39.9, {})).toBe(0);
    expect(l.tick(0.1, {})).toBe(1);
    expect(l.rung).toBe(1);
  });
  it('90 s moving stays 1, stopped goes 2', () => {
    const l = createLadder();
    expect(l.tick(90, { playerMoving: true })).toBe(1);
    expect(l.tick(0, { playerMoving: false })).toBe(2);
  });
  it('90 s stopped from the start reaches 2', () => {
    const l = createLadder();
    l.tick(40, {});
    expect(l.tick(50, { playerMoving: false })).toBe(2);
  });
  it('paused time does not count', () => {
    const l = createLadder();
    expect(l.tick(100, { paused: true })).toBe(0);
    expect(l.tick(39, {})).toBe(0);
  });
  it('progress resets to 0, even from rung 3', () => {
    const l = createLadder();
    l.tick(50, {});
    expect(l.tick(1, { progressed: true })).toBe(0);
    l.ask();
    expect(l.tick(1, { progressed: true })).toBe(0);
    expect(l.rung).toBe(0);
  });
  it('ask returns 3 and sticks until reset', () => {
    const l = createLadder();
    expect(l.ask()).toBe(3);
    expect(l.rung).toBe(3);
    expect(l.tick(1, {})).toBe(3);
    l.reset();
    expect(l.rung).toBe(0);
    expect(l.tick(0, {})).toBe(0);
  });
  it('bad dt counts as 0', () => {
    const l = createLadder();
    l.tick(NaN, {}); l.tick(-5, {}); l.tick(Infinity, {}); l.tick(undefined, {});
    expect(l.rung).toBe(0);
    expect(l.tick(39.9, {})).toBe(0);
  });
  it('custom thresholds', () => {
    const l = createLadder({ rung1: 1, rung2: 2 });
    expect(l.tick(1, {})).toBe(1);
    expect(l.tick(1, {})).toBe(2);
  });
  it('stopping after rung 1 reaches rung 2 at 90 s over several ticks', () => {
    const l = createLadder();
    expect(l.tick(40, { playerMoving: true })).toBe(1);
    expect(l.tick(30, { playerMoving: true })).toBe(1);
    expect(l.tick(10, { playerMoving: false })).toBe(1);
    expect(l.tick(10, { playerMoving: false })).toBe(2);
  });
});
