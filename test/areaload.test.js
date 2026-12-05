import { describe, it, expect, vi, afterEach } from 'vitest';
import { createAreaLoader, AreaLoadError, AREA_LOAD_TIMEOUT_MS } from '../src/game/areaload.js';

afterEach(() => { vi.useRealTimers(); });

describe('the area loader', () => {
  it('loads once, joins a load in flight, then answers loaded()', async () => {
    let release; const pack = { id: 'a', world: {}, life: {} };
    const a = vi.fn(() => new Promise((r) => { release = () => r(pack); }));
    const loader = createAreaLoader({ loaders: { a } });
    expect(loader.loaded('a')).toBeNull();
    const p1 = loader.ensure('a'); const p2 = loader.ensure('a');
    expect(a).toHaveBeenCalledTimes(1);
    release();
    expect(await p1).toBe(pack); expect(await p2).toBe(pack);
    expect(loader.loaded('a')).toBe(pack);
    expect(await loader.ensure('a')).toBe(pack);
    expect(a).toHaveBeenCalledTimes(1);
  });
  it('forgets a failed load, so the next ensure tries again', async () => {
    const boom = new Error('offline'); const pack = { id: 'a', world: {}, life: {} };
    const a = vi.fn().mockRejectedValueOnce(boom).mockResolvedValueOnce(pack);
    const loader = createAreaLoader({ loaders: { a } });
    const err = await loader.ensure('a').catch((e) => e);
    expect(err).toBeInstanceOf(AreaLoadError);
    expect(err.kind).toBe('failed'); expect(err.areaId).toBe('a'); expect(err.cause).toBe(boom);
    expect(loader.loaded('a')).toBeNull();
    expect(await loader.ensure('a')).toBe(pack);
    expect(a).toHaveBeenCalledTimes(2);
  });
  it('an unknown place is refused without a load', async () => {
    const a = vi.fn();
    const loader = createAreaLoader({ loaders: { a } });
    const err = await loader.ensure('nowhere').catch((e) => e);
    expect(err).toBeInstanceOf(AreaLoadError); expect(err.kind).toBe('unknown');
    expect(a).not.toHaveBeenCalled();
  });
  it('gives up after AREA_LOAD_TIMEOUT_MS, and keeps a pack that arrives late', async () => {
    vi.useFakeTimers();
    let release; const pack = { id: 'a', world: {}, life: {} };
    const a = vi.fn(() => new Promise((r) => { release = () => r(pack); }));
    const loader = createAreaLoader({ loaders: { a } });
    const p = loader.ensure('a').catch((e) => e);
    await vi.advanceTimersByTimeAsync(AREA_LOAD_TIMEOUT_MS);
    const err = await p;
    expect(err).toBeInstanceOf(AreaLoadError); expect(err.kind).toBe('timeout');
    release(); await vi.advanceTimersByTimeAsync(0);
    expect(loader.loaded('a')).toBe(pack);
    expect(await loader.ensure('a')).toBe(pack);
    expect(a).toHaveBeenCalledTimes(1);
  });
  it('a late settlement of a timed-out load does not drop a newer load in flight', async () => {
    vi.useFakeTimers();
    // Load #1 fails late (a late success would be cached, which hides the race).
    const releases = []; const packs = [{ id: 'a', n: 1 }, { id: 'a', n: 2 }];
    const a = vi.fn(() => new Promise((r, rej) => { const n = releases.length; releases.push(n === 0 ? () => rej(new Error('late')) : () => r(packs[n])); }));
    const loader = createAreaLoader({ loaders: { a } });
    const p1 = loader.ensure('a').catch((e) => e);
    await vi.advanceTimersByTimeAsync(AREA_LOAD_TIMEOUT_MS);
    expect((await p1).kind).toBe('timeout');
    const p2 = loader.ensure('a');
    expect(a).toHaveBeenCalledTimes(2);
    releases[0](); await vi.advanceTimersByTimeAsync(0);
    const p3 = loader.ensure('a');
    expect(a).toHaveBeenCalledTimes(2);
    expect(loader.loaded('a')).toBeNull();
    releases[1](); await p2; await p3;
  });
  it('a timed-out load that later rejects leaves nothing unhandled, nothing loaded, and a retry', async () => {
    vi.useFakeTimers();
    const unhandled = vi.fn(); process.on('unhandledRejection', unhandled);
    try {
      let fail; const pack = { id: 'a' };
      const a = vi.fn().mockImplementationOnce(() => new Promise((_, rej) => { fail = rej; })).mockResolvedValueOnce(pack);
      const loader = createAreaLoader({ loaders: { a } });
      const p = loader.ensure('a').catch((e) => e);
      await vi.advanceTimersByTimeAsync(AREA_LOAD_TIMEOUT_MS);
      expect((await p).kind).toBe('timeout');
      fail(new Error('late')); await vi.advanceTimersByTimeAsync(0);
      vi.useRealTimers(); await new Promise((r) => setTimeout(r, 0));
      expect(unhandled).not.toHaveBeenCalled();
      expect(loader.loaded('a')).toBeNull();
      expect(await loader.ensure('a')).toBe(pack);
      expect(a).toHaveBeenCalledTimes(2);
    } finally { process.off('unhandledRejection', unhandled); }
  });
  it('prefetch never throws and never rejects', async () => {
    const a = vi.fn().mockRejectedValue(new Error('offline'));
    const loader = createAreaLoader({ loaders: { a } });
    expect(loader.prefetch('a')).toBeUndefined();
    expect(loader.prefetch('nowhere')).toBeUndefined();
    await new Promise((r) => setTimeout(r, 0));
    expect(a).toHaveBeenCalledTimes(1);
  });
  // Review 2026-11-27, F6.
  it('a failed prefetch is fetched again, once, when the connection comes back', async () => {
    const pack = { id: 'a', world: {}, life: {} };
    const a = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(pack);
    let online = null;
    const onOnline = vi.fn((fn) => { online = fn; });
    const loader = createAreaLoader({ loaders: { a }, onOnline });
    loader.prefetch('a');
    await vi.waitFor(() => expect(onOnline).toHaveBeenCalledTimes(1));
    expect(loader.loaded('a')).toBeNull();
    online();
    await vi.waitFor(() => expect(loader.loaded('a')).toBe(pack));
    online(); // nothing left to fetch
    expect(a).toHaveBeenCalledTimes(2);
  });
  it('an optional prefetch is skipped when the device saves data; a needed one is not', async () => {
    const pack = { id: 'a', world: {}, life: {} };
    const big = vi.fn(async () => pack); const home = vi.fn(async () => pack);
    const loader = createAreaLoader({ loaders: { big, home }, saveData: () => true, onOnline: () => {} });
    loader.prefetch('big', { optional: true });
    loader.prefetch('home');
    expect(big).not.toHaveBeenCalled();
    expect(home).toHaveBeenCalledTimes(1);
    expect(await loader.ensure('big')).toBe(pack); // going there still loads it
    const normal = createAreaLoader({ loaders: { big }, saveData: () => false, onOnline: () => {} });
    normal.prefetch('big', { optional: true });
    expect(big).toHaveBeenCalledTimes(2);
  });
  it('ensureAll loads every id', async () => {
    const loaders = { a: async () => ({ id: 'a' }), b: async () => ({ id: 'b' }) };
    const loader = createAreaLoader({ loaders });
    expect((await loader.ensureAll()).map((p) => p.id)).toEqual(['a', 'b']);
  });
});
