// "Log in to my cat", milestone 1, as changed on 2026-12-09: the save and the friends lists travel
// with a cloud load; the player id and secret never do (a shared save code must not hand them over).
// Fake storage and a fake cloud; nothing here can reach a network.
import { describe, it, expect } from 'vitest';
import { createCloudSync } from '../src/game/cloudsync.js';
import { createProgression, BACKUP_KEYS } from '../src/progression.js';
import { createMetPlayers } from '../src/metplayers.js';
import { createBlockList } from '../src/blocklist.js';
import { getOrCreateSecret } from '../src/cloud.js';
import { readCatKey, KEY_BACKUP_KEY } from '../src/catkey.js';
import { memoryStorage } from './helpers/storage.js';

const ID_A = 'aaaaaaaa-0000-4000-8000-00000000000a'; // the cat that is brought
const ID_B = 'bbbbbbbb-0000-4000-8000-00000000000b'; // the device's own cat
const SECRET_A = 'row-secret-of-cat-a';
const SECRET_B = 'secret-of-device-b';
const CODE = 'PLUM-OTTER-CROW-42';
const CODE_B = 'MAPLE-RIVER-STONE-17';
const uuid = (n) => `cccccccc-0000-4000-8000-${String(n).padStart(12, '0')}`;

// A storage that throws on writes to the keys in `fail.keys` (set after setup).
function flaky(storage, fail) {
  const bad = (k) => fail.keys.includes(k);
  return {
    getItem: (k) => storage.getItem(k),
    removeItem: (k) => { if (bad(k)) throw new Error('quota'); storage.removeItem(k); },
    setItem: (k, v) => { if (bad(k)) throw new Error('quota'); storage.setItem(k, v); },
  };
}

// One device. `own` is its own cat (id, secret, optional cloud link).
function device({ own = { id: ID_B, secret: SECRET_B }, link = null, met = [], blocked = [], petName = 'Pickle', loadAnswer = null, cloud = null } = {}) {
  const raw = memoryStorage({}, { removeItem: true });
  raw.setItem('whisker-walk-player', own.id);
  raw.setItem('whisker-walk-secret', own.secret);
  if (link) { raw.setItem('whisker-walk-cloudcode', link.code); raw.setItem('whisker-walk-cloudsecret', link.secret); }
  const fail = { keys: [] };
  const storage = flaky(raw, fail);
  const progression = createProgression(storage);
  progression.setPetName(petName);
  for (const id of met) createMetPlayers(raw).add(id);
  for (const id of blocked) createBlockList(raw).add(id);
  const albumLoaded = [];
  const album = { serialize: () => ({ version: 1, photos: [] }), replaceFromPayload: (p) => albumLoaded.push(p) };
  const sent = [];
  const metList = createMetPlayers(storage);
  const blockList = createBlockList(storage);
  const sync = createCloudSync({
    MP: true, supabaseUrl: 'u', supabaseAnonKey: 'k', storage, progression, album,
    cloudToast: () => {}, pid: own.id, met: metList, blocked: blockList,
    makeCloud: () => cloud ?? ({
      saveToCloud: async (code, secret, payload) => { sent.push({ code, secret, payload }); return 'created'; },
      loadFromCloud: async () => loadAnswer,
    }),
  });
  return { ...sync, raw, storage, fail, progression, album, albumLoaded, sent, metList, blockList };
}

// What a first device uploads: a cat with a name, some paws, a colony link.
function cloudAnswer({ id = ID_A, secret = SECRET_A, name = 'Mittens', points = 40, met = [], blocked = [], withCat = true, withSocial = true } = {}) {
  const src = createProgression(memoryStorage({}, { removeItem: true }));
  src.setPetName(name);
  src.state.points = points;
  src.state.lifetimePoints = points;
  const payload = { save: JSON.parse(JSON.stringify(src.state)), album: { version: 1, photos: [] } };
  if (withCat) payload.cat = { id };
  if (withSocial) payload.social = { met, blocked };
  return { payload, secret };
}

async function load(d) {
  const res = await d.sync.previewLoad(CODE);
  expect(res.ok).toBe(true);
  return d.sync.confirmLoad(res.preview);
}
function deviceFor(answer, opts = {}) {
  return device({ ...opts, loadAnswer: answer });
}

describe('the cloud payload names the cat', () => {
  it('composeCloudPayload carries the cat id, and no secret', async () => {
    const d = device();
    await d.sync.saveToCloud();
    expect(d.sent[0].payload.cat).toEqual({ id: ID_B });
    expect(JSON.stringify(d.sent[0].payload)).not.toContain(SECRET_B);
  });

  it('carries met and blocked ids, capped at 500, ids only', async () => {
    const met = Array.from({ length: 520 }, (_, i) => uuid(i));
    const d = device({ met, blocked: [uuid(9001), uuid(9002)] });
    await d.sync.saveToCloud();
    const social = d.sent[0].payload.social;
    expect(social.met.length).toBe(500);
    expect(social.met.every((x) => typeof x === 'string')).toBe(true);
    expect(social.blocked).toEqual([uuid(9001), uuid(9002)]);
    expect(Object.keys(social).sort()).toEqual(['blocked', 'met']);
  });

  it('a device built without the new parts sends the payload as before', async () => {
    const storage = memoryStorage({}, { removeItem: true });
    const sent = [];
    const sync = createCloudSync({
      MP: true, supabaseUrl: 'u', supabaseAnonKey: 'k', storage,
      progression: { state: { lifetimePoints: 1 } },
      album: { serialize: () => ({ version: 1, photos: [] }) },
      cloudToast: () => {},
      makeCloud: () => ({ saveToCloud: async (c, s, p) => { sent.push(p); return 'created'; } }),
    });
    await sync.sync.saveToCloud();
    expect(Object.keys(sent[0]).sort()).toEqual(['album', 'save', 'savedAt']);
  });

  it('a payload from an old build has neither and loads as before', async () => {
    const d = deviceFor(cloudAnswer({ withCat: false, withSocial: false }), { link: { code: CODE_B, secret: 'old-link' } });
    const res = await d.sync.previewLoad(CODE);
    expect(res.ok).toBe(true);
    const out = await d.sync.confirmLoad(res.preview);
    expect(out).toEqual({ ok: true, keptKey: true });
    expect(readCatKey(d.raw).id).toBe(ID_B);
    expect(d.raw.getItem('whisker-walk-cloudcode')).toBe(CODE);
    expect(d.progression.state.petName).toBe('Mittens');
  });
});

describe('a save code shares the cat, not the player secret (owner 2026-12-09)', () => {
  it('Load from cloud keeps the device\'s own id and player secret, whatever the payload names', async () => {
    const d = deviceFor(cloudAnswer());
    const res = await load(d);
    expect(res).toEqual({ ok: true, keptKey: true });
    expect(d.raw.getItem('whisker-walk-player')).toBe(ID_B);
    expect(d.raw.getItem('whisker-walk-secret')).toBe(SECRET_B);
    expect(d.raw.getItem('whisker-walk-cloudcode')).toBe(CODE);
    expect(d.raw.getItem('whisker-walk-cloudsecret')).toBe(SECRET_A); // the row secret belongs to the link only
    expect(d.progression.state.petName).toBe('Mittens');
    // a fresh boot of this device still speaks as its own cat
    expect(readCatKey(d.raw)).toEqual({ id: ID_B, secret: SECRET_B });
    expect(getOrCreateSecret(d.raw)).toBe(SECRET_B);
    expect(d.getPsecret()).toBe(SECRET_B);
  });

  it('a device with no player secret yet does not take the row secret as one', async () => {
    const d = deviceFor(cloudAnswer());
    d.raw.removeItem('whisker-walk-secret');
    await load(d);
    expect(d.raw.getItem('whisker-walk-secret')).toBe(null);
    expect(getOrCreateSecret(d.raw)).not.toBe(SECRET_A);
  });

  it('the same cat again changes no key', async () => {
    const d = deviceFor(cloudAnswer({ id: ID_B, secret: SECRET_B }));
    const res = await load(d);
    expect(res).toEqual({ ok: true, keptKey: true });
    expect(readCatKey(d.raw)).toEqual({ id: ID_B, secret: SECRET_B });
  });

  it('Save to cloud gives the new row its own fresh secret, never the player secret', async () => {
    const d = device();
    const res = await d.sync.saveToCloud();
    expect(res.ok).toBe(true);
    const rowSecret = d.sent[0].secret;
    expect(typeof rowSecret).toBe('string');
    expect(rowSecret.length).toBeGreaterThanOrEqual(16); // the server's floor (upsert_save)
    expect(rowSecret.length).toBeLessThanOrEqual(128); // and its ceiling
    expect(rowSecret).not.toBe(SECRET_B);
    expect(d.raw.getItem('whisker-walk-cloudsecret')).toBe(rowSecret);
    expect(d.raw.getItem('whisker-walk-secret')).toBe(SECRET_B); // the player secret is untouched
    expect(JSON.stringify(d.sent[0].payload)).not.toContain(SECRET_B);
  });

  it('two Save to cloud taps make two different row secrets', async () => {
    const a = device();
    const b = device();
    await a.sync.saveToCloud();
    await b.sync.saveToCloud();
    expect(a.sent[0].secret).not.toBe(b.sent[0].secret);
  });

  it('a device that never had a player secret makes none by saving to the cloud', async () => {
    const d = device();
    d.raw.removeItem('whisker-walk-secret');
    await d.sync.saveToCloud();
    expect(d.raw.getItem('whisker-walk-secret')).toBe(null);
  });

  it('the shared code, loaded on a second device, does not hand over the first device\'s secret', async () => {
    const first = device({ own: { id: ID_A, secret: SECRET_A } });
    await first.sync.saveToCloud();
    const row = { payload: first.sent[0].payload, secret: first.sent[0].secret };
    const second = deviceFor(row);
    await load(second);
    for (const k of ['whisker-walk-player', 'whisker-walk-secret', 'whisker-walk-cloudcode', 'whisker-walk-cloudsecret']) {
      expect(second.raw.getItem(k), k).not.toBe(SECRET_A);
    }
    expect(second.raw.getItem('whisker-walk-player')).toBe(ID_B);
    expect(second.raw.getItem('whisker-walk-secret')).toBe(SECRET_B);
  });
});

describe('Load from cloud and Undo', () => {

  it('keeps the old key with the before-cloud copy', async () => {
    const d = deviceFor(cloudAnswer(), { link: { code: CODE_B, secret: 'old-link' } });
    await load(d);
    const kept = JSON.parse(d.raw.getItem(KEY_BACKUP_KEY));
    expect(kept.key).toEqual({ id: ID_B, secret: SECRET_B, code: CODE_B, linkSecret: 'old-link' });
    expect(d.raw.getItem('whisker-walk-save.before-cloud')).toBeTruthy();
  });

  it('Undo restores the old save, the old key and the old cloud link together', async () => {
    const d = deviceFor(cloudAnswer({ name: 'Mittens', points: 40 }), { link: { code: CODE_B, secret: 'old-link' } });
    d.progression.state.points = 7;
    d.progression.setPetName('Pickle');
    await load(d);
    expect(d.progression.state.petName).toBe('Mittens');
    expect(d.progression.restoreBackup('cloud')).toBe(true);
    expect(d.progression.state.petName).toBe('Pickle');
    expect(d.raw.getItem('whisker-walk-player')).toBe(ID_B);
    expect(d.raw.getItem('whisker-walk-secret')).toBe(SECRET_B);
    expect(d.raw.getItem('whisker-walk-cloudcode')).toBe(CODE_B);
    expect(d.raw.getItem('whisker-walk-cloudsecret')).toBe('old-link');
    expect(d.raw.getItem(KEY_BACKUP_KEY)).toBe(null);
    expect(d.progression.takeKeyChanged()).toBe(false); // the load never changed the key
  });

  it('Undo of a load an older build made, which took the key, still puts the old key back', async () => {
    const d = deviceFor(cloudAnswer(), { link: { code: CODE_B, secret: 'old-link' } });
    await load(d);
    // what an older build left behind: the brought cat's key on the device
    d.raw.setItem('whisker-walk-player', ID_A);
    d.raw.setItem('whisker-walk-secret', SECRET_A);
    expect(d.progression.restoreBackup('cloud')).toBe(true);
    expect(d.raw.getItem('whisker-walk-player')).toBe(ID_B);
    expect(d.raw.getItem('whisker-walk-secret')).toBe(SECRET_B);
    expect(d.progression.takeKeyChanged()).toBe(true);
    expect(d.progression.takeKeyChanged()).toBe(false);
  });

  it('Undo after a load that kept the key brings the old link back and asks for no reload', async () => {
    const d = deviceFor(cloudAnswer({ withCat: false }), { link: { code: CODE_B, secret: 'old-link' } });
    await load(d);
    expect(d.raw.getItem('whisker-walk-cloudcode')).toBe(CODE);
    expect(d.progression.restoreBackup('cloud')).toBe(true);
    expect(d.raw.getItem('whisker-walk-cloudcode')).toBe(CODE_B);
    expect(d.progression.takeKeyChanged()).toBe(false);
  });

  it('Undo of a device that had no link removes the new link', async () => {
    const d = deviceFor(cloudAnswer());
    await load(d);
    d.progression.restoreBackup('cloud');
    expect(d.raw.getItem('whisker-walk-cloudcode')).toBe(null);
    expect(d.raw.getItem('whisker-walk-cloudsecret')).toBe(null);
  });

  it('a cat.id that is not a player id is ignored and the key kept', async () => {
    const answer = cloudAnswer();
    answer.payload.cat = { id: 'not an id!' };
    const d = deviceFor(answer);
    const res = await load(d);
    expect(res).toEqual({ ok: true, keptKey: true });
    expect(d.raw.getItem('whisker-walk-player')).toBe(ID_B);
    expect(d.raw.getItem('whisker-walk-secret')).toBe(SECRET_B);
  });

  const KEYS = ['whisker-walk-player', 'whisker-walk-secret', 'whisker-walk-cloudcode', 'whisker-walk-cloudsecret', 'whisker-walk-save'];
  const snap = (d) => KEYS.map((k) => d.raw.getItem(k));

  it.each([
    ['the secret', ['whisker-walk-secret']],
    ['the cloud link', ['whisker-walk-cloudcode']],
    ['the cloud row secret', ['whisker-walk-cloudsecret']],
    ['the save', ['whisker-walk-save']],
  ])('a storage that throws on %s half way leaves all four values and the save as they were', async (_n, keys) => {
    const d = deviceFor(cloudAnswer(), { link: { code: CODE_B, secret: 'old-link' } });
    const res = await d.sync.previewLoad(CODE);
    const before = snap(d);
    const stateBefore = JSON.stringify(d.progression.state);
    d.fail.keys = keys;
    const out = await d.sync.confirmLoad(res.preview);
    d.fail.keys = [];
    expect(out.ok).toBe(false);
    expect(snap(d)).toEqual(before);
    expect(JSON.stringify(d.progression.state)).toBe(stateBefore);
  });
});

describe('the friends come too, and the colony stays paired', () => {
  it('a fresh boot after the load still speaks to the colony as this device\'s own cat', async () => {
    const d = deviceFor(cloudAnswer());
    await load(d);
    // main.js on the next boot: the id from readCatKey, the secret from getOrCreateSecret
    const boot = { id: readCatKey(d.raw).id, secret: getOrCreateSecret(d.raw) };
    expect(boot).toEqual({ id: ID_B, secret: SECRET_B });
  });

  it('the loaded cat\'s met ids are added to this device\'s, never fewer', async () => {
    const mine = [uuid(1), uuid(2)];
    const theirs = [uuid(2), uuid(3), 'bad id', 7];
    const d = deviceFor(cloudAnswer({ met: theirs }), { met: mine });
    await load(d);
    expect(d.metList.all().sort()).toEqual([uuid(1), uuid(2), uuid(3)].sort());
  });

  it('blocked ids are a union too', async () => {
    const d = deviceFor(cloudAnswer({ blocked: [uuid(7), uuid(8)] }), { blocked: [uuid(5)] });
    await load(d);
    expect(d.blockList.all().sort()).toEqual([uuid(5), uuid(7), uuid(8)].sort());
  });

  it('each side is capped at 500 and only player ids come in', async () => {
    const theirs = Array.from({ length: 700 }, (_, i) => uuid(i + 1));
    const d = deviceFor(cloudAnswer({ met: theirs, blocked: theirs }));
    await load(d);
    expect(d.metList.all().length).toBe(500);
    expect(d.blockList.all().length).toBe(500);
  });

  it('a payload with no social leaves both lists alone', async () => {
    const d = deviceFor(cloudAnswer({ withSocial: false }), { met: [uuid(1)], blocked: [uuid(2)] });
    await load(d);
    expect(d.metList.all()).toEqual([uuid(1)]);
    expect(d.blockList.all()).toEqual([uuid(2)]);
  });
});

// Review 2026-12-10, finding 2: a kept copy belongs to the cat that was linked when it was kept. Bringing one back
// on a device linked to another cat must not write over that cat's cloud row.
describe('a kept copy of one cat, brought back on a device linked to another', () => {
  const LINK_CODE = 'whisker-walk-cloudcode';
  const LINK_SECRET = 'whisker-walk-cloudsecret';
  const SAVE = 'whisker-walk-save';
  // A cloud that answers every call and records the code it was called with, so a push is seen.
  function recording(loadAnswer = null) {
    const calls = [];
    const rec = (fn, answer) => async (code) => { calls.push({ fn, code }); return answer; };
    return {
      calls,
      cloud: {
        peekSave: rec('peekSave', { status: 'ok', rev: 0, lifetime: 0 }),
        syncSave: rec('syncSave', { status: 'ok', rev: 1 }),
        saveToCloud: rec('saveToCloud', 'updated'),
        loadFromCloud: rec('loadFromCloud', loadAnswer),
      },
    };
  }
  // A real save as this build writes it, with a name and some paws (the raw text of a kept copy).
  function savedRaw(name, points) {
    const s = memoryStorage({}, { removeItem: true });
    const p = createProgression(s);
    p.setPetName(name);
    p.addPoints(points);
    return s.getItem(SAVE);
  }
  // The device is linked to cat X (CODE_B). Start over keeps a copy of X's save; then it loads cat Y (CODE).
  async function startOverThenLoadOther() {
    const rec = recording(cloudAnswer({ name: 'Mo', points: 40 }));
    const d = device({ link: { code: CODE_B, secret: 'x-secret' }, cloud: rec.cloud });
    d.progression.addPoints(30);
    d.progression.reset();
    const res = await d.sync.previewLoad(CODE);
    expect((await d.sync.confirmLoad(res.preview)).ok).toBe(true);
    return { d, rec };
  }

  it('bringing back X\'s copy after loading Y takes the link off, and nothing is ever sent to Y', async () => {
    const { d, rec } = await startOverThenLoadOther();
    expect(d.raw.getItem(LINK_CODE)).toBe(CODE);
    expect(d.progression.restoreBackup('reset')).toBe(true);
    expect(d.progression.state.petName).toBe('Pickle');
    expect(d.raw.getItem(LINK_CODE)).toBe(null);
    expect(d.raw.getItem(LINK_SECRET)).toBe(null);
    expect(d.raw.getItem('whisker-walk-player')).toBe(ID_B);
    expect(d.raw.getItem('whisker-walk-secret')).toBe(SECRET_B);
    rec.calls.length = 0;
    await d.sync.syncNow();
    expect(rec.calls.filter((c) => c.code === CODE)).toEqual([]);
  });

  it('the save it brings back is the copy\'s own, and the unlinked device keeps it', async () => {
    const { d } = await startOverThenLoadOther();
    expect(d.progression.restoreBackup('reset')).toBe(true);
    expect(JSON.parse(d.raw.getItem(SAVE)).petName).toBe('Pickle');
    expect(d.raw.getItem(BACKUP_KEYS.reset)).toBe(null);
  });

  it('restoring a copy of the same cat keeps the link and still talks to that cat', async () => {
    const rec = recording();
    const d = device({ link: { code: CODE_B, secret: 'x-secret' }, cloud: rec.cloud });
    d.progression.reset();
    expect(d.progression.restoreBackup('reset')).toBe(true);
    expect(d.raw.getItem(LINK_CODE)).toBe(CODE_B);
    expect(d.raw.getItem(LINK_SECRET)).toBe('x-secret');
    await d.sync.syncNow();
    expect(rec.calls.some((c) => c.code === CODE_B)).toBe(true);
  });

  it('an older copy with no cat recorded still restores, and takes a linked device\'s link off', () => {
    const rec = recording();
    const d = device({ link: { code: CODE_B, secret: 'x-secret' }, cloud: rec.cloud });
    d.raw.setItem(BACKUP_KEYS.reset, JSON.stringify({ at: 1, raw: savedRaw('Pickle', 50) }));
    expect(d.progression.restoreBackup('reset')).toBe(true);
    expect(d.progression.state.petName).toBe('Pickle');
    expect(d.raw.getItem(LINK_CODE)).toBe(null);
    expect(d.raw.getItem(LINK_SECRET)).toBe(null);
  });

  it('an older copy with no cat recorded restores on a device with no link, which stays unlinked', () => {
    const d = device({ link: null });
    d.raw.setItem(BACKUP_KEYS.reset, JSON.stringify({ at: 1, raw: savedRaw('Pickle', 50) }));
    expect(d.progression.restoreBackup('reset')).toBe(true);
    expect(d.raw.getItem(LINK_CODE)).toBe(null);
  });

  it('the copy a Load from cloud keeps belongs to the cat it replaced, not the one loaded', async () => {
    const d = device({ link: { code: CODE_B, secret: 'x-secret' }, cloud: recording(cloudAnswer({ name: 'Mo' })).cloud });
    expect((await d.sync.confirmLoad((await d.sync.previewLoad(CODE)).preview)).ok).toBe(true);
    expect(d.raw.getItem(LINK_CODE)).toBe(CODE);
    expect(JSON.parse(d.raw.getItem(BACKUP_KEYS.cloud)).code).toBe(CODE_B);
  });
  it('an unreadable save is kept with the cat it was linked to', () => {
    const s = memoryStorage({ [SAVE]: '{not json', [LINK_CODE]: CODE_B, [LINK_SECRET]: 'x-secret' }, { removeItem: true });
    createProgression(s);
    expect(JSON.parse(s.getItem(BACKUP_KEYS.unreadable)).code).toBe(CODE_B);
  });
});
