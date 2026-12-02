import { describe, it, expect } from 'vitest';
import { safeStorage, memoryStorage } from '../src/safestorage.js';
import { readCatKey } from '../src/catkey.js';

describe('safeStorage', () => {
  it('hands back the real localStorage when the browser gives it out', () => {
    const real = memoryStorage();
    expect(safeStorage({ localStorage: /** @type {any} */ (real) })).toBe(real);
  });

  it('falls back to a working in-memory store when reading the property throws', () => {
    const win = { get localStorage() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } };
    const s = safeStorage(/** @type {any} */ (win));
    s.setItem('a', '1');
    expect(s.getItem('a')).toBe('1');
    expect(s.getItem('missing')).toBeNull();
    s.removeItem('a');
    expect(s.getItem('a')).toBeNull();
  });

  it('falls back when there is no storage at all', () => {
    expect(() => safeStorage(/** @type {any} */ ({})).setItem('k', 'v')).not.toThrow();
    expect(() => safeStorage(undefined)).not.toThrow();
  });

  it('keeps the cat key steady for the session when storage is unavailable', () => {
    const win = { get localStorage() { throw new Error('denied'); } };
    const s = safeStorage(/** @type {any} */ (win));
    const first = readCatKey(s).id;
    expect(first).toBeTruthy();
    expect(readCatKey(s).id).toBe(first);
  });

  it('the in-memory store behaves like Storage: key, length, clear, string values', () => {
    const m = memoryStorage();
    m.setItem('x', /** @type {any} */ (5));
    m.setItem('y', 'b');
    expect(m.length).toBe(2);
    expect(m.getItem('x')).toBe('5');
    expect(m.key(1)).toBe('y');
    m.clear();
    expect(m.length).toBe(0);
  });
});
