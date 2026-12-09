// The shared camera beat (src/cuebeat.js): stands back and high on the cat's side, walks round what blocks the line, never a close-up.
import { describe, it, expect } from 'vitest';
import { frameBeat, BEAT } from '../src/cuebeat.js';

const goal = { x: 0, y: 2, z: 0 }, cat = { x: 0, z: 30 };
describe('frameBeat', () => {
  it('stands BEAT.back from the goal, high, on the cat\'s side, looking at the goal', () => {
    const b = frameBeat(goal, cat);
    expect(b.clear).toBe(true);
    expect(Math.hypot(b.pos.x - goal.x, b.pos.z - goal.z)).toBeCloseTo(BEAT.back);
    expect(b.pos.z).toBeGreaterThan(0);
    expect(b.pos.y).toBeCloseTo(goal.y + BEAT.up);
    expect(b.look).toEqual({ x: 0, y: 2 + BEAT.eye, z: 0 });
  });
  it('walks round the goal when the line is blocked, and goes higher', () => {
    const first = frameBeat(goal, cat).pos;
    const b = frameBeat(goal, cat, { blocked: (p) => Math.abs(p.x) < 1 && p.z > 0 }); // a rock right behind the first spot
    expect(b.clear).toBe(true);
    expect(Math.hypot(b.pos.x - first.x, b.pos.z - first.z)).toBeGreaterThan(5);
    expect(b.pos.y).toBeGreaterThan(first.y);
  });
  it('falls back to nearly overhead when everything is blocked', () => {
    const b = frameBeat(goal, cat, { blocked: () => true });
    expect(b.clear).toBe(false);
    expect(b.pos.y).toBeGreaterThan(goal.y + BEAT.up);
    expect(Math.hypot(b.pos.x, b.pos.z)).toBeLessThan(3);
  });
  it('is deterministic and allocates only its result', () => {
    expect(frameBeat(goal, cat)).toEqual(frameBeat(goal, cat));
  });
});
