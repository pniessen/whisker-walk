import { describe, it, expect } from 'vitest';
import { createProgression } from '../src/progression.js';
import { bankedLines } from '../src/game/walkcards.js';
import { readSource } from './helpers/readsrc.js';

const store = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const lines = (isRecord) => bankedLines({ isRecord, streak: { bonus: 0, count: 0 }, mochiArrived: false, broughtHome: null });

describe('NEW BEST is only for a walk that beats an earlier best', () => {
  it('the first walk records its score but is not announced', () => {
    const p = createProgression(store());
    const isRecord = p.recordWalkScore(12);
    expect(p.state.bestWalk).toBe(12);
    expect(isRecord).toBe(false);
    expect(lines(isRecord).best).toBeNull();
  });
  it('a later walk that beats a previous best is announced; a lower or equal one is not', () => {
    const p = createProgression(store());
    p.recordWalkScore(12);
    expect(p.recordWalkScore(5)).toBe(false);
    expect(p.recordWalkScore(12)).toBe(false);
    const isRecord = p.recordWalkScore(20);
    expect(isRecord).toBe(true);
    expect(lines(isRecord).best).toBe('NEW BEST! 🏆');
    expect(p.state.bestWalk).toBe(20);
  });
  it('the walk summary feeds the real recordWalkScore result to the card', () => {
    const src = readSource('src/game/walk.js');
    expect(src).toMatch(/const isRecord = progression\.recordWalkScore\(earned\)/);
  });
});
