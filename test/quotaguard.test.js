import { describe, it, expect } from 'vitest';
import { installQuotaGuard, thinAlbum } from '../src/quotaguard.js';

// A Storage-shaped class with a byte quota; the guard patches its prototype like it does the browser's.
function fake(quota) {
  class FakeStorage {
    constructor() { this.m = new Map(); }
    get length() { return this.m.size; }
    key(i) { return [...this.m.keys()][i] ?? null; }
    getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
    removeItem(k) { this.m.delete(k); }
    setItem(k, v) {
      let used = 0;
      for (const [kk, vv] of this.m) if (kk !== k) used += kk.length + vv.length;
      if (used + k.length + String(v).length > quota) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; }
      this.m.set(k, String(v));
    }
  }
  const s = new FakeStorage();
  installQuotaGuard(s);
  return s;
}
const album = (n, size = 100) => JSON.stringify({ version: 1, photos: Array.from({ length: n }, (_, i) => ({ key: 'k' + i, label: '', area: '', thumb: 'data:image/jpeg;base64,' + 'x'.repeat(size) })) });

describe('quota guard', () => {
  it('a save survives a full album: the album is what is trimmed', () => {
    const s = fake(6000);
    s.setItem('whisker-walk-album', album(24, 200));
    s.setItem('whisker-walk-save', JSON.stringify({ v: 1, paws: 1 }));
    const save = JSON.stringify({ v: 1, paws: 2, pad: 'y'.repeat(2300) });
    s.setItem('whisker-walk-save', save);
    expect(s.getItem('whisker-walk-save')).toBe(save);
    expect(JSON.parse(s.getItem('whisker-walk-album')).photos.length).toBeLessThan(24);
  });
  it('logs and save copies go before photos; settings and save are never removed', () => {
    const s = fake(4000);
    s.setItem('whisker-walk-perf-log', 'p'.repeat(1000));
    s.setItem('whisker-walk-crash-log', 'c'.repeat(500));
    s.setItem('whisker-walk-save.before-reset', 'b'.repeat(800));
    s.setItem('whisker-walk-album', album(5, 100));
    s.setItem('whisker-walk-settings', '{"a":1}');
    s.setItem('whisker-walk-save', 'S'.repeat(900));
    const before = JSON.parse(s.getItem('whisker-walk-album')).photos.length;
    s.setItem('whisker-walk-save', 'T'.repeat(2300));
    expect(s.getItem('whisker-walk-save')).toBe('T'.repeat(2300));
    expect(s.getItem('whisker-walk-perf-log')).toBeNull();
    expect(s.getItem('whisker-walk-save.before-reset')).toBeNull();
    expect(s.getItem('whisker-walk-settings')).toBe('{"a":1}');
    expect(JSON.parse(s.getItem('whisker-walk-album')).photos.length).toBe(before);
  });
  it('settings win over a full album too', () => {
    const s = fake(3000);
    s.setItem('whisker-walk-album', album(10, 200));
    s.setItem('whisker-walk-settings', 'z'.repeat(1000));
    expect(s.getItem('whisker-walk-settings')).toHaveLength(1000);
  });
  it('writing an album that is too big trims its own oldest photos', () => {
    const s = fake(2500);
    s.setItem('whisker-walk-album', album(24, 200));
    const photos = JSON.parse(s.getItem('whisker-walk-album')).photos;
    expect(photos.length).toBeGreaterThan(0);
    expect(photos.length).toBeLessThan(24);
    expect(photos[photos.length - 1].key).toBe('k23');
  });
  it('other errors and other keys pass through; a hopeless write still throws', () => {
    const s = fake(100);
    expect(() => s.setItem('other', 'x'.repeat(500))).toThrow();
    expect(() => s.setItem('whisker-walk-save', 'x'.repeat(500))).toThrow();
  });
  it('thinAlbum drops oldest photos and keeps the format', () => {
    const t = JSON.parse(thinAlbum(album(24)));
    expect(t.version).toBe(1);
    expect(t.photos.map((p) => p.key)[0]).toBe('k12');
    expect(thinAlbum('not json')).toBeNull();
  });
});
