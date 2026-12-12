// "Log in to my cat", milestone 2: a linked device catches up by itself.
// A fake cloud with revisions (and one without), real progressions over fake
// storage, a fake clock where time matters. Nothing here can reach a network.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createCloudSync } from '../src/game/cloudsync.js';
import { SYNCBASE_KEY, readBase } from '../src/game/catsync.js';
import { createProgression, sanitizeSave, BACKUP_KEYS, SAVE_KEY } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';

const CODE = 'PLUM-OTTER-CROW-42';
const SECRET = 'row-secret-of-the-cat';
const PID = 'aaaaaaaa-0000-4000-8000-00000000000a';
const priced = Object.entries((await import('../src/progression.js')).CATALOG.accessories)
  .filter(([id, a]) => a.price > 0 && !a.prize && !sanitizeSave({}).unlocked.accessories.includes(id)).map(([id]) => id);
const TOO_BIG = "This save is too big for the cloud. It's still safe on this device.";

// The cloud: one row. v11 true answers peek_save and sync_save; false is a server
// that has not had the v11 SQL run (both answer 'missing' through cloud.js).
function server({ v11 = true } = {}) {
  const s = { v11, rev: 0, payload: null, secret: SECRET, calls: [], legacyStale: 0 };
  s.seed = (save, extra = {}) => { s.payload = { save: JSON.parse(JSON.stringify(sanitizeSave(save))), album: { version: 1, photos: [{ key: 'x' }] }, savedAt: 1000, ...extra }; };
  s.cloudFor = (dev) => {
    const gate = async () => { if (dev.offline) throw new Error('Failed to fetch'); await Promise.resolve(); };
    return {
      peekSave: async (code, secret) => {
        await gate(); s.calls.push('peek');
        if (!s.v11) return { status: 'missing' };
        if (secret !== s.secret) return { status: 'denied' };
        return { status: 'ok', rev: s.rev, lifetime: s.payload?.save?.lifetimePoints ?? 0 };
      },
      syncSave: async (code, secret, baseRev, payload) => {
        await gate(); s.calls.push({ fn: 'sync', baseRev, album: 'album' in payload });
        if (!s.v11) return { status: 'missing' };
        if (secret !== s.secret) return { status: 'denied' };
        if (s.payload && baseRev !== s.rev) { const { album: _a, ...rest } = s.payload; return { status: 'merge', rev: s.rev, payload: rest }; }
        s.payload = { album: s.payload?.album ?? { version: 1, photos: [] }, ...JSON.parse(JSON.stringify(payload)) };
        s.rev += 1;
        return { status: 'ok', rev: s.rev };
      },
      saveToCloud: async (code, secret, payload) => {
        await gate(); s.calls.push('upsert');
        if (secret !== s.secret) return 'denied';
        if (s.legacyStale > 0) { s.legacyStale -= 1; return 'stale'; }
        s.payload = JSON.parse(JSON.stringify(payload));
        return 'updated';
      },
      loadFromCloud: async () => {
        await gate(); s.calls.push('load');
        return s.payload ? { payload: JSON.parse(JSON.stringify(s.payload)), secret: s.secret, lifetime: s.payload.save?.lifetimePoints ?? 0 } : null;
      },
    };
  };
  return s;
}

function device(srv, { petName = 'Pickle', linked = true, atHome = true, base = null, storage = null } = {}) {
  const raw = storage ?? memoryStorage({}, { removeItem: true, expose: 'm' }); // `storage`: the same device, loaded again
  if (linked) { raw.setItem('whisker-walk-cloudcode', CODE); raw.setItem('whisker-walk-cloudsecret', SECRET); }
  if (base) { createProgression(raw).addPoints(0); raw.setItem(SYNCBASE_KEY, typeof base === 'string' ? base : JSON.stringify(base)); } // a device that has synced has a save
  const progression = createProgression(raw);
  if (petName) progression.setPetName(petName);
  const dev = { offline: false, home: atHome, toasts: [], statuses: [], applied: 0, raw, progression };
  dev.sync = createCloudSync({
    MP: true, supabaseUrl: 'u', supabaseAnonKey: 'k', storage: raw, progression, pid: PID,
    album: { serialize: () => ({ version: 1, photos: [] }), replaceFromPayload() {} },
    cloudToast: (t) => dev.toasts.push(t), makeCloud: () => srv.cloudFor(dev),
    atHome: () => dev.home, onCatStatus: (s) => dev.statuses.push(s), onApplied: () => { dev.applied += 1; },
  }).sync;
  dev.base = () => readBase(raw);
  return dev;
}
const lifetime = (dev) => dev.progression.state.lifetimePoints;
const own = (dev, ...ids) => { for (const id of ids) dev.progression.state.unlocked.accessories.push(id); };
afterEach(() => { vi.useRealTimers(); });

describe('the first question', () => {
  it('a device that never linked makes no request', async () => {
    const srv = server();
    const d = device(srv, { linked: false });
    expect(await d.sync.catchUp()).toBe('none');
    d.sync.autoSync();
    await new Promise((r) => setTimeout(r, 5));
    expect(srv.calls).toEqual([]);
    expect(d.sync.catStatus()).toBe(null);
  });
  it('a linked device asks after the home screen is up, not before', async () => {
    const srv = server();
    srv.seed({});
    const d = device(srv, { base: { rev: 0, pending: false } });
    expect(srv.calls).toEqual([]); // building the sync asks nothing
    await d.sync.catchUp();
    expect(srv.calls).toEqual(['peek']);
  });
  it('same revision: no download, no write', async () => {
    const srv = server();
    srv.seed({ lifetimePoints: 5 }); srv.rev = 4;
    const d = device(srv, { base: { rev: 4, pending: false } });
    expect(await d.sync.catchUp()).toBe('saved');
    expect(srv.calls).toEqual(['peek']);
    expect(d.sync.catStatus().state).toBe('saved');
  });
  it('a newer cloud: downloads the save, merges, applies at home, says it once, and sends the merged save back', async () => {
    const srv = server();
    srv.seed({ lifetimePoints: 300, unlocked: { cats: [], accessories: [priced[0]], areas: [] } }); srv.rev = 3;
    const d = device(srv, { base: { rev: 2, pending: false } });
    d.progression.state.lifetimePoints = 120; own(d, priced[1]);
    expect(await d.sync.catchUp()).toBe('caught');
    expect(lifetime(d)).toBe(300);
    expect(d.progression.state.unlocked.accessories).toEqual(expect.arrayContaining([priced[0], priced[1]]));
    expect(d.toasts).toEqual(['Pickle caught up. Paws, finds and outfits from both devices are in camp.']);
    expect(d.applied).toBe(1);
    // the cloud now holds the union, at the next revision, and the device is in step
    expect(srv.payload.save.unlocked.accessories).toEqual(expect.arrayContaining([priced[0], priced[1]]));
    expect(srv.rev).toBe(4);
    expect(d.base()).toMatchObject({ rev: 4, pending: false });
    expect(srv.calls.filter((c) => c.fn === 'sync').map((c) => c.baseRev)).toEqual([2, 3]);
  });
  it.each([['with revisions', true], ['without them', false]])('no room for the backup copy (a server %s): Sync now says so, and the save is unchanged', async (_name, v11) => {
    const srv = server({ v11 });
    srv.seed({ lifetimePoints: 300 }); srv.rev = 3;
    const d = device(srv, { base: { rev: 2, pending: false } });
    d.progression.state.lifetimePoints = 120; d.progression.addPoints(0);
    const set = d.raw.setItem.bind(d.raw);
    d.raw.setItem = (k, v) => { if (k === BACKUP_KEYS.merge) throw new Error('QuotaExceededError'); set(k, v); };
    if (!v11) srv.legacyStale = 1; // the old server refuses the push, so the cloud's save is pulled
    const before = d.raw.getItem(SAVE_KEY);
    expect(await d.sync.syncNow()).toEqual({ ok: false, message: 'This device is too full to store the save from the cloud. Free up some space, then press Sync now again.' });
    expect(d.raw.getItem(SAVE_KEY)).toBe(before);
    expect(lifetime(d)).toBe(120);
    expect(d.applied).toBe(0);
    expect(srv.payload.save.lifetimePoints).toBe(300); // nothing was written over the cloud's save
    if (v11) expect(d.sync.catStatus().state).toBe('unstored'); // not left at 'catching'
  });
  it('during a walk nothing is applied, and nothing is said', async () => {
    const srv = server();
    srv.seed({ lifetimePoints: 300 }); srv.rev = 3;
    const d = device(srv, { base: { rev: 2, pending: false }, atHome: false });
    d.progression.state.lifetimePoints = 120;
    expect(await d.sync.catchUp()).toBe('deferred');
    expect(lifetime(d)).toBe(120);
    expect(d.toasts).toEqual([]);
    expect(d.applied).toBe(0);
    expect(srv.rev).toBe(3); // and nothing was written over the cloud's save either
    d.home = true; // back at home, the next open merges it
    expect(await d.sync.catchUp()).toBe('caught');
    expect(lifetime(d)).toBe(300);
  });
  it('offline: nothing shown but the quiet line, the save is untouched, the push is remembered', async () => {
    const srv = server();
    srv.seed({}); srv.rev = 1;
    const d = device(srv, { base: { rev: 1, pending: false } });
    d.offline = true;
    d.progression.state.lifetimePoints = 77;
    const r = await d.sync.syncNow();
    expect(r.ok).toBe(false);
    expect(d.toasts).toEqual([]);
    expect(lifetime(d)).toBe(77);
    expect(d.base().pending).toBe(true);
    expect(d.sync.catStatus().state).toBe('offline');
    d.offline = false;
    expect(await d.sync.catchUp()).toBe('saved'); // pending: it goes up at the next open
    expect(srv.payload.save.lifetimePoints).toBe(77);
    expect(d.base().pending).toBe(false);
  });
  it('a missing or broken base falls back to the larger of each counter', async () => {
    const srv = server();
    srv.seed({ lifetimePoints: 300, walks: { park: 4 } }); srv.rev = 5;
    const d = device(srv, { base: '{not json' });
    d.progression.state.lifetimePoints = 120; d.progression.state.walks.park = 6;
    await d.sync.catchUp();
    expect(lifetime(d)).toBe(300);
    expect(d.progression.state.walks.park).toBe(6);
  });
  it('the album is never downloaded, and never sent in a catch-up', async () => {
    const srv = server();
    srv.seed({ lifetimePoints: 300 }); srv.rev = 3;
    const d = device(srv, { base: { rev: 2, pending: false } });
    await d.sync.catchUp();
    expect(srv.calls).not.toContain('load');
    expect(srv.calls.filter((c) => c.fn === 'sync').every((c) => c.album === false)).toBe(true);
    expect(srv.payload.album.photos).toHaveLength(1); // the server keeps the one it has
  });
  it('a 5 second timeout leaves the local save alone', async () => {
    vi.useFakeTimers();
    const srv = server();
    srv.seed({}); srv.rev = 1;
    const d = device(srv, { base: { rev: 0, pending: false } });
    srv.cloudFor = () => ({ peekSave: () => new Promise(() => {}), syncSave: () => new Promise(() => {}) });
    d.progression.state.lifetimePoints = 9;
    const p = d.sync.catchUp();
    await vi.advanceTimersByTimeAsync(5001);
    expect(await p).toBe('offline');
    expect(lifetime(d)).toBe(9);
    expect(d.toasts).toEqual([]);
  });
});

describe('a push carries its revision', () => {
  it('a push sends the base revision it was built on, and keeps the new one', async () => {
    const srv = server();
    srv.seed({}); srv.rev = 6;
    const d = device(srv, { base: { rev: 6, pending: false } });
    d.progression.state.lifetimePoints = 15;
    expect(await d.sync.syncNow()).toEqual({ ok: true, message: 'Synced ✓' });
    expect(srv.calls).toEqual([{ fn: 'sync', baseRev: 6, album: false }]);
    expect(d.base()).toMatchObject({ rev: 7, pending: false });
    expect(srv.payload.savedAt).toBeGreaterThan(0);
  });
  it('a device that has never synced sends -1 and so always merges first', async () => {
    const srv = server();
    srv.seed({ lifetimePoints: 50 });
    const d = device(srv);
    d.progression.state.lifetimePoints = 20;
    await d.sync.syncNow();
    expect(srv.calls.map((c) => c.baseRev)).toEqual([-1, 0]);
    expect(srv.payload.save.lifetimePoints).toBe(50);
  });
  it('a merge answer is merged and pushed again, at most three times', async () => {
    const srv = server();
    srv.seed({ lifetimePoints: 10 }); srv.rev = 1;
    const d = device(srv, { base: { rev: 1, pending: false } });
    d.progression.state.lifetimePoints = 20;
    // another device wins every race: the revision moves under each push
    const real = srv.cloudFor(d);
    srv.cloudFor = () => ({ ...real, syncSave: async (...a) => { srv.rev += 1; srv.payload.save.lifetimePoints += 1; return real.syncSave(...a); } });
    await d.sync.syncNow();
    expect(srv.calls.filter((c) => c.fn === 'sync')).toHaveLength(3);
  });
  it('a denied answer shows the signed-out line once', async () => {
    const srv = server();
    srv.seed({}); srv.rev = 1;
    const d = device(srv, { base: { rev: 1, pending: false } });
    srv.secret = 'a-new-secret';
    expect(await d.sync.catchUp()).toBe('signedout');
    await d.sync.catchUp();
    await d.sync.syncNow();
    expect(d.toasts).toEqual(['This cat moved to a new cat code. Type the new one to bring Pickle back.']);
    expect(d.sync.catStatus().state).toBe('signedout');
    expect(lifetime(d)).toBe(0); // and it keeps playing locally
  });
  it('a too-big answer keeps the existing message', async () => {
    const srv = server();
    srv.seed({}); srv.rev = 1;
    const d = device(srv, { base: { rev: 1, pending: false } });
    const real = srv.cloudFor(d);
    srv.cloudFor = () => ({ ...real, syncSave: async () => ({ status: 'too-big' }) });
    expect(await d.sync.syncNow()).toEqual({ ok: false, message: TOO_BIG });
  });
  it('autoSync after a walk takes the same path, and never throws', async () => {
    const srv = server();
    srv.seed({}); srv.rev = 2;
    const d = device(srv, { base: { rev: 2, pending: false } });
    d.progression.state.lifetimePoints = 8;
    expect(() => d.sync.autoSync()).not.toThrow();
    await vi.waitFor(() => expect(srv.payload.save.lifetimePoints).toBe(8));
  });
});

describe('a server that has not had the v11 SQL run behaves as today', () => {
  it('a push falls back to the old upsert, with no revision', async () => {
    const srv = server({ v11: false });
    srv.seed({});
    const d = device(srv);
    d.progression.state.lifetimePoints = 31;
    expect(await d.sync.syncNow()).toEqual({ ok: true, message: 'Synced ✓' });
    expect(srv.calls).toEqual([{ fn: 'sync', baseRev: -1, album: false }, 'upsert']);
    expect(srv.payload.save.lifetimePoints).toBe(31);
    expect(srv.payload.album).toBeTruthy(); // the old path sends the photos as it always did
  });
  it('at open it pulls through load_save, merges and sends the union, at most every six hours', async () => {
    const srv = server({ v11: false });
    srv.seed({ lifetimePoints: 200 }, { savedAt: 5000 });
    const d = device(srv);
    d.progression.state.lifetimePoints = 90; own(d, priced[0]);
    expect(await d.sync.catchUp()).toBe('saved');
    expect(srv.calls).toEqual(['peek', 'load', 'upsert']);
    expect(lifetime(d)).toBe(200);
    expect(srv.payload.save.unlocked.accessories).toContain(priced[0]);
    srv.calls.length = 0;
    await d.sync.catchUp();
    expect(srv.calls).toEqual(['peek']); // (the real cloud remembers a missing function and does not even ask); the pull waits
  });
  it('stale from an old-build race is handled as a merge, not just a message', async () => {
    const srv = server({ v11: false });
    srv.seed({ lifetimePoints: 400, unlocked: { cats: [], accessories: [priced[0]], areas: [] } });
    const d = device(srv);
    d.progression.state.lifetimePoints = 100; own(d, priced[1]);
    srv.legacyStale = 1;
    expect(await d.sync.syncNow()).toEqual({ ok: true, message: 'Synced ✓' });
    expect(d.toasts).not.toContain('The cloud has newer progress. Open Cloud save.');
    expect(lifetime(d)).toBe(400);
    expect(srv.payload.save.unlocked.accessories).toEqual(expect.arrayContaining([priced[0], priced[1]]));
  });
  it('when nothing can pull, stale still says today\'s line', async () => {
    const srv = server({ v11: false });
    srv.seed({});
    const d = device(srv);
    srv.legacyStale = 5;
    await d.sync.syncNow();
    expect(d.toasts).toContain('The cloud has newer progress. Open Cloud save.');
  });
});

describe('two devices over one cloud', () => {
  it('one is offline for three walks, then both open: both end with the union', async () => {
    const srv = server();
    const mac = device(srv, { petName: 'Mittens' });
    const ipad = device(srv, { petName: 'Mittens' });
    // the Mac saves the first time; the iPad brings the cat (it has the same starting save)
    await mac.sync.syncNow();
    await ipad.sync.catchUp();
    expect(srv.rev).toBeGreaterThanOrEqual(1);
    // three walks on the iPad while it is offline; three on the Mac while it is online
    ipad.offline = true;
    for (let i = 0; i < 3; i++) {
      ipad.progression.state.lifetimePoints += 10; ipad.progression.state.points += 10; ipad.progression.state.walks.park += 1;
      await ipad.sync.syncNow();
      mac.progression.state.lifetimePoints += 7; mac.progression.state.points += 7; mac.progression.state.walks.park += 1;
      await mac.sync.syncNow();
    }
    own(ipad, priced[0]); own(mac, priced[1]);
    ipad.offline = false;
    await ipad.sync.catchUp();
    await mac.sync.catchUp();
    for (const d of [mac, ipad]) {
      expect(d.progression.state.lifetimePoints).toBe(51);
      expect(d.progression.state.walks.park).toBe(6);
      expect(d.progression.state.unlocked.accessories).toEqual(expect.arrayContaining([priced[0]]));
    }
    expect(srv.payload.save.lifetimePoints).toBe(51);
    expect(srv.payload.save.walks.park).toBe(6);
  });
  it('merging twice in a row changes nothing the second time', async () => {
    const srv = server();
    const a = device(srv); const b = device(srv);
    await a.sync.syncNow(); await b.sync.catchUp();
    a.progression.state.lifetimePoints = 12; b.progression.state.lifetimePoints = 30;
    await a.sync.syncNow(); await b.sync.syncNow(); await a.sync.catchUp();
    const rev = srv.rev;
    await a.sync.catchUp(); await b.sync.catchUp();
    expect(srv.rev).toBe(rev);
    expect(lifetime(a)).toBe(lifetime(b));
  });
});

// Review 2026-12-05, #1 and #2: the base belongs to one link and one save, and a push
// that got no answer may still have been stored. Each case here counted gains twice, or
// took paws away, before the fix.
describe('nothing is counted twice', () => {
  it('catsync.js and catkey.js name the same base key', async () => {
    expect(SYNCBASE_KEY).toBe((await import('../src/catkey.js')).SYNCBASE_KEY);
  });
  // A server whose sync_save can be swapped per call (the cloud is made once per device).
  function hooked() {
    const srv = server();
    const realFor = srv.cloudFor;
    srv.hook = null;
    srv.cloudFor = (dev) => {
      const c = realFor(dev);
      return { ...c, syncSave: (...a) => (srv.hook ? srv.hook(c, ...a) : c.syncSave(...a)), saveToCloud: (...a) => (srv.saveHook ? srv.saveHook(...a) : c.saveToCloud(...a)) };
    };
    return srv;
  }
  const synced = async (srv, lifetimePoints, points = lifetimePoints) => {
    const d = device(srv);
    d.progression.state.lifetimePoints = lifetimePoints; d.progression.state.points = points;
    await d.sync.syncNow();
    expect(d.base()).toMatchObject({ rev: 1, pending: false, code: CODE });
    return d;
  };

  it('Save to cloud after an unlink: the new row is not merged against the old link\'s base', async () => {
    const srv = hooked();
    const d = await synced(srv, 100);
    d.progression.state.lifetimePoints = 160; d.progression.state.points = 160;
    d.sync.unlink();
    expect(d.raw.getItem(SYNCBASE_KEY)).toBe(null);
    // the server makes a fresh row (rev 0) under a new code and the device's own secret
    srv.saveHook = async (code, secret, payload) => { srv.secret = secret; srv.payload = JSON.parse(JSON.stringify(payload)); srv.rev = 0; return 'created'; };
    const made = await d.sync.saveToCloud();
    expect(made.ok).toBe(true);
    srv.saveHook = null;
    await d.sync.syncNow();
    expect(lifetime(d)).toBe(160);
    expect(d.progression.state.points).toBe(160);
    expect(srv.payload.save.lifetimePoints).toBe(160);
  });
  it('a base kept for another code is no base', async () => {
    const srv = server();
    srv.seed({ lifetimePoints: 160, points: 160 }); srv.rev = 0;
    const d = device(srv, { base: { rev: 5, pending: false, base: { lifetimePoints: 100, points: 100 }, code: 'OTHER-CODE-FOX-12' } });
    d.progression.state.lifetimePoints = 160; d.progression.state.points = 160;
    await d.sync.syncNow();
    expect(lifetime(d)).toBe(160);
    expect(d.progression.state.points).toBe(160);
    expect(d.base()).toMatchObject({ code: CODE, pending: false });
  });
  it('Load from cloud forgets the base: the loaded save is neither doubled nor short of paws', async () => {
    const srv = hooked();
    const d = await synced(srv, 200);
    // another device moved the cat on: more walked, some paws spent
    srv.payload.save.lifetimePoints = 260; srv.payload.save.points = 150; srv.rev = 2;
    const preview = await d.sync.previewLoad(CODE);
    expect(preview.ok).toBe(true);
    expect((await d.sync.confirmLoad(preview.preview)).ok).toBe(true);
    expect(d.raw.getItem(SYNCBASE_KEY)).toBe(null);
    await d.sync.syncNow();
    expect(lifetime(d)).toBe(260);
    expect(d.progression.state.points).toBe(150);
    expect(srv.payload.save.lifetimePoints).toBe(260);
    expect(srv.payload.save.points).toBe(150);
  });
  it('restoring a backup forgets the base', async () => {
    const srv = hooked();
    const d = await synced(srv, 200);
    srv.payload.save.lifetimePoints = 260; srv.rev = 2;
    const preview = await d.sync.previewLoad(CODE);
    await d.sync.confirmLoad(preview.preview);
    d.raw.setItem(SYNCBASE_KEY, JSON.stringify({ rev: 2, pending: false, base: { lifetimePoints: 260 }, code: CODE }));
    expect(d.progression.restoreBackup('cloud')).toBe(true);
    expect(d.raw.getItem(SYNCBASE_KEY)).toBe(null);
  });
  it('a push that timed out but was stored is taken as saved, not merged as another device\'s', async () => {
    vi.useFakeTimers();
    const srv = hooked();
    const d = await synced(srv, 100);
    d.progression.state.lifetimePoints = 160; d.progression.state.points = 160;
    // the server stores it, the answer never comes
    srv.hook = (c, ...a) => { c.syncSave(...a); return new Promise(() => {}); };
    const p = d.sync.syncNow();
    await vi.advanceTimersByTimeAsync(5001);
    expect((await p).ok).toBe(false);
    expect(srv.rev).toBe(2);
    expect(d.base().sent).toHaveLength(1);
    srv.hook = null;
    vi.useRealTimers();
    await d.sync.syncNow();
    expect(lifetime(d)).toBe(160);
    expect(d.progression.state.points).toBe(160);
    expect(srv.payload.save.lifetimePoints).toBe(160);
    expect(d.base()).toMatchObject({ pending: false, sent: [] });
  });
  it('a stored push that another device then built on: merged with no base, so not counted twice', async () => {
    vi.useFakeTimers();
    const srv = hooked();
    const d = await synced(srv, 100);
    d.progression.state.lifetimePoints = 160; d.progression.state.points = 160;
    srv.hook = (c, ...a) => { c.syncSave(...a); return new Promise(() => {}); };
    const p = d.sync.syncNow();
    await vi.advanceTimersByTimeAsync(5001);
    await p;
    srv.hook = null;
    vi.useRealTimers();
    // the other device caught up with rev 2 (the 160) and walked 7 more: rev 3
    srv.payload = { ...srv.payload, save: { ...srv.payload.save, lifetimePoints: 167, points: 167 }, savedAt: 5000 }; srv.rev = 3;
    await d.sync.syncNow();
    expect(lifetime(d)).toBe(167);
    expect(d.progression.state.points).toBe(167);
  });
  it('offline (an error that came back) is not taken as maybe stored', async () => {
    const srv = hooked();
    const d = await synced(srv, 100);
    d.offline = true;
    d.progression.state.lifetimePoints = 120;
    await d.sync.syncNow();
    expect(d.base().sent).toEqual([]);
    expect(d.base().pending).toBe(true);
  });
});

// A full device: writing the save throws, the much smaller base still fits.
describe('the base never goes ahead of the save on disk', () => {
  function fillable(d) {
    const real = d.raw.setItem;
    d.raw.full = false;
    d.raw.setItem = (k, v) => { if (d.raw.full && k === SAVE_KEY) throw new Error('QuotaExceededError'); real(k, v); };
    return d;
  }
  // The page is loaded again over the same storage: only what was written is left.
  const reload = (srv, d) => device(srv, { storage: d.raw, petName: null, linked: false });
  async function synced({ v11 = true } = {}) {
    const srv = server({ v11 });
    srv.seed({ lifetimePoints: 500, points: 500 }); srv.rev = 1;
    const d = fillable(device(srv));
    await d.sync.catchUp();
    await d.sync.syncNow();
    return { srv, d };
  }
  const walk = (d) => { own(d, priced[0]); d.progression.addPoints(50); };
  const kept = (srv, d) => {
    expect(srv.payload.save.lifetimePoints).toBeGreaterThanOrEqual(550);
    expect(srv.payload.save.unlocked.accessories).toContain(priced[0]);
    expect(lifetime(d)).toBeGreaterThanOrEqual(550);
    expect(d.progression.state.unlocked.accessories).toContain(priced[0]);
  };

  it('push path: after a reload the older save is merged, not pushed over the cloud', async () => {
    const { srv, d } = await synced();
    d.raw.full = true;
    walk(d);
    expect(await d.sync.syncNow()).toMatchObject({ ok: true });
    expect(srv.payload.save.lifetimePoints).toBe(550); // the cloud has the walk, this device's disk does not
    d.raw.full = false;
    const again = reload(srv, d);
    expect(lifetime(again)).toBe(500);
    again.progression.addPoints(1);
    await again.sync.syncNow();
    kept(srv, again);
  });
  it('the same when the next thing is the catch-up at the home screen, with the device still full at first', async () => {
    const { srv, d } = await synced();
    d.raw.full = true;
    walk(d);
    await d.sync.syncNow();
    const again = reload(srv, d);
    expect(await again.sync.catchUp()).toBe('unstored'); // the merged save cannot be written: nothing goes up, and it says why
    expect(srv.payload.save.lifetimePoints).toBe(550);
    d.raw.full = false;
    await again.sync.catchUp();
    kept(srv, again);
  });
  it('merge path: a cloud that moved on with nothing new is not agreed on either', async () => {
    const { srv, d } = await synced();
    d.raw.full = true;
    walk(d);
    srv.rev += 1; // another device sent the same save again
    srv.calls.length = 0;
    expect(await d.sync.syncNow()).toMatchObject({ ok: true });
    expect(srv.calls).toHaveLength(2); // merge, then the push of what was added
    d.raw.full = false;
    const again = reload(srv, d);
    again.progression.addPoints(1);
    await again.sync.syncNow();
    kept(srv, again);
  });
  it('the same page goes on pushing against the right revision, and stores the base again once there is room', async () => {
    const { srv, d } = await synced();
    d.raw.full = true;
    walk(d);
    await d.sync.syncNow();
    expect(d.base()).toMatchObject({ rev: null, pending: true, base: null }); // on disk: agreed on nothing
    srv.calls.length = 0;
    d.progression.addPoints(5);
    await d.sync.syncNow();
    expect(srv.calls.map((c) => c.baseRev)).toEqual([srv.rev - 1]); // one push, no merge
    expect(srv.payload.save.lifetimePoints).toBe(555);
    d.raw.full = false;
    d.progression.addPoints(5);
    await d.sync.syncNow();
    expect(d.base()).toMatchObject({ rev: srv.rev, pending: false });
    expect(d.base().base).not.toBeNull();
  });
  it('a server before v11: the older save is merged first as well', async () => {
    const { srv, d } = await synced({ v11: false });
    d.raw.full = true;
    walk(d);
    await d.sync.syncNow();
    expect(srv.payload.save.lifetimePoints).toBe(550);
    d.raw.full = false;
    const again = reload(srv, d);
    await again.sync.catchUp();
    again.progression.addPoints(1);
    await again.sync.syncNow();
    kept(srv, again);
  });
});

// Save guard review 2026-12-10, finding 5: an answer that arrives after another cat was loaded (or after the
// page was held) is dropped. Cat X is Pickle (CODE), cat Y is Mo, each its own row.
describe('a slow answer for one cat is dropped once another cat has been loaded', () => {
  const CODE_Y = 'FERN-HERON-MOLE-17';
  // `hold(fn)`: the server takes that call for X at once, and its answer waits until release().
  function world({ v11 = true } = {}) {
    const x = server({ v11 }); const y = server({ v11 });
    y.secret = 'row-secret-of-mo';
    x.seed({ petName: 'Pickle', lifetimePoints: 100, points: 100 }); x.rev = 1;
    y.seed({ petName: 'Mo', lifetimePoints: 40, points: 40 }); y.rev = 7;
    let held = null;
    const writes = [];
    const srv = {
      cloudFor: (dev) => {
        const cx = x.cloudFor(dev); const cy = y.cloudFor(dev);
        const pick = (fn) => async (code, ...a) => {
          const c = code === CODE_Y ? cy : cx;
          if (fn === 'syncSave' || fn === 'saveToCloud') writes.push(code);
          if (held?.fn !== fn || code !== CODE) return c[fn](code, ...a);
          const h = held; held = null;
          const answer = h.answer ?? await c[fn](code, ...a); // the server has done its part; the answer is slow
          h.reached();
          await h.gate;
          if (h.fail) throw new Error('Failed to fetch');
          return answer;
        };
        return Object.fromEntries(['peekSave', 'syncSave', 'saveToCloud', 'loadFromCloud'].map((fn) => [fn, pick(fn)]));
      },
    };
    const hold = (fn, opts = {}) => {
      let release; let reached;
      const gate = new Promise((r) => { release = r; });
      const waiting = new Promise((r) => { reached = r; });
      held = { fn, gate, reached, ...opts };
      return { waiting, release };
    };
    return { x, y, srv, writes, hold };
  }
  const loadCat = async (d, code) => {
    const p = await d.sync.previewLoad(code);
    expect((await d.sync.confirmLoad(p.preview)).ok).toBe(true);
  };
  // What is on the device and on both rows once Y is loaded: none of it may move when X's answer lands.
  const picture = (w, d) => JSON.stringify([...[SAVE_KEY, SYNCBASE_KEY, 'whisker-walk-cloudcode', 'whisker-walk-cloudsecret'].map((k) => d.raw.getItem(k)), d.progression.state.petName, w.x.payload, w.y.payload]);
  // Hold the call, run `change` while it waits, then let it answer: nothing may move after the change.
  async function late(w, d, fn, start, opts, change = () => loadCat(d, CODE_Y)) {
    const h = w.hold(fn, opts);
    const p = start();
    await h.waiting;
    await change();
    const before = picture(w, d);
    const applied = d.applied;
    const toasts = d.toasts.length;
    w.writes.length = 0;
    h.release();
    const r = await p;
    expect(picture(w, d)).toBe(before);
    expect(w.writes).toEqual([]);
    expect(d.applied).toBe(applied);
    expect(d.toasts).toHaveLength(toasts);
    return r;
  }
  const dropped = { ok: false, message: 'The cat on this device changed while it was syncing. Press Sync now again.' };
  const synced = (w, rev) => device(w.srv, { base: { rev, pending: false } });
  const syncNow = (d) => () => d.sync.syncNow();

  it.each([['merge', 0], ['ok', 1]])('a push answered %s', async (_word, rev) => {
    const w = world();
    const d = synced(w, rev);
    d.progression.state.lifetimePoints = 160;
    expect(await late(w, d, 'syncSave', syncNow(d))).toEqual(dropped);
    expect(d.progression.state.petName).toBe('Mo');
    expect(d.sync.catStatus()).toBe(null);
  });
  it('a push that fails after the load leaves Y\'s base alone', async () => {
    const w = world();
    const d = synced(w, 1);
    expect(await late(w, d, 'syncSave', syncNow(d), { fail: true })).toEqual(dropped);
  });
  it('a \'missing\' answer does not go on to the old upsert', async () => {
    const w = world();
    const d = synced(w, 1);
    expect(await late(w, d, 'syncSave', syncNow(d), { answer: { status: 'missing' } })).toEqual(dropped);
  });
  it.each(['ok', 'denied', 'missing'])('the question at open, answered %s', async (status) => {
    const w = world();
    const d = synced(w, 0);
    expect(await late(w, d, 'peekSave', () => d.sync.catchUp(), { answer: { status, rev: 1 } })).toBe('dropped');
  });
  it('the same cat loaded again by its own code is a new save too', async () => {
    const w = world();
    const d = synced(w, 1);
    expect(await late(w, d, 'syncSave', syncNow(d), {}, () => loadCat(d, CODE))).toEqual(dropped);
  });
  it('a server before v11: the pull at open', async () => {
    const w = world({ v11: false });
    const d = device(w.srv);
    expect(await late(w, d, 'loadFromCloud', () => d.sync.catchUp())).toBe('dropped');
  });
  it('a server before v11: the pull after a stale push', async () => {
    const w = world({ v11: false });
    const d = device(w.srv);
    w.x.legacyStale = 1;
    expect(await late(w, d, 'loadFromCloud', syncNow(d))).toEqual(dropped);
  });
  it.each(['updated', 'stale'])('a server before v11: the old upsert answered %s', async (answer) => {
    const w = world({ v11: false });
    const d = device(w.srv);
    expect(await late(w, d, 'saveToCloud', syncNow(d), { answer })).toEqual(dropped);
  });

  const HELD = 'This device is not sending its save to the cloud right now. Open the game again, then try again.';
  it.each([
    ['a push answered merge', true, 'syncSave', (d) => d.sync.syncNow(), { ok: false, message: HELD }],
    ['the question at open', true, 'peekSave', (d) => d.sync.catchUp(), 'held'],
    ['the pull from a server before v11', false, 'loadFromCloud', (d) => d.sync.catchUp(), 'held'],
    ['the old upsert', false, 'saveToCloud', (d) => d.sync.syncNow(), { ok: false, message: HELD }],
  ])('the page is held while waiting: %s', async (_name, v11, fn, start, want) => {
    const w = world({ v11 });
    const d = device(w.srv);
    const opts = fn === 'saveToCloud' ? { answer: 'updated' } : {};
    // standDown: another tab saved this cat
    expect(await late(w, d, fn, () => start(d), opts, () => d.progression.standDown())).toEqual(want);
  });
});
