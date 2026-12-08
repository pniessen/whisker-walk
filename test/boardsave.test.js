import { describe, it, expect, vi } from 'vitest';
import { memoryStorage } from '../src/safestorage.js';
import {
  isMirrored, snapshot, restoreInto, encode, decode, newest, fit, startBoardSaves, watchWrites, MIRROR_MARK, SAVE_NAME, FORMAT,
} from '../src/board/save.js';
import { classify } from '../src/savekeys.js';

// A Storage-shaped class, so watchWrites has a prototype of its own to wrap (as localStorage has Storage.prototype).
class FakeStorage {
  constructor() { this.map = new Map(); }
  get length() { return this.map.size; }
  key(i) { return [...this.map.keys()][i] ?? null; }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { this.map.set(k, String(v)); }
  removeItem(k) { this.map.delete(k); }
  clear() { this.map.clear(); }
}

/** A Board.save stand-in holding saves in memory. */
function fakeBoard(saves = []) {
  const store = new Map(saves.map((s) => [s.id, s]));
  let n = 0;
  return {
    store,
    list: vi.fn(async () => [...store.values()].map(({ data, ...meta }) => meta)),
    load: vi.fn(async (id) => store.get(id).data),
    create: vi.fn(async (description, data, playedTime, gameVersion) => {
      const meta = { id: `new${++n}`, description, playedTime, gameVersion, updatedAt: 1000 + n };
      store.set(meta.id, { ...meta, data });
      return meta;
    }),
    update: vi.fn(async (id, description, data, playedTime) => { Object.assign(store.get(id), { description, data, playedTime }); }),
  };
}

const deps = (save, storage, extra = {}) => ({ save, ready: () => true, storage, log: () => {}, reload: vi.fn(), wait: async () => {}, ...extra });

describe('Board save mirror: what travels', () => {
  it('takes every whisker-walk key except the device logs and its own mark', () => {
    expect(isMirrored('whisker-walk-save')).toBe(true);
    expect(isMirrored('whisker-walk-players')).toBe(true);
    expect(isMirrored('whisker-walk-album')).toBe(true);
    expect(isMirrored('whisker-walk-settings')).toBe(true);
    for (const k of ['whisker-walk-perf-log', 'whisker-walk-crash-log', 'whisker-walk-job-log', 'whisker-walk-perf-upload', 'whisker-walk-gl-reload', MIRROR_MARK, 'other-app', null]) {
      expect(isMirrored(k), String(k)).toBe(false);
    }
  });

  it('the mark is a kept key, so a fresh cat does not bring the old one back from the Board', () => {
    expect(classify(MIRROR_MARK)).toBe('kept');
  });

  it('round-trips the keys unchanged through the bytes the Board stores', () => {
    const a = memoryStorage();
    a.setItem('whisker-walk-save', '{"cat":"Tabby","points":36}');
    a.setItem('whisker-walk-album', 'x'.repeat(5000));
    a.setItem('whisker-walk-perf-log', '[1,2,3]');
    a.setItem('unrelated', 'no');
    const b = memoryStorage();
    expect(restoreInto(b, decode(encode(snapshot(a))))).toBe(2);
    expect(b.getItem('whisker-walk-save')).toBe('{"cat":"Tabby","points":36}');
    expect(b.getItem('whisker-walk-album')).toHaveLength(5000);
    expect(b.getItem('whisker-walk-perf-log')).toBeNull();
    expect(b.getItem('unrelated')).toBeNull();
  });

  it('refuses something that is not a snapshot of this format', () => {
    const s = memoryStorage();
    expect(restoreInto(s, null)).toBe(-1);
    expect(restoreInto(s, { format: FORMAT + 1, keys: { 'whisker-walk-save': 'x' } })).toBe(-1);
    expect(decode(new TextEncoder().encode('not json'))).toBeNull();
    expect(s.length).toBe(0);
  });

  it('picks the newest save of this game', () => {
    expect(newest([{ description: SAVE_NAME, updatedAt: 1 }, { description: SAVE_NAME, updatedAt: 5 }, { description: 'Other', updatedAt: 9 }]).updatedAt).toBe(5);
    expect(newest([])).toBeNull();
  });
});

describe('Board save mirror: start-up', () => {
  it('a fresh install with a Board save brings the cats back and reloads, writing nothing to the Board', async () => {
    const old = memoryStorage();
    old.setItem('whisker-walk-save', '{"cat":"Tabby"}');
    const board = fakeBoard([{ id: 's1', description: SAVE_NAME, updatedAt: 50, playedTime: 9, data: encode(snapshot(old)) }]);
    const storage = memoryStorage();
    storage.setItem('whisker-walk-save', '{"cat":"fresh"}'); // the new install's first screen already wrote a save
    const d = deps(board, storage);
    expect(await startBoardSaves(d)).toBeNull();
    expect(storage.getItem('whisker-walk-save')).toBe('{"cat":"Tabby"}');
    expect(storage.getItem(MIRROR_MARK)).toBe('s1');
    expect(d.reload).toHaveBeenCalledTimes(1);
    expect(board.update).not.toHaveBeenCalled();
    expect(board.create).not.toHaveBeenCalled();
  });

  it('after that reload (mark set) it mirrors instead of restoring again', async () => {
    const board = fakeBoard([{ id: 's1', description: SAVE_NAME, updatedAt: 50, playedTime: 9, data: encode({ format: FORMAT, keys: {} }) }]);
    const storage = memoryStorage();
    storage.setItem(MIRROR_MARK, 's1');
    storage.setItem('whisker-walk-save', '{"cat":"Tabby","points":40}');
    const d = deps(board, storage);
    const m = await startBoardSaves(d);
    expect(d.reload).not.toHaveBeenCalled();
    await m.flush();
    expect(board.update).not.toHaveBeenCalled(); // nothing changed yet
    m.dirty();
    await m.flush();
    expect(board.update).toHaveBeenCalledTimes(1);
    expect(decode(board.store.get('s1').data).keys['whisker-walk-save']).toBe('{"cat":"Tabby","points":40}');
  });

  it('the first install ever creates a Board save straight away', async () => {
    const board = fakeBoard();
    const storage = memoryStorage();
    storage.setItem('whisker-walk-save', '{"cat":"Tabby"}');
    const m = await startBoardSaves(deps(board, storage));
    await m.flush();
    expect(board.create).toHaveBeenCalledTimes(1);
    expect(storage.getItem(MIRROR_MARK)).toBe('new1');
    m.dirty();
    await m.flush();
    expect(board.update).toHaveBeenCalledWith('new1', SAVE_NAME, expect.any(Uint8Array), expect.any(Number), '');
  });

  it('does nothing at all when the Board save service never comes up', async () => {
    const board = fakeBoard();
    const storage = memoryStorage();
    expect(await startBoardSaves(deps(board, storage, { ready: () => false }))).toBeNull();
    expect(board.list).not.toHaveBeenCalled();
    expect(storage.getItem(MIRROR_MARK)).toBeNull();
  });

  it('a failed write stays dirty and is tried again once its wait is over', async () => {
    const board = fakeBoard([{ id: 's1', description: SAVE_NAME, updatedAt: 50, playedTime: 0, data: encode({ format: FORMAT, keys: {} }) }]);
    const storage = memoryStorage();
    storage.setItem(MIRROR_MARK, 's1');
    let now = 0;
    const m = await startBoardSaves(deps(board, storage, { clock: () => now, later: () => {} }));
    board.update.mockRejectedValueOnce(new Error('service gone'));
    m.dirty();
    await m.flush();
    now += 6000; // past the first wait (the backoff's own tests are below)
    await m.flush();
    expect(board.update).toHaveBeenCalledTimes(2);
  });
});

describe('Board save mirror: watching writes', () => {
  it('a write to a mirrored key flushes once the game is quiet; other keys and other stores do not', () => {
    vi.useFakeTimers();
    try {
      const storage = new FakeStorage();
      const other = new FakeStorage();
      const mirror = { dirty: vi.fn(), flush: vi.fn() };
      watchWrites(storage, mirror, { quietMs: 1000 });
      storage.setItem('whisker-walk-save', 'a');
      storage.setItem('whisker-walk-save', 'b');
      storage.setItem('whisker-walk-perf-log', 'c');
      other.setItem('whisker-walk-save', 'd');
      expect(storage.getItem('whisker-walk-save')).toBe('b');
      expect(mirror.dirty).toHaveBeenCalledTimes(2);
      vi.advanceTimersByTime(999);
      expect(mirror.flush).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(mirror.flush).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('leaves a plain in-memory store (and Object.prototype) alone', () => {
    const mirror = { dirty: vi.fn(), flush: vi.fn() };
    watchWrites(memoryStorage(), mirror);
    expect(/** @type {any} */ (Object.prototype).setItem).toBeUndefined();
  });
});

describe('Board save mirror: more than one player', () => {
  it('a snapshot of the raw store carries every player (their keys end in .p2, .p3)', () => {
    const raw = memoryStorage();
    raw.setItem('whisker-walk-players', '{"v":1,"active":"p2","players":[{"id":"p1"},{"id":"p2"}]}');
    raw.setItem('whisker-walk-save', '{"cat":"Tabby"}');
    raw.setItem('whisker-walk-save.p2', '{"cat":"Static"}');
    const back = memoryStorage();
    restoreInto(back, decode(encode(snapshot(raw))));
    expect(back.getItem('whisker-walk-save')).toBe('{"cat":"Tabby"}');
    expect(back.getItem('whisker-walk-save.p2')).toBe('{"cat":"Static"}');
    expect(JSON.parse(back.getItem('whisker-walk-players')).active).toBe('p2');
  });
});

describe('Board save mirror: device-only keys, size limit, backoff', () => {
  it('the half-finished walk note stays on the device, for every player', () => {
    for (const k of ['whisker-walk-resume', 'whisker-walk-resume.p2', 'whisker-walk-adapt', 'whisker-walk-mochi-log', 'whisker-walk-telemetry']) expect(isMirrored(k)).toBe(false);
    expect(isMirrored('whisker-walk-save')).toBe(true);
    expect(isMirrored('whisker-walk-album')).toBe(true);
  });
  const filled = (albumKb) => {
    const s = new FakeStorage();
    s.setItem('whisker-walk-save', '{"cat":"Tabby"}');
    s.setItem('whisker-walk-album', 'x'.repeat(albumKb * 1024));
    s.setItem('whisker-walk-album.p2', 'y'.repeat(albumKb * 1024));
    return s;
  };
  it('fit keeps everything when it is small, drops only the photos when it is big, flags cats that cannot fit', () => {
    const s = filled(10);
    expect(fit(s, 1024 * 1024)).toMatchObject({ trimmed: false, over: false });
    const lean = fit(s, 10 * 1024);
    expect(lean).toMatchObject({ trimmed: true, over: false });
    const keys = Object.keys(decode(lean.bytes).keys);
    expect(keys).toEqual(['whisker-walk-save']);
    expect(fit(s, 5)).toMatchObject({ trimmed: true, over: true });
  });
  it('a too-big blob is written without the photos, once logged, and never loses the cats', async () => {
    const board = fakeBoard();
    board.getMaxDataSize = () => 10 * 1024;
    board.getMaxAppStorageSize = () => 64 * 1024;
    const log = vi.fn();
    const m = await startBoardSaves(deps(board, filled(10), { log }));
    await m.flush(); await m.flush();
    const saved = decode(board.store.get('new1').data);
    expect(Object.keys(saved.keys)).toEqual(['whisker-walk-save']);
    expect(log.mock.calls.filter((c) => String(c[0]).includes('too big'))).toHaveLength(1);
  });
  it('cats that alone are over the limit are not written (no endless failing)', async () => {
    const board = fakeBoard();
    board.getMaxDataSize = () => 4;
    const m = await startBoardSaves(deps(board, filled(1)));
    await m.flush();
    expect(board.create).not.toHaveBeenCalled();
  });
  it('failed writes back off, give up after a bounded number, and Quit still tries', async () => {
    const board = fakeBoard([{ id: 'a', description: SAVE_NAME, updatedAt: 5, playedTime: 0, data: encode({ format: FORMAT, keys: {} }) }]);
    board.update = vi.fn(async () => { throw new Error('full'); });
    let now = 0;
    const timers = [];
    const log = vi.fn();
    const storage = filled(0);
    storage.setItem(MIRROR_MARK, 'a');
    const m = await startBoardSaves(deps(board, storage, { clock: () => now, log, later: (fn, ms) => timers.push([fn, ms]) }));
    m.dirty();
    await m.flush();
    expect(board.update).toHaveBeenCalledTimes(1);
    await m.flush(); // still inside the wait
    expect(board.update).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 20; i++) { now += 400000; await m.flush(); }
    expect(board.update.mock.calls.length).toBeLessThanOrEqual(9);
    const calls = board.update.mock.calls.length;
    expect(log.mock.calls.filter((c) => String(c[0]).includes('Board save failed'))).toHaveLength(2); // the first and the give-up, not every one
    await m.flush(true); // Quit
    expect(board.update.mock.calls.length).toBe(calls + 1);
  });
});
