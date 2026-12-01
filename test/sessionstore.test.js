import { describe, it, expect } from 'vitest';
import { createSessionStore } from '../src/game/session.js';

describe('createSessionStore', () => {
  it('starts empty and holds what set() gives it', () => {
    const store = createSessionStore();
    expect(store.get()).toBeNull();
    const s = { areaId: 'meadow' };
    store.set(s);
    expect(store.get()).toBe(s);
  });

  it('isCurrent is true only for the live session, so a late callback sees a finished walk as stale', () => {
    const store = createSessionStore();
    const first = {};
    const second = {};
    store.set(first);
    expect(store.isCurrent(first)).toBe(true);
    store.set(null);
    expect(store.isCurrent(first)).toBe(false);
    store.set(second);
    expect(store.isCurrent(first)).toBe(false);
    expect(store.isCurrent(second)).toBe(true);
  });

  it('onChange hears every set with (next, prev) and stops after unsubscribe', () => {
    const store = createSessionStore();
    const seen = [];
    const off = store.onChange((next, prev) => seen.push([next, prev]));
    const s = {};
    store.set(s);
    store.set(null);
    off();
    store.set({});
    expect(seen).toEqual([[s, null], [null, s]]);
  });
});
