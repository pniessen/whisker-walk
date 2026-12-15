// The save guard (2026-12-09 audit): a linked device never pushes a fresh or stripped save over a
// good cloud save.
//   1. A device that starts fresh (its save failed to load, a newer version's save it must keep, or
//      another tab took over) neither catches up nor pushes, and a failed load forgets the sync base
//      so the next page load merges the cloud in rather than writing over it. The same for a linked
//      device whose save key has vanished.
//   2. A save newer only by its format number is kept untouched on the device (played in memory,
//      never written), and nothing is pushed while this device holds a save of a higher format.
// A fake cloud with revisions, real progressions over fake storage. Nothing here reaches a network.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createCloudSync } from '../src/game/cloudsync.js';
import { SYNCBASE_KEY, readBase } from '../src/game/catsync.js';
import { createProgression, sanitizeSave } from '../src/progression.js';
import { SAVE_FORMAT } from '../src/saveformat.js';
import { memoryStorage } from './helpers/storage.js';

const KEY = 'whisker-walk-save';
const CODE = 'PLUM-OTTER-CROW-42';
const SECRET = 'row-secret-of-the-cat';
const GOOD = () => JSON.parse(JSON.stringify(sanitizeSave({ version: 4, lifetimePoints: 500, points: 120, petName: 'Pickle' })));

// One cloud row at revision 4 holding the good save; every write is counted.
function server() {
  const s = { rev: 4, payload: { save: GOOD(), savedAt: 1000 }, calls: /** @type {any[]} */ ([]), writes: 0 };
  s.cloud = {
    peekSave: async () => { s.calls.push('peek'); return { status: 'ok', rev: s.rev, lifetime: s.payload.save.lifetimePoints }; },
    syncSave: async (_code, _secret, baseRev, payload) => {
      s.calls.push({ fn: 'sync', baseRev });
      if (baseRev !== s.rev) return { status: 'merge', rev: s.rev, payload: JSON.parse(JSON.stringify(s.payload)) };
      s.payload = JSON.parse(JSON.stringify(payload)); s.rev += 1; s.writes += 1;
      return { status: 'ok', rev: s.rev };
    },
    saveToCloud: async (_code, _secret, payload) => { s.calls.push('upsert'); s.payload = JSON.parse(JSON.stringify(payload)); s.writes += 1; return 'updated'; },
    loadFromCloud: async () => { s.calls.push('load'); return { payload: JSON.parse(JSON.stringify(s.payload)), secret: SECRET, lifetime: s.payload.save.lifetimePoints }; },
  };
  return s;
}

// A linked device whose base matches the cloud (rev 4), with `raw` already on its save key.
function storageWith(raw) {
  const st = memoryStorage({}, { removeItem: true, expose: 'm' });
  st.setItem('whisker-walk-cloudcode', CODE); st.setItem('whisker-walk-cloudsecret', SECRET);
  st.setItem(SYNCBASE_KEY, JSON.stringify({ rev: 4, pending: false, code: CODE }));
  if (raw !== null) st.setItem(KEY, raw);
  return st;
}
function device(srv, st) {
  const progression = createProgression(st);
  const dev = { toasts: /** @type {string[]} */ ([]), st, progression };
  dev.sync = createCloudSync({
    MP: true, supabaseUrl: 'u', supabaseAnonKey: 'k', storage: st, progression,
    album: { serialize: () => ({ version: 1, photos: [] }), replaceFromPayload() {} },
    cloudToast: (t) => dev.toasts.push(t), makeCloud: () => srv.cloud,
  }).sync;
  return dev;
}
// Everything a linked device does on its own and on a tap: open, a walk's end, Sync now.
async function everySync(dev) {
  await dev.sync.catchUp();
  dev.sync.autoSync();
  await new Promise((r) => setTimeout(r, 20));
  return dev.sync.syncNow();
}

let warn;
beforeEach(() => { warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { warn.mockRestore(); });

describe('a device that starts fresh never pushes over the cloud', () => {
  it('a save that failed to load: no catch-up, no push, the cloud keeps the good save', async () => {
    const srv = server();
    const dev = device(srv, storageWith('{not json'));
    expect(dev.progression.state.lifetimePoints).toBe(0); // it plays fresh
    dev.progression.addPoints(3);
    const r = await everySync(dev);
    expect(r.ok).toBe(false);
    expect(srv.writes).toBe(0);
    expect(srv.calls.filter((c) => c !== 'peek' && c !== 'load')).toEqual([]);
    expect(srv.payload.save.lifetimePoints).toBe(500);
  });
  it('a failed load forgets the sync base, so the next page load merges the cloud in', async () => {
    const srv = server();
    const st = storageWith('{not json');
    const dev = device(srv, st);
    expect(readBase(st).rev).toBe(null);
    dev.progression.addPoints(3); // the fresh save is written: the next load reads it
    const next = device(srv, st);
    expect(await next.sync.catchUp()).toBe('caught');
    expect(next.progression.state.lifetimePoints).toBe(500); // the larger of each counter, not the fresh one
    expect(srv.payload.save.lifetimePoints).toBe(500);
  });
  it('a newer version\'s save on the device (kept, not written): no catch-up, no push', async () => {
    const srv = server();
    const newer = JSON.stringify({ ...GOOD(), version: 5, lifetimePoints: 900 });
    const dev = device(srv, storageWith(newer));
    await everySync(dev);
    expect(srv.writes).toBe(0);
    expect(srv.payload.save.lifetimePoints).toBe(500);
    expect(dev.st.getItem(KEY)).toBe(newer);
  });
  it('another tab took over (standDown): this one sends nothing more', async () => {
    const srv = server();
    const dev = device(srv, storageWith(JSON.stringify(GOOD())));
    dev.progression.standDown();
    dev.progression.addPoints(3);
    const r = await everySync(dev);
    expect(r.ok).toBe(false);
    expect(srv.writes).toBe(0);
    expect(srv.calls.filter((c) => c !== 'peek')).toEqual([]);
  });
  it('a save that loaded well still syncs as always', async () => {
    const srv = server();
    const dev = device(srv, storageWith(JSON.stringify(GOOD())));
    dev.progression.addPoints(3);
    const r = await everySync(dev);
    expect(r.ok).toBe(true);
    expect(srv.payload.save.lifetimePoints).toBe(503);
  });
});

describe('a linked device whose save key has vanished', () => {
  it('plays fresh and held: no catch-up, no push, the cloud keeps the good save', async () => {
    const srv = server();
    const st = storageWith(null);
    const dev = device(srv, st);
    dev.progression.addPoints(3); // writes the fresh save: the hold stays for this page
    const r = await everySync(dev);
    expect(srv.writes).toBe(0);
    expect(srv.payload.save.lifetimePoints).toBe(500);
    expect(r.ok).toBe(false);
    expect(readBase(st).rev).toBe(null);
  });
  it.each([['after play', 3], ['with no play at all', 0]])('the next page load merges the cloud in, %s', async (_when, paws) => {
    const srv = server();
    const st = storageWith(null);
    const first = device(srv, st);
    if (paws) first.progression.addPoints(paws);
    const next = device(srv, st);
    expect(next.progression.syncHeld).toBe(false);
    expect(await next.sync.catchUp()).toBe('caught');
    for (const save of [next.progression.state, JSON.parse(st.getItem(KEY)), srv.payload.save]) {
      expect(save.petName).toBe('Pickle');
      expect(save.lifetimePoints).toBe(500);
    }
  });
  it('the next page load takes the cloud\'s choices, not the fresh save\'s defaults', async () => {
    const srv = server();
    const chosen = {
      equipped: { cat: 'black', collar: 'bell' }, area: 'park', den: { owned: ['rug'], placed: { 'rug-spot': 'rug' } },
      mapMode: 'turn', wordSet: 'on',
    };
    srv.payload.save = JSON.parse(JSON.stringify(sanitizeSave({
      ...GOOD(), ...chosen, changedAt: Date.now() - 1000,
      unlocked: { cats: ['tabby', 'black'], accessories: ['bell'], areas: ['park'] },
    })));
    const st = storageWith(null);
    device(srv, st); // held: the fresh save is written, nothing is sent
    const next = device(srv, st);
    expect(next.progression.state.changedAt).toBe(0);
    expect(await next.sync.catchUp()).toBe('caught');
    for (const save of [next.progression.state, JSON.parse(st.getItem(KEY)), srv.payload.save]) {
      expect(save).toMatchObject({ ...chosen, points: 120, lifetimePoints: 500 });
    }
  });
  it('a device with no link and no base is not held and saves as before', () => {
    const st = memoryStorage({}, { removeItem: true });
    const p = createProgression(st);
    expect(p.syncHeld).toBe(false);
    expect(st.getItem(KEY)).toBe(null); // nothing is written until she plays
    p.addPoints(3);
    expect(JSON.parse(st.getItem(KEY)).lifetimePoints).toBe(3);
  });
});

describe('a save newer only by its format number is never stripped', () => {
  const future = () => ({ ...GOOD(), format: SAVE_FORMAT + 1, unlocked: { ...GOOD().unlocked, accessories: [...GOOD().unlocked.accessories, 'futurehat'] } });

  it('the device keeps it byte for byte, even after play that saves', () => {
    const raw = JSON.stringify(future());
    const st = storageWith(raw);
    const p = createProgression(st);
    expect(p.state.lifetimePoints).toBe(500); // her cat is still there to play
    p.addPoints(5);
    p.setPetName('Mo');
    expect(st.getItem(KEY)).toBe(raw);
  });
  it('nothing is pushed from it, and Sync now says to update the game', async () => {
    const srv = server();
    const dev = device(srv, storageWith(JSON.stringify(future())));
    const r = await everySync(dev);
    expect(srv.writes).toBe(0);
    expect(srv.calls.filter((c) => c !== 'peek')).toEqual([]);
    expect(srv.payload.save.lifetimePoints).toBe(500);
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/newer Whisker Walk/);
    expect(dev.toasts.join(' ')).toMatch(/Update the game/); // the same calm line as a newer cloud save
  });
  it('the catch-up refuses to push a save whose format is above this build\'s, however it got there', async () => {
    const srv = server();
    const dev = device(srv, storageWith(JSON.stringify(GOOD())));
    dev.progression.state.format = SAVE_FORMAT + 1;
    dev.progression.state.lifetimePoints = 7;
    dev.sync.autoSync();
    await new Promise((r) => setTimeout(r, 20));
    const r = await dev.sync.syncNow();
    expect(r.ok).toBe(false);
    expect(srv.writes).toBe(0);
    expect(srv.payload.save.lifetimePoints).toBe(500);
  });
  it('a save of this build\'s own format loads and saves as always', () => {
    const st = storageWith(JSON.stringify(GOOD()));
    const p = createProgression(st);
    p.addPoints(5);
    expect(JSON.parse(st.getItem(KEY)).lifetimePoints).toBe(505);
  });
});
